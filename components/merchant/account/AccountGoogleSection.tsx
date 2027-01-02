"use client";

import Image from "next/image";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { Button } from "@/components/ui/Button";
import type { UserProfile } from "@/lib/api/constants";

const GOOGLE_AUTH_ENABLED = Boolean(
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim(),
);

export function AccountGoogleSection({ user }: { user: UserProfile }) {
  const isLinked = user.auth_providers.includes("google");
  const emailText = typeof user.email === "string" ? user.email : "";

  return (
    <div className="flex flex-col gap-5 text-start">
      <div className="flex flex-col gap-1">
        <h2 className="text-h2 text-text-primary">الدخول بحساب Google</h2>
        <p className="text-body-sm text-text-secondary">
          {isLinked
            ? "حسابك مربوط وبتقدر تدخل بضغطة وحدة."
            : "اربط حسابك عشان تدخل بدون كلمة سر."}
        </p>
      </div>

      <dl className="flex flex-col gap-3 rounded-md border border-border-subtle bg-background-secondary/40 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="text-body text-text-secondary">الحالة</dt>
          <dd
            className={`text-label ${
              isLinked ? "text-status-available" : "text-text-secondary"
            }`}
          >
            {isLinked ? "مربوط" : "غير مربوط"}
          </dd>
        </div>
        {isLinked && emailText && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-body text-text-secondary">الحساب</dt>
            <dd className="text-label text-text-primary">
              <bdi>{emailText}</bdi>
            </dd>
          </div>
        )}
      </dl>

      {isLinked ? (
        <>
          <AuthAlert
            variant="info"
            title="قبل فك الربط"
            body="لازم يكون عندك كلمة سر عشان ما تفقد الدخول لحسابك."
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-body-sm text-text-secondary">
              ربط Google قريباً
            </span>
            <Button type="button" variant="outline" disabled>
              فك الربط
            </Button>
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-3">
          <button
            type="button"
            disabled
            className="flex h-12 w-full cursor-not-allowed items-center justify-center gap-2.5 rounded-md border border-border-default bg-action-disabled px-4 text-button text-text-disabled"
          >
            <Image
              src="/images/google-g.svg"
              alt=""
              width={20}
              height={20}
              className="size-5 shrink-0 opacity-60"
            />
            <span>الربط بحساب Google</span>
          </button>
          {!GOOGLE_AUTH_ENABLED && (
            <p className="text-body-sm text-text-secondary">
              ربط Google قريباً
            </p>
          )}
        </div>
      )}
    </div>
  );
}
