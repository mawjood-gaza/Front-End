"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { AlertIcon } from "@/components/icons/MawjoodIcons";
import {
  EXCEL_CARD_DESCRIPTION,
  EXCEL_CARD_TITLE,
  EXCEL_ZONE_HINT,
  ExcelErrorCard,
} from "@/components/merchant/import/ExcelErrorCard";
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
  takeHandedOffFile,
  useImportSubmit,
  type PickedFile,
} from "@/components/merchant/import/useImportSubmit";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { useUnsavedChangesGuard } from "@/lib/hooks/useUnsavedChangesGuard";
import {
  formatFileSize,
  IMPORT_FILE_RULES,
  validateImportFile,
  type ImportFailure,
} from "@/lib/merchant/importHelpers";
import type { ImportMockFlags } from "@/lib/merchant/importMock";

type Phase =
  | { kind: "idle" }
  | { kind: "uploading"; picked: PickedFile; progress: number }
  | { kind: "ready"; picked: PickedFile; url: string }
  | { kind: "interrupted"; picked: PickedFile; progress: number; url?: string }
  | { kind: "invalid"; picked: PickedFile; failure: ImportFailure }
  | { kind: "failed"; picked: PickedFile; url?: string; message?: string };

const IDLE: Phase = { kind: "idle" };

function getInitialPhase({ scenario, fail }: ImportMockFlags): Phase {
  const picked: PickedFile = { name: "منتجات-ديسمبر.xlsx", size: 18_400, file: null };
  if (fail === "bad") {
    return {
      kind: "invalid",
      picked: { ...picked, name: "قائمة-الأسعار.pdf" },
      failure: { reason: "bad" },
    };
  }
  if (fail === "many") {
    return {
      kind: "invalid",
      picked: { ...picked, name: "كل-المنتجات.xlsx" },
      failure: { reason: "many" },
    };
  }
  if (fail === "net") return { kind: "interrupted", picked, progress: 58 };
  if (scenario === "uploading") return { kind: "uploading", picked, progress: 58 };
  if (scenario === "ready") return { kind: "ready", picked, url: "mock://import" };
  return IDLE;
}

export function ExcelImportFlow({ flags }: { flags: ImportMockFlags }) {
  const { isMocked } = flags;
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>(() => getInitialPhase(flags));
  const reset = () => setPhase(IDLE);
  const { upload, create, abort, isCreating } = useImportSubmit("excel", isMocked, reset);
  const homeHref = importHref(isMocked);

  const { leaveDialogOpen, requestLeave, confirmLeave, cancelLeave } =
    useUnsavedChangesGuard({
      isDirty: phase.kind === "uploading",
      fallbackBackHref: homeHref,
    });

  function cancel() {
    abort();
    reset();
  }

  function showFailure(picked: PickedFile, failure: ImportFailure, progress: number, url?: string) {
    if (failure.reason === "net") {
      setPhase({ kind: "interrupted", picked, progress, url });
    } else if (["bad", "size", "many", "cols"].includes(failure.reason)) {
      setPhase({ kind: "invalid", picked, failure });
    } else {
      setPhase({ kind: "failed", picked, url, message: failure.message });
    }
  }

  async function startUpload(picked: PickedFile) {
    let progress = 0;
    setPhase({ kind: "uploading", picked, progress });
    const result = await upload(picked, (percent) => {
      progress = percent;
      setPhase({ kind: "uploading", picked, progress });
    });
    if (result.kind === "aborted") return;
    if (result.kind === "failed") showFailure(picked, result.failure, progress);
    else setPhase({ kind: "ready", picked, url: result.url });
  }

  async function startImport(picked: PickedFile, url: string) {
    const failure = await create(picked.name, url);
    if (failure) showFailure(picked, failure, 100, url);
  }

  function selectFile(file: File) {
    const picked: PickedFile = { name: file.name, size: file.size, file };
    const failure = validateImportFile(file, IMPORT_FILE_RULES.excel);
    if (failure) {
      abort();
      setPhase({ kind: "invalid", picked, failure });
      return;
    }
    void startUpload(picked);
  }

  const startHandedOffFile = useEffectEvent(() => {
    const file = takeHandedOffFile();
    if (file) selectFile(file);
  });

  // Deferred so Strict Mode's extra unmount does not abort the new upload.
  useEffect(() => {
    const timer = window.setTimeout(() => startHandedOffFile(), 0);
    return () => window.clearTimeout(timer);
  }, []);

  /** Skips the upload when the file is already stored. */
  function retry(picked: PickedFile, url?: string) {
    if (url) {
      setPhase({ kind: "ready", picked, url });
      void startImport(picked, url);
    } else {
      void startUpload(picked);
    }
  }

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
        <ImportCard title={EXCEL_CARD_TITLE} description={EXCEL_CARD_DESCRIPTION}>
          <UploadZone
            title="اسحب الملف لهون أو اختاره من جهازك"
            hint={EXCEL_ZONE_HINT}
            accept={IMPORT_FILE_RULES.excel.accept}
            onSelect={selectFile}
          />
          <dl className="flex flex-col gap-4 text-body">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-text-secondary">مطلوب</dt>
              <dd className="text-label text-text-primary">اسم المنتج والسعر</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-text-secondary">اختياري</dt>
              <dd className="text-label text-text-primary">الماركة والفئة والمواصفات</dd>
            </div>
          </dl>
        </ImportCard>
      )}

      {phase.kind === "uploading" && (
        <ImportCard title={EXCEL_CARD_TITLE} description={EXCEL_CARD_DESCRIPTION}>
          <FileChip
            name={phase.picked.name}
            progress={phase.progress}
            note={`جارٍ الرفع، ${phase.progress}%`}
            actionLabel="إلغاء الرفع"
            onAction={cancel}
          />
        </ImportCard>
      )}

      {phase.kind === "ready" && (
        <ImportCard title={EXCEL_CARD_TITLE} description={EXCEL_CARD_DESCRIPTION}>
          <FileChip
            name={phase.picked.name}
            note={formatFileSize(phase.picked.size)}
            actionLabel="إزالة الملف"
            actionDisabled={isCreating}
            onAction={cancel}
          />
          <Button
            className="self-end"
            loading={isCreating}
            onClick={() => void startImport(phase.picked, phase.url)}
          >
            مطابقة الأعمدة
          </Button>
        </ImportCard>
      )}

      {phase.kind === "interrupted" && (
        <UploadInterruptedCard
          fileName={phase.picked.name}
          progress={phase.progress}
          onCancel={cancel}
          onResume={() => retry(phase.picked, phase.url)}
        />
      )}

      {phase.kind === "invalid" && (
        <ExcelErrorCard
          failure={phase.failure}
          fileName={phase.picked.name}
          onRemove={cancel}
          onSelect={selectFile}
        />
      )}

      {phase.kind === "failed" && (
        <ImportResultCard
          icon={<AlertIcon className="size-[26px] text-status-outdated" />}
          title="ما قدرنا نقرأ الملف"
          description={
            phase.message ?? "ما انضاف ولا انتشر شي. جرّب نفس الملف مرة ثانية أو ارفع غيره."
          }
        >
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={() => retry(phase.picked, phase.url)}>إعادة المحاولة</Button>
            <Button variant="outline" onClick={cancel}>
              ملف ثاني
            </Button>
          </div>
        </ImportResultCard>
      )}

      <ConfirmDialog
        open={leaveDialogOpen}
        onClose={cancelLeave}
        onConfirm={confirmLeave}
        title="الملف لسا عم ينرفع"
        description="إذا طلعت هلأ بيتوقف الرفع."
        confirmLabel="وقّف الرفع واطلع"
        cancelLabel="خليني هون"
      />
    </ImportPage>
  );
}
