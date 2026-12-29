"use client";

import { ErrorState } from "@/components/ui/ErrorState";

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background-primary p-6">
      <ErrorState preset="500" onRetry={reset} />
    </main>
  );
}
