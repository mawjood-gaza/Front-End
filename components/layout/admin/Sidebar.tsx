"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  NavIcon,
  PanelIcon,
  ShieldIcon,
} from "@/components/icons/MawjoodIcons";
import { adminShellMock, type AdminBadgeKey } from "@/lib/mock/shell";
import { adminNavGroups, type NavItem } from "@/lib/nav";

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/admin") {
    return pathname === "/admin";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function AdminNavLink({
  item,
  active,
  collapsed,
  badge,
}: {
  item: NavItem<AdminBadgeKey>;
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
      className={`relative flex h-12 w-full shrink-0 items-center gap-2.5 rounded-md ps-3 pe-2.5 transition-colors ${
        active
          ? "bg-surface-header-control text-text-inverse"
          : "text-text-inverse-muted hover:bg-surface-header-control/60 hover:text-text-inverse"
      }`}
    >
      <span className={active ? "text-action-primary" : "text-current"}>
        <NavIcon name={item.icon} />
      </span>
      <span className="flex-1 whitespace-nowrap text-start text-label-lg">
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

export function AdminSidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      aria-label="القائمة الجانبية للإدارة"
      className={`sticky top-0 flex h-screen shrink-0 flex-col border-e border-border-subtle bg-background-header px-3 pb-3 transition-[width] duration-200 ${
        collapsed ? "w-[72px] items-center" : "w-[256px] items-stretch"
      }`}
    >
      <div
        className={`flex h-16 w-full shrink-0 items-center ${
          collapsed ? "justify-center" : "justify-between"
        }`}
      >
        {collapsed ? (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="توسيع القائمة الجانبية"
            title="توسيع القائمة الجانبية"
            className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md text-action-primary transition-colors hover:bg-surface-header-control"
          >
            <ShieldIcon className="size-[26px]" />
          </button>
        ) : (
          <>
            <Link href="/admin" className="shrink-0">
              <Image
                src="/images/mawjood-logo.png"
                alt="موجود"
                width={104}
                height={40}
                className="h-10 w-[104px] object-contain"
                priority
              />
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="طي القائمة الجانبية"
              title="طي القائمة الجانبية"
              className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-inverse-muted transition-colors hover:bg-surface-header-control hover:text-text-inverse"
            >
              <PanelIcon />
            </button>
          </>
        )}
      </div>

      <nav
        className={`flex flex-1 flex-col gap-[2px] overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ${
          collapsed ? "items-center" : "items-stretch"
        }`}
      >
        {adminNavGroups.map((group, groupIndex) => (
          <div
            key={group.title ?? "primary"}
            className={`flex flex-col gap-[2px] ${
              collapsed ? "items-center" : "items-stretch"
            }`}
          >
            {collapsed && groupIndex > 0 && (
              <div className="my-1 h-px w-10 shrink-0 bg-border-subtle" />
            )}
            {!collapsed && group.title && (
              <div className="flex w-full items-center px-3 pt-3 pb-1">
                <span className="text-body-sm text-text-inverse-muted">
                  {group.title}
                </span>
              </div>
            )}
            {group.items.map((item) => (
              <AdminNavLink
                key={item.href}
                item={item}
                active={isRouteActive(pathname, item.href)}
                collapsed={collapsed}
                badge={
                  item.badgeKey
                    ? adminShellMock.badges[item.badgeKey]
                    : undefined
                }
              />
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
}
