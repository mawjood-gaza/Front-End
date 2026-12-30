"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useMemo } from "react";
import { MapContainer, Marker, TileLayer } from "react-leaflet";

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function createReadonlyPinIcon(label: string): L.DivIcon {
  const safeLabel = escapeHtml(label.trim() || "موقع المتجر");
  return L.divIcon({
    className: "mawjood-map-pin-icon",
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    html: `
      <div class="mawjood-map-pin">
        <svg class="mawjood-map-pin-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/>
        </svg>
        <div class="mawjood-map-pin-label">${safeLabel}</div>
      </div>
    `,
  });
}

export function StoreMapPreviewLeaflet({
  latitude,
  longitude,
  storeName,
}: {
  latitude: number;
  longitude: number;
  storeName: string;
}) {
  const markerIcon = useMemo(() => createReadonlyPinIcon(storeName), [storeName]);

  return (
    <div className="mawjood-map-root relative h-[210px] w-full overflow-hidden rounded-md border border-border-default bg-surface-product">
      <MapContainer
        center={[latitude, longitude]}
        zoom={15}
        zoomControl
        dragging={false}
        scrollWheelZoom={false}
        doubleClickZoom={false}
        touchZoom={false}
        boxZoom={false}
        keyboard={false}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={[latitude, longitude]} icon={markerIcon} />
      </MapContainer>
    </div>
  );
}
