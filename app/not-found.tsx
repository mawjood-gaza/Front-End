import { ErrorState } from "@/components/ui/ErrorState";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background-primary p-6">
      <ErrorState preset="404" />
    </main>
  );
}
