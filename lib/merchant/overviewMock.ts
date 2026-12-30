import {
  getOfferStatusVariant,
  type MerchantOfferItem,
} from "@/lib/merchant/offers";

export { getOfferStatusVariant };

export type OverviewMockMode =
  | "1"
  | "new"
  | "clear"
  | "noopp"
  | "part"
  | "load"
  | "net";

export type DashboardOfferItem = MerchantOfferItem;

export type DashboardOpportunityItem = {
  id: string;
  productName: string;
  specLine: string;
  imageUrl: string | null;
  areaName: string;
  deadlineIso: string;
  mockDeadlineLabel?: string;
  requesterCount: number;
};

export type DashboardUpdateKind =
  | "approved"
  | "clarification"
  | "pending"
  | "import"
  | "generic";

export type DashboardUpdateItem = {
  id: string;
  title: string;
  timeLabel: string;
  kind: DashboardUpdateKind;
  href: string | null;
  isRead: boolean;
};

export type DashboardCounts = {
  offersTotal: number;
  needsConfirmation: number;
  newOpportunities: number;
  unreadNotifications: number;
};

const VALID_MOCK_MODES: readonly OverviewMockMode[] = [
  "1",
  "new",
  "clear",
  "noopp",
  "part",
  "load",
  "net",
];

export function parseOverviewMockMode(raw: string | null): OverviewMockMode | null {
  if (process.env.NODE_ENV === "production") return null;
  if (!raw) return null;
  if (raw === "closed") return "1";
  return (VALID_MOCK_MODES as readonly string[]).includes(raw)
    ? (raw as OverviewMockMode)
    : null;
}

export type MockOverviewState = {
  counts: DashboardCounts;
  needsConfirmation: DashboardOfferItem[];
  opportunities: DashboardOpportunityItem[];
  updates: DashboardUpdateItem[];
  recentOffers: DashboardOfferItem[];
};

export function createInitialMockState(mode: OverviewMockMode): MockOverviewState {
  const now = Date.now();
  const daysAgo = (d: number) => new Date(now - d * 86_400_000).toISOString();
  const minsAgo = (m: number) => new Date(now - m * 60_000).toISOString();
  const daysAhead = (d: number) => new Date(now + d * 86_400_000).toISOString();

  const opportunities: DashboardOpportunityItem[] =
    mode === "noopp"
      ? []
      : [
          {
            id: "mock-opp-1",
            productName: "شاحن سامسونج أصلي 45 واط",
            specLine: "Samsung • USB-C • 45W",
            imageUrl: "/images/product-s25.png",
            areaName: "تل الهوى، غزة",
            deadlineIso: daysAhead(8),
            mockDeadlineLabel: "8 أيام",
            requesterCount: 12,
          },
          {
            id: "mock-opp-2",
            productName: "شاحن سامسونج 65 واط",
            specLine: "Samsung • USB-C • 65W",
            imageUrl: null,
            areaName: "الرمال، غزة",
            deadlineIso: new Date(now).toISOString(),
            mockDeadlineLabel: "اليوم",
            requesterCount: 5,
          },
        ];

  if (mode === "new") {
    return {
      counts: {
        offersTotal: 0,
        needsConfirmation: 0,
        newOpportunities: opportunities.length,
        unreadNotifications: 1,
      },
      needsConfirmation: [],
      opportunities,
      updates: [],
      recentOffers: [],
    };
  }

  const needsConfirmation: DashboardOfferItem[] =
    mode === "clear"
      ? []
      : [
          {
            id: "mock-offer-cable",
            name: "كابل شحن USB-C",
            specLine: "طول 1 متر",
            specEntries: [],
            categoryId: "cat-cables",
            categoryName: "إلكترونيات",
            imageUrl: "/images/product-cable.png",
            priceNis: 25,
            availabilityStatus: "available",
            freshnessTier: "stale",
            lastConfirmedAt: daysAgo(5),
            updatedAt: daysAgo(7),
            mockPriceLabel: "السعر قبل أسبوع",
            mockConfirmLabel: "تأكّد قبل 5 أيام",
          },
          {
            id: "mock-offer-buds",
            name: "سماعات لاسلكية",
            specLine: "بلوتوث",
            specEntries: [],
            categoryId: "cat-audio",
            categoryName: "إلكترونيات",
            imageUrl: "/images/product-buds.png",
            priceNis: 165,
            availabilityStatus: "available",
            freshnessTier: "unconfirmed",
            lastConfirmedAt: daysAgo(20),
            updatedAt: daysAgo(20),
            mockPriceLabel: "السعر قبل 20 يوم",
            mockConfirmLabel: "تأكّد قبل 20 يوم",
          },
          {
            id: "mock-offer-wired",
            name: "سماعات سلكية",
            specLine: "منفذ USB-C",
            specEntries: [],
            categoryId: "cat-audio",
            categoryName: "إلكترونيات",
            imageUrl: null,
            priceNis: 40,
            availabilityStatus: "available",
            freshnessTier: "stale",
            lastConfirmedAt: daysAgo(9),
            updatedAt: daysAgo(9),
            mockPriceLabel: "السعر قبل 9 أيام",
            mockConfirmLabel: "تأكّد قبل 9 أيام",
          },
        ];

  const recentOffers: DashboardOfferItem[] = [
    {
      id: "mock-recent-s25",
      name: "شاحن سامسونج 25 واط",
      specLine: "",
      specEntries: [],
      categoryId: "cat-chargers",
      categoryName: "إلكترونيات",
      imageUrl: "/images/product-s25.png",
      priceNis: 120,
      availabilityStatus: "available",
      freshnessTier: "fresh",
      lastConfirmedAt: minsAgo(15),
      updatedAt: minsAgo(15),
      mockRecentEventLabel: "تأكّد التوفر قبل 15 دقيقة",
    },
    {
      id: "mock-recent-anker",
      name: "شاحن Anker 20 واط",
      specLine: "",
      specEntries: [],
      categoryId: "cat-chargers",
      categoryName: "إلكترونيات",
      imageUrl: "/images/product-anker.png",
      priceNis: 85,
      availabilityStatus: "available",
      freshnessTier: "fresh",
      lastConfirmedAt: minsAgo(20),
      updatedAt: minsAgo(20),
      mockRecentEventLabel: "تأكّد التوفر قبل 20 دقيقة",
    },
    {
      id: "mock-recent-pb",
      name: "باور بانك Anker",
      specLine: "",
      specEntries: [],
      categoryId: "cat-electronics",
      categoryName: "إلكترونيات",
      imageUrl: null,
      priceNis: 90,
      availabilityStatus: "available",
      freshnessTier: "fresh",
      lastConfirmedAt: daysAgo(1),
      updatedAt: minsAgo(120),
      mockRecentEventLabel: "تحدّث السعر اليوم",
    },
    {
      id: "mock-recent-lightning",
      name: "كابل شحن Lightning",
      specLine: "",
      specEntries: [],
      categoryId: "cat-cables",
      categoryName: "إلكترونيات",
      imageUrl: null,
      priceNis: 30,
      availabilityStatus: "available",
      freshnessTier: "fresh",
      lastConfirmedAt: daysAgo(1),
      updatedAt: daysAgo(1),
      mockRecentEventLabel: "تأكّد التوفر أمس",
    },
    {
      id: "mock-recent-s45",
      name: "شاحن سامسونج 45 واط",
      specLine: "",
      specEntries: [],
      categoryId: "cat-chargers",
      categoryName: "إلكترونيات",
      imageUrl: "/images/product-s25.png",
      priceNis: 150,
      availabilityStatus: "unavailable",
      freshnessTier: "fresh",
      lastConfirmedAt: daysAgo(2),
      updatedAt: daysAgo(2),
      mockRecentEventLabel: "صار غير متوفر قبل يومين",
    },
  ];

  const updates: DashboardUpdateItem[] = [
    {
      id: "mock-upd-1",
      title: "تم اعتماد توفر شاحن Anker 20 واط",
      timeLabel: "اليوم 9:40",
      kind: "approved",
      href: "/merchant/products",
      isRead: false,
    },
    {
      id: "mock-upd-2",
      title: "توضيح مطلوب لسعر السماعات",
      timeLabel: "اليوم 11:05، بانتظار ردّك",
      kind: "clarification",
      href: "/merchant/notifications",
      isRead: false,
    },
    {
      id: "mock-upd-3",
      title: "تعديل موقع المتجر قيد المراجعة",
      timeLabel: "قبل يومين",
      kind: "pending",
      href: "/merchant/store",
      isRead: true,
    },
    {
      id: "mock-upd-4",
      title: "‏8 مسودات استيراد جاهزة للمراجعة",
      timeLabel: "أمس",
      kind: "import",
      href: "/merchant/import",
      isRead: true,
    },
  ];

  return {
    counts: {
      offersTotal: 8,
      needsConfirmation: needsConfirmation.length,
      newOpportunities: opportunities.length,
      unreadNotifications: 2,
    },
    needsConfirmation,
    opportunities,
    updates,
    recentOffers,
  };
}
