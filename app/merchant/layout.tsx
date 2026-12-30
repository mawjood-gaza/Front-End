import { Suspense, type ReactNode } from "react";
import { MerchantShellWrapper } from "@/components/layout/merchant/MerchantShellWrapper";

export default function MerchantLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <MerchantShellWrapper>{children}</MerchantShellWrapper>
    </Suspense>
  );
}
