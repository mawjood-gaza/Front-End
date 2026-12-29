export type MerchantBadgeKey = "myProducts" | "opportunities";

export type AdminBadgeKey =
  | "storeRequests"
  | "storeEdits"
  | "productRequests"
  | "availabilityProofs"
  | "reports"
  | "customProducts";

export type MerchantShellData = {
  storeName: string;
  area: string;
  storeAvatar: string;
  hasUnreadNotifications: boolean;
  badges: Record<MerchantBadgeKey, number>;
};

export type AdminShellData = {
  adminName: string;
  hasUnreadNotifications: boolean;
  badges: Record<AdminBadgeKey, number>;
};

export const merchantShellMock: MerchantShellData = {
  storeName: "متجر الرمال",
  area: "الرمال، غزة",
  storeAvatar: "/images/store-avatar.png",
  hasUnreadNotifications: true,
  badges: {
    myProducts: 3,
    opportunities: 2,
  },
};

export const adminShellMock: AdminShellData = {
  adminName: "إدارة موجود",
  hasUnreadNotifications: true,
  badges: {
    storeRequests: 4,
    storeEdits: 2,
    productRequests: 6,
    availabilityProofs: 3,
    reports: 5,
    customProducts: 3,
  },
};
