import { Suspense } from "react";
import { AccountSettingsView } from "@/components/merchant/account/AccountSettingsView";
import { Skeleton } from "@/components/ui/Skeleton";

function AccountFallback() {
  return (
    <div className="flex w-full flex-col gap-5 md:flex-row md:items-start">
      <Skeleton className="h-[340px] w-full rounded-md md:w-[240px] md:shrink-0" />
      <Skeleton className="h-[320px] w-full max-w-[680px] flex-1 rounded-md" />
    </div>
  );
}

export default function MerchantAccountPage() {
  return (
    <Suspense fallback={<AccountFallback />}>
      <AccountSettingsView />
    </Suspense>
  );
}
