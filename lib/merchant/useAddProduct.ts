"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ApiError, apiGet, apiGetAllPages, apiGetList, apiPost } from "@/lib/api/client";
import {
  getApiErrorMessage,
  getSaveErrorMessage,
  matchFieldErrors,
} from "@/lib/api/errors";
import type { components } from "@/lib/api/schema";
import {
  BEAUTY_FALLBACK_FIELDS,
  ELECTRONICS_FALLBACK_FIELDS,
  MOCK_CATALOG_PRODUCTS,
  MOCK_CATEGORY_TREE,
  filterMockCatalogSearch,
  type CatalogProductItem,
  type CategoryAttributeField,
  type CategoryTreeNode,
} from "@/lib/merchant/addProductMock";
import {
  asNonEmptyString,
  type CategoryResponseDto,
  type OfferResponseDto,
  type OfferSpecEntry,
} from "@/lib/merchant/offers";

type CatalogProductResponseDto =
  components["schemas"]["CatalogProductResponseDto"];
type CatalogProductDetailResponseDto =
  components["schemas"]["CatalogProductDetailResponseDto"];
type CategoryAttributeDefinitionDto =
  components["schemas"]["CategoryAttributeDefinitionDto"];
type CreateOfferDto = components["schemas"]["CreateOfferDto"];
type SignedUploadDto = components["schemas"]["SignedUploadResponseDto"];

const ALLOWED_PRODUCT_IMAGE_MIME = ["image/jpeg", "image/png"] as const;
const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024;

export const ATTRIBUTE_LABEL_MAP: Record<string, string> = {
  wattage: "القدرة",
  power: "القدرة",
  port: "المنفذ",
  contents: "المحتويات",
  length: "الطول",
  usage: "الاستخدام",
  capacity: "السعة",
  model: "الموديل",
  compatibility: "التوافق",
  connectivity: "الاتصال",
  color: "اللون",
  volume: "الحجم",
  size: "الحجم",
  target_type: "نوع البشرة أو الشعر",
};

function isMostlyLatin(value: string): boolean {
  return /^[A-Za-z0-9\s•\-+./()]+$/.test(value);
}

export function createClientIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `mw-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function mapAttributeDefinition(
  dto: CategoryAttributeDefinitionDto,
): CategoryAttributeField {
  const unit = asNonEmptyString(dto.unit);
  return {
    key: dto.key,
    labelAr: dto.label_ar,
    type: dto.type,
    options: dto.options,
    required: dto.required,
    unit,
    placeholder: unit ? `مثلاً 25 ${unit}` : undefined,
    isBrandField: dto.key.toLowerCase() === "brand",
  };
}

function mapCategoryNode(dto: CategoryResponseDto): CategoryTreeNode {
  return {
    id: dto.id,
    parentId: asNonEmptyString(dto.parent_id),
    slug: dto.slug,
    nameAr: dto.name_ar,
    nameEn: dto.name_en,
    supportsExpiry: Boolean(dto.supports_expiry),
    attributesSchema: Array.isArray(dto.attributes_schema)
      ? dto.attributes_schema.map(mapAttributeDefinition)
      : [],
    children: Array.isArray(dto.children)
      ? dto.children.filter((c) => c.is_active).map(mapCategoryNode)
      : [],
  };
}

export function buildCategoryPathLookup(
  tree: CategoryTreeNode[],
): Map<string, string> {
  const map = new Map<string, string>();
  for (const main of tree) {
    map.set(main.id, main.nameAr);
    for (const sub of main.children) {
      map.set(sub.id, `${main.nameAr}، ${sub.nameAr}`);
    }
  }
  return map;
}

export function mapCatalogProductDto(
  dto: CatalogProductResponseDto,
  categoryPathMap: Map<string, string>,
  existingOfferMap: Map<string, string>,
): CatalogProductItem {
  const brand = asNonEmptyString(dto.brand);
  const imageUrl =
    asNonEmptyString(dto.image_url) ??
    (Array.isArray(dto.images) && dto.images.length > 0
      ? asNonEmptyString(dto.images[0])
      : null);

  const attrsRecord = (dto.attributes ?? {}) as unknown as Record<string, unknown>;
  const categoryLabel = categoryPathMap.get(dto.category_id) ?? "";

  const specParts: string[] = [];
  if (brand) specParts.push(brand);

  const specEntries: OfferSpecEntry[] = [];
  for (const [rawKey, rawVal] of Object.entries(attrsRecord)) {
    let valStr: string | null = null;
    if (typeof rawVal === "string" && rawVal.trim()) {
      valStr = rawVal.trim();
    } else if (typeof rawVal === "number") {
      valStr = String(rawVal);
    } else if (typeof rawVal === "boolean") {
      valStr = rawVal ? "نعم" : "لا";
    }
    if (!valStr) continue;

    if (specParts.length < 3) {
      specParts.push(valStr);
    }

    const label = ATTRIBUTE_LABEL_MAP[rawKey.toLowerCase()] ?? rawKey;
    specEntries.push({
      label,
      value: valStr,
      isLtr: isMostlyLatin(valStr),
    });
  }

  if (categoryLabel) {
    specEntries.push({
      label: "الفئة",
      value: categoryLabel,
    });
  }

  return {
    id: dto.id,
    categoryId: dto.category_id,
    categoryLabel,
    nameAr: dto.name_ar,
    nameEn: dto.name_en,
    brand,
    imageUrl,
    specLine: specParts.join("، "),
    specEntries,
    existingOfferId: existingOfferMap.get(dto.id) ?? null,
  };
}

export function isBeautyMainCategory(
  mainCategory: CategoryTreeNode | null | undefined,
): boolean {
  if (!mainCategory) return false;
  const hay = `${mainCategory.slug} ${mainCategory.nameEn} ${mainCategory.nameAr}`.toLowerCase();
  return (
    mainCategory.supportsExpiry ||
    hay.includes("beauty") ||
    hay.includes("cosmetic") ||
    hay.includes("skincare") ||
    hay.includes("تجميل") ||
    hay.includes("عناية") ||
    hay.includes("بشرة") ||
    hay.includes("عطور")
  );
}

export function resolveCategoryAttributeFields(
  mainCategory: CategoryTreeNode | null | undefined,
  subCategory: CategoryTreeNode | null | undefined,
): {
  fields: CategoryAttributeField[];
  usesBackendTemplate: boolean;
  supportsExpiry: boolean;
} {
  const subFields = subCategory?.attributesSchema ?? [];
  const mainFields = mainCategory?.attributesSchema ?? [];
  const supportsExpiry =
    Boolean(subCategory?.supportsExpiry) ||
    Boolean(mainCategory?.supportsExpiry) ||
    isBeautyMainCategory(mainCategory);

  if (subFields.length > 0) {
    return {
      fields: subFields,
      usesBackendTemplate: true,
      supportsExpiry,
    };
  }

  if (mainFields.length > 0) {
    return {
      fields: mainFields,
      usesBackendTemplate: true,
      supportsExpiry,
    };
  }

  if (isBeautyMainCategory(mainCategory)) {
    return {
      fields: BEAUTY_FALLBACK_FIELDS,
      usesBackendTemplate: false,
      supportsExpiry: true,
    };
  }

  return {
    fields: ELECTRONICS_FALLBACK_FIELDS,
    usesBackendTemplate: false,
    supportsExpiry,
  };
}

export function useDebouncedValue(value: string, delayMs = 300): string {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

export function useCatalogCategoriesTree(isMocked: boolean) {
  return useQuery<CategoryTreeNode[]>({
    queryKey: ["public", "categories", "tree", isMocked ? "mock" : "live"],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      if (isMocked) {
        return MOCK_CATEGORY_TREE;
      }
      const data = await apiGet<CategoryResponseDto[]>("/categories", {
        query: { tree: true },
      });
      return data.filter((c) => c.is_active).map(mapCategoryNode);
    },
  });
}

export function useMyCatalogOfferMap(isMocked: boolean) {
  return useQuery<Map<string, string>>({
    queryKey: ["merchant", "my-catalog-offer-map", isMocked ? "mock" : "live"],
    staleTime: 30_000,
    queryFn: async ({ signal }) => {
      const map = new Map<string, string>();
      if (isMocked) {
        for (const item of MOCK_CATALOG_PRODUCTS) {
          if (item.existingOfferId) {
            map.set(item.id, item.existingOfferId);
          }
        }
        return map;
      }

      const res = await apiGetAllPages<OfferResponseDto>("/merchant/offers", {
        signal,
      });
      for (const offer of res.data) {
        const catId = asNonEmptyString(offer.catalog_product_id);
        if (catId && !map.has(catId)) {
          map.set(catId, offer.id);
        }
      }
      return map;
    },
  });
}

export function usePopularCatalogProducts({
  primaryCategoryId,
  isMocked,
  categoryTree,
  existingOfferMap,
}: {
  primaryCategoryId?: string | null;
  isMocked: boolean;
  categoryTree: CategoryTreeNode[];
  existingOfferMap: Map<string, string>;
}) {
  return useQuery<CatalogProductItem[]>({
    queryKey: [
      "catalog",
      "popular",
      primaryCategoryId ?? "all",
      isMocked ? "mock" : "live",
    ],
    staleTime: 60_000,
    queryFn: async () => {
      if (isMocked) {
        return MOCK_CATALOG_PRODUCTS.slice(0, 3);
      }

      const pathMap = buildCategoryPathLookup(categoryTree);

      if (primaryCategoryId) {
        const byCategory = await apiGetList<CatalogProductResponseDto>(
          "/catalog/products",
          { query: { page: 1, limit: 5, category_id: primaryCategoryId } },
        );
        if (byCategory.data.length > 0) {
          return byCategory.data.map((dto) =>
            mapCatalogProductDto(dto, pathMap, existingOfferMap),
          );
        }
      }

      const fallback = await apiGetList<CatalogProductResponseDto>(
        "/catalog/products",
        { query: { page: 1, limit: 5 } },
      );
      return fallback.data.map((dto) =>
        mapCatalogProductDto(dto, pathMap, existingOfferMap),
      );
    },
  });
}

export function useCatalogSearch({
  query,
  isMocked,
  categoryTree,
  existingOfferMap,
}: {
  query: string;
  isMocked: boolean;
  categoryTree: CategoryTreeNode[];
  existingOfferMap: Map<string, string>;
}) {
  const trimmed = query.trim();

  return useQuery<{
    exactMatches: CatalogProductItem[];
    nearMatches: CatalogProductItem[];
  }>({
    queryKey: [
      "catalog",
      "search",
      trimmed,
      isMocked ? "mock" : "live",
      existingOfferMap.size,
    ],
    enabled: trimmed.length >= 2,
    staleTime: 30_000,
    queryFn: async () => {
      if (isMocked) {
        await new Promise((resolve) => window.setTimeout(resolve, 250));
        return filterMockCatalogSearch(trimmed);
      }

      const pathMap = buildCategoryPathLookup(categoryTree);
      const res = await apiGetList<CatalogProductResponseDto>(
        "/catalog/products",
        { query: { page: 1, limit: 15, q: trimmed } },
      );

      const items = res.data.map((dto) =>
        mapCatalogProductDto(dto, pathMap, existingOfferMap),
      );

      const lower = trimmed.toLowerCase();
      const exactMatches: CatalogProductItem[] = [];
      const nearMatches: CatalogProductItem[] = [];

      for (const item of items) {
        const hay = `${item.nameAr} ${item.nameEn} ${item.brand ?? ""}`.toLowerCase();
        if (hay.includes(lower)) {
          exactMatches.push(item);
        } else {
          nearMatches.push(item);
        }
      }

      if (exactMatches.length === 0 && nearMatches.length > 0) {
        return {
          exactMatches: nearMatches.slice(0, 4),
          nearMatches: nearMatches.slice(4),
        };
      }

      return { exactMatches, nearMatches };
    },
  });
}

export function useCatalogProductDetail({
  productId,
  initialProduct,
  isMocked,
  categoryTree,
  existingOfferMap,
}: {
  productId: string | null;
  initialProduct: CatalogProductItem | null;
  isMocked: boolean;
  categoryTree: CategoryTreeNode[];
  existingOfferMap: Map<string, string>;
}) {
  return useQuery<CatalogProductItem | null>({
    queryKey: ["catalog", "detail", productId, isMocked ? "mock" : "live"],
    enabled: Boolean(productId),
    initialData: initialProduct ?? undefined,
    staleTime: 60_000,
    queryFn: async () => {
      if (!productId) return null;
      if (isMocked) {
        return (
          MOCK_CATALOG_PRODUCTS.find((p) => p.id === productId) ??
          initialProduct
        );
      }
      const pathMap = buildCategoryPathLookup(categoryTree);
      const res = await apiGet<CatalogProductDetailResponseDto>(
        `/catalog/products/${productId}`,
      );
      return mapCatalogProductDto(res.product, pathMap, existingOfferMap);
    },
  });
}

function uploadProductFileWithProgress(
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
          const url = parsed.secure_url ?? parsed.url;
          if (url) {
            onProgress(100);
            resolve(url);
            return;
          }
        } catch {
          // Fall through
        }
      }
      reject(new Error("UPLOAD_FAILED"));
    };

    xhr.onerror = () => reject(new Error("UPLOAD_FAILED"));
    xhr.send(formData);
  });
}

export function useProductImageUpload(
  isMocked: boolean,
  options?: {
    purpose?: "CUSTOM_ITEM_IMAGE" | "OFFER_IMAGE" | "STORE_LOGO";
    mockFailUpload?: boolean;
    invalidTypeMessage?: string;
    uploadFailedMessage?: string;
  },
) {
  const purpose = options?.purpose ?? "CUSTOM_ITEM_IMAGE";
  const mockFailUpload = Boolean(options?.mockFailUpload);
  const invalidTypeMessage =
    options?.invalidTypeMessage ?? "نوع الملف مش مدعوم. ارفع JPG أو PNG.";
  const uploadFailedMessage =
    options?.uploadFailedMessage ??
    "تعذر رفع الصورة. افحص الإنترنت وجرّب مرة ثانية.";

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadingFileName, setUploadingFileName] = useState("");
  const [uploadError, setUploadError] = useState("");

  async function uploadImage(
    file: File,
  ): Promise<{ url: string; fileName: string } | null> {
    if (uploading) return null;
    setUploadError("");

    const lower = file.name.toLowerCase();
    const validExt =
      lower.endsWith(".jpg") ||
      lower.endsWith(".jpeg") ||
      lower.endsWith(".png");
    const validMime = (ALLOWED_PRODUCT_IMAGE_MIME as readonly string[]).includes(
      file.type,
    );

    if (!validExt && !validMime) {
      setUploadError(invalidTypeMessage);
      return null;
    }

    if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
      setUploadError("الصورة أكبر من الحد المسموح. اختار صورة ثانية.");
      return null;
    }

    setUploading(true);
    setProgress(10);
    setUploadingFileName(file.name);

    try {
      if (isMocked) {
        await new Promise((resolve) => window.setTimeout(resolve, 250));
        if (mockFailUpload) {
          setUploadError(uploadFailedMessage);
          return null;
        }
        setProgress(65);
        await new Promise((resolve) => window.setTimeout(resolve, 200));
        setProgress(100);
        const previewUrl = URL.createObjectURL(file);
        return { url: previewUrl, fileName: file.name };
      }

      const signed = await apiPost<SignedUploadDto>(
        "/media/sign-upload",
        { purpose } satisfies components["schemas"]["SignUploadDto"],
        {
          headers: {
            "Idempotency-Key": createClientIdempotencyKey(),
          },
        },
      );

      if (signed.max_bytes && file.size > signed.max_bytes) {
        setUploadError("الصورة أكبر من الحد المسموح. اختار صورة ثانية.");
        return null;
      }

      const uploadedUrl = await uploadProductFileWithProgress(
        signed,
        file,
        setProgress,
      );
      return { url: uploadedUrl, fileName: file.name };
    } catch (err) {
      if (err instanceof ApiError && /[\u0600-\u06FF]/.test(err.message)) {
        setUploadError(err.message);
      } else {
        setUploadError(uploadFailedMessage);
      }
      return null;
    } finally {
      setUploading(false);
      setUploadingFileName("");
      setProgress(0);
    }
  }

  function clearError() {
    setUploadError("");
  }

  return {
    uploading,
    progress,
    uploadingFileName,
    uploadError,
    uploadImage,
    clearError,
  };
}

export type CreateOfferResult = {
  offerId: string;
  isDuplicate?: boolean;
  existingOfferId?: string | null;
  contentRuleMessage?: string | null;
  fieldErrors?: Record<string, string>;
  genericErrorMessage?: string | null;
};

export function useCreateMerchantOffer({
  isMocked,
  mockFailPublish,
}: {
  isMocked: boolean;
  mockFailPublish: boolean;
}) {
  const queryClient = useQueryClient();
  const [failedOnceInMock, setFailedOnceInMock] = useState(false);

  return useMutation<
    OfferResponseDto,
    ApiError,
    { payload: CreateOfferDto; idempotencyKey: string }
  >({
    mutationFn: async ({ payload, idempotencyKey }) => {
      if (isMocked) {
        await new Promise((resolve) => window.setTimeout(resolve, 650));

        if (mockFailPublish && !failedOnceInMock) {
          setFailedOnceInMock(true);
          throw new ApiError({
            status: 500,
            code: "NETWORK_ERROR",
            message: "ما انتشر المنتج",
          });
        }

        if (payload.catalog_product_id === "mock-cat-samsung-45w") {
          throw new ApiError({
            status: 409,
            code: "DUPLICATE_OFFER",
            message: "هالمنتج موجود بقائمتك من قبل.",
          });
        }

        const now = new Date().toISOString();
        const catalogItem = payload.catalog_product_id
          ? MOCK_CATALOG_PRODUCTS.find((p) => p.id === payload.catalog_product_id)
          : undefined;

        return {
          id: `mock-created-${Date.now()}`,
          store_id: "mock-store-id",
          catalog_product_id: (payload.catalog_product_id ??
            null) as unknown as Record<string, never> | null,
          name_ar: (catalogItem?.nameAr ??
            payload.custom_name_ar ??
            null) as unknown as Record<string, never> | null,
          name_en: (catalogItem?.nameEn ??
            payload.custom_name_en ??
            null) as unknown as Record<string, never> | null,
          brand: (catalogItem?.brand ??
            payload.custom_brand ??
            null) as unknown as Record<string, never> | null,
          category: null,
          specs: {},
          custom_name_ar: (payload.custom_name_ar ??
            null) as unknown as Record<string, never> | null,
          custom_name_en: (payload.custom_name_en ??
            null) as unknown as Record<string, never> | null,
          custom_brand: (payload.custom_brand ?? null) as unknown as Record<
            string,
            never
          > | null,
          custom_attributes: (payload.custom_attributes ??
            null) as unknown as Record<string, never> | null,
          image_url: payload.image_url ?? null,
          price_nis: payload.price_nis,
          availability_status: payload.availability_status,
          freshness_tier:
            payload.availability_status === "available"
              ? "fresh"
              : "unconfirmed",
          last_confirmed_at: now,
          expiry_date: (payload.expiry_date ?? null) as unknown as Record<
            string,
            never
          > | null,
          visible: payload.visible,
          hidden_by_admin: false,
          hidden_reason: null,
          is_draft: false,
          is_custom: !payload.catalog_product_id,
          has_sourcing_priority: false,
          sourcing_priority_until: null,
          merged_into_catalog_product_id: null,
          merged_at: null,
          ai_uncertain_fields: [],
          created_at: now,
          updated_at: now,
        };
      }

      return apiPost<OfferResponseDto>("/merchant/offers", payload, {
        headers: {
          "Idempotency-Key": idempotencyKey,
        },
      });
    },
    onSuccess: () => {
      if (!isMocked) {
        void queryClient.invalidateQueries({ queryKey: ["merchant", "offers"] });
        void queryClient.invalidateQueries({
          queryKey: ["merchant", "dashboard"],
        });
        void queryClient.invalidateQueries({
          queryKey: ["merchant", "my-catalog-offer-map"],
        });
      }
    },
  });
}

const PUBLISH_FIELDS = [
  "price_nis",
  "custom_name_ar",
  "custom_brand",
  "image_url",
  "expiry_date",
] as const;
type PublishField = (typeof PUBLISH_FIELDS)[number];

export function extractPublishErrorInfo(
  error: unknown,
  existingOfferIdFallback?: string | null,
): {
  isDuplicate: boolean;
  existingOfferId: string | null;
  contentRuleMessage: string | null;
  fieldErrors: Partial<Record<PublishField, string>>;
  /** Something was refused that none of fieldErrors covers. */
  hasUnmatchedErrors: boolean;
  genericTitle: string;
  genericBody: string;
} {
  if (error instanceof ApiError) {
    if (
      error.code === "DUPLICATE_OFFER" ||
      (error.status === 409 && error.code !== "INVALID_STATE")
    ) {
      return {
        isDuplicate: true,
        existingOfferId: existingOfferIdFallback ?? null,
        contentRuleMessage: null,
        fieldErrors: {},
        hasUnmatchedErrors: false,
        genericTitle: "عندك بالقائمة",
        genericBody: "هالمنتج مضاف بمتجرك من قبل.",
      };
    }

    if (error.code === "CONTENT_RULE_BLOCKED") {
      return {
        isDuplicate: false,
        existingOfferId: null,
        contentRuleMessage: getApiErrorMessage(error.code, error.message),
        fieldErrors: {},
        hasUnmatchedErrors: false,
        genericTitle: "تعذر نشر المنتج",
        genericBody: getApiErrorMessage(error.code, error.message),
      };
    }

    if (error.code === "VALIDATION_ERROR") {
      const { fields: fieldErrors, hasUnmatched } = matchFieldErrors(
        error,
        PUBLISH_FIELDS,
      );
      if (Object.keys(fieldErrors).length > 0) {
        return {
          isDuplicate: false,
          existingOfferId: null,
          contentRuleMessage: null,
          fieldErrors,
          hasUnmatchedErrors: hasUnmatched,
          genericTitle: "راجع البيانات المدخلة",
          genericBody: getApiErrorMessage(error.code, error.message),
        };
      }
    }
  }

  return {
    isDuplicate: false,
    existingOfferId: null,
    contentRuleMessage: null,
    fieldErrors: {},
    hasUnmatchedErrors: false,
    genericTitle: "ما انتشر المنتج",
    genericBody: getSaveErrorMessage(
      error,
      "معلوماتك محفوظة. جرّب مرة ثانية، وما رح يتكرر المنتج.",
    ),
  };
}
