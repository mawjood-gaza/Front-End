"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { DownIcon } from "@/components/icons/MawjoodIcons";
import {
  PriceAvailabilityStep,
  type PriceAvailabilityValue,
} from "@/components/merchant/add-product/PriceAvailabilityStep";
import { ProductImageUpload } from "@/components/merchant/add-product/ProductImageUpload";
import {
  ProductReviewStep,
  type PublishFeedbackState,
  type ReviewDetailRow,
} from "@/components/merchant/add-product/ProductReviewStep";
import {
  ProductWizardStepper,
  type ProductWizardStepNumber,
} from "@/components/merchant/add-product/ProductWizardStepper";
import { ProductThumb } from "@/components/merchant/overview/ProductThumb";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { SpecLine } from "@/components/ui/SpecLine";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TextField } from "@/components/ui/TextField";
import type { CatalogProductItem } from "@/lib/merchant/addProductMock";
import {
  createClientIdempotencyKey,
  extractPublishErrorInfo,
  resolveCategoryAttributeFields,
  useCatalogCategoriesTree,
  useCatalogSearch,
  useCreateMerchantOffer,
  useMyCatalogOfferMap,
  useProductImageUpload,
} from "@/lib/merchant/useAddProduct";
import { useStoreAccess } from "@/lib/merchant/useStoreAccess";

const MONTH_OPTIONS = [
  { value: "01", label: "01" },
  { value: "02", label: "02" },
  { value: "03", label: "03" },
  { value: "04", label: "04" },
  { value: "05", label: "05" },
  { value: "06", label: "06" },
  { value: "07", label: "07" },
  { value: "08", label: "08" },
  { value: "09", label: "09" },
  { value: "10", label: "10" },
  { value: "11", label: "11" },
  { value: "12", label: "12" },
];

function getCurrentGazaYearMonth(): { year: number; month: number } {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Gaza",
      year: "numeric",
      month: "numeric",
    }).formatToParts(new Date());
    const yearPart = Number(parts.find((p) => p.type === "year")?.value);
    const monthPart = Number(parts.find((p) => p.type === "month")?.value);
    if (Number.isFinite(yearPart) && Number.isFinite(monthPart)) {
      return { year: yearPart, month: monthPart };
    }
  } catch {
    // Fallback below
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

function isExpiryBeforeCurrentMonth(
  monthStr: string,
  yearStr: string,
  current: { year: number; month: number },
): boolean {
  if (!monthStr || !yearStr) return false;
  const month = Number(monthStr);
  const year = Number(yearStr);
  if (!Number.isFinite(month) || !Number.isFinite(year)) return false;
  return year < current.year || (year === current.year && month < current.month);
}

function buildIsoExpiryDate(month: string, year: string): string | undefined {
  if (!month || !year) return undefined;
  const m = Number(month);
  const y = Number(year);
  if (!Number.isFinite(m) || !Number.isFinite(y)) return undefined;
  const lastDay = new Date(y, m, 0).getDate();
  return `${year}-${month}-${String(lastDay).padStart(2, "0")}`;
}

export function CustomProductFlow() {
  const searchParams = useSearchParams();
  const isDev = process.env.NODE_ENV !== "production";
  const isMocked = isDev && searchParams.has("mock");
  const mockFailPublish =
    isDev && searchParams.get("mockFail") === "publish";
  const initialSearchName = searchParams.get("name")?.trim() ?? "";

  const querySuffix = useMemo(() => {
    if (!isMocked) return "";
    return mockFailPublish ? "?mock=1&mockFail=publish" : "?mock=1";
  }, [isMocked, mockFailPublish]);

  const { store } = useStoreAccess();
  const storeName = store?.name ?? "متجرك";

  const categoriesQuery = useCatalogCategoriesTree(isMocked);
  const offerMapQuery = useMyCatalogOfferMap(isMocked);
  const categoryTree = useMemo(
    () => categoriesQuery.data ?? [],
    [categoriesQuery.data],
  );
  const existingOfferMap = offerMapQuery.data ?? new Map<string, string>();

  const [step, setStep] = useState<ProductWizardStepNumber>(1);
  const [dismissedSimilarity, setDismissedSimilarity] = useState<boolean>(
    initialSearchName.length < 2,
  );
  const [nameAr, setNameAr] = useState<string>(initialSearchName);
  const [mainCategoryId, setMainCategoryId] = useState<string>("");
  const [subCategoryId, setSubCategoryId] = useState<string>("");
  const [attrValues, setAttrValues] = useState<Record<string, string>>({});
  const [expiryMonth, setExpiryMonth] = useState<string>("");
  const [expiryYear, setExpiryYear] = useState<string>("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string>("");

  const [priceAvailability, setPriceAvailability] =
    useState<PriceAvailabilityValue>({
      priceText: "",
      availabilityStatus: "available",
    });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [publishFeedback, setPublishFeedback] =
    useState<PublishFeedbackState | null>(null);
  const [createdOfferId, setCreatedOfferId] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    createClientIdempotencyKey(),
  );

  const gazaNow = useMemo(() => getCurrentGazaYearMonth(), []);
  const yearOptions = useMemo(
    () =>
      Array.from({ length: 8 }, (_, idx) => {
        const yr = String(gazaNow.year + idx);
        return { value: yr, label: yr };
      }),
    [gazaNow.year],
  );
  const monthOptions = useMemo(() => {
    const selectedYear = Number(expiryYear);
    return MONTH_OPTIONS.map((opt) => ({
      ...opt,
      disabled:
        Boolean(expiryYear) &&
        selectedYear === gazaNow.year &&
        Number(opt.value) < gazaNow.month,
    }));
  }, [expiryYear, gazaNow.year, gazaNow.month]);

  // Similar catalog items lookup when entering with ?name=
  const similarityQuery = useCatalogSearch({
    query: !dismissedSimilarity ? initialSearchName : "",
    isMocked,
    categoryTree,
    existingOfferMap,
  });

  const similarItems: CatalogProductItem[] = useMemo(() => {
    if (!similarityQuery.data) return [];
    return [
      ...similarityQuery.data.exactMatches,
      ...similarityQuery.data.nearMatches,
    ].slice(0, 5);
  }, [similarityQuery.data]);

  const showSimilarityStep =
    step === 1 &&
    !dismissedSimilarity &&
    initialSearchName.length >= 2 &&
    (similarityQuery.isLoading || similarItems.length > 0);

  const mainCategory = useMemo(
    () => categoryTree.find((c) => c.id === mainCategoryId) ?? null,
    [categoryTree, mainCategoryId],
  );
  const subCategories = useMemo(
    () => mainCategory?.children ?? [],
    [mainCategory],
  );
  const subCategory = useMemo(
    () => subCategories.find((c) => c.id === subCategoryId) ?? null,
    [subCategories, subCategoryId],
  );

  const attributeConfig = useMemo(
    () => resolveCategoryAttributeFields(mainCategory, subCategory),
    [mainCategory, subCategory],
  );

  const imageUpload = useProductImageUpload(isMocked);
  const createOfferMutation = useCreateMerchantOffer({
    isMocked,
    mockFailPublish,
  });

  const attrSummaryLine = useMemo(() => {
    const parts: string[] = [];
    for (const field of attributeConfig.fields) {
      const val = attrValues[field.key]?.trim();
      if (!val) continue;
      if (field.isBrandField) {
        parts.push(val);
      } else {
        parts.push(`${field.labelAr.replace(" (اختياري)", "")} ${val}`);
      }
    }
    return parts.join("، ");
  }, [attributeConfig.fields, attrValues]);

  function handleValidateInfoAndContinue(e: React.FormEvent) {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (!nameAr.trim()) {
      errors.custom_name_ar = "اكتب اسم المنتج";
    }
    if (!mainCategoryId) {
      errors.main_category = "اختار الفئة الرئيسية";
    }
    if (mainCategory && subCategories.length > 0 && !subCategoryId) {
      errors.sub_category = "اختار الفئة الفرعية";
    }

    for (const field of attributeConfig.fields) {
      if (field.required && !attrValues[field.key]?.trim()) {
        errors[`attr_${field.key}`] = `${field.labelAr} مطلوب`;
      }
    }

    if ((expiryMonth && !expiryYear) || (!expiryMonth && expiryYear)) {
      errors.expiry_date = "اختار الشهر والسنة معاً أو خليهم فاضيين";
    } else if (isExpiryBeforeCurrentMonth(expiryMonth, expiryYear, gazaNow)) {
      errors.expiry_date = "التاريخ لازم يكون بالمستقبل";
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setStep(2);
  }

  function handleResetWizard() {
    setCreatedOfferId(null);
    setPublishFeedback(null);
    setFieldErrors({});
    setStep(1);
    setDismissedSimilarity(true);
    setNameAr("");
    setMainCategoryId("");
    setSubCategoryId("");
    setAttrValues({});
    setExpiryMonth("");
    setExpiryYear("");
    setImageUrl(null);
    setImageName("");
    setPriceAvailability({ priceText: "", availabilityStatus: "available" });
    setIdempotencyKey(createClientIdempotencyKey());
  }

  async function handlePublish() {
    const priceNumeric = Number(priceAvailability.priceText.trim());
    setPublishFeedback(null);
    setFieldErrors({});

    const brandValue = attrValues.brand?.trim() || undefined;
    const customAttributesPayload: Record<string, string> = {};
    for (const field of attributeConfig.fields) {
      if (field.isBrandField) continue;
      const val = attrValues[field.key]?.trim();
      if (val) {
        customAttributesPayload[field.key] = val;
      }
    }

    const expiryIso = attributeConfig.supportsExpiry
      ? buildIsoExpiryDate(expiryMonth, expiryYear)
      : undefined;

    try {
      const created = await createOfferMutation.mutateAsync({
        idempotencyKey,
        payload: {
          custom_name_ar: nameAr.trim(),
          custom_brand: brandValue,
          custom_attributes:
            Object.keys(customAttributesPayload).length > 0
              ? (customAttributesPayload as unknown as Record<string, never>)
              : undefined,
          image_url: imageUrl
            ? (imageUrl as unknown as Record<string, never>)
            : undefined,
          price_nis: priceNumeric,
          availability_status: priceAvailability.availabilityStatus,
          expiry_date: expiryIso,
          visible: true,
        },
      });
      setCreatedOfferId(created.id);
    } catch (error) {
      const parsed = extractPublishErrorInfo(error);
      if (Object.keys(parsed.fieldErrors).length > 0) {
        const mappedErrors: Record<string, string> = {};
        let targetStep: ProductWizardStepNumber = 3;

        if (parsed.fieldErrors.price_nis) {
          mappedErrors.price_nis = parsed.fieldErrors.price_nis;
          targetStep = 2;
        }
        if (parsed.fieldErrors.custom_name_ar) {
          mappedErrors.custom_name_ar = parsed.fieldErrors.custom_name_ar;
          targetStep = 1;
        }
        if (parsed.fieldErrors.custom_brand) {
          mappedErrors.attr_brand = parsed.fieldErrors.custom_brand;
          targetStep = 1;
        }
        if (parsed.fieldErrors.image_url) {
          mappedErrors.image_url =
            parsed.fieldErrors.image_url || "صورة المنتج مطلوبة";
          targetStep = 1;
        }
        if (parsed.fieldErrors.expiry_date) {
          mappedErrors.expiry_date = parsed.fieldErrors.expiry_date;
          targetStep = 1;
        }

        if (targetStep !== 3) {
          setFieldErrors(mappedErrors);
          setStep(targetStep);
          return;
        }
      }

      setPublishFeedback({
        isDuplicate: parsed.isDuplicate,
        existingOfferId: parsed.existingOfferId,
        contentRuleMessage: parsed.contentRuleMessage,
        genericTitle: parsed.genericTitle,
        genericBody: parsed.genericBody,
      });
    }
  }

  const reviewRows: ReviewDetailRow[] = useMemo(() => {
    const rows: ReviewDetailRow[] = [];

    if (mainCategory) {
      rows.push({
        label: "الفئة",
        value: subCategory
          ? `${mainCategory.nameAr}، ${subCategory.nameAr}`
          : mainCategory.nameAr,
      });
    }

    for (const field of attributeConfig.fields) {
      const val = attrValues[field.key]?.trim();
      const cleanLabel = field.labelAr.replace(" (اختياري)", "");
      rows.push({
        label: cleanLabel,
        value: val || "غير محدد",
        isLtr: Boolean(val && /^[A-Za-z0-9\s\-+.]+$/.test(val)),
      });
    }

    if (attributeConfig.supportsExpiry) {
      rows.push({
        label: "تاريخ الانتهاء",
        value:
          expiryMonth && expiryYear
            ? `${expiryMonth}/${expiryYear}`
            : "غير محدد",
        isLtr: Boolean(expiryMonth && expiryYear),
      });
    }

    return rows;
  }, [
    attributeConfig.fields,
    attributeConfig.supportsExpiry,
    attrValues,
    expiryMonth,
    expiryYear,
    mainCategory,
    subCategory,
  ]);

  const maxReachableStep: ProductWizardStepNumber = step;

  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-5">
      {/* Contextual Top Back Link */}
      {!createdOfferId && (
        <div className="flex items-center justify-between gap-2">
          {step === 1 && (
            <Link
              href={`/merchant/products/new${querySuffix}`}
              className="inline-flex items-center gap-1.5 text-label text-text-link hover:underline"
            >
              <DownIcon className="size-4 -rotate-90" />
              <span>رجوع للبحث بالدليل</span>
            </Link>
          )}
          {step === 2 && (
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 text-label text-text-link hover:underline"
            >
              <DownIcon className="size-4 -rotate-90" />
              <span>رجوع للمعلومات</span>
            </button>
          )}
          {step === 3 && (
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1.5 text-label text-text-link hover:underline"
            >
              <DownIcon className="size-4 -rotate-90" />
              <span>رجوع للسعر</span>
            </button>
          )}
        </div>
      )}

      {/* Stepper */}
      {!createdOfferId && (
        <ProductWizardStepper
          currentStep={step}
          maxReachableStep={maxReachableStep}
          onStepClick={(target) => {
            if (target < step) setStep(target);
          }}
        />
      )}

      {/* cuSim — Check similar catalog items before creating custom */}
      {showSimilarityStep ? (
        <section className="flex flex-col gap-4 rounded-md border border-border-subtle bg-surface-default p-4 sm:p-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-h2 text-text-primary">
              قبل ما تضيف، في منتج نفسه؟
            </h1>
            <p className="text-body-sm text-text-secondary">
              اختيار منتج من الدليل بيخلّي متجرك يظهر مع باقي العروض لنفس
              المنتج.
            </p>
          </div>

          {similarityQuery.isLoading ? (
            <div className="divide-y divide-border-subtle rounded-md border border-border-subtle">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 p-3.5"
                >
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-11 rounded-sm" />
                    <div className="flex flex-col gap-1.5">
                      <Skeleton variant="text" className="w-40" />
                      <Skeleton variant="text" className="w-28" />
                    </div>
                  </div>
                  <Skeleton className="h-10 w-20 rounded-md" />
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-hidden rounded-md border border-border-subtle">
              <div className="border-b border-border-subtle bg-surface-elevated/30 px-4 py-2.5">
                <h2 className="text-label text-text-primary">أقرب المنتجات</h2>
              </div>
              <div className="divide-y divide-border-subtle">
                {similarItems.map((item) => {
                  const catalogParams = new URLSearchParams();
                  catalogParams.set("catalogId", item.id);
                  if (isMocked) catalogParams.set("mock", "1");
                  if (mockFailPublish) catalogParams.set("mockFail", "publish");

                  return (
                    <div
                      key={item.id}
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <ProductThumb
                          src={item.imageUrl}
                          alt={item.nameAr}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-label text-text-primary">
                            {item.nameAr}
                          </p>
                          {item.specLine && (
                            <SpecLine
                              text={item.specLine}
                              className="truncate text-body-sm text-text-secondary"
                            />
                          )}
                        </div>
                      </div>

                      {item.existingOfferId ? (
                        <div className="flex items-center gap-2">
                          <StatusBadge
                            variant="available"
                            label="عندك بالقائمة"
                          />
                          <Link
                            href={`/merchant/products/${item.existingOfferId}${querySuffix}`}
                            className="inline-flex h-10 items-center justify-center rounded-md border border-border-strong px-3.5 text-button text-text-primary transition-colors hover:bg-surface-elevated"
                          >
                            فتح منتجك
                          </Link>
                        </div>
                      ) : (
                        <Link
                          href={`/merchant/products/new?${catalogParams.toString()}`}
                          className="inline-flex h-10 items-center justify-center rounded-md border border-border-strong px-4 text-button text-text-primary transition-colors hover:bg-surface-elevated"
                        >
                          هذا هو
                        </Link>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <Button
            type="button"
            variant="primary"
            onClick={() => setDismissedSimilarity(true)}
            className="w-full sm:w-auto sm:self-start"
          >
            ولا واحد منهم، كمّل
          </Button>
        </section>
      ) : null}

      {/* STEP 1 — Custom Info Form (cuInfo) */}
      {step === 1 && !showSimilarityStep && (
        <form
          onSubmit={handleValidateInfoAndContinue}
          noValidate
          className="flex flex-col gap-5 rounded-md border border-border-subtle bg-surface-default p-4 sm:p-6"
        >
          <h1 className="text-h2 text-text-primary">معلومات المنتج</h1>

          <TextField
            label="اسم المنتج"
            required
            value={nameAr}
            placeholder="النوع والماركة والموديل"
            error={fieldErrors.custom_name_ar}
            onChange={(e) => {
              setNameAr(e.target.value);
              if (fieldErrors.custom_name_ar) {
                setFieldErrors((prev) => ({ ...prev, custom_name_ar: "" }));
              }
            }}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="الفئة الرئيسية"
              required
              placeholder="اختار"
              value={mainCategoryId}
              error={fieldErrors.main_category}
              options={categoryTree.map((cat) => ({
                value: cat.id,
                label: cat.nameAr,
              }))}
              onChange={(e) => {
                setMainCategoryId(e.target.value);
                setSubCategoryId("");
                setAttrValues({});
                setExpiryMonth("");
                setExpiryYear("");
                setFieldErrors((prev) => ({
                  ...prev,
                  main_category: "",
                  sub_category: "",
                }));
              }}
            />

            <Select
              label="الفئة الفرعية"
              required={subCategories.length > 0}
              disabled={!mainCategory || subCategories.length === 0}
              placeholder="اختار"
              value={subCategoryId}
              error={fieldErrors.sub_category}
              options={subCategories.map((sub) => ({
                value: sub.id,
                label: sub.nameAr,
              }))}
              onChange={(e) => {
                setSubCategoryId(e.target.value);
                setFieldErrors((prev) => ({ ...prev, sub_category: "" }));
              }}
            />
          </div>

          {/* Dynamic Category Attribute Fields */}
          {mainCategory && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {attributeConfig.fields.map((field) => {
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
                        if (fieldErrors[errKey]) {
                          setFieldErrors((prev) => ({ ...prev, [errKey]: "" }));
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
                      if (fieldErrors[errKey]) {
                        setFieldErrors((prev) => ({ ...prev, [errKey]: "" }));
                      }
                    }}
                  />
                );
              })}

              {attributeConfig.supportsExpiry && (
                <div className="flex flex-col gap-2 sm:col-span-2">
                  <span className="text-start text-label text-text-primary">
                    تاريخ الانتهاء (اختياري)
                  </span>
                  <div className="grid grid-cols-2 gap-3">
                    <Select
                      aria-label="شهر الانتهاء"
                      placeholder="الشهر"
                      value={expiryMonth}
                      options={monthOptions}
                      onChange={(e) => {
                        const nextMonth = e.target.value;
                        setExpiryMonth(nextMonth);
                        setFieldErrors((prev) => ({
                          ...prev,
                          expiry_date: isExpiryBeforeCurrentMonth(
                            nextMonth,
                            expiryYear,
                            gazaNow,
                          )
                            ? "التاريخ لازم يكون بالمستقبل"
                            : "",
                        }));
                      }}
                    />
                    <Select
                      aria-label="سنة الانتهاء"
                      placeholder="السنة"
                      value={expiryYear}
                      options={yearOptions}
                      onChange={(e) => {
                        const nextYear = e.target.value;
                        setExpiryYear(nextYear);
                        setFieldErrors((prev) => ({
                          ...prev,
                          expiry_date: isExpiryBeforeCurrentMonth(
                            expiryMonth,
                            nextYear,
                            gazaNow,
                          )
                            ? "التاريخ لازم يكون بالمستقبل"
                            : "",
                        }));
                      }}
                    />
                  </div>
                  {(() => {
                    const livePastExpiry = isExpiryBeforeCurrentMonth(
                      expiryMonth,
                      expiryYear,
                      gazaNow,
                    )
                      ? "التاريخ لازم يكون بالمستقبل"
                      : "";
                    const resolvedExpiryErr =
                      fieldErrors.expiry_date || livePastExpiry;
                    return (
                      <p
                        className={`text-start text-body-sm ${
                          resolvedExpiryErr
                            ? "text-status-unavailable"
                            : "text-text-secondary"
                        }`}
                      >
                        {resolvedExpiryErr || "بيساعد الزبون، ومش شرط للنشر"}
                      </p>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* Product image upload */}
          <ProductImageUpload
            imageUrl={imageUrl}
            imageName={imageName}
            uploading={imageUpload.uploading}
            progress={imageUpload.progress}
            uploadingFileName={imageUpload.uploadingFileName}
            error={imageUpload.uploadError}
            fieldError={fieldErrors.image_url}
            onSelectFile={async (file) => {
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
              imageUpload.clearError();
            }}
          />

          <div className="flex justify-end pt-1">
            <Button
              type="submit"
              variant="primary"
              disabled={imageUpload.uploading}
              className="w-full sm:w-auto sm:min-w-48"
            >
              التالي: السعر والتوفر
            </Button>
          </div>
        </form>
      )}

      {/* STEP 2 — Price & Availability */}
      {step === 2 && (
        <PriceAvailabilityStep
          productName={nameAr.trim() || "منتج مخصّص"}
          productImageUrl={imageUrl}
          summaryLine={attrSummaryLine}
          value={priceAvailability}
          onChange={(next) => {
            setIdempotencyKey(createClientIdempotencyKey());
            setPublishFeedback(null);
            setFieldErrors((prev) => ({ ...prev, price_nis: "" }));
            setPriceAvailability(next);
          }}
          onBack={() => setStep(1)}
          onNext={() => setStep(3)}
          backLabel="رجوع للمعلومات"
          externalPriceError={fieldErrors.price_nis}
        />
      )}

      {/* STEP 3 — Review & Publish */}
      {step === 3 && (
        <ProductReviewStep
          mode="custom"
          productName={nameAr.trim() || "منتج مخصّص"}
          productImageUrl={imageUrl}
          previewSubtitle={attrSummaryLine}
          storeName={storeName}
          priceNis={Number(priceAvailability.priceText.trim()) || 0}
          availabilityStatus={priceAvailability.availabilityStatus}
          extraRows={reviewRows}
          isPublishing={createOfferMutation.isPending}
          publishError={publishFeedback}
          createdOfferId={createdOfferId}
          onPublish={() => void handlePublish()}
          onBack={() => setStep(2)}
          onAddAnother={handleResetWizard}
        />
      )}
    </div>
  );
}
