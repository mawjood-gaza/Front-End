import Link from "next/link";

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background-primary p-6">
      <div className="w-full max-w-md rounded-lg border border-border-default bg-surface-default p-6 text-center">
        <h1 className="text-h1 text-text-primary">تسجيل الدخول</h1>
        <p className="mt-2 text-body text-text-secondary">قريباً</p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            href="/merchant"
            className="rounded-md bg-action-primary px-4 py-2 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover"
          >
            لوحة التاجر
          </Link>
          <Link
            href="/admin"
            className="rounded-md border border-border-default bg-surface-elevated px-4 py-2 text-button text-text-primary transition-colors hover:bg-surface-header-control"
          >
            لوحة الإدارة
          </Link>
        </div>
      </div>
    </main>
  );
}
