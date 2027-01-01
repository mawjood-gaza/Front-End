"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { getApiErrorMessage } from "@/lib/api/errors";
import type { ImportDraft } from "@/lib/merchant/importDrafts";
import {
  createPublishJob,
  dropFromJob,
  PublishKeys,
  requeueFailed,
  runPublishJob,
  type PublishFailure,
  type PublishJob,
  type PublishStep,
} from "@/lib/merchant/importPublish";
import {
  getMockPublishJob,
  type ReviewMockScenario,
} from "@/lib/merchant/importReviewMock";
import { createClientIdempotencyKey } from "@/lib/merchant/useAddProduct";
import {
  createPublishApi,
  fetchAllDrafts,
  invalidateImports,
} from "@/lib/merchant/useImports";

const REFRESH_WAIT_MS = 5_000;
const CONNECTION_CODES = [
  "NETWORK_ERROR",
  "REQUEST_TIMEOUT",
  "UPSTREAM_TIMEOUT",
  "SERVICE_UNAVAILABLE",
];

export type PublishProgress = {
  step: "prepare" | PublishStep;
  done: number;
  total: number;
};

export type PublishOutcome = {
  kind: "done" | "partial" | "paused";
  total: number;
  succeeded: number;
  /** Not published and not refused: what resuming will send. */
  left: number;
  failed: PublishFailure[];
  /** Paused by something other than the connection, e.g. a suspended store. */
  message: string | null;
};

function toOutcome(job: PublishJob, error?: unknown): PublishOutcome {
  const isConnection =
    error instanceof ApiError &&
    (CONNECTION_CODES.includes(error.code) || error.status === 0 || error.status >= 500);
  return {
    kind: job.pending.length > 0 ? "paused" : job.failed.length > 0 ? "partial" : "done",
    total: job.total,
    succeeded: job.succeeded.length,
    left: job.pending.length,
    failed: job.failed,
    message:
      error === undefined || isConnection
        ? null
        : error instanceof ApiError
          ? error.message
          : getApiErrorMessage(),
  };
}

const toProgress = (job: PublishJob, step: PublishStep, marksTotal: number) =>
  step === "mark"
    ? { step, done: marksTotal - job.toMark.length, total: marksTotal }
    : { step, done: job.succeeded.length, total: job.total };

/** Publishing from the review page: start, retry the failed, resume a paused job. */
export function usePublishDrafts({
  importId,
  mock,
  onFinished,
}: {
  importId: string;
  mock: ReviewMockScenario | null;
  /** Called when nothing is left to send. */
  onFinished: (outcome: PublishOutcome, succeededIds: string[]) => void;
}) {
  const queryClient = useQueryClient();
  const jobRef = useRef<PublishJob | null>(null);
  const keysRef = useRef<PublishKeys | null>(null);
  const [outcome, setOutcome] = useState<PublishOutcome | null>(() => {
    const job = getMockPublishJob(mock);
    return job && toOutcome(job);
  });
  const [progress, setProgress] = useState<PublishProgress | null>(
    mock === "pub" ? { step: "publish", done: 28, total: 42 } : null,
  );
  const isRunning = progress !== null;

  useEffect(() => {
    if (!isRunning) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isRunning]);

  function getJob() {
    jobRef.current ??= getMockPublishJob(mock);
    return jobRef.current;
  }

  function getKeys() {
    keysRef.current ??= new PublishKeys(createClientIdempotencyKey);
    return keysRef.current;
  }

  async function run(job: PublishJob) {
    const marksTotal = job.toMark.length;
    setProgress(toProgress(job, "publish", marksTotal));
    try {
      await runPublishJob(job, createPublishApi(importId, mock), getKeys(), (step) =>
        setProgress(toProgress(job, step, marksTotal)),
      );
    } catch (error) {
      setOutcome(toOutcome(job, error));
      setProgress(null);
      void invalidateImports(queryClient);
      return;
    }
    if (!mock) {
      void queryClient.invalidateQueries({ queryKey: ["merchant", "offers"] });
      void queryClient.invalidateQueries({ queryKey: ["merchant", "dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["merchant", "my-catalog-offer-map"] });
    }
    // Keep the overlay until the counts are fresh, but never hang on a slow server.
    await Promise.race([
      invalidateImports(queryClient),
      new Promise((resolve) => setTimeout(resolve, REFRESH_WAIT_MS)),
    ]);
    const next = toOutcome(job);
    setOutcome(next);
    setProgress(null);
    onFinished(next, job.succeeded);
  }

  /** Throws when the list of ready drafts could not be loaded; nothing was sent then. */
  async function start(selection: ImportDraft[] | "ready", markAllAvailable: boolean) {
    setProgress({ step: "prepare", done: 0, total: 0 });
    let drafts: ImportDraft[];
    try {
      drafts =
        selection === "ready" ? await fetchAllDrafts(importId, mock, "ready") : selection;
    } catch (error) {
      setProgress(null);
      throw error;
    }
    if (drafts.length === 0) {
      setProgress(null);
      void invalidateImports(queryClient);
      return;
    }
    getKeys().forgetAnswered();
    const job = createPublishJob(
      drafts.map((d) => ({ id: d.id, isAvailable: d.availability === "available" })),
      markAllAvailable,
    );
    // A batch without an answer is checked first here too, so it is not sent twice.
    job.inDoubt = getJob()?.inDoubt ?? false;
    jobRef.current = job;
    await run(job);
  }

  async function retryFailed() {
    const job = getJob();
    if (!job) return;
    requeueFailed(job);
    await run(job);
  }

  async function resume() {
    const job = getJob();
    if (job) await run(job);
  }

  /** Keeps the retry list and the keys right after a draft was edited or deleted. */
  function noteDraftChanged(draftId: string, change: "edited" | "deleted") {
    getKeys().forgetAnswered(draftId);
    const job = getJob();
    if (!job || change === "edited") return;
    dropFromJob(job, draftId);
    if (!outcome) return;
    const next = toOutcome(job);
    setOutcome(next.kind === "paused" ? { ...next, message: outcome.message } : next);
  }

  return { progress, outcome, start, retryFailed, resume, noteDraftChanged };
}
