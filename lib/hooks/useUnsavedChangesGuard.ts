"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

export function useUnsavedChangesGuard({
  isDirty,
  fallbackBackHref,
}: {
  isDirty: boolean;
  fallbackBackHref: string;
}) {
  const router = useRouter();
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const pendingLeaveActionRef = useRef<(() => void) | null>(null);
  const bypassGuardRef = useRef(false);
  const pushedHistoryGuardRef = useRef(false);
  const isDirtyRef = useRef(isDirty);

  useEffect(() => {
    isDirtyRef.current = isDirty;
  }, [isDirty]);

  const allowBypass = useCallback(() => {
    bypassGuardRef.current = true;
  }, []);

  const requestLeave = useCallback((action: () => void) => {
    if (!isDirtyRef.current || bypassGuardRef.current) {
      action();
      return;
    }
    pendingLeaveActionRef.current = action;
    setLeaveDialogOpen(true);
  }, []);

  const confirmLeave = useCallback(() => {
    setLeaveDialogOpen(false);
    const action = pendingLeaveActionRef.current;
    pendingLeaveActionRef.current = null;
    bypassGuardRef.current = true;
    action?.();
  }, []);

  const cancelLeave = useCallback(() => {
    setLeaveDialogOpen(false);
    pendingLeaveActionRef.current = null;
  }, []);

  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (!isDirtyRef.current || bypassGuardRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  useEffect(() => {
    function handleDocumentClickCapture(e: MouseEvent) {
      if (!isDirtyRef.current || bypassGuardRef.current) return;
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href") ?? "";
      if (!rawHref || rawHref.startsWith("#")) return;

      let resolved: URL;
      try {
        resolved = new URL(anchor.href, window.location.origin);
      } catch {
        return;
      }

      if (resolved.origin !== window.location.origin) return;
      if (resolved.pathname === window.location.pathname) return;

      e.preventDefault();
      e.stopPropagation();

      const dest = `${resolved.pathname}${resolved.search}${resolved.hash}`;
      requestLeave(() => {
        bypassGuardRef.current = true;
        router.push(dest);
      });
    }

    document.addEventListener("click", handleDocumentClickCapture, true);
    return () =>
      document.removeEventListener("click", handleDocumentClickCapture, true);
  }, [requestLeave, router]);

  useEffect(() => {
    if (isDirty && !pushedHistoryGuardRef.current) {
      window.history.pushState(
        { mawjoodLeaveGuard: true },
        "",
        window.location.href,
      );
      pushedHistoryGuardRef.current = true;
    }

    function handlePopState() {
      if (!isDirtyRef.current || bypassGuardRef.current) return;
      window.history.pushState(
        { mawjoodLeaveGuard: true },
        "",
        window.location.href,
      );
      requestLeave(() => {
        bypassGuardRef.current = true;
        router.push(fallbackBackHref);
      });
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [fallbackBackHref, isDirty, requestLeave, router]);

  return {
    leaveDialogOpen,
    requestLeave,
    confirmLeave,
    cancelLeave,
    allowBypass,
  };
}
