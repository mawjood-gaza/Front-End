"use client";

import { useId, useState, type FormEvent } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import {
  buildIsoExpiryDate,
  ExpiryMonthYearField,
  getCurrentGazaYearMonth,
  isExpiryBeforeCurrentMonth,
  parseIsoExpiryToMonthYear,
} from "@/components/merchant/add-product/ExpiryMonthYearField";
import { validateOfferPriceInput } from "@/components/merchant/add-product/PriceAvailabilityStep";
import { Button } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";
import { Select } from "@/components/ui/Select";
import { TextField } from "@/components/ui/TextField";
import type { ApiError } from "@/lib/api/client";
import { getFieldErrors } from "@/lib/api/errors";
import type {
  CategoryAttributeField,
  CategoryTreeNode,
} from "@/lib/merchant/addProductMock";
import {
  buildDraftPatch,
  fieldOf,
  getDraftIssues,
  getFieldTones,
  specValueText,
  type DraftField,
  type ImportDraft,
  type ImportDraftPatch,
} from "@/lib/merchant/importDrafts";
import {
  ATTRIBUTE_LABEL_MAP,
  resolveCategoryAttributeFields,
} from "@/lib/merchant/useAddProduct";

const LOW_CONFIDENCE_HINT = "مش متأكدين من هالمعلومة، راجعها.";

function findCategory(tree: CategoryTreeNode[], id: string) {
  for (const main of tree) {
    if (main.id === id) return { main, sub: null };
    const sub = main.children.find((child) => child.id === id);
    if (sub) return { main, sub };
  }
  return { main: null, sub: null };
}

/** The category's fields, then any other value the file had. Brand is its own field. */
function getSpecFields(
  specs: Record<string, unknown>,
  template: CategoryAttributeField[],
): CategoryAttributeField[] {
  const fromTemplate = template.filter((field) => !field.isBrandField);
  const known = new Set(fromTemplate.map((field) => field.key));
  const extra = Object.keys(specs)
    .filter(
      (key) =>
        !known.has(key) &&
        key.toLowerCase() !== "brand" &&
        specValueText(specs[key]) !== null,
    )
    .map<CategoryAttributeField>((key) => ({
      key,
      labelAr: ATTRIBUTE_LABEL_MAP[key.toLowerCase()] ?? key,
      type: "text",
      required: false,
    }));
  return [...extra, ...fromTemplate];
}

/** Keeps the type a value had: the server sent a number, it gets a number back. */
function parseSpecValue(text: string, original: unknown): unknown {
  if (typeof original === "number" && Number.isFinite(Number(text))) return Number(text);
  if (typeof original === "boolean" && (text === "نعم" || text === "لا")) {
    return text === "نعم";
  }
  return text;
}

/** irEdit. Mounted per draft, so its fields start from that draft. */
export function DraftEditDrawer({
  draft,
  categoryTree,
  saving,
  error,
  onSave,
  onClose,
}: {
  draft: ImportDraft;
  categoryTree: CategoryTreeNode[];
  saving: boolean;
  error: ApiError | null;
  onSave: (patch: ImportDraftPatch) => void;
  onClose: () => void;
}) {
  const formId = useId();
  const [name, setName] = useState(draft.name);
  const [brand, setBrand] = useState(draft.brand);
  const [categoryId, setCategoryId] = useState(draft.categoryId);
  const [priceText, setPriceText] = useState(draft.priceNis?.toString() ?? "");
  const [availability, setAvailability] = useState(draft.availability);
  const [expiry, setExpiry] = useState(() => parseIsoExpiryToMonthYear(draft.expiryDate));
  const [specTexts, setSpecTexts] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      Object.entries(draft.specs).flatMap(([key, value]) => {
        const text = specValueText(value);
        return text === null ? [] : [[key, text]];
      }),
    ),
  );
  /** Fields changed since the last save attempt: their old messages no longer apply. */
  const [touched, setTouched] = useState<ReadonlySet<DraftField>>(new Set());
  const [formErrors, setFormErrors] = useState<Partial<Record<DraftField, string>>>({});

  const { main, sub } = findCategory(categoryTree, categoryId);
  const template = resolveCategoryAttributeFields(main, sub);
  const templateFields = main ? template.fields : [];
  const specFields = getSpecFields(draft.specs, templateFields);
  const showBrand =
    Boolean(draft.brand) || templateFields.some((field) => field.isBrandField);
  const showExpiry = Boolean(draft.expiryDate) || (main !== null && template.supportsExpiry);

  const issues = getDraftIssues(draft);
  const toneOf = getFieldTones(draft);
  const serverErrors: Partial<Record<DraftField, string>> = {};
  for (const [key, message] of Object.entries(getFieldErrors(error))) {
    const field = fieldOf(key);
    if (field) serverErrors[field] ??= message;
  }

  /** Error and warning props of a field: this attempt first, then the import's own. */
  function feedback(field: DraftField): { error?: string; warning?: string } {
    if (touched.has(field)) return {};
    const message = formErrors[field] ?? serverErrors[field];
    if (message) return { error: message };
    const tone = toneOf(field);
    if (tone === "bad") {
      return { error: issues.find((issue) => issue.field === field)?.title };
    }
    return tone === "low" ? { warning: LOW_CONFIDENCE_HINT } : {};
  }

  function touch(field: DraftField) {
    setTouched((prev) => (prev.has(field) ? prev : new Set(prev).add(field)));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;

    const errors: Partial<Record<DraftField, string>> = {};
    if (!name.trim()) errors.name = "اكتب اسم المنتج";
    const price = validateOfferPriceInput(priceText);
    if (!price.valid) errors.price = price.error;
    if (!categoryId && toneOf("category") === "bad") errors.category = "اختار الفئة";
    if (showExpiry) {
      if (Boolean(expiry.month) !== Boolean(expiry.year)) {
        errors.expiry = "اختار الشهر والسنة معاً أو خليهم فاضيين";
      } else if (
        isExpiryBeforeCurrentMonth(expiry.month, expiry.year, getCurrentGazaYearMonth())
      ) {
        errors.expiry = "التاريخ لازم يكون بالمستقبل";
      }
    }
    setFormErrors(errors);
    setTouched(new Set());
    if (Object.keys(errors).length > 0 || price.numeric === undefined) return;

    const specs = { ...draft.specs };
    for (const { key } of specFields) {
      const text = (specTexts[key] ?? "").trim();
      if (text === (specValueText(draft.specs[key]) ?? "")) continue;
      if (text) specs[key] = parseSpecValue(text, draft.specs[key]);
      else delete specs[key];
    }
    const original = parseIsoExpiryToMonthYear(draft.expiryDate);
    const sameExpiry =
      !showExpiry || (original.month === expiry.month && original.year === expiry.year);

    onSave(
      buildDraftPatch(draft, {
        name: name.trim(),
        brand: brand.trim(),
        categoryId,
        specs,
        priceNis: price.numeric,
        availability,
        expiryDate: sameExpiry
          ? draft.expiryDate
          : (buildIsoExpiryDate(expiry.month, expiry.year) ?? null),
      }),
    );
  }

  const categoryOptions = categoryTree.flatMap((node) => [
    { value: node.id, label: node.nameAr },
    ...node.children.map((child) => ({
      value: child.id,
      label: `${node.nameAr}، ${child.nameAr}`,
    })),
  ]);
  if (categoryId && !main) {
    categoryOptions.unshift({ value: categoryId, label: "الفئة الحالية" });
  }

  const specFeedback = feedback("specs");
  const specMessage = specFeedback.error ?? specFeedback.warning;
  const matchTone = toneOf("match");
  const hasFieldErrors = Object.keys(serverErrors).length > 0;

  return (
    <Drawer
      open
      onClose={onClose}
      title="تصحيح المنتج"
      widthClassName="md:w-[480px]"
      footer={
        <div className="flex items-center justify-between gap-3">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            إلغاء
          </Button>
          <Button type="submit" form={formId} loading={saving}>
            حفظ التصحيح
          </Button>
        </div>
      }
    >
      <form
        id={formId}
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
      >
        {error && !hasFieldErrors && (
          <AuthAlert title="ما انحفظ التصحيح" body={error.message} />
        )}

        {draft.status === "needs_fix" && issues.length > 0 && (
          <AuthAlert
            title={issues.map((issue) => issue.title).join("، ")}
            body={issues
              .map((issue) => issue.body)
              .filter(Boolean)
              .join(" ")}
          />
        )}
        {draft.status === "low_confidence" && (
          <AuthAlert
            variant="warning"
            title="في معلومات بدها مراجعة"
            body="راجع الحقول المحددة بالأصفر. إذا كانت صحيحة، احفظ زي ما هي."
          />
        )}

        <TextField
          label="اسم المنتج"
          value={name}
          {...feedback("name")}
          onChange={(e) => {
            setName(e.target.value);
            touch("name");
          }}
        />

        {matchTone && draft.catalogProductId && (
          <div className="flex flex-col gap-2 text-start">
            <span className="text-label text-text-primary">تطابق الدليل</span>
            <p className="rounded-md border-2 border-status-outdated bg-surface-field px-4 py-3 text-body-sm text-text-primary">
              أقرب تطابق. تأكد إنه اسم المنتج ومواصفاته صحيحين قبل الحفظ.
            </p>
          </div>
        )}

        {(specFields.length > 0 || showBrand) && (
          <fieldset
            className={`flex flex-col gap-3 ${
              specMessage
                ? `rounded-md border p-3 ${
                    specFeedback.error
                      ? "border-status-unavailable"
                      : "border-status-outdated"
                  }`
                : ""
            }`}
          >
            <legend className="mb-2 text-start text-label text-text-primary">
              المواصفات
            </legend>
            {specMessage && (
              <p
                className={`text-start text-body-sm ${
                  specFeedback.error ? "text-status-unavailable" : "text-status-outdated"
                }`}
              >
                {specMessage}
              </p>
            )}
            {showBrand && (
              <TextField
                label="الماركة"
                value={brand}
                {...feedback("brand")}
                onChange={(e) => {
                  setBrand(e.target.value);
                  touch("brand");
                }}
              />
            )}
            {specFields.map((field) => {
              const value = specTexts[field.key] ?? "";
              const update = (text: string) => {
                setSpecTexts((prev) => ({ ...prev, [field.key]: text }));
                touch("specs");
              };
              const options = field.options ?? [];
              if (field.type === "select" && options.length > 0) {
                const values =
                  value && !options.includes(value) ? [value, ...options] : options;
                return (
                  <Select
                    key={field.key}
                    label={field.labelAr}
                    value={value}
                    options={[
                      { value: "", label: "بدون تحديد" },
                      ...values.map((option) => ({ value: option, label: option })),
                    ]}
                    onChange={(e) => update(e.target.value)}
                  />
                );
              }
              return (
                <TextField
                  key={field.key}
                  label={field.labelAr}
                  placeholder={field.placeholder}
                  value={value}
                  onChange={(e) => update(e.target.value)}
                />
              );
            })}
          </fieldset>
        )}

        <Select
          label="الفئة"
          placeholder="اختار الفئة"
          value={categoryId}
          options={categoryOptions}
          {...feedback("category")}
          onChange={(e) => {
            setCategoryId(e.target.value);
            touch("category");
          }}
        />

        <TextField
          label="السعر بالشيكل"
          inputMode="decimal"
          placeholder="مثلاً 120"
          value={priceText}
          {...feedback("price")}
          onChange={(e) => {
            setPriceText(e.target.value);
            touch("price");
          }}
        />

        <Select
          label="التوفر"
          value={availability}
          options={[
            { value: "available", label: "متوفر هلأ" },
            { value: "unavailable", label: "غير متوفر" },
          ]}
          {...feedback("availability")}
          onChange={(e) => {
            setAvailability(e.target.value === "available" ? "available" : "unavailable");
            touch("availability");
          }}
        />

        {showExpiry && (
          <ExpiryMonthYearField
            month={expiry.month}
            year={expiry.year}
            error={feedback("expiry").error}
            helperText={feedback("expiry").warning}
            onChange={({ month, year }) => {
              setExpiry({ month, year });
              touch("expiry");
            }}
          />
        )}
      </form>
    </Drawer>
  );
}
