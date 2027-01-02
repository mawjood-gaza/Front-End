"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { DownIcon, PinIcon } from "@/components/icons/MawjoodIcons";
import { MajorChangeDiffRowCard } from "@/components/merchant/store/MajorChangeDiffRow";
import { StoreChangesStatusView } from "@/components/merchant/store/StoreChangesStatusView";
import {
  GAZA_CENTER,
  type AreaDto,
} from "@/components/store-application/types";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { ErrorState } from "@/components/ui/ErrorState";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/Spinner";
import { TextField } from "@/components/ui/TextField";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api/client";
import { getApiErrorMessage, matchFieldErrors } from "@/lib/api/errors";
import {
  formatLocalPhoneDisplay,
  normalizePalestinianMobile,
} from "@/lib/format/phone";
import { useUnsavedChangesGuard } from "@/lib/hooks/useUnsavedChangesGuard";
import {
  resolveAreaName,
  type MajorChangeDiffRow,
} from "@/lib/merchant/storeChangesHelpers";
import {
  parseStoreMockFlags,
  type StoreMockScenario,
  type StoreProfileViewModel,
} from "@/lib/merchant/storeProfileMock";
import {
  useStoreProfileData,
  useSubmitMajorChanges,
} from "@/lib/merchant/useStoreProfile";

const StoreLocationMap = dynamic(
  () =>
    import("@/components/store-application/StoreLocationMap").then(
      (mod) => mod.StoreLocationMap,
    ),
  {
    ssr: false,
    loading: () => (
      <Skeleton className="h-[280px] w-full rounded-md md:h-[330px]" />
    ),
  },
);

function coordsDiffer(
  aLat: number | null,
  aLng: number | null,
  bLat: number,
  bLng: number,
): boolean {
  if (aLat === null || aLng === null) return true;
  return (
    Math.abs(aLat - bLat) > 0.00005 || Math.abs(aLng - bLng) > 0.00005
  );
}

function StoreChangesFormContent({
  profile,
  areas,
  backHref,
  statusHref,
  isMocked,
  mockFailSubmit,
  mockScenario,
  prefillRejected,
}: {
  profile: StoreProfileViewModel;
  areas: AreaDto[];
  backHref: string;
  statusHref: string;
  isMocked: boolean;
  mockFailSubmit: boolean;
  mockScenario: StoreMockScenario | null;
  prefillRejected: boolean;
}) {
  const router = useRouter();
  const toast = useToast();

  const rejectedPending =
    prefillRejected && profile.pendingMajorChanges?.status === "rejected"
      ? profile.pendingMajorChanges
      : null;

  const initialName = rejectedPending?.name ?? profile.name;
  const initialWhatsapp = formatLocalPhoneDisplay(
    rejectedPending?.whatsapp !== undefined
      ? rejectedPending.whatsapp ?? ""
      : profile.whatsapp ?? "",
  );
  const initialPhone = formatLocalPhoneDisplay(
    rejectedPending?.phone ?? profile.phone,
  );
  const initialAreaId = rejectedPending?.areaId ?? profile.areaId;
  const initialLat =
    rejectedPending?.latitude ?? profile.latitude ?? GAZA_CENTER.lat;
  const initialLng =
    rejectedPending?.longitude ?? profile.longitude ?? GAZA_CENTER.lng;

  const [step, setStep] = useState<"form" | "review">("form");
  const [name, setName] = useState<string>(initialName);
  const [whatsapp, setWhatsapp] = useState<string>(initialWhatsapp);
  const [phone, setPhone] = useState<string>(initialPhone);
  const [areaId, setAreaId] = useState<string>(initialAreaId);
  const [latitude, setLatitude] = useState<number>(initialLat);
  const [longitude, setLongitude] = useState<number>(initialLng);
  const [flyTarget, setFlyTarget] = useState<{
    lat: number;
    lng: number;
    zoom: number;
    nonce: number;
  } | null>(null);
  const [locating, setLocating] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitFailedMsg, setSubmitFailedMsg] = useState<string>("");

  const normalizedWhatsapp = useMemo(() => {
    const trimmed = whatsapp.trim();
    if (!trimmed) return null;
    return normalizePalestinianMobile(trimmed);
  }, [whatsapp]);

  const normalizedPhone = useMemo(
    () => normalizePalestinianMobile(phone.trim()),
    [phone],
  );

  const nameChanged = name.trim() !== profile.name;
  const whatsappChanged =
    whatsapp.trim() !== formatLocalPhoneDisplay(profile.whatsapp ?? "");
  const phoneChanged =
    phone.trim() !== formatLocalPhoneDisplay(profile.phone);
  const areaChanged = areaId !== profile.areaId;
  const locationChanged = coordsDiffer(
    profile.latitude,
    profile.longitude,
    latitude,
    longitude,
  );

  const isDirty =
    nameChanged ||
    whatsappChanged ||
    phoneChanged ||
    areaChanged ||
    locationChanged;

  const guard = useUnsavedChangesGuard({
    isDirty,
    fallbackBackHref: backHref,
  });

  const submitMutation = useSubmitMajorChanges({
    isMocked,
    mockFailSubmit,
    mockScenario,
  });

  const diffRows: MajorChangeDiffRow[] = useMemo(() => {
    const rows: MajorChangeDiffRow[] = [];
    if (nameChanged) {
      rows.push({
        key: "name",
        label: "اسم المتجر",
        oldValue: profile.name,
        newValue: name.trim(),
      });
    }
    if (whatsappChanged) {
      rows.push({
        key: "whatsapp",
        label: "واتساب المتجر",
        oldValue: profile.whatsapp
          ? formatLocalPhoneDisplay(profile.whatsapp)
          : "غير محدد",
        newValue: normalizedWhatsapp
          ? formatLocalPhoneDisplay(normalizedWhatsapp)
          : whatsapp.trim() || "غير محدد",
        isLtr: true,
      });
    }
    if (phoneChanged) {
      rows.push({
        key: "phone",
        label: "رقم التواصل مع الإدارة",
        oldValue: formatLocalPhoneDisplay(profile.phone) || "غير محدد",
        newValue: normalizedPhone
          ? formatLocalPhoneDisplay(normalizedPhone)
          : phone.trim(),
        isLtr: true,
      });
    }
    if (areaChanged) {
      rows.push({
        key: "area",
        label: "المنطقة",
        oldValue: profile.areaName || resolveAreaName(areas, profile.areaId),
        newValue: resolveAreaName(areas, areaId),
      });
    }
    if (locationChanged) {
      rows.push({
        key: "location",
        label: "موقع المتجر",
        oldValue:
          profile.latitude !== null && profile.longitude !== null
            ? `${profile.latitude.toFixed(4)}, ${profile.longitude.toFixed(4)}`
            : "غير محدد",
        newValue: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
        isLtr: true,
        oldCoords:
          profile.latitude !== null && profile.longitude !== null
            ? { lat: profile.latitude, lng: profile.longitude }
            : undefined,
        newCoords: { lat: latitude, lng: longitude },
      });
    }
    return rows;
  }, [
    areaChanged,
    areaId,
    areas,
    latitude,
    locationChanged,
    longitude,
    name,
    nameChanged,
    normalizedPhone,
    normalizedWhatsapp,
    phone,
    phoneChanged,
    profile,
    whatsapp,
    whatsappChanged,
  ]);

  function handleValidateAndReview(e: React.FormEvent) {
    e.preventDefault();
    if (!isDirty) return;

    const errors: Record<string, string> = {};
    if (nameChanged && !name.trim()) {
      errors.name = "اكتب اسم المتجر";
    }
    if (phoneChanged && !normalizedPhone) {
      errors.phone = "اكتب رقم صحيح";
    }
    if (whatsappChanged && whatsapp.trim() && !normalizedWhatsapp) {
      errors.whatsapp = "اكتب رقم صحيح";
    }
    if (areaChanged && !areaId) {
      errors.area_id = "اختار المنطقة";
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitFailedMsg("");
    setStep("review");
  }

  function handleUseCurrentLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("ما قدرنا نوصل لموقعك. حدّده على الخريطة.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setLatitude(lat);
        setLongitude(lng);
        setFlyTarget({ lat, lng, zoom: 16, nonce: Date.now() });
      },
      () => {
        setLocating(false);
        toast.error("ما قدرنا نوصل لموقعك. حدّده على الخريطة.");
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  async function handleSubmit() {
    if (submitMutation.isPending) return;
    setSubmitFailedMsg("");

    // Send ONLY the changed fields in SubmitMajorChangesDto
    const payload: Record<string, unknown> = {};
    if (nameChanged) {
      payload.name = name.trim();
    }
    if (phoneChanged && normalizedPhone) {
      payload.phone = normalizedPhone;
    }
    if (whatsappChanged) {
      payload.whatsapp = normalizedWhatsapp;
    }
    if (areaChanged) {
      payload.area_id = areaId;
    }
    if (locationChanged) {
      payload.latitude = Number(latitude.toFixed(6));
      payload.longitude = Number(longitude.toFixed(6));
    }

    try {
      await submitMutation.mutateAsync(payload as never);
      guard.allowBypass();
      toast.success("وصل طلب التعديل للإدارة.");
      router.push(statusHref);
    } catch (err) {
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        const { fields, hasUnmatched } = matchFieldErrors(err, [
          "name",
          "whatsapp",
          "phone",
          "area_id",
        ]);
        if (Object.keys(fields).length > 0) {
          setFieldErrors(fields);
          setStep("form");
          // The general alert is on the review step, which just closed.
          if (hasUnmatched) toast.error(getApiErrorMessage("VALIDATION_ERROR"));
          return;
        }
      }
      const msg =
        err instanceof ApiError
          ? getApiErrorMessage(err.code, err.message)
          : "ما قدرنا نبعت الطلب. جرّب مرة ثانية.";
      setSubmitFailedMsg(msg);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-4">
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

      {step === "form" ? (
        <form
          onSubmit={handleValidateAndReview}
          noValidate
          className="flex flex-col gap-5 rounded-md border border-border-subtle bg-surface-default p-4 sm:p-6"
        >
          <div className="flex flex-col gap-1">
            <h1 className="text-h2 text-text-primary">شو بدك تعدّل؟</h1>
            <p className="text-body-sm text-text-secondary">
              القيم الحالية بتضل ظاهرة للناس لحد ما الإدارة توافق.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <TextField
                label="اسم المتجر"
                value={name}
                error={fieldErrors.name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) {
                    setFieldErrors((prev) => ({ ...prev, name: "" }));
                  }
                }}
              />
              {nameChanged && (
                <span className="text-caption text-text-link">
                  غيّرت اسم المتجر
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <TextField
                label="واتساب المتجر"
                type="tel"
                dir="ltr"
                value={whatsapp}
                placeholder="059 000 0000"
                error={fieldErrors.whatsapp}
                onChange={(e) => {
                  setWhatsapp(e.target.value);
                  if (fieldErrors.whatsapp) {
                    setFieldErrors((prev) => ({ ...prev, whatsapp: "" }));
                  }
                }}
              />
              {whatsappChanged && (
                <span className="text-caption text-text-link">
                  غيّرت واتساب المتجر
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <TextField
                label="رقم التواصل مع الإدارة"
                type="tel"
                dir="ltr"
                value={phone}
                placeholder="059 000 0000"
                error={fieldErrors.phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (fieldErrors.phone) {
                    setFieldErrors((prev) => ({ ...prev, phone: "" }));
                  }
                }}
              />
              {phoneChanged && (
                <span className="text-caption text-text-link">
                  غيّرت رقم المتجر
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <Select
                label="المنطقة"
                placeholder="اختار المنطقة"
                value={areaId}
                error={fieldErrors.area_id}
                options={areas.map((a) => ({
                  value: a.id,
                  label: a.name_ar,
                }))}
                onChange={(e) => {
                  const nextAreaId = e.target.value;
                  setAreaId(nextAreaId);
                  if (fieldErrors.area_id) {
                    setFieldErrors((prev) => ({ ...prev, area_id: "" }));
                  }
                  const selectedArea = areas.find((a) => a.id === nextAreaId);
                  if (
                    selectedArea?.latitude !== undefined &&
                    selectedArea?.longitude !== undefined
                  ) {
                    setFlyTarget({
                      lat: selectedArea.latitude,
                      lng: selectedArea.longitude,
                      zoom: 14,
                      nonce: Date.now(),
                    });
                  }
                }}
              />
              {areaChanged && (
                <span className="text-caption text-text-link">
                  غيّرت المنطقة
                </span>
              )}
            </div>
          </div>

          {/* Location Section (chLoc) */}
          <div className="flex flex-col gap-3 border-t border-border-subtle pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-col gap-0.5">
                <h2 className="text-h3 text-text-primary">موقع المتجر الجديد</h2>
                <p className="text-body-sm text-text-secondary">
                  بعد الموافقة بتوصلك فرص المنطقة الجديدة.
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={locating}
                onClick={handleUseCurrentLocation}
                iconStart={<PinIcon className="size-4" />}
              >
                استخدم موقعي الحالي
              </Button>
            </div>

            <StoreLocationMap
              latitude={latitude}
              longitude={longitude}
              hasPin
              storeName={name.trim() || profile.name}
              flyTarget={flyTarget}
              onSelectCoordinates={(lat, lng) => {
                setLatitude(lat);
                setLongitude(lng);
              }}
            />

            <p className="text-caption text-text-secondary">
              {locationChanged
                ? "غيّرت الموقع — حرّك الدبوس إذا المكان مش دقيق"
                : "حرّك الدبوس أو اضغط على الخريطة لتعديل موقع المتجر"}
            </p>
          </div>

          <div className="flex flex-col gap-3 border-t border-border-subtle pt-4 sm:flex-row-reverse sm:items-center sm:justify-start">
            <Button
              type="submit"
              variant="primary"
              disabled={!isDirty}
              className="w-full sm:w-auto sm:min-w-40"
            >
              مراجعة التعديل
            </Button>
            <Button
              type="button"
              variant="outline"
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
      ) : (
        <section className="flex flex-col gap-5 rounded-md border border-border-subtle bg-surface-default p-4 sm:p-6">
          <h1 className="text-h2 text-text-primary">راجع التعديل</h1>

          {submitFailedMsg && (
            <AuthAlert
              variant="error"
              title="ما انبعت طلب التعديل"
              body={submitFailedMsg}
            />
          )}

          <div className="flex flex-col gap-3">
            {diffRows.map((row) => (
              <MajorChangeDiffRowCard
                key={row.key}
                row={row}
                oldCaption="الحالي، ظاهر للناس"
                newCaption="الجديد، بعد الموافقة"
                storeName={name.trim() || profile.name}
              />
            ))}
          </div>

          <div className="flex flex-col gap-3 border-t border-border-subtle pt-4 sm:flex-row-reverse sm:items-center sm:justify-start">
            <Button
              type="button"
              variant="primary"
              disabled={submitMutation.isPending}
              onClick={() => void handleSubmit()}
              className="w-full gap-2 sm:w-auto sm:min-w-40"
            >
              {submitMutation.isPending ? (
                <>
                  <Spinner size="sm" />
                  <span>جارٍ الإرسال</span>
                </>
              ) : submitFailedMsg ? (
                "إعادة المحاولة"
              ) : (
                "إرسال للإدارة"
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              disabled={submitMutation.isPending}
              onClick={() => {
                setSubmitFailedMsg("");
                setStep("form");
              }}
              className="w-full sm:w-auto"
            >
              تعديل
            </Button>
          </div>
        </section>
      )}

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

export function StoreChangesFormView() {
  const searchParams = useSearchParams();
  const mockFlags = parseStoreMockFlags(searchParams);
  const prefillRejected = searchParams.get("prefill") === "rejected";

  const { profile, areas, isLoading, isError } = useStoreProfileData({
    isMocked: mockFlags.isMocked,
    scenario: mockFlags.scenario,
  });

  const cleanParams = new URLSearchParams(
    mockFlags.querySuffix.startsWith("?")
      ? mockFlags.querySuffix.slice(1)
      : "",
  );
  cleanParams.delete("mockFail");
  const cleanQs = cleanParams.toString() ? `?${cleanParams.toString()}` : "";

  const backHref = `/merchant/store${cleanQs}`;
  const statusHref = `/merchant/store/changes${cleanQs}`;

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-[880px] flex-col gap-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-96 w-full rounded-md" />
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="mx-auto flex w-full max-w-[880px] flex-col gap-4">
        <div>
          <Link
            href={backHref}
            className="inline-flex h-10 items-center gap-1.5 text-button text-text-link hover:underline"
          >
            <DownIcon className="size-4 -rotate-90" />
            <span>رجوع لملف المتجر</span>
          </Link>
        </div>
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

  // One pending major change request at a time
  if (profile.pendingMajorChanges?.status === "pending") {
    return <StoreChangesStatusView />;
  }

  return (
    <StoreChangesFormContent
      key={`${profile.id}-${prefillRejected ? "rej" : "cur"}`}
      profile={profile}
      areas={areas}
      backHref={backHref}
      statusHref={statusHref}
      isMocked={mockFlags.isMocked}
      mockFailSubmit={mockFlags.mockFail === "submit"}
      mockScenario={mockFlags.scenario}
      prefillRejected={prefillRejected}
    />
  );
}
