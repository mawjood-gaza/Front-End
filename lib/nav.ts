import type { AdminBadgeKey, MerchantBadgeKey } from "@/lib/mock/shell";

export type IconName =
  | "overview"
  | "box"
  | "upload"
  | "req"
  | "store"
  | "bell"
  | "settings"
  | "logout"
  | "edit"
  | "users"
  | "camera"
  | "flag"
  | "pin"
  | "user"
  | "rules"
  | "clock";

export type NavItem<B extends string = string> = {
  label: string;
  href: string;
  icon: IconName;
  badgeKey?: B;
};

export type AdminNavGroup = {
  title?: string;
  items: NavItem<AdminBadgeKey>[];
};

export const merchantPrimaryNav: NavItem<MerchantBadgeKey>[] = [
  { label: "نظرة عامة", href: "/merchant", icon: "overview" },
  {
    label: "منتجاتي",
    href: "/merchant/products",
    icon: "box",
    badgeKey: "myProducts",
  },
  { label: "استيراد المنتجات", href: "/merchant/import", icon: "upload" },
  {
    label: "فرص التوفير",
    href: "/merchant/opportunities",
    icon: "req",
    badgeKey: "opportunities",
  },
  { label: "ملف المتجر", href: "/merchant/store", icon: "store" },
];

export const merchantBottomNav: NavItem<MerchantBadgeKey>[] = [
  {
    label: "الإشعارات",
    href: "/merchant/notifications",
    icon: "bell",
    badgeKey: "notifications",
  },
  { label: "إعدادات الحساب", href: "/merchant/settings", icon: "settings" },
];

export const merchantAllRoutes: NavItem<MerchantBadgeKey>[] = [
  ...merchantPrimaryNav,
  ...merchantBottomNav,
  {
    label: "منتج مخصّص",
    href: "/merchant/products/new/custom",
    icon: "box",
  },
  {
    label: "إضافة منتج",
    href: "/merchant/products/new",
    icon: "box",
  },
  {
    label: "تعديل بده موافقة",
    href: "/merchant/store/changes/new",
    icon: "store",
  },
  {
    label: "تعديل بده موافقة",
    href: "/merchant/store/changes",
    icon: "store",
  },
  {
    label: "إغلاق استثنائي",
    href: "/merchant/store/closures/new",
    icon: "store",
  },
  {
    label: "معلومات المتجر",
    href: "/merchant/store-application",
    icon: "store",
  },
  {
    label: "حالة طلب المتجر",
    href: "/merchant/store-application/status",
    icon: "store",
  },
  {
    label: "تعديل طلب المتجر",
    href: "/merchant/store-application/fix",
    icon: "store",
  },
];

export const adminNavGroups: AdminNavGroup[] = [
  {
    items: [{ label: "نظرة عامة", href: "/admin", icon: "overview" }],
  },
  {
    title: "المراجعة",
    items: [
      {
        label: "طلبات المتاجر",
        href: "/admin/store-applications",
        icon: "store",
        badgeKey: "storeRequests",
      },
      {
        label: "تعديلات المتاجر",
        href: "/admin/store-edits",
        icon: "edit",
        badgeKey: "storeEdits",
      },
      {
        label: "طلبات المنتجات",
        href: "/admin/product-requests",
        icon: "req",
        badgeKey: "productRequests",
      },
      {
        label: "فرص التوفير",
        href: "/admin/opportunities",
        icon: "users",
      },
      {
        label: "إثباتات التوفر",
        href: "/admin/availability-proofs",
        icon: "camera",
        badgeKey: "availabilityProofs",
      },
      {
        label: "البلاغات",
        href: "/admin/reports",
        icon: "flag",
        badgeKey: "reports",
      },
      {
        label: "منتجات مخصصة",
        href: "/admin/custom-products",
        icon: "box",
        badgeKey: "customProducts",
      },
    ],
  },
  {
    title: "البيانات",
    items: [
      { label: "المتاجر", href: "/admin/stores", icon: "store" },
      { label: "دليل المنتجات", href: "/admin/product-catalog", icon: "box" },
      { label: "المناطق", href: "/admin/areas", icon: "pin" },
      { label: "المستهلكين", href: "/admin/consumers", icon: "user" },
      { label: "قواعد المحتوى", href: "/admin/content-rules", icon: "rules" },
    ],
  },
  {
    title: "النظام",
    items: [
      { label: "سجل الإدارة", href: "/admin/audit-log", icon: "clock" },
      { label: "الإعدادات", href: "/admin/settings", icon: "settings" },
    ],
  },
];

export const adminAllRoutes: NavItem<AdminBadgeKey>[] = adminNavGroups.flatMap(
  (group) => group.items,
);

export function getRouteTitle(
  pathname: string,
  routes: NavItem[],
  fallback = "نظرة عامة",
): string {
  const exact = routes.find((route) => route.href === pathname);
  if (exact) return exact.label;

  if (pathname.startsWith("/merchant/products/")) {
    if (pathname.endsWith("/edit")) return "تعديل المنتج";
    return "تفاصيل المنتج";
  }

  if (pathname.startsWith("/merchant/import/") && pathname.endsWith("/review")) {
    return "مراجعة الاستيراد";
  }

  if (pathname.startsWith("/merchant/notifications/clarifications/")) {
    return "طلب توضيح";
  }

  const nested = routes
    .filter((route) => route.href !== "/merchant" && route.href !== "/admin")
    .find((route) => pathname.startsWith(`${route.href}/`));

  return nested ? nested.label : fallback;
}
