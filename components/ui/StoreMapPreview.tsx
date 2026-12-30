"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/Skeleton";

export const StoreMapPreview = dynamic(
  () =>
    import("@/components/ui/StoreMapPreviewLeaflet").then(
      (mod) => mod.StoreMapPreviewLeaflet,
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[210px] w-full rounded-md" />,
  },
);
