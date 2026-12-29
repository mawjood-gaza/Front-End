import Link from "next/link";
import { AuthLayout } from "@/components/auth/AuthLayout";

export default function RegisterPage() {
  return (
    <AuthLayout>
      <div className="flex w-full flex-col gap-4 text-start">
        <div className="flex flex-col gap-1">
          <h1 className="text-h1 text-text-primary">تسجيل متجر جديد</h1>
          <p className="text-body text-text-secondary">قريباً</p>
        </div>

        <Link
          href="/login"
          className="inline-flex h-12 w-full items-center justify-center rounded-md bg-action-primary px-4 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover active:bg-action-primary-pressed"
        >
          رجوع للدخول
        </Link>
      </div>
    </AuthLayout>
  );
}
