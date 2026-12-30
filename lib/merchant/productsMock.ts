import type {
  FlatCategoryOption,
  MerchantOfferItem,
  OfferHistoryTimelineItem,
} from "@/lib/merchant/offers";

export type ProductsMockMode = "1" | "empty" | "load" | "net";

export function parseProductsMockMode(
  raw: string | null,
): ProductsMockMode | null {
  if (process.env.NODE_ENV === "production") return null;
  if (raw === "1" || raw === "empty" || raw === "load" || raw === "net") {
    return raw;
  }
  return null;
}

export const MOCK_PRODUCT_CATEGORIES: FlatCategoryOption[] = [
  { id: "cat-electronics", nameAr: "إلكترونيات" },
  { id: "cat-cables", nameAr: "كوابل" },
  { id: "cat-chargers", nameAr: "شواحن" },
  { id: "cat-audio", nameAr: "سماعات" },
];

export type MockProductsStoreState = {
  items: MerchantOfferItem[];
  histories: Record<string, OfferHistoryTimelineItem[]>;
};

export function createInitialProductsMockState(
  mode: ProductsMockMode,
): MockProductsStoreState {
  if (mode === "empty" || mode === "load" || mode === "net") {
    return { items: [], histories: {} };
  }

  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60_000).toISOString();
  const hoursAgo = (h: number) => new Date(now - h * 3_600_000).toISOString();
  const daysAgo = (d: number) => new Date(now - d * 86_400_000).toISOString();

  const figmaFirst8: MerchantOfferItem[] = [
    {
      id: "mock-p-1",
      name: "كابل شحن USB-C",
      specLine: "طول 1 متر",
      specEntries: [
        { label: "المنفذ", value: "USB-C", isLtr: true },
        { label: "الطول", value: "1 متر" },
        { label: "الاستخدام", value: "شحن ونقل بيانات" },
      ],
      categoryId: "cat-cables",
      categoryName: "إلكترونيات",
      imageUrl: "/images/product-cable.png",
      priceNis: 25,
      availabilityStatus: "available",
      freshnessTier: "stale",
      lastConfirmedAt: daysAgo(5),
      updatedAt: daysAgo(7),
      priceUpdatedAt: daysAgo(7),
      mockPriceLabel: "السعر قبل أسبوع",
      mockConfirmLabel: "قبل 5 أيام",
    },
    {
      id: "mock-p-2",
      name: "سماعات لاسلكية",
      specLine: "بلوتوث",
      specEntries: [
        { label: "الاتصال", value: "بلوتوث 5.3" },
        { label: "الاستخدام", value: "مكالمات وموسيقى" },
      ],
      categoryId: "cat-audio",
      categoryName: "إلكترونيات",
      imageUrl: "/images/product-buds.png",
      priceNis: 165,
      availabilityStatus: "available",
      freshnessTier: "unconfirmed",
      lastConfirmedAt: daysAgo(20),
      updatedAt: daysAgo(20),
      priceUpdatedAt: daysAgo(20),
      mockPriceLabel: "السعر قبل 20 يوم",
      mockConfirmLabel: "قبل 20 يوم",
    },
    {
      id: "mock-p-3",
      name: "سماعات سلكية",
      specLine: "منفذ USB-C",
      specEntries: [
        { label: "المنفذ", value: "USB-C", isLtr: true },
        { label: "الطول", value: "1.2 متر" },
      ],
      categoryId: "cat-audio",
      categoryName: "إلكترونيات",
      imageUrl: null,
      priceNis: 40,
      availabilityStatus: "available",
      freshnessTier: "stale",
      lastConfirmedAt: daysAgo(9),
      updatedAt: daysAgo(9),
      priceUpdatedAt: daysAgo(9),
      mockPriceLabel: "السعر قبل 9 أيام",
      mockConfirmLabel: "قبل 9 أيام",
    },
    {
      id: "mock-p-4",
      name: "شاحن سامسونج 25 واط",
      specLine: "Samsung • USB-C • 25W",
      specEntries: [
        { label: "الماركة", value: "Samsung", isLtr: true },
        { label: "المنفذ", value: "USB-C", isLtr: true },
        { label: "القدرة", value: "25W", isLtr: true },
      ],
      categoryId: "cat-chargers",
      categoryName: "إلكترونيات",
      imageUrl: "/images/product-s25.png",
      priceNis: 120,
      availabilityStatus: "available",
      freshnessTier: "fresh",
      lastConfirmedAt: minsAgo(15),
      updatedAt: daysAgo(1),
      priceUpdatedAt: daysAgo(1),
      mockPriceLabel: "السعر من أمس",
      mockConfirmLabel: "قبل 15 دقيقة",
    },
    {
      id: "mock-p-5",
      name: "شاحن سامسونج 45 واط",
      specLine: "Samsung • USB-C • 45W",
      specEntries: [
        { label: "الماركة", value: "Samsung", isLtr: true },
        { label: "المنفذ", value: "USB-C", isLtr: true },
        { label: "القدرة", value: "45W", isLtr: true },
      ],
      categoryId: "cat-chargers",
      categoryName: "إلكترونيات",
      imageUrl: "/images/product-s25.png",
      priceNis: 150,
      availabilityStatus: "unavailable",
      freshnessTier: "fresh",
      lastConfirmedAt: daysAgo(2),
      updatedAt: daysAgo(3),
      priceUpdatedAt: daysAgo(3),
      mockPriceLabel: "السعر قبل 3 أيام",
      mockConfirmLabel: "قبل يومين",
    },
    {
      id: "mock-p-6",
      name: "باور بانك Anker",
      specLine: "سعة 10000 ملي أمبير",
      specEntries: [
        { label: "الماركة", value: "Anker", isLtr: true },
        { label: "السعة", value: "10000 ملي أمبير" },
      ],
      categoryId: "cat-electronics",
      categoryName: "إلكترونيات",
      imageUrl: null,
      priceNis: 90,
      availabilityStatus: "available",
      freshnessTier: "fresh",
      lastConfirmedAt: hoursAgo(3),
      updatedAt: hoursAgo(4),
      priceUpdatedAt: hoursAgo(4),
      mockPriceLabel: "السعر من اليوم",
      mockConfirmLabel: "قبل 3 ساعات",
    },
    {
      id: "mock-p-7",
      name: "شاحن Anker 20 واط",
      specLine: "Anker • USB-C • 20W",
      specEntries: [
        { label: "الماركة", value: "Anker", isLtr: true },
        { label: "المنفذ", value: "USB-C", isLtr: true },
        { label: "القدرة", value: "20W", isLtr: true },
      ],
      categoryId: "cat-chargers",
      categoryName: "إلكترونيات",
      imageUrl: "/images/product-anker.png",
      priceNis: 85,
      availabilityStatus: "available",
      freshnessTier: "fresh",
      lastConfirmedAt: minsAgo(20),
      updatedAt: daysAgo(4),
      priceUpdatedAt: daysAgo(4),
      mockPriceLabel: "السعر قبل 4 أيام",
      mockConfirmLabel: "قبل 20 دقيقة",
    },
    {
      id: "mock-p-8",
      name: "كابل شحن Lightning",
      specLine: "طول 1 متر",
      specEntries: [
        { label: "المنفذ", value: "Lightning", isLtr: true },
        { label: "الطول", value: "1 متر" },
      ],
      categoryId: "cat-cables",
      categoryName: "إلكترونيات",
      imageUrl: null,
      priceNis: 30,
      availabilityStatus: "available",
      freshnessTier: "fresh",
      lastConfirmedAt: daysAgo(1),
      updatedAt: daysAgo(2),
      priceUpdatedAt: daysAgo(2),
      mockPriceLabel: "السعر قبل يومين",
      mockConfirmLabel: "أمس",
    },
  ];

  const extraProducts: Array<{
    name: string;
    spec: string;
    catId: string;
    price: number;
    unavailable?: boolean;
    minutesAgo: number;
  }> = [
    { name: "شاحن سيارة Anker مزدوج", spec: "Anker • 24W • Dual USB", catId: "cat-chargers", price: 65, minutesAgo: 35 },
    { name: "محول USB-C إلى HDMI", spec: "4K • 60Hz", catId: "cat-cables", price: 55, minutesAgo: 50 },
    { name: "حامل موبايل للسيارة مغناطيسي", spec: "360 درجة", catId: "cat-electronics", price: 35, minutesAgo: 90 },
    { name: "بطارية متنقلة 20000mAh", spec: "PD 22.5W", catId: "cat-electronics", price: 145, minutesAgo: 110 },
    { name: "سماعة رأس سلكية للألعاب", spec: "3.5mm + ميكروفون", catId: "cat-audio", price: 95, minutesAgo: 140 },
    { name: "كابل شحن سريع Type-C طول 2 متر", spec: "طول 2 متر • 60W", catId: "cat-cables", price: 32, minutesAgo: 170 },
    { name: "توصيلة كهرباء ذكية 4 مداخل", spec: "4 مخارج + 2 USB", catId: "cat-electronics", price: 75, unavailable: true, minutesAgo: 220 },
    { name: "شاحن لاسلكي سريع 15 واط", spec: "Qi • 15W", catId: "cat-chargers", price: 80, minutesAgo: 250 },
    { name: "كابل AUX صوتي 1.5 متر", spec: "3.5mm", catId: "cat-cables", price: 18, minutesAgo: 280 },
    { name: "مايكروفون لاسلكي للهاتف", spec: "USB-C • عزل ضجيج", catId: "cat-audio", price: 110, minutesAgo: 310 },
    { name: "فلاش ميموري 64 جيجا", spec: "USB 3.2 • 64GB", catId: "cat-electronics", price: 42, minutesAgo: 360 },
    { name: "قارئ كروت ذاكرة متعدد", spec: "SD / MicroSD / USB-C", catId: "cat-electronics", price: 28, minutesAgo: 420 },
    { name: "راوتر متنقل 4G", spec: "Wi-Fi • بطارية 3000mAh", catId: "cat-electronics", price: 210, minutesAgo: 480 },
    { name: "قاعدة تبريد لابتوب", spec: "مروحتين • USB", catId: "cat-electronics", price: 68, minutesAgo: 540 },
    { name: "حماية شاشة زجاجية iPhone 15", spec: "مقوى 9H", catId: "cat-electronics", price: 22, minutesAgo: 600 },
    { name: "موزع منافذ USB-C أربع منافذ", spec: "4x USB 3.0", catId: "cat-cables", price: 48, minutesAgo: 720 },
  ];

  const remaining16: MerchantOfferItem[] = extraProducts.map((item, idx) => ({
    id: `mock-p-${idx + 9}`,
    name: item.name,
    specLine: item.spec,
    specEntries: [{ label: "المواصفات", value: item.spec }],
    categoryId: item.catId,
    categoryName: "إلكترونيات",
    imageUrl: null,
    priceNis: item.price,
    availabilityStatus: item.unavailable ? "unavailable" : "available",
    freshnessTier: "fresh",
    lastConfirmedAt: minsAgo(item.minutesAgo),
    updatedAt: minsAgo(item.minutesAgo + 20),
    priceUpdatedAt: minsAgo(item.minutesAgo + 20),
  }));

  const items = [...figmaFirst8, ...remaining16];

  const histories: Record<string, OfferHistoryTimelineItem[]> = {
    "mock-p-1": [
      {
        id: "h-1",
        kind: "availability",
        timestamp: daysAgo(5),
        availabilityStatus: "available",
        label: "تأكد التوفر",
        sourceLabel: "تأكيد جماعي",
      },
      {
        id: "h-2",
        kind: "price",
        timestamp: daysAgo(7),
        priceNis: 25,
        previousPriceNis: 28,
        label: "السعر صار 25 شيكل",
        sourceLabel: "تعديل من اللوحة",
        mockDateTimeLabel: "19 ديسمبر، 1:10 م",
      },
      {
        id: "h-3",
        kind: "availability",
        timestamp: daysAgo(12),
        availabilityStatus: "available",
        label: "رجع متوفر",
        sourceLabel: "من صفحة منتجاتي",
      },
      {
        id: "h-4",
        kind: "price",
        timestamp: daysAgo(15),
        priceNis: 28,
        previousPriceNis: 30,
        label: "السعر صار 28 شيكل",
        sourceLabel: "تعديل من اللوحة",
      },
      {
        id: "h-5",
        kind: "availability",
        timestamp: daysAgo(19),
        availabilityStatus: "unavailable",
        label: "صار غير متوفر",
        sourceLabel: "من درج المنتج",
      },
      {
        id: "h-6",
        kind: "availability",
        timestamp: daysAgo(24),
        availabilityStatus: "available",
        label: "تأكد التوفر",
        sourceLabel: "من صفحة منتجاتي",
      },
      {
        id: "h-7",
        kind: "price",
        timestamp: daysAgo(28),
        priceNis: 30,
        previousPriceNis: 32,
        label: "السعر صار 30 شيكل",
        sourceLabel: "تعديل من اللوحة",
      },
      {
        id: "h-8",
        kind: "availability",
        timestamp: daysAgo(31),
        availabilityStatus: "available",
        label: "تأكد التوفر",
        sourceLabel: "من صفحة منتجاتي",
      },
      {
        id: "h-9",
        kind: "price",
        timestamp: daysAgo(35),
        priceNis: 32,
        previousPriceNis: 35,
        label: "السعر صار 32 شيكل",
        sourceLabel: "تعديل من اللوحة",
      },
      {
        id: "h-10",
        kind: "availability",
        timestamp: daysAgo(40),
        availabilityStatus: "available",
        label: "تأكد التوفر",
        sourceLabel: "من صفحة منتجاتي",
      },
      {
        id: "h-11",
        kind: "price",
        timestamp: daysAgo(45),
        priceNis: 35,
        label: "أول سعر 35 شيكل",
        sourceLabel: "عند إضافة المنتج",
      },
      {
        id: "h-12",
        kind: "availability",
        timestamp: daysAgo(50),
        availabilityStatus: "available",
        label: "عند إضافة المنتج",
      },
    ],
  };

  for (const item of items) {
    if (!histories[item.id]) {
      histories[item.id] = [
        {
          id: `h-a-${item.id}`,
          kind: "availability",
          timestamp: item.lastConfirmedAt,
          availabilityStatus: item.availabilityStatus,
          label: "عند إضافة المنتج",
        },
        {
          id: `h-p-${item.id}`,
          kind: "price",
          timestamp: item.priceUpdatedAt ?? item.updatedAt,
          priceNis: item.priceNis,
          label: `أول سعر ${item.priceNis} شيكل`,
          sourceLabel: "عند إضافة المنتج",
        },
      ];
    }
  }

  return { items, histories };
}

export function createSpecialDetailMockOffer(
  id: string,
): { offer: MerchantOfferItem; history: OfferHistoryTimelineItem[] } | null {
  const base = createInitialProductsMockState("1");
  const now = Date.now();
  const daysAgo = (d: number) => new Date(now - d * 86_400_000).toISOString();

  if (id === "mock-1") {
    return {
      offer: base.items[0],
      history: base.histories["mock-p-1"] ?? [],
    };
  }

  if (id === "mock-hidden") {
    const baseBuds = base.items[1];
    return {
      offer: {
        ...baseBuds,
        id: "mock-hidden",
        visible: false,
        hiddenByAdmin: true,
        hiddenReason: "وصلت بلاغات إن السعر بالمتجر مختلف عن المعروض",
        mockDecisionTimeLabel: "اليوم، 12:10 م",
      },
      history: base.histories[baseBuds.id] ?? [],
    };
  }

  if (id === "mock-empty") {
    return {
      offer: {
        ...base.items[2],
        id: "mock-empty",
        mockPriceLabel: "عند إضافة المنتج",
        mockConfirmLabel: "عند إضافة المنتج",
        createdAt: daysAgo(1),
      },
      history: [],
    };
  }

  const found = base.items.find((item) => item.id === id);
  if (!found) return null;

  return {
    offer: found,
    history: base.histories[found.id] ?? [],
  };
}
