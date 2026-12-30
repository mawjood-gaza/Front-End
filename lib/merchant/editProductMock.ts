import type { MerchantOfferItem } from "@/lib/merchant/offers";
import { createInitialProductsMockState } from "@/lib/merchant/productsMock";

export type EditMockFailMode = "save" | "remove" | "upload";

export function parseEditMockFailMode(
  raw: string | null,
): EditMockFailMode | null {
  if (process.env.NODE_ENV === "production") return null;
  if (raw === "save" || raw === "remove" || raw === "upload") {
    return raw;
  }
  return null;
}

export function getEditMockOffer(offerId: string): MerchantOfferItem | null {
  const daysAgo = (d: number) =>
    new Date(Date.now() - d * 86_400_000).toISOString();

  if (offerId === "mock-1") {
    return {
      id: "mock-1",
      catalogProductId: "mock-cat-usbc-cable",
      isCustom: false,
      name: "كابل شحن USB-C",
      customNameAr: "كابل USB-C متر",
      specLine: "طول 1 متر",
      specEntries: [
        { label: "المنفذ", value: "USB-C", isLtr: true },
        { label: "الطول", value: "1 متر" },
        { label: "الاستخدام", value: "شحن ونقل بيانات" },
      ],
      categoryId: "mock-cat-cables",
      categoryName: "إلكترونيات، كوابل",
      imageUrl: null,
      priceNis: 25,
      availabilityStatus: "available",
      freshnessTier: "stale",
      lastConfirmedAt: daysAgo(5),
      updatedAt: daysAgo(7),
      priceUpdatedAt: daysAgo(7),
      mockPriceLabel: "السعر قبل أسبوع",
      mockConfirmLabel: "قبل 5 أيام",
      supportsExpiry: false,
    };
  }

  if (offerId === "mock-cosmetic") {
    return {
      id: "mock-cosmetic",
      catalogProductId: "mock-cat-sunscreen-50",
      isCustom: false,
      name: "واقي شمس SPF 50",
      customNameAr: null,
      specLine: "حجم 50 مل",
      specEntries: [
        { label: "الحجم", value: "50 مل" },
        { label: "معامل الحماية", value: "SPF 50", isLtr: true },
        { label: "الفئة", value: "التجميل والعناية الشخصية، العناية بالبشرة" },
      ],
      categoryId: "mock-cat-skincare",
      categoryName: "التجميل والعناية الشخصية، العناية بالبشرة",
      imageUrl: null,
      priceNis: 65,
      availabilityStatus: "available",
      freshnessTier: "fresh",
      lastConfirmedAt: daysAgo(1),
      updatedAt: daysAgo(1),
      priceUpdatedAt: daysAgo(1),
      mockPriceLabel: "السعر من أمس",
      mockConfirmLabel: "قبل يوم",
      expiryDate: "2028-08-31",
      supportsExpiry: true,
    };
  }

  if (offerId === "mock-custom") {
    return {
      id: "mock-custom",
      catalogProductId: null,
      isCustom: true,
      name: "شاحن مخصّص 30 واط",
      customNameAr: "شاحن مخصّص 30 واط",
      customBrand: "Baseus",
      customAttributes: {
        model: "CCGAN30",
        port: "USB-C",
        wattage: "30 واط",
      },
      specLine: "Baseus • USB-C • 30 واط",
      specEntries: [
        { label: "الماركة", value: "Baseus", isLtr: true },
        { label: "الموديل", value: "CCGAN30", isLtr: true },
        { label: "المنفذ", value: "USB-C", isLtr: true },
        { label: "القدرة", value: "30 واط" },
      ],
      categoryId: "mock-cat-chargers",
      categoryName: "إلكترونيات، شواحن",
      imageUrl: null,
      priceNis: 95,
      availabilityStatus: "available",
      freshnessTier: "fresh",
      lastConfirmedAt: daysAgo(1),
      updatedAt: daysAgo(2),
      priceUpdatedAt: daysAgo(2),
      mockPriceLabel: "السعر قبل يومين",
      mockConfirmLabel: "قبل يوم",
      supportsExpiry: false,
    };
  }

  const listState = createInitialProductsMockState("1");
  return listState.items.find((item) => item.id === offerId) ?? listState.items[0] ?? null;
}
