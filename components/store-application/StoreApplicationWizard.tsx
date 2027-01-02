"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import {
  AlertIcon,
  CheckCircleIcon,
  DownIcon,
  FileIcon,
  InfoIcon,
  TrashIcon,
  UploadIcon,
} from "@/components/icons/MawjoodIcons";
import { HoursDialog } from "@/components/store-application/HoursDialog";
import { StoreReviewSummary } from "@/components/store-application/StoreReviewSummary";
import { StoreStepper } from "@/components/store-application/StoreStepper";
import { StoreTopBar } from "@/components/store-application/StoreTopBar";
import {
  ALLOWED_STORE_IMAGE_MIME,
  createEmptyDraft,
  formatWorkingHoursSummary,
  fromBackendWorkingHours,
  GAZA_CENTER,
  hasUnsavedDraftData,
  MAX_STORE_IMAGE_BYTES,
  normalizePalestinianMobile,
  resolveCategoryPair,
  safeText,
  STORE_DRAFT_STORAGE_KEY,
  toBackendWorkingHours,
  type AreaDto,
  type CategoryDto,
  type SignedUploadDto,
  type StoreDraft,
  type StoreDto,
  type WizardStep,
  type WorkingHoursMap,
} from "@/components/store-application/types";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { TextField } from "@/components/ui/TextField";
import { useToast } from "@/components/ui/Toast";
import { ApiError, apiGet, apiPatch, apiPost } from "@/lib/api/client";
import { getApiErrorMessage, matchFieldErrors } from "@/lib/api/errors";
import { formatLocalPhoneDisplay } from "@/lib/format/phone";
import type { components } from "@/lib/api/schema";
import { useMe } from "@/lib/hooks/useMe";
import { useStoreAccess } from "@/lib/merchant/useStoreAccess";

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

function containsArabic(text?: string): boolean {
  return Boolean(text && /[\u0600-\u06FF]/.test(text));
}

function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `mw-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function uploadFileWithProgress(
  signed: SignedUploadDto,
  file: File,
  onProgress: (percent: number) => void,
): Promise<string> {
  if (signed.provider === "mock") {
    onProgress(100);
    return Promise.resolve(signed.upload_url);
  }

  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", signed.api_key);
    formData.append("timestamp", String(signed.timestamp));
    formData.append("signature", signed.signature);
    formData.append("folder", signed.folder);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", signed.upload_url, true);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const parsed = JSON.parse(xhr.responseText) as {
            secure_url?: string;
            url?: string;
          };
          const resultUrl = parsed.secure_url ?? parsed.url;
          if (resultUrl) {
            onProgress(100);
            resolve(resultUrl);
            return;
          }
        } catch {
          // Fall through to error
        }
      }
      reject(new Error("UPLOAD_FAILED"));
    };

    xhr.onerror = () => reject(new Error("UPLOAD_FAILED"));
    xhr.send(formData);
  });
}

function readStoredDraft(): StoreDraft {
  if (typeof window === "undefined") {
    return createEmptyDraft();
  }
  try {
    const raw = localStorage.getItem(STORE_DRAFT_STORAGE_KEY);
    if (!raw) return createEmptyDraft();
    const parsed = JSON.parse(raw) as Partial<StoreDraft>;
    const base = createEmptyDraft();
    const validStep =
      parsed.step === 1 ||
      parsed.step === 2 ||
      parsed.step === 3 ||
      parsed.step === 4
        ? parsed.step
        : 1;
    return {
      ...base,
      ...parsed,
      step: validStep,
      hours: {
        ...base.hours,
        ...(parsed.hours ?? {}),
      },
    };
  } catch {
    return createEmptyDraft();
  }
}

function buildDraftFromStore(
  store: StoreDto,
  categories: CategoryDto[],
): StoreDraft {
  const { mainCategory, subCategory } = resolveCategoryPair(
    categories,
    store.primary_category_id,
  );
  const imageUrl = safeText(store.image_url);
  const imageFileName = imageUrl
    ? imageUrl.split("/").pop()?.split("?")[0] || "صورة-المتجر.jpg"
    : "";

  return {
    step: 1,
    name: store.name ?? "",
    mainCategoryId: mainCategory?.id ?? "",
    subCategoryId: subCategory?.id ?? store.primary_category_id ?? "",
    areaId: store.area_id ?? "",
    address: "",
    hasPin: Boolean(store.has_coordinates),
    latitude:
      typeof store.latitude === "number" ? store.latitude : GAZA_CENTER.lat,
    longitude:
      typeof store.longitude === "number" ? store.longitude : GAZA_CENTER.lng,
    whatsapp: formatLocalPhoneDisplay(safeText(store.whatsapp)),
    phone: formatLocalPhoneDisplay(store.phone ?? ""),
    description: safeText(store.description),
    hoursSet: true,
    hours: fromBackendWorkingHours(store.working_hours),
    imageUrl,
    imageName: imageFileName,
  };
}

const MOCK_AREAS: AreaDto[] = [
  {
    id: "df879947-3501-4011-a225-a74e1a4625db",
    name_ar: "الرمال",
    enabled: true,
    latitude: 31.5017,
    longitude: 34.4668,
  } as AreaDto,
  {
    id: "mock-area-tal",
    name_ar: "تل الهوا",
    enabled: true,
    latitude: 31.4955,
    longitude: 34.4471,
  } as AreaDto,
];

const MOCK_CATEGORIES: CategoryDto[] = [
  {
    id: "mock-cat-electronics",
    parent_id: null,
    slug: "electronics",
    name_ar: "إلكترونيات",
    name_en: "Electronics",
    attributes_schema: [],
    supports_expiry: false,
    is_active: true,
    created_at: "",
    updated_at: "",
    children: [
      {
        id: "mock-cat-chargers",
        parent_id: "mock-cat-electronics" as unknown as Record<string, never>,
        slug: "chargers-cables",
        name_ar: "شواحن وكوابل",
        name_en: "Chargers & Cables",
        attributes_schema: [],
        supports_expiry: false,
        is_active: true,
        created_at: "",
        updated_at: "",
      },
    ],
  },
];

const emptySubscribe = () => () => {};

export function StoreApplicationWizard({
  mode = "create",
}: {
  mode?: "create" | "fix";
}) {
  const isFixMode = mode === "fix";
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  const {
    state: accessState,
    store: existingStore,
    isLoading: accessLoading,
    isError: accessError,
    isConfirmedNoStore,
    isMocked,
  } = useStoreAccess();
  const { data: me, isLoading: meLoading } = useMe(!isMocked);

  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const [draft, setDraft] = useState<StoreDraft>(() =>
    isFixMode ? createEmptyDraft() : readStoredDraft(),
  );
  const [fixPrefilled, setFixPrefilled] = useState(false);

  const [outcome, setOutcome] = useState<"wizard" | "submitted" | "duplicate">(
    "wizard",
  );

  // Step 1 errors
  const [nameError, setNameError] = useState("");
  const [step1Alert, setStep1Alert] = useState<{
    title: string;
    body?: string;
  } | null>(null);

  // Step 2 errors & map fly state
  const [descriptionError, setDescriptionError] = useState("");
  const [step2Alert, setStep2Alert] = useState<{
    title: string;
    body?: string;
  } | null>(null);
  const [locating, setLocating] = useState(false);
  const [flyTarget, setFlyTarget] = useState<{
    lat: number;
    lng: number;
    zoom: number;
    nonce: number;
  } | null>(null);

  // Step 3 errors, hours dialog & upload state
  const [phoneError, setPhoneError] = useState("");
  const [whatsappError, setWhatsappError] = useState("");
  const [hoursError, setHoursError] = useState("");
  const [hoursDialogOpen, setHoursDialogOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingFileName, setUploadingFileName] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Step 4 submit state
  const [submitting, setSubmitting] = useState(false);
  const [submitNetworkFailed, setSubmitNetworkFailed] = useState(false);
  const [submitAlert, setSubmitAlert] = useState<{
    title: string;
    body?: string;
  } | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const whatsappRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Access guards
  useEffect(() => {
    if (isMocked) return;
    if (!me) return;
    if (me.platform_role === "ADMIN") {
      router.replace("/admin");
      return;
    }
    if (me.platform_role === "MERCHANT" && !me.email_verified) {
      router.replace("/verify-email");
    }
  }, [me, isMocked, router]);

  // Route guard based on store access state
  useEffect(() => {
    if (accessLoading || accessError || isMocked) return;
    if (accessState === "approved") {
      router.replace("/merchant");
      return;
    }
    if (!isFixMode && !isConfirmedNoStore && existingStore) {
      router.replace("/merchant/store-application/status");
      return;
    }
    if (isFixMode) {
      if (isConfirmedNoStore) {
        router.replace("/merchant/store-application");
      } else if (existingStore && accessState !== "needs_changes") {
        router.replace("/merchant/store-application/status");
      }
    }
  }, [
    accessError,
    accessLoading,
    accessState,
    existingStore,
    isConfirmedNoStore,
    isFixMode,
    isMocked,
    router,
  ]);

  // Public categories & areas queries (disabled in mock mode)
  const categoriesQuery = useQuery<CategoryDto[]>({
    queryKey: ["public", "categories", "tree"],
    enabled: !isMocked,
    staleTime: 10 * 60 * 1000,
    queryFn: () =>
      apiGet<CategoryDto[]>("/categories", { query: { tree: true } }),
  });

  const areasQuery = useQuery<AreaDto[]>({
    queryKey: ["public", "areas"],
    enabled: !isMocked,
    staleTime: 10 * 60 * 1000,
    queryFn: () => apiGet<AreaDto[]>("/areas"),
  });

  const effectiveCategories = useMemo(
    () => (isMocked ? MOCK_CATEGORIES : categoriesQuery.data ?? []),
    [categoriesQuery.data, isMocked],
  );
  const effectiveAreas = useMemo(
    () => (isMocked ? MOCK_AREAS : areasQuery.data ?? []),
    [areasQuery.data, isMocked],
  );

  // Prefill edit mode once store & categories are ready
  useEffect(() => {
    if (!isFixMode || fixPrefilled || !existingStore) {
      return;
    }
    if (!isMocked && !categoriesQuery.data) {
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time async prefill from fetched store record
    setDraft(buildDraftFromStore(existingStore, effectiveCategories));
    setFixPrefilled(true);
  }, [
    isFixMode,
    fixPrefilled,
    existingStore,
    isMocked,
    categoriesQuery.data,
    effectiveCategories,
  ]);

  // Persist draft to localStorage while active in create wizard
  useEffect(() => {
    if (!hydrated || isFixMode || outcome !== "wizard") return;
    try {
      localStorage.setItem(STORE_DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore quota / private mode errors
    }
  }, [draft, hydrated, isFixMode, outcome]);

  const mainCategories = useMemo(() => {
    return effectiveCategories.filter(
      (cat) => cat.is_active !== false && !cat.parent_id,
    );
  }, [effectiveCategories]);

  const selectedMainCategory = useMemo(
    () => mainCategories.find((cat) => cat.id === draft.mainCategoryId),
    [mainCategories, draft.mainCategoryId],
  );

  const subCategories = useMemo(() => {
    const children = selectedMainCategory?.children ?? [];
    return children.filter((cat) => cat.is_active !== false);
  }, [selectedMainCategory]);

  const selectedSubCategory = useMemo(
    () => subCategories.find((cat) => cat.id === draft.subCategoryId),
    [subCategories, draft.subCategoryId],
  );

  const areas = useMemo(
    () => effectiveAreas.filter((area) => area.enabled !== false),
    [effectiveAreas],
  );

  const selectedArea = useMemo(
    () => areas.find((area) => area.id === draft.areaId),
    [areas, draft.areaId],
  );

  function goToStep(nextStep: WizardStep) {
    setDraft((prev) => ({ ...prev, step: nextStep }));
  }

  function handleStep1Next() {
    const trimmedName = draft.name.trim();
    if (!trimmedName) {
      setNameError("اكتب اسم المتجر");
      setStep1Alert(null);
      nameRef.current?.focus();
      return;
    }

    if (!draft.mainCategoryId || !draft.subCategoryId) {
      setStep1Alert({
        title: "اختار فئة رئيسية وفئة فرعية",
        body: "الطلبات بتوصلك حسب الفئة، عشان هيك الحقلين مطلوبين.",
      });
      return;
    }

    setNameError("");
    setStep1Alert(null);
    goToStep(2);
  }

  function handleAreaChange(nextAreaId: string) {
    setDraft((prev) => ({ ...prev, areaId: nextAreaId }));
    setStep2Alert(null);
    const chosen = areas.find((a) => a.id === nextAreaId);
    if (
      chosen &&
      typeof chosen.latitude === "number" &&
      typeof chosen.longitude === "number"
    ) {
      setFlyTarget((prev) => ({
        lat: chosen.latitude!,
        lng: chosen.longitude!,
        zoom: 15,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
    }
  }

  function handleSelectPin(lat: number, lng: number) {
    setDraft((prev) => ({
      ...prev,
      hasPin: true,
      latitude: Number(lat.toFixed(6)),
      longitude: Number(lng.toFixed(6)),
    }));
    setStep2Alert(null);
  }

  function handleUseCurrentLocation() {
    if (locating) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("ما قدرنا نوصل لموقعك. حدّده على الخريطة.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        handleSelectPin(lat, lng);
        setFlyTarget((prev) => ({
          lat,
          lng,
          zoom: 16,
          nonce: (prev?.nonce ?? 0) + 1,
        }));
        setLocating(false);
      },
      () => {
        setLocating(false);
        toast.error("ما قدرنا نوصل لموقعك. حدّده على الخريطة.");
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  function handleStep2Next() {
    if (!draft.areaId || !draft.hasPin) {
      setStep2Alert({
        title: "حدّد موقع المتجر",
        body: "اختار المنطقة وحط الدبوس على الخريطة.",
      });
      return;
    }

    setStep2Alert(null);
    goToStep(3);
  }

  async function handleFileSelected(file: File) {
    if (uploading) return;
    setUploadError("");

    const lowerName = file.name.toLowerCase();
    const isAllowedMime = (
      ALLOWED_STORE_IMAGE_MIME as readonly string[]
    ).includes(file.type);
    const hasAllowedExt =
      lowerName.endsWith(".jpg") ||
      lowerName.endsWith(".jpeg") ||
      lowerName.endsWith(".png") ||
      lowerName.endsWith(".webp");

    if (!isAllowedMime && !hasAllowedExt) {
      setUploadError("صيغة الصورة غير مدعومة. اختار صورة JPG أو PNG.");
      return;
    }

    if (file.size > MAX_STORE_IMAGE_BYTES) {
      setUploadError("الصورة أكبر من الحد المسموح. اختار صورة ثانية.");
      return;
    }

    setUploading(true);
    setUploadProgress(5);
    setUploadingFileName(file.name);

    try {
      if (isMocked) {
        setUploadProgress(100);
        setDraft((prev) => ({
          ...prev,
          imageUrl: "/images/store-avatar.png",
          imageName: file.name,
        }));
        return;
      }

      const signed = await apiPost<SignedUploadDto>(
        "/media/sign-upload",
        { purpose: "STORE_LOGO" } satisfies components["schemas"]["SignUploadDto"],
        {
          headers: {
            "Idempotency-Key": createIdempotencyKey(),
          },
        },
      );

      if (signed.max_bytes && file.size > signed.max_bytes) {
        setUploadError("الصورة أكبر من الحد المسموح. اختار صورة ثانية.");
        return;
      }

      const uploadedUrl = await uploadFileWithProgress(
        signed,
        file,
        setUploadProgress,
      );

      setDraft((prev) => ({
        ...prev,
        imageUrl: uploadedUrl,
        imageName: file.name,
      }));
    } catch (err) {
      if (err instanceof ApiError && containsArabic(err.message)) {
        setUploadError(err.message);
      } else {
        setUploadError("تعذر رفع الصورة. افحص الإنترنت وجرّب مرة ثانية.");
      }
    } finally {
      setUploading(false);
      setUploadingFileName("");
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function handleFileInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      void handleFileSelected(file);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDraggingFile(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleFileSelected(file);
    }
  }

  function handleHoursSave(nextHours: WorkingHoursMap) {
    setDraft((prev) => ({
      ...prev,
      hours: nextHours,
      hoursSet: true,
    }));
    setHoursError("");
    setHoursDialogOpen(false);
  }

  function handleStep3Next() {
    if (uploading) return;

    const normalizedPhone = normalizePalestinianMobile(draft.phone);
    const normalizedWhatsapp = normalizePalestinianMobile(draft.whatsapp);

    let nextPhoneErr = "";
    let nextWhatsappErr = "";
    let nextHoursErr = "";

    if (!normalizedPhone) {
      nextPhoneErr = "اكتب رقم صحيح";
    }
    if (!normalizedWhatsapp) {
      nextWhatsappErr = "اكتب رقم واتساب صحيح";
    }
    if (!draft.hoursSet) {
      nextHoursErr = "حدّد أيام وساعات الدوام";
    }

    setPhoneError(nextPhoneErr);
    setWhatsappError(nextWhatsappErr);
    setHoursError(nextHoursErr);

    if (nextPhoneErr) {
      phoneRef.current?.focus();
      return;
    }
    if (nextWhatsappErr) {
      whatsappRef.current?.focus();
      return;
    }
    if (nextHoursErr) {
      return;
    }

    goToStep(4);
  }

  async function handleSubmitApplication() {
    if (submitting) return;

    const normalizedPhone = normalizePalestinianMobile(draft.phone);
    const normalizedWhatsapp = normalizePalestinianMobile(draft.whatsapp);
    if (!normalizedPhone || !normalizedWhatsapp) {
      setPhoneError(normalizedPhone ? "" : "اكتب رقم صحيح");
      setWhatsappError(normalizedWhatsapp ? "" : "اكتب رقم واتساب صحيح");
      goToStep(3);
      return;
    }

    setSubmitting(true);
    setSubmitNetworkFailed(false);
    setSubmitAlert(null);

    const payload: components["schemas"]["RegisterStoreDto"] = {
      name: draft.name.trim(),
      area_id: draft.areaId,
      primary_category_id: draft.subCategoryId,
      latitude: draft.latitude,
      longitude: draft.longitude,
      phone: normalizedPhone,
      whatsapp: normalizedWhatsapp as unknown as Record<string, never>,
      working_hours: toBackendWorkingHours(draft.hours),
    };

    const trimmedDesc = draft.description.trim();
    if (trimmedDesc) {
      payload.description = trimmedDesc as unknown as Record<string, never>;
    }
    if (draft.imageUrl && !draft.imageUrl.startsWith("mock")) {
      payload.image_url = draft.imageUrl as unknown as Record<string, never>;
    }

    try {
      if (isMocked) {
        await new Promise((resolve) => window.setTimeout(resolve, 350));
        if (isFixMode) {
          router.replace("/merchant/store-application/status?mockState=pending");
          return;
        }
        setOutcome("submitted");
        return;
      }

      if (isFixMode) {
        const updatePayload: components["schemas"]["UpdateStoreApplicationDto"] = {
          ...payload,
          image_url:
            draft.imageUrl && !draft.imageUrl.startsWith("mock")
              ? (draft.imageUrl as unknown as Record<string, never>)
              : null,
        };
        await apiPatch<StoreDto>("/merchant/store/application", updatePayload);
        await queryClient.invalidateQueries({ queryKey: ["merchant", "store"] });
        router.replace("/merchant/store-application/status");
        return;
      }

      await apiPost<StoreDto>("/merchant/store", payload);

      try {
        localStorage.removeItem(STORE_DRAFT_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      await queryClient.invalidateQueries({ queryKey: ["merchant", "store"] });
      setOutcome("submitted");
    } catch (err) {
      if (err instanceof ApiError) {
        if (!isFixMode && (err.status === 409 || err.code === "STORE_ALREADY_EXISTS")) {
          try {
            localStorage.removeItem(STORE_DRAFT_STORAGE_KEY);
          } catch {
            // Ignore storage errors
          }
          await queryClient.invalidateQueries({
            queryKey: ["merchant", "store"],
          });
          setOutcome("duplicate");
          return;
        }

        if (err.status === 0 || err.status >= 500 || err.status === 408) {
          setSubmitNetworkFailed(true);
          setSubmitAlert({
            title: "ما انبعت الطلب",
            body: "معلوماتك محفوظة. افحص الإنترنت وجرّب مرة ثانية.",
          });
          return;
        }

        if (
          err.status === 400 ||
          err.code === "VALIDATION_ERROR" ||
          err.code === "INVALID_WORKING_HOURS"
        ) {
          const { fields, hasUnmatched } = matchFieldErrors(err, [
            "name",
            "primary_category_id",
            "area_id",
            "latitude",
            "longitude",
            "phone",
            "whatsapp",
            "working_hours",
            "description",
            "image_url",
          ]);
          const arabicOr = (message: string, fallback: string) =>
            containsArabic(message) ? message : fallback;
          const locationMessage =
            fields.area_id ?? fields.latitude ?? fields.longitude;
          const hoursMessage =
            fields.working_hours ??
            (err.code === "INVALID_WORKING_HOURS" ? "" : undefined);

          // Every refused field gets its message; the earliest step opens.
          if (fields.name !== undefined) {
            setNameError(arabicOr(fields.name, "اكتب اسم المتجر"));
          }
          if (fields.primary_category_id !== undefined) {
            setStep1Alert({
              title: "اختار فئة رئيسية وفئة فرعية",
              body: arabicOr(
                fields.primary_category_id,
                "الطلبات بتوصلك حسب الفئة، عشان هيك الحقلين مطلوبين.",
              ),
            });
          }
          if (locationMessage !== undefined) {
            setStep2Alert({
              title: "حدّد موقع المتجر",
              body: arabicOr(
                locationMessage,
                "اختار المنطقة وحط الدبوس على الخريطة.",
              ),
            });
          }
          if (fields.phone !== undefined) {
            setPhoneError(arabicOr(fields.phone, "اكتب رقم صحيح"));
          }
          if (fields.whatsapp !== undefined) {
            setWhatsappError(arabicOr(fields.whatsapp, "اكتب رقم واتساب صحيح"));
          }
          if (hoursMessage !== undefined) {
            setHoursError(
              arabicOr(hoursMessage, getApiErrorMessage("INVALID_WORKING_HOURS")),
            );
          }
          if (fields.description !== undefined) {
            setDescriptionError(arabicOr(fields.description, "راجع وصف المتجر"));
          }
          if (fields.image_url !== undefined) {
            setUploadError(
              arabicOr(
                fields.image_url,
                "تعذر اعتماد الصورة. جرّب اختيار صورة ثانية.",
              ),
            );
          }

          const errorStep =
            fields.name !== undefined || fields.primary_category_id !== undefined
              ? 1
              : locationMessage !== undefined
                ? 2
                : fields.phone !== undefined ||
                    fields.whatsapp !== undefined ||
                    hoursMessage !== undefined ||
                    fields.description !== undefined ||
                    fields.image_url !== undefined
                  ? 3
                  : null;
          if (errorStep !== null) {
            goToStep(errorStep);
            const target =
              fields.name !== undefined
                ? nameRef
                : errorStep === 3 && fields.phone !== undefined
                  ? phoneRef
                  : errorStep === 3 && fields.whatsapp !== undefined
                    ? whatsappRef
                    : null;
            window.setTimeout(() => target?.current?.focus(), 0);
            // The general alert is on the review step, which just closed.
            if (hasUnmatched && err.code === "VALIDATION_ERROR") {
              toast.error(getApiErrorMessage("VALIDATION_ERROR"));
            }
            return;
          }

          setSubmitAlert({
            title: getApiErrorMessage(
              err.code,
              containsArabic(err.message) ? err.message : undefined,
            ),
          });
          return;
        }

        setSubmitAlert({
          title: getApiErrorMessage(
            err.code,
            containsArabic(err.message) ? err.message : undefined,
          ),
        });
        return;
      }

      setSubmitNetworkFailed(true);
      setSubmitAlert({
        title: "ما انبعت الطلب",
        body: "معلوماتك محفوظة. افحص الإنترنت وجرّب مرة ثانية.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  const unsaved =
    !isFixMode && outcome === "wizard" && hasUnsavedDraftData(draft);

  // Loading skeleton
  if (
    !hydrated ||
    (!isMocked && meLoading) ||
    accessLoading ||
    (isFixMode && !fixPrefilled && !isMocked && categoriesQuery.isLoading)
  ) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-background-primary text-text-primary">
        <StoreTopBar isMocked={isMocked} />
        <main className="mx-auto flex w-full max-w-[880px] flex-1 flex-col gap-5 px-4 py-6 md:py-8">
          <div className="grid grid-cols-4 gap-2">
            <Skeleton className="h-7 w-full rounded-sm" />
            <Skeleton className="h-7 w-full rounded-sm" />
            <Skeleton className="h-7 w-full rounded-sm" />
            <Skeleton className="h-7 w-full rounded-sm" />
          </div>
          <div className="flex flex-col gap-4 rounded-md border border-border-subtle bg-surface-default p-6">
            <Skeleton className="h-7 w-40 rounded-sm" />
            <Skeleton className="h-5 w-64 rounded-sm" />
            <Skeleton className="h-14 w-full rounded-md" />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Skeleton className="h-14 w-full rounded-md" />
              <Skeleton className="h-14 w-full rounded-md" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Success or 409 duplicate screen (create mode)
  if (!isFixMode && (outcome === "submitted" || outcome === "duplicate")) {
    const isDup = outcome === "duplicate";
    return (
      <div className="flex min-h-screen w-full flex-col bg-background-primary text-text-primary">
        <StoreTopBar isMocked={isMocked} />
        <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col px-4 py-6 md:py-8">
          <div className="flex w-full flex-col rounded-md border border-border-subtle bg-surface-default p-6">
            <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
              <div className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-surface-product">
                {isDup ? (
                  <InfoIcon className="size-[26px] text-status-info" />
                ) : (
                  <CheckCircleIcon className="size-[26px] text-status-available" />
                )}
              </div>

              <h1 className="text-h2 text-text-primary">
                {isDup ? "طلبك واصل من أول مرة" : "وصل طلبك"}
              </h1>

              <p className="text-body text-text-secondary">
                {isDup
                  ? "ما في داعي تبعته مرة ثانية. رقم الطلب نفسه."
                  : "رح نبعتلك إيميل وإشعار لما يصير في رد من الإدارة."}
              </p>

              <div className="mt-1 flex w-full justify-center md:w-auto">
                <Link
                  href="/merchant/store-application/status"
                  className="inline-flex h-12 w-full items-center justify-center rounded-md bg-action-primary px-4 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover active:bg-action-primary-pressed md:w-auto"
                >
                  متابعة حالة الطلب
                </Link>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const rejectionReason = safeText(existingStore?.rejection_reason);
  const categorySummary =
    selectedMainCategory && selectedSubCategory
      ? `${selectedMainCategory.name_ar}، ${selectedSubCategory.name_ar}`
      : selectedSubCategory?.name_ar ?? selectedMainCategory?.name_ar ?? "—";

  return (
    <div className="flex min-h-screen w-full flex-col bg-background-primary text-text-primary">
      <StoreTopBar hasUnsavedData={unsaved} isMocked={isMocked} />

      <main className="mx-auto flex w-full max-w-[880px] flex-1 flex-col gap-5 px-4 pt-6 pb-24 md:py-8">
        {isFixMode && (
          <div className="flex flex-col gap-3 rounded-md border border-border-subtle bg-surface-default p-4 md:p-6">
            <div className="flex flex-col gap-1 text-start">
              <h1 className="text-h2 text-text-primary">عدّل المطلوب بس</h1>
              <p className="text-body text-text-secondary">
                عدّل المطلوب وابعته مرة ثانية. باقي معلوماتك محفوظة.
              </p>
            </div>
            <div
              role="alert"
              className="flex w-full items-start gap-3 rounded-md bg-status-outdated-surface px-4 py-3 text-start"
            >
              <AlertIcon className="mt-0.5 size-6 shrink-0 text-status-outdated" />
              <div className="min-w-0 flex-1">
                <p className="text-label text-status-outdated">سبب الإدارة</p>
                <p className="mt-0.5 text-body-sm text-text-primary">
                  {rejectionReason ||
                    "يرجى مراجعة البيانات المطلوبة وتحديثها."}
                </p>
              </div>
            </div>
          </div>
        )}

        <StoreStepper
          currentStep={draft.step}
          onSelectStep={goToStep}
          disabled={submitting || uploading}
        />

        <div className="flex w-full flex-col gap-4 rounded-md border border-border-subtle bg-surface-default p-4 md:p-6">
          {/* STEP 1: Store Information */}
          {draft.step === 1 && (
            <>
              <div className="flex flex-col gap-1 text-start">
                <h2 className="text-h2 text-text-primary">معلومات المتجر</h2>
                <p className="text-body text-text-secondary">
                  هيك بيظهر متجرك للناس بعد الاعتماد.
                </p>
              </div>

              {step1Alert && (
                <AuthAlert
                  variant="error"
                  title={step1Alert.title}
                  body={step1Alert.body}
                />
              )}

              <TextField
                ref={nameRef}
                label="اسم المتجر"
                placeholder="مثل ما هو مكتوب على الواجهة"
                value={draft.name}
                onChange={(e) => {
                  setDraft((prev) => ({ ...prev, name: e.target.value }));
                  if (nameError) setNameError("");
                }}
                error={nameError}
              />

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Select
                  label="الفئة الرئيسية"
                  placeholder="اختار الفئة"
                  value={draft.mainCategoryId}
                  disabled={categoriesQuery.isLoading}
                  onChange={(e) => {
                    const nextMainId = e.target.value;
                    setDraft((prev) => ({
                      ...prev,
                      mainCategoryId: nextMainId,
                      subCategoryId: "",
                    }));
                    setStep1Alert(null);
                  }}
                  options={mainCategories.map((cat) => ({
                    value: cat.id,
                    label: cat.name_ar,
                  }))}
                />

                <Select
                  label="الفئة الفرعية"
                  placeholder="اختار فئة فرعية"
                  value={draft.subCategoryId}
                  disabled={
                    !draft.mainCategoryId || categoriesQuery.isLoading
                  }
                  onChange={(e) => {
                    setDraft((prev) => ({
                      ...prev,
                      subCategoryId: e.target.value,
                    }));
                    setStep1Alert(null);
                  }}
                  options={subCategories.map((cat) => ({
                    value: cat.id,
                    label: cat.name_ar,
                  }))}
                />
              </div>

              <div
                className={`flex w-full items-center gap-3 pt-1 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:border-t max-md:border-border-subtle max-md:bg-surface-default max-md:px-4 max-md:pt-3 max-md:pb-[calc(12px+env(safe-area-inset-bottom))] ${
                  isFixMode ? "justify-between" : "justify-end"
                }`}
              >
                {isFixMode && (
                  <Button
                    variant="outline"
                    onClick={() =>
                      router.push("/merchant/store-application/status")
                    }
                    className="max-md:flex-1"
                  >
                    رجوع
                  </Button>
                )}
                <Button
                  variant="primary"
                  onClick={handleStep1Next}
                  className={isFixMode ? "max-md:flex-1" : "max-md:w-full"}
                >
                  التالي: الموقع
                </Button>
              </div>
            </>
          )}

          {/* STEP 2: Location */}
          {draft.step === 2 && (
            <>
              <div className="flex flex-col gap-1 text-start">
                <h2 className="text-h2 text-text-primary">وين متجرك؟</h2>
                <p className="text-body text-text-secondary">
                  بنستخدم الموقع عشان الناس توصلك وعشان نبعتلك طلبات منطقتك.
                </p>
              </div>

              {step2Alert && (
                <AuthAlert
                  variant="error"
                  title={step2Alert.title}
                  body={step2Alert.body}
                />
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Select
                  label="المنطقة"
                  placeholder="اختار المنطقة"
                  value={draft.areaId}
                  disabled={areasQuery.isLoading}
                  onChange={(e) => handleAreaChange(e.target.value)}
                  options={areas.map((area) => ({
                    value: area.id,
                    label: area.name_ar,
                  }))}
                />

                <TextField
                  label="العنوان وعلامة قريبة (اختياري)"
                  placeholder="الشارع وأقرب معلم معروف"
                  value={draft.address}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, address: e.target.value }))
                  }
                  helperText="العنوان النصي رح ينحفظ قريباً"
                />
              </div>

              <StoreLocationMap
                latitude={draft.latitude}
                longitude={draft.longitude}
                hasPin={draft.hasPin}
                storeName={draft.name}
                flyTarget={flyTarget}
                onSelectCoordinates={handleSelectPin}
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-body-sm text-text-secondary">
                  {draft.hasPin
                    ? "حرّك الدبوس إذا المكان مش دقيق"
                    : "لسا ما حددت المكان"}
                </p>

                <Button
                  variant="outline"
                  onClick={handleUseCurrentLocation}
                  loading={locating}
                  className="max-md:w-full"
                >
                  استخدم موقعي الحالي
                </Button>
              </div>

              <div className="flex w-full items-center justify-between gap-3 pt-1 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:border-t max-md:border-border-subtle max-md:bg-surface-default max-md:px-4 max-md:pt-3 max-md:pb-[calc(12px+env(safe-area-inset-bottom))]">
                <Button
                  variant="outline"
                  onClick={() => goToStep(1)}
                  className="max-md:flex-1"
                >
                  رجوع
                </Button>
                <Button
                  variant="primary"
                  onClick={handleStep2Next}
                  className="max-md:flex-1"
                >
                  التالي: التواصل والدوام
                </Button>
              </div>
            </>
          )}

          {/* STEP 3: Contact, Hours, Photo */}
          {draft.step === 3 && (
            <>
              <div className="flex flex-col gap-1 text-start">
                <h2 className="text-h2 text-text-primary">التواصل والدوام</h2>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <TextField
                  ref={phoneRef}
                  label="رقم التواصل مع الإدارة"
                  type="tel"
                  inputMode="tel"
                  dir="ltr"
                  placeholder="05x xxx xxxx"
                  value={draft.phone}
                  onChange={(e) => {
                    setDraft((prev) => ({ ...prev, phone: e.target.value }));
                    if (phoneError) setPhoneError("");
                  }}
                  error={phoneError}
                  disabled={uploading}
                />

                <TextField
                  ref={whatsappRef}
                  label="رقم واتساب المتجر"
                  type="tel"
                  inputMode="tel"
                  dir="ltr"
                  placeholder="05x xxx xxxx"
                  helperText="تعديله بعدين بده موافقة"
                  value={draft.whatsapp}
                  onChange={(e) => {
                    setDraft((prev) => ({
                      ...prev,
                      whatsapp: e.target.value,
                    }));
                    if (whatsappError) setWhatsappError("");
                  }}
                  error={whatsappError}
                  disabled={uploading}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="flex w-full flex-col gap-2">
                  <span className="text-start text-label text-text-primary">
                    أيام الدوام
                  </span>
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => setHoursDialogOpen(true)}
                    className={`flex h-[56px] w-full cursor-pointer items-center justify-between gap-3 rounded-md px-4 text-start transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                      hoursError
                        ? "border-2 border-status-unavailable bg-surface-field"
                        : "border border-border-default bg-surface-field hover:border-border-strong"
                    }`}
                  >
                    <span
                      className={`truncate text-input ${
                        draft.hoursSet
                          ? "text-text-field"
                          : "text-text-field-placeholder"
                      }`}
                    >
                      {draft.hoursSet
                        ? formatWorkingHoursSummary(draft.hours)
                        : "حدّد أيام وساعات الدوام"}
                    </span>
                    <DownIcon className="size-5 shrink-0 text-text-secondary" />
                  </button>
                  {hoursError && (
                    <p className="text-start text-body-sm text-status-unavailable">
                      {hoursError}
                    </p>
                  )}
                </div>

                <TextField
                  label="وصف قصير (اختياري)"
                  placeholder="شو بتبيع؟"
                  value={draft.description}
                  onChange={(e) => {
                    setDraft((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }));
                    setDescriptionError("");
                  }}
                  error={descriptionError}
                  disabled={uploading}
                />
              </div>

              <div className="flex w-full flex-col gap-2">
                <span className="text-start text-label-lg text-text-primary">
                  صورة المتجر (اختيارية)
                </span>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileInputChange}
                  className="sr-only"
                />

                {uploadError && (
                  <AuthAlert variant="error" title={uploadError} />
                )}

                {uploading ? (
                  <div className="flex flex-col gap-2 rounded-md border border-border-default bg-surface-elevated p-4">
                    <div className="flex items-center justify-between gap-2 text-body-sm">
                      <span className="truncate text-label text-text-primary">
                        {uploadingFileName}
                      </span>
                      <span className="text-text-secondary">
                        جارٍ الرفع ({uploadProgress}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-border-default">
                      <div
                        className="h-full rounded-full bg-action-primary transition-all duration-150"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                ) : draft.imageUrl ? (
                  <div className="flex items-center gap-3 rounded-md border border-border-default bg-surface-elevated px-4 py-3">
                    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-sm bg-surface-product text-text-primary">
                      <FileIcon className="size-6" />
                    </span>

                    <div className="min-w-0 flex-1 text-start">
                      <p
                        className="truncate text-label text-text-primary"
                        dir="auto"
                      >
                        {draft.imageName || "صورة-المتجر.jpg"}
                      </p>
                      <p className="text-body-sm text-text-secondary">
                        اكتمل الرفع
                      </p>
                    </div>

                    <button
                      type="button"
                      aria-label="حذف الصورة"
                      onClick={() => {
                        setDraft((prev) => ({
                          ...prev,
                          imageUrl: "",
                          imageName: "",
                        }));
                        setUploadError("");
                      }}
                      className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-sm text-text-secondary transition-colors hover:bg-surface-default hover:text-status-unavailable"
                    >
                      <TrashIcon className="size-5" />
                    </button>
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
                      setIsDraggingFile(true);
                    }}
                    onDragLeave={() => setIsDraggingFile(false)}
                    onDrop={handleDrop}
                    className={`flex cursor-pointer flex-col items-center gap-2 rounded-md border border-dashed px-6 py-8 text-center transition-colors ${
                      isDraggingFile
                        ? "border-action-primary bg-surface-elevated"
                        : "border-border-strong bg-surface-field hover:bg-surface-elevated"
                    }`}
                  >
                    <UploadIcon className="size-7 text-text-primary" />
                    <p className="text-label-lg text-text-primary">
                      اسحب صورة الواجهة أو اختارها
                    </p>
                    <p className="text-body-sm text-text-secondary">
                      صورة JPG أو PNG
                    </p>
                  </div>
                )}
              </div>

              <div className="flex w-full items-center justify-between gap-3 pt-1 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:border-t max-md:border-border-subtle max-md:bg-surface-default max-md:px-4 max-md:pt-3 max-md:pb-[calc(12px+env(safe-area-inset-bottom))]">
                <Button
                  variant="outline"
                  onClick={() => goToStep(2)}
                  disabled={uploading}
                  className="max-md:flex-1"
                >
                  رجوع
                </Button>
                <Button
                  variant="primary"
                  onClick={handleStep3Next}
                  disabled={uploading}
                  className="max-md:flex-1"
                >
                  التالي: المراجعة
                </Button>
              </div>
            </>
          )}

          {/* STEP 4: Review & Submit */}
          {draft.step === 4 && (
            <>
              <div className="flex flex-col gap-1 text-start">
                <h2 className="text-h2 text-text-primary">
                  راجع طلبك قبل الإرسال
                </h2>
                <p className="text-body text-text-secondary">
                  بعد الإرسال ما بتقدر تعدّل لحد ما الإدارة ترد.
                </p>
              </div>

              {submitAlert && (
                <AuthAlert
                  variant="error"
                  title={submitAlert.title}
                  body={submitAlert.body}
                />
              )}

              <StoreReviewSummary
                name={draft.name.trim()}
                categoryLabel={categorySummary}
                areaLabel={selectedArea?.name_ar ?? "—"}
                address={draft.address.trim()}
                whatsapp={draft.whatsapp.trim()}
                phone={draft.phone.trim()}
                hoursSummary={formatWorkingHoursSummary(draft.hours)}
                description={draft.description.trim()}
                imageUrl={draft.imageUrl}
                imageName={draft.imageName}
                onEditStep={(step) => goToStep(step)}
                disabled={submitting}
              />

              <div className="flex w-full items-center justify-between gap-3 pt-1 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:border-t max-md:border-border-subtle max-md:bg-surface-default max-md:px-4 max-md:pt-3 max-md:pb-[calc(12px+env(safe-area-inset-bottom))]">
                <Button
                  variant="outline"
                  onClick={() => goToStep(3)}
                  disabled={submitting}
                  className="max-md:flex-1"
                >
                  رجوع
                </Button>
                <Button
                  variant="primary"
                  loading={submitting}
                  onClick={() => void handleSubmitApplication()}
                  className="max-md:flex-1"
                >
                  {submitting
                    ? "جارٍ إرسال الطلب"
                    : submitNetworkFailed
                      ? "إعادة الإرسال"
                      : isFixMode
                        ? "إرسال مرة ثانية"
                        : "إرسال الطلب"}
                </Button>
              </div>
            </>
          )}
        </div>
      </main>

      <HoursDialog
        open={hoursDialogOpen}
        initialHours={draft.hours}
        onClose={() => setHoursDialogOpen(false)}
        onSave={handleHoursSave}
      />
    </div>
  );
}
