"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { AlertIcon } from "@/components/icons/MawjoodIcons";
import {
  FileChip,
  ImportCard,
  importHref,
  ImportPage,
  ImportResultCard,
  UploadInterruptedCard,
  UploadZone,
} from "@/components/merchant/import/ImportParts";
import {
  useImportSubmit,
  type PickedFile,
} from "@/components/merchant/import/useImportSubmit";
import { VideoPreview } from "@/components/merchant/import/VideoPreview";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { Spinner } from "@/components/ui/Spinner";
import { useUnsavedChangesGuard } from "@/lib/hooks/useUnsavedChangesGuard";
import {
  formatFileSize,
  formatSeconds,
  IMPORT_FILE_RULES,
  isVideoDurationAllowed,
  validateImportFile,
  type ImportFailure,
} from "@/lib/merchant/importHelpers";
import type { ImportMockFlags } from "@/lib/merchant/importMock";
import { readVideoDuration } from "@/lib/merchant/importVideo";

type PickedVideo = PickedFile & { src: string | null; duration: number };

type Phase =
  | { kind: "idle"; error?: { title: string; body: string } }
  | { kind: "reading" }
  | { kind: "preview"; picked: PickedVideo; rejectedByServer?: boolean }
  | { kind: "uploading"; picked: PickedVideo; progress: number }
  | { kind: "interrupted"; picked: PickedVideo; progress: number; url?: string }
  | { kind: "failed"; picked: PickedVideo; url?: string; message?: string };

const IDLE: Phase = { kind: "idle" };

const TIPS = [
  "صوّر ببطء من اليمين لليسار",
  "احكي اسم كل منتج وسعره بصوت واضح",
  "شغّل ضو المحل وخفّف الدوشة حواليك",
  "ما تصوّر وجوه الزبائن",
];

function getInitialPhase({ scenario, fail }: ImportMockFlags): Phase {
  const picked: PickedVideo = {
    name: "رفوف-المتجر.mp4",
    size: 12_000_000,
    file: null,
    src: null,
    duration: 26,
  };
  if (fail === "videoNet") return { kind: "interrupted", picked, progress: 58 };
  if (scenario === "videoReady") return { kind: "preview", picked };
  if (scenario === "videoLong") {
    return { kind: "preview", picked: { ...picked, duration: 48 } };
  }
  if (scenario === "videoUploading") return { kind: "uploading", picked, progress: 58 };
  return IDLE;
}

function describeInvalidVideo(failure: ImportFailure) {
  if (failure.reason === "size") {
    return {
      title: "الفيديو أكبر من الحد المسموح",
      body: failure.maxBytes
        ? `الحد ${formatFileSize(failure.maxBytes)}. صوّر بجودة أقل وجرّب مرة ثانية.`
        : "صوّر بجودة أقل وجرّب مرة ثانية.",
    };
  }
  return {
    title: "نوع الفيديو مش مدعوم",
    body: "اختار فيديو بصيغة mp4 أو mov أو webm.",
  };
}

export function VideoImportFlow({ flags }: { flags: ImportMockFlags }) {
  const { isMocked } = flags;
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>(() => getInitialPhase(flags));
  const objectUrlRef = useRef<string | null>(null);
  const readIdRef = useRef(0);
  const homeHref = importHref(isMocked);

  function releaseVideo() {
    readIdRef.current += 1;
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = null;
  }
  const reset = () => {
    releaseVideo();
    setPhase(IDLE);
  };

  const { upload, create, abort, isCreating } = useImportSubmit("video", isMocked, reset);
  const { leaveDialogOpen, requestLeave, confirmLeave, cancelLeave } =
    useUnsavedChangesGuard({
      isDirty: phase.kind === "uploading",
      fallbackBackHref: homeHref,
    });

  function cancel() {
    abort();
    reset();
  }

  async function selectVideo(file: File) {
    cancel();
    const invalid = validateImportFile(file, IMPORT_FILE_RULES.video);
    if (invalid) {
      setPhase({ kind: "idle", error: describeInvalidVideo(invalid) });
      return;
    }

    const src = URL.createObjectURL(file);
    objectUrlRef.current = src;
    const readId = readIdRef.current;
    setPhase({ kind: "reading" });
    try {
      const duration = await readVideoDuration(src);
      if (readId !== readIdRef.current) return;
      setPhase({
        kind: "preview",
        picked: { name: file.name, size: file.size, file, src, duration },
      });
    } catch {
      if (readId !== readIdRef.current) return;
      releaseVideo();
      setPhase({
        kind: "idle",
        error: {
          title: "ما قدرنا نفتح الفيديو",
          body: "متصفحك ما قدر يقرأ مدته. جرّب فيديو بصيغة mp4.",
        },
      });
    }
  }

  function showFailure(
    picked: PickedVideo,
    failure: ImportFailure,
    progress: number,
    url?: string,
  ) {
    if (failure.reason === "net") {
      setPhase({ kind: "interrupted", picked, progress, url });
    } else if (failure.reason === "bad" || failure.reason === "size") {
      releaseVideo();
      setPhase({ kind: "idle", error: describeInvalidVideo(failure) });
    } else if (failure.reason === "duration") {
      setPhase({ kind: "preview", picked, rejectedByServer: true });
    } else {
      setPhase({ kind: "failed", picked, url, message: failure.message });
    }
  }

  async function createFromUpload(picked: PickedVideo, url: string) {
    setPhase({ kind: "uploading", picked, progress: 100 });
    const failure = await create(picked.name, url, picked.duration);
    if (failure) showFailure(picked, failure, 100, url);
  }

  async function startExtract(picked: PickedVideo, url?: string) {
    if (!isVideoDurationAllowed(picked.duration)) return;
    if (url) {
      await createFromUpload(picked, url);
      return;
    }
    let progress = 0;
    setPhase({ kind: "uploading", picked, progress });
    const result = await upload(picked, (percent) => {
      progress = percent;
      setPhase({ kind: "uploading", picked, progress });
    });
    if (result.kind === "aborted") return;
    if (result.kind === "failed") showFailure(picked, result.failure, progress);
    else await createFromUpload(picked, result.url);
  }

  const durationOk =
    phase.kind === "preview" &&
    !phase.rejectedByServer &&
    isVideoDurationAllowed(phase.picked.duration);

  return (
    <ImportPage
      backLabel="رجوع للاستيراد"
      onBack={() =>
        requestLeave(() => {
          cancel();
          router.push(homeHref);
        })
      }
    >
      {phase.kind === "idle" && (
        <ImportCard title="صوّر رفوف متجرك" description="من 20 إلى 30 ثانية بتكفي.">
          {phase.error && (
            <AuthAlert variant="error" title={phase.error.title} body={phase.error.body} />
          )}
          <ol className="flex flex-col gap-4">
            {TIPS.map((tip, i) => (
              <li key={tip} className="flex items-center gap-3 text-start">
                <span aria-hidden="true" className="text-h3 text-text-link">
                  {i + 1}
                </span>
                <span className="text-body text-text-primary">{tip}</span>
              </li>
            ))}
          </ol>
          <UploadZone
            title="اختار الفيديو من جهازك"
            hint="مدة الفيديو من 20 إلى 30 ثانية"
            accept={IMPORT_FILE_RULES.video.accept}
            onSelect={(file) => void selectVideo(file)}
          />
        </ImportCard>
      )}

      {phase.kind === "reading" && (
        <ImportResultCard icon={<Spinner size="lg" />} title="جارٍ فتح الفيديو" />
      )}

      {phase.kind === "preview" && (
        <ImportCard title={durationOk ? "شوف الفيديو قبل ما تكمّل" : undefined}>
          {!durationOk && (
            <AuthAlert
              variant="error"
              title={`مدة الفيديو ${formatSeconds(phase.picked.duration)}`}
              body="المدة لازم تكون من 20 إلى 30 ثانية. قصّه أو صوّر واحد جديد."
            />
          )}
          <VideoPreview src={phase.picked.src} duration={phase.picked.duration} />
          {durationOk && (
            <FileChip
              name={phase.picked.name}
              note={`${formatSeconds(phase.picked.duration)}، المدة مناسبة`}
              actionLabel="إزالة الفيديو"
              onAction={cancel}
            />
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button variant="outline" onClick={cancel}>
              فيديو ثاني
            </Button>
            <Button disabled={!durationOk} onClick={() => void startExtract(phase.picked)}>
              استخراج المنتجات
            </Button>
          </div>
        </ImportCard>
      )}

      {phase.kind === "uploading" && (
        <ImportCard
          title="جارٍ رفع الفيديو"
          description="خلّي الصفحة مفتوحة لحد ما يخلص الرفع."
        >
          <FileChip
            name={phase.picked.name}
            progress={phase.progress}
            note={isCreating ? "انرفع، لحظة..." : `جارٍ الرفع، ${phase.progress}%`}
            actionLabel="إلغاء الرفع"
            actionDisabled={isCreating}
            onAction={cancel}
          />
        </ImportCard>
      )}

      {phase.kind === "interrupted" && (
        <UploadInterruptedCard
          fileName={phase.picked.name}
          progress={phase.progress}
          onCancel={cancel}
          onResume={() => void startExtract(phase.picked, phase.url)}
        />
      )}

      {phase.kind === "failed" && (
        <ImportResultCard
          icon={<AlertIcon className="size-[26px] text-status-outdated" />}
          title="ما قدرنا نرفع الفيديو"
          description={phase.message ?? "ما انضاف ولا انتشر شي. جرّب مرة ثانية."}
        >
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={() => void startExtract(phase.picked, phase.url)}>
              إعادة المحاولة
            </Button>
            <Button variant="outline" onClick={cancel}>
              فيديو ثاني
            </Button>
          </div>
        </ImportResultCard>
      )}

      <ConfirmDialog
        open={leaveDialogOpen}
        onClose={cancelLeave}
        onConfirm={confirmLeave}
        title="الفيديو لسا عم ينرفع"
        description="إذا طلعت هلأ بيتوقف الرفع."
        confirmLabel="وقّف الرفع واطلع"
        cancelLabel="خليني هون"
      />
    </ImportPage>
  );
}
