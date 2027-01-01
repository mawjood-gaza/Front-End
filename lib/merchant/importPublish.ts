import type { components } from "@/lib/api/schema";

/**
 * Publishing import drafts, without React or fetch so the retry rules can be
 * tested on their own.
 *
 * 1. Drafts the merchant confirmed as available are PATCHed, 3 at a time.
 * 2. Drafts are published in batches, one request after another. The endpoint
 *    reports nothing while it works, so batches are what makes progress real,
 *    and they keep a large import under the request timeout.
 *
 * A failure of the connection or the session pauses the job. Resuming it first
 * asks the server what was published, so nothing published is sent again.
 */

export type PublishResponse = components["schemas"]["PublishImportDraftsResponseDto"];
export type PublishFailure = components["schemas"]["PublishImportDraftFailedDto"];

export const PUBLISH_BATCH_SIZE = 10;
const MARK_CONCURRENCY = 3;

export type PublishApi = {
  markAvailable: (draftId: string) => Promise<unknown>;
  publish: (draftIds: string[], idempotencyKey: string) => Promise<PublishResponse>;
  listPublishedIds: () => Promise<Set<string>>;
};

export type PublishJob = {
  total: number;
  /** Still to be marked available. A draft refused here stays, for its retry. */
  toMark: string[];
  /** Still to be published, in order. */
  pending: string[];
  succeeded: string[];
  failed: PublishFailure[];
  /** The last batch got no answer: it may or may not have been published. */
  inDoubt: boolean;
};

export type PublishStep = "mark" | "publish";

export function createPublishJob(
  drafts: { id: string; isAvailable: boolean }[],
  markAllAvailable: boolean,
): PublishJob {
  return {
    total: drafts.length,
    toMark: markAllAvailable
      ? drafts.filter((d) => !d.isAvailable).map((d) => d.id)
      : [],
    pending: drafts.map((d) => d.id),
    succeeded: [],
    failed: [],
    inDoubt: false,
  };
}

// ---------------------------------------------------------------------------
// Idempotency keys: one per set of drafts
// ---------------------------------------------------------------------------

/** The same set of drafts always gets the same key, whatever its order. */
export class PublishKeys {
  private keys = new Map<string, { key: string; ids: string[]; answered: boolean }>();

  private createKey: () => string;

  constructor(createKey: () => string) {
    this.createKey = createKey;
  }

  private entry(ids: string[]) {
    const setId = [...ids].sort().join(",");
    let entry = this.keys.get(setId);
    if (!entry) {
      entry = { key: this.createKey(), ids, answered: false };
      this.keys.set(setId, entry);
    }
    return entry;
  }

  keyFor(ids: string[]): string {
    return this.entry(ids).key;
  }

  markAnswered(ids: string[]) {
    this.entry(ids).answered = true;
  }

  /**
   * Drops keys the server already answered, all of them or only those with a
   * given draft. Publishing after an edit, or from a new confirmation, is a new
   * action: its old key could replay the old failure.
   */
  forgetAnswered(draftId?: string) {
    for (const [setId, entry] of this.keys) {
      if (entry.answered && (!draftId || entry.ids.includes(draftId))) {
        this.keys.delete(setId);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Running
// ---------------------------------------------------------------------------

function readError(error: unknown): { status: number; code: string } {
  const { status, code } = (error ?? {}) as { status?: unknown; code?: unknown };
  return {
    status: typeof status === "number" ? status : 0,
    code: typeof code === "string" ? code : "UNKNOWN_ERROR",
  };
}

/** The draft itself was refused. Anything else would stop every other draft too. */
const isDraftRefused = (error: unknown, statuses: number[]) =>
  statuses.includes(readError(error).status);

function moveToFailed(job: PublishJob, failures: PublishFailure[]) {
  const ids = new Set(failures.map((f) => f.draft_id));
  job.failed = [...job.failed.filter((f) => !ids.has(f.draft_id)), ...failures];
  job.pending = job.pending.filter((id) => !ids.has(id));
}

function moveToSucceeded(job: PublishJob, ids: Set<string>) {
  const done = job.pending.filter((id) => ids.has(id));
  job.succeeded = [...job.succeeded, ...done];
  job.pending = job.pending.filter((id) => !ids.has(id));
  job.toMark = job.toMark.filter((id) => !ids.has(id));
}

async function markAvailable(job: PublishJob, api: PublishApi, onProgress: () => void) {
  const queue = job.toMark.filter((id) => job.pending.includes(id));
  const stops: unknown[] = [];

  async function worker() {
    while (stops.length === 0) {
      const id = queue.shift();
      if (id === undefined) return;
      try {
        await api.markAvailable(id);
        job.toMark = job.toMark.filter((x) => x !== id);
      } catch (error) {
        if (!isDraftRefused(error, [400, 404, 409, 422])) {
          stops.push(error);
          return;
        }
        moveToFailed(job, [{ draft_id: id, error_code: readError(error).code }]);
      }
      onProgress();
    }
  }

  await Promise.all(Array.from({ length: MARK_CONCURRENCY }, worker));
  if (stops.length > 0) throw stops[0];
}

/**
 * Runs or resumes a job, updating it in place. Throws the error that paused it;
 * the job then holds exactly what is left to do.
 */
export async function runPublishJob(
  job: PublishJob,
  api: PublishApi,
  keys: PublishKeys,
  onProgress: (step: PublishStep) => void,
): Promise<void> {
  if (job.inDoubt) {
    moveToSucceeded(job, await api.listPublishedIds());
    job.inDoubt = false;
    onProgress("publish");
  }

  if (job.toMark.some((id) => job.pending.includes(id))) {
    onProgress("mark");
    await markAvailable(job, api, () => onProgress("mark"));
  }

  while (job.pending.length > 0) {
    onProgress("publish");
    const batch = job.pending.slice(0, PUBLISH_BATCH_SIZE);
    job.inDoubt = true;
    let response: PublishResponse;
    try {
      response = await api.publish(batch, keys.keyFor(batch));
    } catch (error) {
      if (!isDraftRefused(error, [400, 409, 422])) throw error;
      const { code } = readError(error);
      response = {
        succeeded: [],
        failed: batch.map((id) => ({ draft_id: id, error_code: code })),
        published_count: 0,
      };
    }
    job.inDoubt = false;
    keys.markAnswered(batch);

    const succeeded = new Set(response.succeeded);
    const codes = new Map(response.failed.map((f) => [f.draft_id, f.error_code]));
    moveToSucceeded(job, new Set(batch.filter((id) => succeeded.has(id))));
    // A draft the server did not mention counts as failed, never as published.
    moveToFailed(
      job,
      batch
        .filter((id) => !succeeded.has(id))
        .map((id) => ({ draft_id: id, error_code: codes.get(id) ?? "UNKNOWN_ERROR" })),
    );
    onProgress("publish");
  }
}

/** Puts only the failed drafts back in line. Published ones stay out. */
export function requeueFailed(job: PublishJob) {
  job.pending = [...job.pending, ...job.failed.map((f) => f.draft_id)];
  job.failed = [];
}

/** The draft was deleted. */
export function dropFromJob(job: PublishJob, draftId: string) {
  const known =
    job.pending.includes(draftId) || job.failed.some((f) => f.draft_id === draftId);
  if (!known) return;
  job.total -= 1;
  job.pending = job.pending.filter((id) => id !== draftId);
  job.toMark = job.toMark.filter((id) => id !== draftId);
  job.failed = job.failed.filter((f) => f.draft_id !== draftId);
}
