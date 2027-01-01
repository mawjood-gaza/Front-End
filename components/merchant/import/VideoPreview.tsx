"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { captureVideoFrames } from "@/lib/merchant/importVideo";

const MOCK_FRAMES = [
  "/images/product-buds.png",
  "/images/product-anker.png",
  "/images/product-cable.png",
  "/images/product-s25.png",
];

/** src is null only for the fixed dev mock screens. */
export function VideoPreview({ src, duration }: { src: string | null; duration: number }) {
  const [captured, setCaptured] = useState<string[]>([]);

  useEffect(() => {
    if (!src) return;
    let active = true;
    void captureVideoFrames(src, duration).then((result) => {
      if (active) setCaptured(result);
    });
    return () => {
      active = false;
    };
  }, [src, duration]);

  const frames = src ? captured : MOCK_FRAMES;

  return (
    <div className="flex w-full flex-col items-center justify-center gap-4 overflow-hidden rounded-md bg-surface-product p-4">
      {src && (
        <video
          src={src}
          controls
          playsInline
          preload="metadata"
          aria-label="معاينة الفيديو"
          className="max-h-[300px] w-full rounded-sm"
        />
      )}
      {frames.length > 0 && (
        <div aria-hidden="true" className="flex w-full justify-center gap-2 md:gap-4">
          {frames.map((frame, i) => (
            <Image
              key={i}
              src={frame}
              alt=""
              width={120}
              height={120}
              unoptimized
              className="aspect-square min-w-0 flex-1 rounded-sm bg-surface-product-image object-contain sm:max-w-[120px]"
            />
          ))}
        </div>
      )}
    </div>
  );
}
