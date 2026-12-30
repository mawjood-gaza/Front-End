"use client";

import Image from "next/image";
import { useState } from "react";
import { ImageIcon } from "@/components/icons/MawjoodIcons";

export function ProductThumb({
  src,
  alt,
  size = "lg",
}: {
  src: string | null;
  alt: string;
  size?: "lg" | "sm";
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const boxSize = size === "lg" ? "size-16" : "size-11";
  const pxSize = size === "lg" ? 64 : 44;
  const iconSize = size === "lg" ? "size-7" : "size-5";
  const showImage = Boolean(src && failedSrc !== src);

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-sm bg-surface-product-image ${boxSize}`}
    >
      {showImage ? (
        <Image
          src={src!}
          alt={alt}
          width={pxSize}
          height={pxSize}
          unoptimized
          onError={() => setFailedSrc(src)}
          className="size-full object-contain p-1"
        />
      ) : (
        <ImageIcon className={`${iconSize} text-text-secondary`} />
      )}
    </div>
  );
}
