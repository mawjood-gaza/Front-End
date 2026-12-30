"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import {
  CheckCircleIcon,
  DownIcon,
  InfoIcon,
} from "@/components/icons/MawjoodIcons";
import {
  ExpiryMonthYearField,
  buildIsoExpiryDate,
  getCurrentGazaYearMonth,
  isExpiryBeforeCurrentMonth,
  parseIsoExpiryToMonthYear,
} from "@/components/merchant/add-product/ExpiryMonthYearField";
import { ProductImageUpload } from "@/components/merchant/add-product/ProductImageUpload";
import { ProductThumb } from "@/components/merchant/overview/ProductThumb";
import { ProductDetailDrawer } from "@/components/merchant/products/ProductDetailDrawer";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { ErrorState } from "@/components/ui/ErrorState";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { SpecLine } from "@/components/ui/SpecLine";
import { Spinner } from "@/components/ui/Spinner";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TextField } from "@/components/ui/TextField";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api/client";
import { getApiErrorMessage, getFieldErrors } from "@/lib/api/errors";
import type {
  CategoryAttributeField,
  CategoryTreeNode,
} from "@/lib/merchant/addProductMock";
import {
  getEditMockOffer,
  parseEditMockFailMode,
  type EditMockFailMode,
} from "@/lib/merchant/editProductMock";
import {
  getOfferStatusVariant,
  useConfirmAvailability,
  useOfferDetail,
  useOfferHistory,
  useUpdateOfferPrice,
  type MerchantOfferItem,
  type OfferHistoryTimelineItem,
} from "@/lib/merchant/offers";
import {
  isBeautyMainCategory,
  resolveCategoryAttributeFields,
  useCatalogCategoriesTree,
  useProductImageUpload,
} from "@/lib/merchant/useAddProduct";
import {
  useDeleteOffer,
  useReportCatalogSpec,
  useUpdateOfferDetails,
} from "@/lib/merchant/useEditProduct";

const MAX_OFFER_NAME_LENGTH = 80;

type FormBaseline = {
  customNameAr: string;
  customBrand: string;
  attrValuesKey: string;
  expiryMonth: string;
  expiryYear: string;
  imageUrl: string;
};

function findCategoryInTree(
  tree: CategoryTreeNode[],
  categoryId: string,
): { main: CategoryTreeNode | null; sub: CategoryTreeNode | null } {
  if (!categoryId) return { main: null, sub: null };
  for (const main of tree) {
    if (main.id === categoryId) {
      return { main, sub: null };
    }
    for (const sub of main.children) {
      if (sub.id === categoryId) {
        return { main, sub };
      }
    }
  }
  return { main: null, sub: null };
}

function deriveImageFileName(url: string | null | undefined): string {
  if (!url) return "";
  try {
    const clean = url.split("?")[0];
    const parts = clean.split("/");
    return (
      decodeURIComponent(parts[parts.length - 1] || "") || "صورة-المنتج.jpg"
    );
  } catch {
    return "صورة-المنتج.jpg";
  }
}

function serializeAttrValues(values: Record<string, string>): string {
  return JSON.stringify(
    Object.keys(values)
      .sort()
      .map((k) => [k, values[k]?.trim() ?? ""]),
  );
}

function EditProductContent({
  initialOffer,
  categoryTree,
  backToListHref,
  listQueryString,
  isMocked,
  mockFail,
}: {
  initialOffer: MerchantOfferItem;
  categoryTree: CategoryTreeNode[];
  backToListHref: string;
  listQueryString: string;
  isMocked: boolean;
  mockFail: EditMockFailMode | null;
}) {
  const router = useRouter();
  const toast = useToast();

  const [offerState, setOfferState] = useState<MerchantOfferItem>(initialOffer);
  const offer = offerState;

  const isCustom = Boolean(offer.isCustom);
  const matchedCat = useMemo(
    () => findCategoryInTree(categoryTree, offer.categoryId),
    [categoryTree, offer.categoryId],
  );
  const attrTemplate = useMemo(
    () => resolveCategoryAttributeFields(matchedCat.main, matchedCat.sub),
    [matchedCat.main, matchedCat.sub],
  );

  const supportsExpiry = useMemo(() => {
    if (
      offer.supportsExpiry ||
      offer.expiryDate ||
      attrTemplate.supportsExpiry
    ) {
      return true;
    }
    if (isBeautyMainCategory(matchedCat.main)) return true;
    return /تجميل|عناية|بشرة|شمس|عطور|cosmetic|beauty|skincare/i.test(
      offer.categoryName,
    );
  }, [
    offer.supportsExpiry,
    offer.expiryDate,
    offer.categoryName,
    attrTemplate.supportsExpiry,
    matchedCat.main,
  ]);

  const editableAttrFields = useMemo((): CategoryAttributeField[] => {
    const base = attrTemplate.fields.filter((f) => !f.isBrandField);
    const seen = new Set(base.map((f) => f.key));
    const existing = offer.customAttributes ?? {};
    const extra: CategoryAttributeField[] = Object.keys(existing)
      .filter((k) => !seen.has(k) && k !== "brand")
      .map((k) => ({
        key: k,
        labelAr: k,
        type: "text",
        required: false,
      }));
    return [...base, ...extra];
  }, [attrTemplate.fields, offer.customAttributes]);

  const initialExpiry = useMemo(
    () => parseIsoExpiryToMonthYear(offer.expiryDate),
    [offer.expiryDate],
  );

  const initialCustomName = isCustom
    ? offer.customNameAr ?? offer.name
    : offer.customNameAr ?? "";

  const initialAttrValues = useMemo(() => {
    const initial: Record<string, string> = {};
    if (offer.customAttributes) {
      for (const [k, v] of Object.entries(offer.customAttributes)) {
        initial[k] = v;
      }
    }
    return initial;
  }, [offer.customAttributes]);

  const [customNameAr, setCustomNameAr] = useState<string>(initialCustomName);
  const [customBrand, setCustomBrand] = useState<string>(
    offer.customBrand ?? "",
  );
  const [attrValues, setAttrValues] =
    useState<Record<string, string>>(initialAttrValues);
  const [expiryMonth, setExpiryMonth] = useState<string>(initialExpiry.month);
  const [expiryYear, setExpiryYear] = useState<string>(initialExpiry.year);
  const [imageUrl, setImageUrl] = useState<string | null>(
    offer.imageUrl ?? null,
  );
  const [imageName, setImageName] = useState<string>(
    deriveImageFileName(offer.imageUrl),
  );

  const [baseline, setBaseline] = useState<FormBaseline>(() => ({
    customNameAr: initialCustomName,
    customBrand: offer.customBrand ?? "",
    attrValuesKey: serializeAttrValues(initialAttrValues),
    expiryMonth: initialExpiry.month,
    expiryYear: initialExpiry.year,
    imageUrl: offer.imageUrl ?? "",
  }));

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saveFailed, setSaveFailed] = useState<boolean>(false);
  const [justSaved, setJustSaved] = useState<boolean>(false);

  // Price & availability drawer state (keeps unsaved form edits intact)
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [historyLimit, setHistoryLimit] = useState<number>(10);
  const [justConfirmedAvail, setJustConfirmedAvail] = useState<boolean>(false);
  const [mockHistory, setMockHistory] = useState<OfferHistoryTimelineItem[]>(
    [],
  );

  // Dialog states
  const [specDialogOpen, setSpecDialogOpen] = useState<boolean>(false);
  const [specField, setSpecField] = useState<string>("general");
  const [specNoteText, setSpecNoteText] = useState<string>("");
  const [specError, setSpecError] = useState<string>("");

  const [removeDialogOpen, setRemoveDialogOpen] = useState<boolean>(false);

  const [leaveDialogOpen, setLeaveDialogOpen] = useState<boolean>(false);
  const pendingLeaveActionRef = useRef<(() => void) | null>(null);
  const bypassGuardRef = useRef<boolean>(false);
  const pushedHistoryGuardRef = useRef<boolean>(false);

  const isDirty = useMemo(() => {
    if (customNameAr !== baseline.customNameAr) return true;
    if ((customBrand ?? "") !== baseline.customBrand) return true;
    if (serializeAttrValues(attrValues) !== baseline.attrValuesKey) return true;
    if (expiryMonth !== baseline.expiryMonth) return true;
    if (expiryYear !== baseline.expiryYear) return true;
    if ((imageUrl ?? "") !== baseline.imageUrl) return true;
    return false;
  }, [
    attrValues,
    baseline,
    customBrand,
    customNameAr,
    expiryMonth,
    expiryYear,
    imageUrl,
  ]);

  const isDirtyRef = useRef<boolean>(false);
  useEffect(() => {
    isDirtyRef.current = isDirty;
  }, [isDirty]);

  const requestLeaveWithGuard = useCallback((action: () => void) => {
    if (!isDirtyRef.current || bypassGuardRef.current) {
      action();
      return;
    }
    pendingLeaveActionRef.current = action;
    setLeaveDialogOpen(true);
  }, []);

  // beforeunload guard on refresh/tab close
  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (!isDirtyRef.current || bypassGuardRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  // Intercept sidebar / header internal links while form is dirty
  useEffect(() => {
    function handleDocumentClickCapture(e: MouseEvent) {
      if (!isDirtyRef.current || bypassGuardRef.current) return;
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href") ?? "";
      if (!rawHref || rawHref.startsWith("#")) return;

      let resolved: URL;
      try {
        resolved = new URL(anchor.href, window.location.origin);
      } catch {
        return;
      }

      if (resolved.origin !== window.location.origin) return;
      if (resolved.pathname === window.location.pathname) return;

      e.preventDefault();
      e.stopPropagation();

      const dest = `${resolved.pathname}${resolved.search}${resolved.hash}`;
      requestLeaveWithGuard(() => {
        bypassGuardRef.current = true;
        router.push(dest);
      });
    }

    document.addEventListener("click", handleDocumentClickCapture, true);
    return () =>
      document.removeEventListener("click", handleDocumentClickCapture, true);
  }, [requestLeaveWithGuard, router]);

  // Browser back button interception while dirty
  useEffect(() => {
    if (isDirty && !pushedHistoryGuardRef.current) {
      window.history.pushState(
        { mawjoodEditGuard: true },
        "",
        window.location.href,
      );
      pushedHistoryGuardRef.current = true;
    }

    function handlePopState() {
      if (!isDirtyRef.current || bypassGuardRef.current) {
        return;
      }
      window.history.pushState(
        { mawjoodEditGuard: true },
        "",
        window.location.href,
      );
      requestLeaveWithGuard(() => {
        bypassGuardRef.current = true;
        router.push(backToListHref);
      });
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [backToListHref, isDirty, requestLeaveWithGuard, router]);

  const historyQuery = useOfferHistory(
    offer.id,
    historyLimit,
    !isMocked && drawerOpen,
  );

  const imageUpload = useProductImageUpload(isMocked, {
    purpose: isCustom ? "CUSTOM_ITEM_IMAGE" : "OFFER_IMAGE",
    mockFailUpload: mockFail === "upload",
    uploadFailedMessage: "ما اكتمل الرفع. جرّب مرة ثانية.",
  });

  const updateDetailsMutation = useUpdateOfferDetails({
    isMocked,
    mockFailSave: mockFail === "save",
  });

  const deleteOfferMutation = useDeleteOffer({
    isMocked,
    mockFailRemove: mockFail === "remove",
  });

  const reportSpecMutation = useReportCatalogSpec(isMocked);

  const priceMutation = useUpdateOfferPrice({
    isMocked,
    onMockMutate: (_id, priceNis) => {
      const snapshot = { offer: offerState, history: mockHistory };
      const nowIso = new Date().toISOString();
      setOfferState((prev) => ({
        ...prev,
        priceNis,
        updatedAt: nowIso,
        priceUpdatedAt: nowIso,
        mockPriceLabel: "قبل قليل",
      }));
      setMockHistory((prev) => [
        {
          id: `mock-price-${Date.now()}`,
          kind: "price",
          timestamp: nowIso,
          priceNis,
          label: `السعر صار ${priceNis} شيكل`,
          mockTimeLabel: "الآن",
        },
        ...prev,
      ]);
      return snapshot;
    },
    onMockRollback: (snap) => {
      if (snap && typeof snap === "object") {
        const prev = snap as {
          offer: MerchantOfferItem;
          history: OfferHistoryTimelineItem[];
        };
        setOfferState(prev.offer);
        setMockHistory(prev.history);
      }
    },
  });

  const availMutation = useConfirmAvailability({
    isMocked,
    onMockMutate: (_id, availabilityStatus) => {
      const snapshot = { offer: offerState, history: mockHistory };
      const nowIso = new Date().toISOString();
      setOfferState((prev) => ({
        ...prev,
        availabilityStatus,
        freshnessTier:
          availabilityStatus === "available" ? "fresh" : prev.freshnessTier,
        lastConfirmedAt: nowIso,
        mockConfirmLabel: "الآن",
      }));
      setMockHistory((prev) => [
        {
          id: `mock-avail-${Date.now()}`,
          kind: "availability",
          timestamp: nowIso,
          availabilityStatus,
          label:
            availabilityStatus === "available"
              ? "تأكد التوفر"
              : "صار غير متوفر",
          mockTimeLabel: "الآن",
        },
        ...prev,
      ]);
      return snapshot;
    },
    onMockRollback: (snap) => {
      if (snap && typeof snap === "object") {
        const prev = snap as {
          offer: MerchantOfferItem;
          history: OfferHistoryTimelineItem[];
        };
        setOfferState(prev.offer);
        setMockHistory(prev.history);
      }
    },
  });

  async function handleSaveDetails(e?: React.FormEvent) {
    e?.preventDefault();
    if (updateDetailsMutation.isPending || imageUpload.uploading) return;

    const gazaNow = getCurrentGazaYearMonth();
    const errors: Record<string, string> = {};
    const trimmedName = customNameAr.trim();

    if (isCustom && !trimmedName) {
      errors.custom_name_ar = "اكتب اسم المنتج";
    } else if (trimmedName.length > MAX_OFFER_NAME_LENGTH) {
      errors.custom_name_ar = "الاسم طويل. اختصره.";
    }

    if (isCustom) {
      for (const field of editableAttrFields) {
        if (field.required && !attrValues[field.key]?.trim()) {
          errors[`attr_${field.key}`] = `${field.labelAr} مطلوب`;
        }
      }
    }

    if (supportsExpiry) {
      if ((expiryMonth && !expiryYear) || (!expiryMonth && expiryYear)) {
        errors.expiry_date = "اختار الشهر والسنة معاً أو خليهم فاضيين";
      } else if (isExpiryBeforeCurrentMonth(expiryMonth, expiryYear, gazaNow)) {
        errors.expiry_date = "التاريخ لازم يكون بالمستقبل";
      }
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaveFailed(false);
    setJustSaved(false);

    const payload: Record<string, unknown> = {};

    if (isCustom) {
      payload.custom_name_ar = trimmedName;
      payload.custom_brand = customBrand.trim() || undefined;
      const cleanedAttrs: Record<string, string> = {};
      for (const field of editableAttrFields) {
        const val = attrValues[field.key]?.trim();
        if (val) {
          cleanedAttrs[field.key] = val;
        }
      }
      payload.custom_attributes = cleanedAttrs;
    } else if (customNameAr !== baseline.customNameAr) {
      payload.custom_name_ar = trimmedName || undefined;
    }

    if ((imageUrl ?? "") !== baseline.imageUrl) {
      payload.image_url = imageUrl;
    }

    if (
      supportsExpiry &&
      (expiryMonth !== baseline.expiryMonth ||
        expiryYear !== baseline.expiryYear)
    ) {
      payload.expiry_date =
        expiryMonth && expiryYear
          ? buildIsoExpiryDate(expiryMonth, expiryYear) ?? null
          : null;
    }

    try {
      const updated = await updateDetailsMutation.mutateAsync({
        offerId: offer.id,
        payload: payload as never,
      });

      if (updated) {
        setOfferState(updated);
      } else {
        setOfferState((prev) => ({
          ...prev,
          name: isCustom && trimmedName ? trimmedName : prev.name,
          customNameAr: trimmedName || null,
          customBrand: customBrand.trim() || null,
          imageUrl,
          expiryDate:
            supportsExpiry && expiryMonth && expiryYear
              ? buildIsoExpiryDate(expiryMonth, expiryYear) ?? null
              : supportsExpiry
                ? null
                : prev.expiryDate,
        }));
      }

      setBaseline({
        customNameAr,
        customBrand: customBrand ?? "",
        attrValuesKey: serializeAttrValues(attrValues),
        expiryMonth,
        expiryYear,
        imageUrl: imageUrl ?? "",
      });
      setJustSaved(true);
      toast.success("انحفظ التعديل.");
    } catch (err) {
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        const backendFields = getFieldErrors(err);
        if (Object.keys(backendFields).length > 0) {
          const nextErrs: Record<string, string> = {};
          if (backendFields.custom_name_ar) {
            nextErrs.custom_name_ar = backendFields.custom_name_ar;
          }
          if (backendFields.custom_brand) {
            nextErrs.custom_brand = backendFields.custom_brand;
          }
          if (backendFields.expiry_date) {
            nextErrs.expiry_date = backendFields.expiry_date;
          }
          if (backendFields.image_url) {
            nextErrs.image_url = backendFields.image_url;
          }
          if (Object.keys(nextErrs).length > 0) {
            setFieldErrors(nextErrs);
            return;
          }
        }
      }
      setSaveFailed(true);
    }
  }

  async function handleSavePrice(_offerId: string, priceNis: number) {
    try {
      const updated = await priceMutation.mutateAsync({
        offerId: offer.id,
        priceNis,
      });
      if (updated && typeof updated === "object" && "price_nis" in updated) {
        setOfferState((prev) => ({
          ...prev,
          priceNis,
          updatedAt: new Date().toISOString(),
          priceUpdatedAt: new Date().toISOString(),
        }));
      }
      toast.success("تم حفظ السعر. وقت تأكيد التوفر ما تغيّر.");
    } catch (err) {
      toast.error("ما قدرنا نحفظ التغيير. القيمة القديمة لسه موجودة.");
      throw err;
    }
  }

  async function handleConfirmAvailability(
    _offerId: string,
    status: "available" | "unavailable",
  ) {
    try {
      await availMutation.mutateAsync({
        offerId: offer.id,
        availabilityStatus: status,
      });
      if (!isMocked) {
        setOfferState((prev) => ({
          ...prev,
          availabilityStatus: status,
          freshnessTier:
            status === "available" ? "fresh" : prev.freshnessTier,
          lastConfirmedAt: new Date().toISOString(),
        }));
      }
      setJustConfirmedAvail(true);
      if (status === "available") {
        toast.success("تم تأكيد التوفر. السعر ووقت تحديثه ما تغيّروا.");
      } else {
        toast.success("صار المنتج غير متوفر. بتقدر ترجّعه بأي وقت.");
      }
    } catch (err) {
      toast.error("ما قدرنا نحفظ التغيير. القيمة القديمة لسه موجودة.");
      throw err;
    }
  }

  async function handleRemoveOffer() {
    try {
      await deleteOfferMutation.mutateAsync({ offerId: offer.id });
      bypassGuardRef.current = true;
      setRemoveDialogOpen(false);
      toast.success("انشال المنتج من متجرك.");
      router.push(backToListHref);
    } catch (err) {
      setRemoveDialogOpen(false);
      const msg =
        err instanceof ApiError
          ? getApiErrorMessage(err.code, err.message)
          : "تعذر إزالة المنتج. حاول مرة ثانية.";
      toast.error(msg);
    }
  }

  async function handleSubmitSpecReport(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = specNoteText.trim();
    if (!trimmed) {
      setSpecError("اكتب شو الغلط بالمواصفات");
      return;
    }
    if (!offer.catalogProductId) return;

    setSpecError("");
    try {
      await reportSpecMutation.mutateAsync({
        catalogProductId: offer.catalogProductId,
        payload: {
          field: specField || "general",
          suggested_value: trimmed.slice(0, 120),
          note: trimmed,
        },
      });
      setSpecDialogOpen(false);
      setSpecNoteText("");
      setSpecField("general");
      toast.success("انبعتت ملاحظتك للإدارة.");
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? getApiErrorMessage(err.code, err.message)
          : "ما قدرنا نبعت الملاحظة. جرّب مرة ثانية.";
      setSpecError(msg);
    }
  }

  const statusVariant = justConfirmedAvail
    ? "available"
    : getOfferStatusVariant(offer);

  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-4">
      {/* Top Back Link */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() =>
            requestLeaveWithGuard(() => {
              bypassGuardRef.current = true;
              router.push(backToListHref);
            })
          }
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 text-button text-text-link hover:underline"
        >
          <DownIcon className="size-4 -rotate-90" />
          <span>رجوع لمنتجاتي</span>
        </button>
      </div>

      {/* Save Failure Alert (edFail) */}
      {saveFailed && (
        <AuthAlert
          variant="error"
          title="ما انحفظ التعديل"
          body="تعديلاتك موجودة. جرّب مرة ثانية."
        />
      )}

      {/* Top Card: Product Summary + Catalog Info Notice */}
      <section className="flex flex-col gap-4 rounded-md border border-border-subtle bg-surface-default p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-1 items-center gap-3.5">
            <ProductThumb src={offer.imageUrl} alt={offer.name} size="lg" />
            <div className="flex min-w-0 flex-1 flex-col items-start gap-1 text-start">
              <h1 dir="auto" className="text-h2 text-text-primary">
                {offer.name}
              </h1>
              {offer.specLine && (
                <SpecLine
                  text={offer.specLine}
                  className="text-body-sm text-text-secondary"
                />
              )}
            </div>
          </div>
          <div className="shrink-0">
            <StatusBadge variant={statusVariant} />
          </div>
        </div>

        {!isCustom && (
          <div className="flex flex-col gap-3 rounded-md border border-status-info/25 bg-status-info-surface p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <span className="mt-0.5 inline-flex shrink-0 text-status-info">
                <InfoIcon className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-label text-status-info">
                  المواصفات من دليل موجود
                </p>
                <p className="mt-0.5 text-body-sm text-text-primary">
                  إذا فيها غلط، ابعت ملاحظة للإدارة. إنت بتعدّل معلومات عرضك بس.
                </p>
              </div>
            </div>

            {offer.catalogProductId && (
              <button
                type="button"
                onClick={() => {
                  setSpecError("");
                  setSpecDialogOpen(true);
                }}
                className="shrink-0 cursor-pointer self-start text-button text-text-link hover:underline sm:self-center"
              >
                ابعت ملاحظة للإدارة
              </button>
            )}
          </div>
        )}
      </section>

      {/* Main Form Card ("عرضك") */}
      <form
        onSubmit={handleSaveDetails}
        noValidate
        className="flex flex-col gap-4 rounded-md border border-border-subtle bg-surface-default p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-h2 text-text-primary">عرضك</h2>
          {justSaved && !isDirty && (
            <span className="inline-flex items-center gap-1.5 text-label text-status-available">
              <CheckCircleIcon className="size-4 shrink-0" />
              <span>انحفظ التعديل</span>
            </span>
          )}
        </div>

        {isCustom ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              label="اسم المنتج"
              required
              value={customNameAr}
              error={fieldErrors.custom_name_ar}
              containerClassName="sm:col-span-2"
              onChange={(e) => {
                setCustomNameAr(e.target.value);
                setJustSaved(false);
                if (fieldErrors.custom_name_ar) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    custom_name_ar: "",
                  }));
                }
              }}
            />

            <TextField
              label="الماركة"
              value={customBrand}
              placeholder="مثلاً Anker"
              error={fieldErrors.custom_brand}
              onChange={(e) => {
                setCustomBrand(e.target.value);
                setJustSaved(false);
                if (fieldErrors.custom_brand) {
                  setFieldErrors((prev) => ({ ...prev, custom_brand: "" }));
                }
              }}
            />

            {editableAttrFields.map((field) => {
              const errKey = `attr_${field.key}`;
              if (field.type === "select" && field.options?.length) {
                return (
                  <Select
                    key={field.key}
                    label={field.labelAr}
                    required={field.required}
                    placeholder="اختار"
                    value={attrValues[field.key] ?? ""}
                    error={fieldErrors[errKey]}
                    options={field.options.map((opt) => ({
                      value: opt,
                      label: opt,
                    }))}
                    onChange={(e) => {
                      setAttrValues((prev) => ({
                        ...prev,
                        [field.key]: e.target.value,
                      }));
                      setJustSaved(false);
                      if (fieldErrors[errKey]) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          [errKey]: "",
                        }));
                      }
                    }}
                  />
                );
              }

              return (
                <TextField
                  key={field.key}
                  type={field.type === "number" ? "number" : "text"}
                  label={field.labelAr}
                  required={field.required}
                  value={attrValues[field.key] ?? ""}
                  placeholder={field.placeholder}
                  error={fieldErrors[errKey]}
                  onChange={(e) => {
                    setAttrValues((prev) => ({
                      ...prev,
                      [field.key]: e.target.value,
                    }));
                    setJustSaved(false);
                    if (fieldErrors[errKey]) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        [errKey]: "",
                      }));
                    }
                  }}
                />
              );
            })}

            {supportsExpiry && (
              <ExpiryMonthYearField
                month={expiryMonth}
                year={expiryYear}
                error={fieldErrors.expiry_date}
                containerClassName="sm:col-span-2"
                onChange={({ month, year, error }) => {
                  setExpiryMonth(month);
                  setExpiryYear(year);
                  setJustSaved(false);
                  setFieldErrors((prev) => ({
                    ...prev,
                    expiry_date: error,
                  }));
                }}
              />
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <TextField
              label="الاسم عندك بالمتجر"
              value={customNameAr}
              placeholder="الاسم المعروض لمتجرك (اختياري)"
              error={fieldErrors.custom_name_ar}
              onChange={(e) => {
                setCustomNameAr(e.target.value);
                setJustSaved(false);
                if (fieldErrors.custom_name_ar) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    custom_name_ar: "",
                  }));
                }
              }}
            />

            {supportsExpiry && (
              <ExpiryMonthYearField
                month={expiryMonth}
                year={expiryYear}
                error={fieldErrors.expiry_date}
                onChange={({ month, year, error }) => {
                  setExpiryMonth(month);
                  setExpiryYear(year);
                  setJustSaved(false);
                  setFieldErrors((prev) => ({
                    ...prev,
                    expiry_date: error,
                  }));
                }}
              />
            )}
          </div>
        )}

        {/* Offer Image Upload (optional) */}
        <ProductImageUpload
          label="صورة من متجرك (اختيارية)"
          dropzoneTitle="اسحب الصورة أو اختارها"
          dropzoneHint="صورة JPG أو PNG"
          imageUrl={imageUrl}
          imageName={imageName}
          uploading={imageUpload.uploading}
          progress={imageUpload.progress}
          uploadingFileName={imageUpload.uploadingFileName}
          error={imageUpload.uploadError}
          fieldError={fieldErrors.image_url}
          onSelectFile={async (file) => {
            setJustSaved(false);
            setFieldErrors((prev) => ({ ...prev, image_url: "" }));
            const uploaded = await imageUpload.uploadImage(file);
            if (uploaded) {
              setImageUrl(uploaded.url);
              setImageName(uploaded.fileName);
            }
          }}
          onRemove={() => {
            setImageUrl(null);
            setImageName("");
            setJustSaved(false);
            imageUpload.clearError();
          }}
        />

        {/* Footer row matching Figma edForm: "إزالة من متجري" at start, "السعر والتوفر" + "حفظ التعديل" at end; mobile stacks with "حفظ التعديل" first */}
        <div className="flex flex-col gap-3 border-t border-border-subtle pt-4 sm:flex-row-reverse sm:items-center sm:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row-reverse sm:items-center">
            <Button
              type="submit"
              variant="primary"
              disabled={
                !isDirty ||
                updateDetailsMutation.isPending ||
                imageUpload.uploading
              }
              className="w-full gap-2 sm:w-auto sm:min-w-36"
            >
              {updateDetailsMutation.isPending ? (
                <>
                  <Spinner size="sm" />
                  <span>جارٍ الحفظ</span>
                </>
              ) : saveFailed ? (
                "إعادة المحاولة"
              ) : (
                "حفظ التعديل"
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => setDrawerOpen(true)}
              className="w-full sm:w-auto"
            >
              السعر والتوفر
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setRemoveDialogOpen(true)}
            className="inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-md px-3 text-button text-status-unavailable transition-colors hover:bg-status-unavailable-surface sm:w-auto"
          >
            إزالة من متجري
          </button>
        </div>
      </form>

      {/* Price & Availability Drawer */}
      <ProductDetailDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        offer={offer}
        isLoading={false}
        historyItems={isMocked ? mockHistory : (historyQuery.data?.items ?? [])}
        historyHasMore={!isMocked && Boolean(historyQuery.data?.hasMore)}
        historyLoading={!isMocked && historyQuery.isLoading}
        historyError={!isMocked && historyQuery.isError}
        onRetryHistory={() => void historyQuery.refetch()}
        onLoadMoreHistory={() => setHistoryLimit((prev) => prev + 10)}
        isSavingPrice={priceMutation.isPending}
        isConfirming={availMutation.isPending}
        isJustConfirmed={justConfirmedAvail}
        listQueryString={listQueryString}
        hideEditAction
        onSavePrice={handleSavePrice}
        onConfirmAvailability={handleConfirmAvailability}
      />

      {/* Spec Report Dialog */}
      <Dialog
        open={specDialogOpen}
        onClose={() => {
          if (!reportSpecMutation.isPending) {
            setSpecDialogOpen(false);
          }
        }}
        title="ابعت ملاحظة للإدارة"
        description="المواصفات من دليل موجود. اكتب شو الغلط والإدارة بتراجعه."
        maxWidthClassName="md:max-w-[460px]"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={reportSpecMutation.isPending}
              onClick={() => setSpecDialogOpen(false)}
              className="w-full md:flex-1"
            >
              إلغاء
            </Button>
            <Button
              type="submit"
              form="catalog-spec-report-form"
              variant="primary"
              disabled={reportSpecMutation.isPending}
              className="w-full gap-2 md:flex-1"
            >
              {reportSpecMutation.isPending ? (
                <>
                  <Spinner size="sm" />
                  <span>جارٍ الإرسال</span>
                </>
              ) : (
                "إرسال الملاحظة"
              )}
            </Button>
          </>
        }
      >
        <form
          id="catalog-spec-report-form"
          onSubmit={handleSubmitSpecReport}
          className="flex flex-col gap-3"
        >
          {offer.specEntries.length > 0 && (
            <Select
              label="المواصفة (اختياري)"
              value={specField}
              options={[
                { value: "general", label: "عام / المواصفات بشكل عام" },
                ...offer.specEntries.map((spec) => ({
                  value: spec.label,
                  label: `${spec.label}: ${spec.value}`,
                })),
              ]}
              onChange={(e) => setSpecField(e.target.value)}
            />
          )}

          <div className="flex flex-col gap-2">
            <label
              htmlFor="spec-report-note"
              className="text-start text-label text-text-primary"
            >
              شو الغلط بالمواصفات؟
              <span aria-hidden="true" className="ms-1 text-status-unavailable">
                *
              </span>
            </label>
            <textarea
              id="spec-report-note"
              rows={3}
              required
              value={specNoteText}
              placeholder="مثلاً: القدرة الصح 65 واط مش 45 واط"
              onChange={(e) => {
                setSpecNoteText(e.target.value);
                if (specError) setSpecError("");
              }}
              className={`w-full rounded-md bg-surface-field p-3 text-start text-input text-text-field placeholder:text-text-field-placeholder focus:outline-none ${
                specError
                  ? "border-2 border-status-unavailable"
                  : "border border-border-default focus:border-2 focus:border-border-focused"
              }`}
            />
            {specError && (
              <p className="text-start text-body-sm text-status-unavailable">
                {specError}
              </p>
            )}
          </div>
        </form>
      </Dialog>

      {/* Remove Offer Confirmation Dialog (edRemove) */}
      <Dialog
        open={removeDialogOpen}
        onClose={() => {
          if (!deleteOfferMutation.isPending) {
            setRemoveDialogOpen(false);
          }
        }}
        title={`إزالة ${offer.name} من متجرك؟`}
        description="بيختفي عرضك عن الناس. المنتج بيضل بالدليل وبتقدر تضيفه مرة ثانية."
        maxWidthClassName="md:max-w-[480px]"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={deleteOfferMutation.isPending}
              onClick={() => setRemoveDialogOpen(false)}
              className="w-full md:flex-1"
            >
              إلغاء
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteOfferMutation.isPending}
              onClick={() => void handleRemoveOffer()}
              className="w-full gap-2 md:flex-1"
            >
              {deleteOfferMutation.isPending ? (
                <>
                  <Spinner size="sm" />
                  <span>جارٍ الإزالة</span>
                </>
              ) : (
                "إزالة المنتج"
              )}
            </Button>
          </>
        }
      />

      {/* Leave Without Saving Dialog (edLeave) */}
      <Dialog
        open={leaveDialogOpen}
        onClose={() => {
          setLeaveDialogOpen(false);
          pendingLeaveActionRef.current = null;
        }}
        title="بدك تطلع بدون حفظ؟"
        description="تعديلاتك على هالمنتج رح تضيع."
        maxWidthClassName="md:max-w-[480px]"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setLeaveDialogOpen(false);
                const action = pendingLeaveActionRef.current;
                pendingLeaveActionRef.current = null;
                action?.();
              }}
              className="w-full md:flex-1"
            >
              خروج بدون حفظ
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                setLeaveDialogOpen(false);
                pendingLeaveActionRef.current = null;
              }}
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

export function EditProductView({ offerId }: { offerId: string }) {
  const searchParams = useSearchParams();
  const isDev = process.env.NODE_ENV !== "production";
  const isMocked = isDev && searchParams.has("mock");
  const mockFail = isDev
    ? parseEditMockFailMode(searchParams.get("mockFail"))
    : null;

  const listQueryString = useMemo(() => {
    const next = new URLSearchParams(searchParams.toString());
    next.delete("mockFail");
    return next.toString();
  }, [searchParams]);

  const backToListHref = listQueryString
    ? `/merchant/products?${listQueryString}`
    : "/merchant/products";

  const offerQuery = useOfferDetail(offerId, { enabled: !isMocked });
  const categoriesQuery = useCatalogCategoriesTree(isMocked);

  const mockOffer = useMemo(
    () => (isMocked ? getEditMockOffer(offerId) : null),
    [isMocked, offerId],
  );

  const offer = isMocked ? mockOffer : (offerQuery.data ?? null);
  const categoryTree = useMemo(
    () => categoriesQuery.data ?? [],
    [categoriesQuery.data],
  );

  if (!isMocked && offerQuery.isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-[880px] flex-col gap-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-44 w-full rounded-md" />
        <Skeleton className="h-96 w-full rounded-md" />
      </div>
    );
  }

  if ((!isMocked && offerQuery.isError) || !offer) {
    return (
      <div className="mx-auto flex w-full max-w-[880px] flex-col gap-4">
        <div className="rounded-md border border-border-subtle bg-surface-default py-12">
          <ErrorState
            title="ما تحمّلت بيانات المنتج"
            description="افحص الإنترنت وجرّب مرة ثانية."
            actionLabel={isMocked ? "رجوع لمنتجاتي" : "إعادة المحاولة"}
            onRetry={
              isMocked
                ? () => undefined
                : () => {
                    void offerQuery.refetch();
                  }
            }
          />
        </div>
      </div>
    );
  }

  return (
    <EditProductContent
      key={offer.id}
      initialOffer={offer}
      categoryTree={categoryTree}
      backToListHref={backToListHref}
      listQueryString={listQueryString}
      isMocked={isMocked}
      mockFail={mockFail}
    />
  );
}
