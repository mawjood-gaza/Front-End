"use client";

import { StoreMapPreviewLeaflet } from "@/components/ui/StoreMapPreviewLeaflet";

export function AdminStoreMapPreview({
  latitude,
  longitude,
  storeName,
}: {
  latitude: number;
  longitude: number;
  storeName: string;
}) {
  return (
    <StoreMapPreviewLeaflet
      latitude={latitude}
      longitude={longitude}
      storeName={storeName}
    />
  );
}
