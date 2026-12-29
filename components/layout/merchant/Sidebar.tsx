"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  LogoutIcon,
  MenuIcon,
  NavIcon,
  PanelIcon,
} from "@/components/icons/MawjoodIcons";
import { merchantShellMock } from "@/lib/mock/shell";
import {
  merchantBottomNav,
  merchantPrimaryNav,
  type NavItem,
} from "@/lib/nav";
import type { MerchantBadgeKey } from "@/lib/mock/shell";

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/merchant") {
    return pathname === "/merchant";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function MerchantNavLink({
  item,
  active,
  collapsed,
  badge,
}: {
  item: NavItem<MerchantBadgeKey>;
  active: boolean;
  collapsed: boolean;
  badge?: number;
}) {
  if (collapsed) {
    return (
      <Link
        href={item.href}
        title={item.label}
        aria-label={item.label}
        aria-current={active ? "page" : undefined}
        className={`relative flex size-12 shrink-0 items-center justify-center rounded-md transition-colors ${
          active
            ? "bg-surface-header-control text-text-inverse"
            : "text-text-inverse-muted hover:bg-surface-header-control/60 hover:text-text-inverse"
        }`}
      >
        <span className={active ? "text-action-primary" : "text-current"}>
          <NavIcon name={item.icon} />
        </span>
        {active && (
          <span className="absolute start-0 top-3 h-6 w-[3px] rounded-sm bg-action-primary" />
        )}
      </Link>
    );
  }

  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`relative flex h-12 w-full shrink-0 items-center gap-3 rounded-md ps-[14px] pe-3 transition-colors ${
        active
          ? "bg-surface-header-control text-text-inverse"
          : "text-text-inverse-muted hover:bg-surface-header-control/60 hover:text-text-inverse"
      }`}
    >
      <span className={active ? "text-action-primary" : "text-current"}>
        <NavIcon name={item.icon} />
      </span>
      <span className="min-w-0 flex-1 truncate text-start text-label-lg">
        {item.label}
      </span>
      {typeof badge === "number" && badge > 0 && (
        <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-action-primary px-2 py-px text-label-sm text-action-on-primary">
          {badge}
        </span>
      )}
      {active && (
        <span className="absolute start-0 top-3 h-6 w-[3px] rounded-sm bg-action-primary" />
      )}
    </Link>
  );
}

export function MerchantSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      aria-label="القائمة الجانبية للتاجر"
      className={`sticky top-0 flex h-screen shrink-0 flex-col gap-1 border-e border-border-subtle bg-background-header pt-4 pb-6 transition-[width] duration-200 ${
        collapsed ? "w-[72px] items-center px-3" : "w-[256px] items-stretch px-4"
      }`}
    >
      {collapsed ? (
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="توسيع القائمة الجانبية"
          title="توسيع القائمة الجانبية"
          className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-inverse-muted transition-colors hover:bg-surface-header-control hover:text-text-inverse"
        >
          <MenuIcon />
        </button>
      ) : (
        <div className="flex w-full shrink-0 items-center justify-between">
          <Link href="/merchant" className="shrink-0">
            <Image
              src="/images/mawjood-logo.png"
              alt="موجود"
              width={130}
              height={50}
              className="h-[50px] w-[130px] object-contain"
              priority
            />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="طي القائمة الجانبية"
            title="طي القائمة الجانبية"
            className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-inverse-muted transition-colors hover:bg-surface-header-control hover:text-text-inverse"
          >
            <PanelIcon />
          </button>
        </div>
      )}

      <div className="h-4 w-2 shrink-0" />

      <nav className="flex w-full flex-col gap-1">
        {merchantPrimaryNav.map((item) => (
          <MerchantNavLink
            key={item.href}
            item={item}
            active={isRouteActive(pathname, item.href)}
            collapsed={collapsed}
            badge={
              item.badgeKey
                ? merchantShellMock.badges[item.badgeKey]
                : undefined
            }
          />
        ))}
      </nav>

      <div className="flex-1" />

      <div className="h-px w-full shrink-0 bg-border-default" />
      <div className="h-1 w-2 shrink-0" />

      <nav className="flex w-full flex-col gap-1">
        {merchantBottomNav.map((item) => (
          <MerchantNavLink
            key={item.href}
            item={item}
            active={isRouteActive(pathname, item.href)}
            collapsed={collapsed}
          />
        ))}

        {collapsed ? (
          <button
            type="button"
            onClick={() => router.push("/login")}
            aria-label="تسجيل الخروج"
            title="تسجيل الخروج"
            className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-inverse-muted transition-colors hover:bg-surface-header-control/60 hover:text-text-inverse"
          >
            <LogoutIcon />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => router.push("/login")}
            className="flex h-12 w-full shrink-0 cursor-pointer items-center gap-3 rounded-md ps-[14px] pe-3 text-text-inverse-muted transition-colors hover:bg-surface-header-control/60 hover:text-text-inverse"
          >
            <span className="inline-flex size-5 shrink-0 items-center justify-center">
              <LogoutIcon />
            </span>
            <span className="flex-1 text-start text-label-lg">تسجيل الخروج</span>
          </button>
        )}
      </nav>
    </aside>
  );
}
