import Image from "next/image";
import type { ReactNode } from "react";
import { ServerWakeBanner } from "@/components/layout/ServerWakeBanner";

const PRODUCT_TILES = [
  { src: "/images/product-s25.png", alt: "شاحن سريع" },
  { src: "/images/product-cable.png", alt: "كابل شحن" },
  { src: "/images/product-anker.png", alt: "شاحن أنكر" },
  { src: "/images/product-buds.png", alt: "سماعات لاسلكية" },
] as const;

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen w-full overflow-x-clip bg-background-secondary text-text-primary">
      {/* Right column (start in RTL): form panel */}
      <div className="flex min-h-screen w-full flex-col bg-background-secondary lg:w-[600px] lg:shrink-0">
        <ServerWakeBanner />
        <main className="flex flex-1 flex-col items-center justify-center px-4 py-8 lg:px-12 lg:py-12">
          <div className="mb-8 flex justify-center lg:hidden">
            <span className="inline-flex rounded-md [[data-theme=light]_&]:bg-background-header [[data-theme=light]_&]:px-3 [[data-theme=light]_&]:py-1.5">
              <Image
                src="/images/mawjood-logo.png"
                alt="موجود"
                width={130}
                height={50}
                className="h-[50px] w-[130px] object-contain"
                priority
              />
            </span>
          </div>

          <div className="w-full max-w-[400px]">{children}</div>
        </main>
      </div>

      {/* Left column (end in RTL): brand panel */}
      <aside className="hidden min-h-screen flex-1 flex-col justify-between bg-background-primary px-[72px] py-16 lg:flex">
        <div className="flex w-full justify-start">
          <span className="inline-flex rounded-md [[data-theme=light]_&]:bg-background-header [[data-theme=light]_&]:px-3 [[data-theme=light]_&]:py-1.5">
            <Image
              src="/images/mawjood-logo.png"
              alt="موجود"
              width={130}
              height={50}
              className="h-[50px] w-[130px] object-contain"
              priority
            />
          </span>
        </div>

        <div className="flex w-full max-w-2xl flex-col items-start gap-3 text-start">
          <h2 className="text-h1 text-text-primary">
            منتجاتك وأسعارك وتوفرك، من مكان واحد
          </h2>
          <p className="text-body-lg text-text-secondary">
            حدّث السعر، أكّد التوفر، وردّ على طلبات الناس اللي بتدوّر على منتج
            عندك.
          </p>

          <div className="mt-1 flex flex-wrap items-center gap-4">
            {PRODUCT_TILES.map((tile) => (
              <div
                key={tile.src}
                className="flex size-[104px] shrink-0 items-center justify-center overflow-hidden rounded-sm bg-surface-product-image p-2"
              >
                <Image
                  src={tile.src}
                  alt={tile.alt}
                  width={88}
                  height={88}
                  className="size-full object-contain"
                />
              </div>
            ))}
          </div>
        </div>

        <p className="text-start text-body-sm text-text-secondary">
          لوحة المتاجر
        </p>
      </aside>
    </div>
  );
}
