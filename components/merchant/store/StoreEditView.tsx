"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { DownIcon, UploadIcon } from "@/components/icons/MawjoodIcons";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api/client";
import { getSaveErrorMessage, matchFieldErrors } from "@/lib/api/errors";
import { useUnsavedChangesGuard } from "@/lib/hooks/useUnsavedChangesGuard";
import {
  parseStoreMockFlags,
  type StoreMockFailMode,
  type StoreProfileViewModel,
} from "@/lib/merchant/storeProfileMock";
import { useProductImageUpload } from "@/lib/merchant/useAddProduct";
import {
  MAX_STORE_DESCRIPTION_LENGTH,
  useStoreProfileData,
  useUpdateStoreRoutine,
} from "@/lib/merchant/useStoreProfile";

function StoreEditForm({
  initialProfile,
  backHref,
  isMocked,
  mockFail,
}: {
  initialProfile: StoreProfileViewModel;
  backHref: string;
  isMocked: boolean;
  mockFail: StoreMockFailMode | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [description, setDescription] = useState(initialProfile.description);
  const [imageUrl, setImageUrl] = useState<string | null>(
    initialProfile.imageUrl,
  );
  const [imgFailed, setImgFailed] = useState<string | null>(null);
  const [descError, setDescError] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);

  const [baseline] = useState({
    description: initialProfile.description,
    imageUrl: initialProfile.imageUrl ?? "",
  });

  const isDirty =
    description !== baseline.description ||
    (imageUrl ?? "") !== baseline.imageUrl;

  const guard = useUnsavedChangesGuard({
    isDirty,
    fallbackBackHref: backHref,
  });

  const upload = useProductImageUpload(isMocked, {
    purpose: "STORE_LOGO",
    mockFailUpload: mockFail === "upload",
    invalidTypeMessage: "هالنوع مش مدعوم. ارفع JPG أو PNG.",
    uploadFailedMessage: "تعذر رفع الصورة. افحص الإنترنت وجرّب مرة ثانية.",
  });

  const updateMutation = useUpdateStoreRoutine({
    isMocked,
    mockFailSave: mockFail === "save",
  });

  async function handleSave(e?: React.FormEvent) {
    e?.preventDefault();
    if (!isDirty || updateMutation.isPending || upload.uploading) return;

    const trimmedDesc = description.trim();
    if (trimmedDesc.length > MAX_STORE_DESCRIPTION_LENGTH) {
      setDescError("الوصف أطول من الحد المسموح");
      return;
    }

    setDescError("");
    setSaveError(null);

    // Send only the changed routine fields (image_url and/or description) and never
    // send exceptional_closures or working_hours so existing closures/hours are not overwritten.
    const payload: Record<string, unknown> = {};
    if (description !== baseline.description) {
      payload.description = trimmedDesc || null;
    }
    if ((imageUrl ?? "") !== baseline.imageUrl) {
      payload.image_url = imageUrl;
    }

    try {
      await updateMutation.mutateAsync(payload as never);
      guard.allowBypass();
      toast.success("انتشر التعديل على صفحة متجرك");
      router.push(backHref);
    } catch (err) {
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        const { fields, hasUnmatched } = matchFieldErrors(err, ["description"]);
        if (fields.description) {
          setDescError(fields.description);
          if (!hasUnmatched) return;
        }
      }
      setSaveError(getSaveErrorMessage(err, "تعديلك موجود. جرّب مرة ثانية."));
    }
  }

  const showImg = Boolean(imageUrl && imgFailed !== imageUrl);

  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-4">
      <div>
        <button
          type="button"
          onClick={() =>
            guard.requestLeave(() => {
              router.push(backHref);
            })
          }
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 text-button text-text-link hover:underline"
        >
          <DownIcon className="size-4 -rotate-90" />
          <span>رجوع لملف المتجر</span>
        </button>
      </div>

      {saveError && (
        <AuthAlert
          variant="error"
          title="ما انحفظ التعديل"
          body={saveError}
        />
      )}

      <form
        onSubmit={handleSave}
        noValidate
        className="flex flex-col gap-5 rounded-md border border-border-subtle bg-surface-default p-4 sm:p-6"
      >
        <div className="flex flex-col gap-1">
          <h1 className="text-h2 text-text-primary">الصورة والوصف</h1>
          <p className="text-body-sm text-text-secondary">
            هالتعديلات بتنتشر فوراً بدون مراجعة.
          </p>
        </div>

        {/* Store Photo Controls */}
        <div className="flex flex-col gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,.jpg,.jpeg,.png"
            className="sr-only"
            disabled={upload.uploading}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              const uploaded = await upload.uploadImage(file);
              if (uploaded) {
                setImageUrl(uploaded.url);
                setImgFailed(null);
              }
            }}
          />

          {upload.uploadError && (
            <AuthAlert variant="error" title={upload.uploadError} />
          )}

          {upload.uploading ? (
            <div className="flex flex-col gap-2.5 rounded-md border border-border-default bg-surface-field p-4">
              <div className="flex items-center justify-between gap-2 text-body-sm">
                <span className="truncate text-text-primary">
                  {upload.uploadingFileName || "جاري رفع الصورة"}
                </span>
                <span className="shrink-0 text-text-secondary">
                  جارٍ الرفع ({upload.progress}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
                <div
                  className="h-full rounded-full bg-action-primary transition-all duration-200"
                  style={{ width: `${upload.progress}%` }}
                />
              </div>
            </div>
          ) : showImg ? (
            <div className="flex flex-wrap items-center gap-4">
              <div className="h-24 w-36 overflow-hidden rounded-md border border-border-default bg-surface-product-image">
                <Image
                  src={imageUrl!}
                  alt={initialProfile.name}
                  width={144}
                  height={96}
                  unoptimized
                  onError={() => setImgFailed(imageUrl)}
                  className="size-full object-cover"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                >
                  تغيير الصورة
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setImageUrl(null);
                    upload.clearError();
                  }}
                  className="inline-flex h-11 cursor-pointer items-center justify-center rounded-md px-3 text-button text-text-link transition-colors hover:bg-surface-elevated"
                >
                  حذف
                </button>
              </div>
            </div>
          ) : (
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
              }}
              onDrop={async (e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (!file) return;
                const uploaded = await upload.uploadImage(file);
                if (uploaded) {
                  setImageUrl(uploaded.url);
                  setImgFailed(null);
                }
              }}
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border-default bg-surface-field/40 px-4 py-7 text-center transition-colors hover:border-border-strong hover:bg-surface-elevated/30"
            >
              <span className="flex size-11 items-center justify-center rounded-md bg-surface-elevated text-text-primary">
                <UploadIcon className="size-5" />
              </span>
              <p className="text-label text-text-primary">
                اسحب الصورة أو اختارها
              </p>
              <p className="text-body-sm text-text-secondary">
                صورة JPG أو PNG
              </p>
            </div>
          )}
        </div>

        {/* Store Description */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="store-description"
              className="text-start text-label text-text-primary"
            >
              وصف المتجر
            </label>
            <span
              className={`text-caption ${
                description.trim().length > MAX_STORE_DESCRIPTION_LENGTH
                  ? "text-status-unavailable"
                  : "text-text-secondary"
              }`}
            >
              {description.trim().length} / {MAX_STORE_DESCRIPTION_LENGTH}
            </span>
          </div>

          <textarea
            id="store-description"
            rows={4}
            value={description}
            placeholder="شو بتبيع؟"
            aria-invalid={Boolean(descError) || undefined}
            onChange={(e) => {
              const nextVal = e.target.value;
              setDescription(nextVal);
              setSaveError(null);
              if (nextVal.trim().length > MAX_STORE_DESCRIPTION_LENGTH) {
                setDescError("الوصف أطول من الحد المسموح");
              } else if (descError) {
                setDescError("");
              }
            }}
            className={`w-full rounded-md bg-surface-field p-3.5 text-start text-input text-text-field placeholder:text-text-field-placeholder focus:outline-none ${
              descError
                ? "border-2 border-status-unavailable"
                : "border border-border-default focus:border-2 focus:border-border-focused"
            }`}
          />

          {descError && (
            <p className="text-start text-body-sm text-status-unavailable">
              {descError}
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col gap-3 border-t border-border-subtle pt-4 sm:flex-row-reverse sm:items-center sm:justify-start">
          <Button
            type="submit"
            variant="primary"
            disabled={
              !isDirty ||
              updateMutation.isPending ||
              upload.uploading ||
              description.trim().length > MAX_STORE_DESCRIPTION_LENGTH
            }
            className="w-full gap-2 sm:w-auto sm:min-w-36"
          >
            {updateMutation.isPending ? (
              <>
                <Spinner size="sm" />
                <span>جارٍ الحفظ</span>
              </>
            ) : saveError ? (
              "إعادة المحاولة"
            ) : (
              "حفظ ونشر"
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={updateMutation.isPending}
            onClick={() =>
              guard.requestLeave(() => {
                router.push(backHref);
              })
            }
            className="w-full sm:w-auto"
          >
            إلغاء
          </Button>
        </div>
      </form>

      <Dialog
        open={guard.leaveDialogOpen}
        onClose={guard.cancelLeave}
        title="بدك تطلع بدون حفظ؟"
        description="تعديلاتك رح تضيع."
        maxWidthClassName="md:max-w-[480px]"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={guard.confirmLeave}
              className="w-full md:flex-1"
            >
              خروج بدون حفظ
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={guard.cancelLeave}
              className="w-full md:flex-1"
            >
              كمّل التعديل
            </Button>
          </>
        }
      />
    </div>
  );
}

export function StoreEditView() {
  const searchParams = useSearchParams();
  const mockFlags = parseStoreMockFlags(searchParams);

  const backHref = useMemoBackHref(mockFlags.isMocked, mockFlags.noImg);
  const { profile, isLoading, isError } = useStoreProfileData({
    isMocked: mockFlags.isMocked,
    noImg: mockFlags.noImg,
  });

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-[760px] flex-col gap-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-96 w-full rounded-md" />
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="mx-auto flex w-full max-w-[760px] flex-col gap-4">
        <div className="rounded-md border border-border-subtle bg-surface-default py-12">
          <ErrorState
            title="ما تحمّلت بيانات المتجر"
            description="افحص الإنترنت وجرّب مرة ثانية."
            actionLabel="إعادة المحاولة"
            onRetry={() => window.location.reload()}
          />
        </div>
      </div>
    );
  }

  return (
    <StoreEditForm
      key={`${profile.id}-${mockFlags.noImg ? "noimg" : "img"}`}
      initialProfile={profile}
      backHref={backHref}
      isMocked={mockFlags.isMocked}
      mockFail={mockFlags.mockFail}
    />
  );
}

function useMemoBackHref(isMocked: boolean, noImg: boolean): string {
  if (!isMocked) return "/merchant/store";
  return noImg ? "/merchant/store?mock=noimg" : "/merchant/store?mock=1";
}
