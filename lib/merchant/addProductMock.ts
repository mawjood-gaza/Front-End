import type { OfferSpecEntry } from "@/lib/merchant/offers";

export type CatalogProductItem = {
  id: string;
  categoryId: string;
  categoryLabel: string;
  nameAr: string;
  nameEn: string;
  brand: string | null;
  imageUrl: string | null;
  specLine: string;
  specEntries: OfferSpecEntry[];
  existingOfferId: string | null;
};

export type CategoryAttributeField = {
  key: string;
  labelAr: string;
  type: "text" | "number" | "select";
  options?: string[];
  required: boolean;
  unit?: string | null;
  placeholder?: string;
  isBrandField?: boolean;
};

export type CategoryTreeNode = {
  id: string;
  parentId: string | null;
  slug: string;
  nameAr: string;
  nameEn: string;
  supportsExpiry: boolean;
  attributesSchema: CategoryAttributeField[];
  children: CategoryTreeNode[];
};

export const MOCK_CATALOG_PRODUCTS: CatalogProductItem[] = [
  {
    id: "mock-cat-samsung-25w",
    categoryId: "mock-cat-chargers",
    categoryLabel: "إلكترونيات، شواحن",
    nameAr: "شاحن سامسونج 25 واط",
    nameEn: "Samsung 25W USB-C Charger",
    brand: "Samsung",
    imageUrl: null,
    specLine: "Samsung، منفذ USB-C",
    specEntries: [
      { label: "القدرة", value: "25 واط" },
      { label: "المنفذ", value: "USB-C", isLtr: true },
      { label: "المحتويات", value: "شاحن بدون كابل" },
      { label: "الفئة", value: "إلكترونيات، شواحن" },
    ],
    existingOfferId: null,
  },
  {
    id: "mock-cat-samsung-45w",
    categoryId: "mock-cat-chargers",
    categoryLabel: "إلكترونيات، شواحن",
    nameAr: "شاحن سامسونج 45 واط",
    nameEn: "Samsung 45W USB-C Charger",
    brand: "Samsung",
    imageUrl: null,
    specLine: "Samsung، 45 واط • USB-C",
    specEntries: [
      { label: "القدرة", value: "45 واط" },
      { label: "المنفذ", value: "USB-C", isLtr: true },
      { label: "المحتويات", value: "شاحن مع كابل USB-C" },
      { label: "الفئة", value: "إلكترونيات، شواحن" },
    ],
    existingOfferId: "mock-offer-2",
  },
  {
    id: "mock-cat-usbc-cable",
    categoryId: "mock-cat-cables",
    categoryLabel: "إلكترونيات، كوابل",
    nameAr: "كابل شحن USB-C",
    nameEn: "Anker USB-C Charging Cable",
    brand: "Anker",
    imageUrl: null,
    specLine: "Anker، طول 1 متر • USB-C",
    specEntries: [
      { label: "الطول", value: "1 متر" },
      { label: "المنفذ", value: "USB-C", isLtr: true },
      { label: "الاستخدام", value: "شحن ونقل بيانات" },
      { label: "الفئة", value: "إلكترونيات، كوابل" },
    ],
    existingOfferId: null,
  },
  {
    id: "mock-cat-anker-20w",
    categoryId: "mock-cat-chargers",
    categoryLabel: "إلكترونيات، شواحن",
    nameAr: "شاحن Anker 20 واط",
    nameEn: "Anker 20W USB-C Charger",
    brand: "Anker",
    imageUrl: null,
    specLine: "Anker، منفذ USB-C • 20 واط",
    specEntries: [
      { label: "القدرة", value: "20 واط" },
      { label: "المنفذ", value: "USB-C", isLtr: true },
      { label: "المحتويات", value: "رأس شاحن" },
      { label: "الفئة", value: "إلكترونيات، شواحن" },
    ],
    existingOfferId: null,
  },
  {
    id: "mock-cat-baseus-car-30w",
    categoryId: "mock-cat-chargers",
    categoryLabel: "إلكترونيات، شواحن",
    nameAr: "شاحن سيارة USB-C 30 واط",
    nameEn: "Baseus Car Charger 30W",
    brand: "Baseus",
    imageUrl: null,
    specLine: "Baseus، منفذ USB-C + USB-A",
    specEntries: [
      { label: "القدرة", value: "30 واط" },
      { label: "المنفذ", value: "USB-C + USB-A", isLtr: true },
      { label: "الفئة", value: "إلكترونيات، شواحن" },
    ],
    existingOfferId: null,
  },
];

export const MOCK_CATEGORY_TREE: CategoryTreeNode[] = [
  {
    id: "mock-cat-electronics",
    parentId: null,
    slug: "electronics",
    nameAr: "إلكترونيات",
    nameEn: "Electronics",
    supportsExpiry: false,
    attributesSchema: [],
    children: [
      {
        id: "mock-cat-chargers",
        parentId: "mock-cat-electronics",
        slug: "chargers",
        nameAr: "شواحن",
        nameEn: "Chargers",
        supportsExpiry: false,
        attributesSchema: [],
        children: [],
      },
      {
        id: "mock-cat-cables",
        parentId: "mock-cat-electronics",
        slug: "cables",
        nameAr: "كوابل",
        nameEn: "Cables",
        supportsExpiry: false,
        attributesSchema: [],
        children: [],
      },
      {
        id: "mock-cat-headphones",
        parentId: "mock-cat-electronics",
        slug: "headphones",
        nameAr: "سماعات",
        nameEn: "Headphones",
        supportsExpiry: false,
        attributesSchema: [],
        children: [],
      },
      {
        id: "mock-cat-powerbanks",
        parentId: "mock-cat-electronics",
        slug: "powerbanks",
        nameAr: "بنوك طاقة",
        nameEn: "Power Banks",
        supportsExpiry: false,
        attributesSchema: [],
        children: [],
      },
    ],
  },
  {
    id: "mock-cat-beauty",
    parentId: null,
    slug: "beauty-personal-care",
    nameAr: "التجميل والعناية الشخصية",
    nameEn: "Beauty & Personal Care",
    supportsExpiry: true,
    attributesSchema: [],
    children: [
      {
        id: "mock-cat-skincare",
        parentId: "mock-cat-beauty",
        slug: "skincare",
        nameAr: "العناية بالبشرة",
        nameEn: "Skincare",
        supportsExpiry: true,
        attributesSchema: [],
        children: [],
      },
      {
        id: "mock-cat-haircare",
        parentId: "mock-cat-beauty",
        slug: "haircare",
        nameAr: "العناية بالشعر",
        nameEn: "Haircare",
        supportsExpiry: true,
        attributesSchema: [],
        children: [],
      },
      {
        id: "mock-cat-perfumes",
        parentId: "mock-cat-beauty",
        slug: "perfumes",
        nameAr: "عطور",
        nameEn: "Perfumes",
        supportsExpiry: true,
        attributesSchema: [],
        children: [],
      },
    ],
  },
];

export const ELECTRONICS_FALLBACK_FIELDS: CategoryAttributeField[] = [
  {
    key: "brand",
    labelAr: "الماركة",
    type: "text",
    required: false,
    placeholder: "مثلاً Anker",
    isBrandField: true,
  },
  {
    key: "model",
    labelAr: "الموديل (اختياري)",
    type: "text",
    required: false,
    placeholder: "رقم الموديل",
  },
  {
    key: "port",
    labelAr: "المنفذ والتوافق",
    type: "text",
    required: false,
    placeholder: "مثلاً USB-C",
  },
  {
    key: "wattage",
    labelAr: "القدرة أو السعة",
    type: "text",
    required: false,
    placeholder: "مثلاً 25 واط",
  },
];

export const BEAUTY_FALLBACK_FIELDS: CategoryAttributeField[] = [
  {
    key: "brand",
    labelAr: "الماركة",
    type: "text",
    required: false,
    placeholder: "مثلاً CeraVe",
    isBrandField: true,
  },
  {
    key: "volume",
    labelAr: "الحجم",
    type: "text",
    required: false,
    placeholder: "50 مل",
  },
  {
    key: "target_type",
    labelAr: "نوع البشرة أو الشعر (اختياري)",
    type: "text",
    required: false,
    placeholder: "لجميع الأنواع",
  },
];

export function filterMockCatalogSearch(query: string): {
  exactMatches: CatalogProductItem[];
  nearMatches: CatalogProductItem[];
} {
  const normalized = query.trim().toLowerCase();
  if (!normalized || normalized.length < 2) {
    return { exactMatches: [], nearMatches: [] };
  }

  // Explicit test query mentioned in requirements -> empty (adNone)
  if (normalized.includes("مغناطيسي") || normalized.includes("للساعة")) {
    return { exactMatches: [], nearMatches: [] };
  }

  const exactMatches: CatalogProductItem[] = [];
  const nearMatches: CatalogProductItem[] = [];

  for (const item of MOCK_CATALOG_PRODUCTS) {
    const haystack = `${item.nameAr} ${item.nameEn} ${item.brand ?? ""} ${item.specLine}`.toLowerCase();
    if (haystack.includes(normalized)) {
      exactMatches.push(item);
    } else {
      const tokens = normalized.split(/\s+/).filter((t) => t.length >= 2);
      if (tokens.some((token) => haystack.includes(token))) {
        nearMatches.push(item);
      }
    }
  }

  // In mock mode, searching "سامسونج" also shows Anker/cable as near matches like Figma adResults
  if (exactMatches.length > 0 && nearMatches.length === 0) {
    for (const item of MOCK_CATALOG_PRODUCTS) {
      if (!exactMatches.some((e) => e.id === item.id) && nearMatches.length < 2) {
        nearMatches.push(item);
      }
    }
  }

  return { exactMatches, nearMatches };
}
