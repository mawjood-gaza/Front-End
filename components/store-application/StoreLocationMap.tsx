"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo } from "react";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { GAZA_CENTER } from "@/components/store-application/types";

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function createPinIcon(label: string): L.DivIcon {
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

function MapController({
  flyTarget,
  onSelect,
}: {
  flyTarget: { lat: number; lng: number; zoom: number; nonce: number } | null;
  onSelect: (lat: number, lng: number) => void;
}) {
  const map = useMap();

  useMapEvents({
    click(e) {
      onSelect(e.latlng.lat, e.latlng.lng);
    },
  });

  useEffect(() => {
    if (!flyTarget) return;
    map.flyTo([flyTarget.lat, flyTarget.lng], flyTarget.zoom, {
      duration: 0.6,
    });
  }, [flyTarget, map]);

  return null;
}

export function StoreLocationMap({
  latitude,
  longitude,
  hasPin,
  storeName,
  flyTarget,
  onSelectCoordinates,
  disabled = false,
}: {
  latitude: number;
  longitude: number;
  hasPin: boolean;
  storeName: string;
  flyTarget: { lat: number; lng: number; zoom: number; nonce: number } | null;
  onSelectCoordinates: (lat: number, lng: number) => void;
  disabled?: boolean;
}) {
  const markerIcon = useMemo(() => createPinIcon(storeName), [storeName]);
  const center: [number, number] = hasPin
    ? [latitude, longitude]
    : [GAZA_CENTER.lat, GAZA_CENTER.lng];

  return (
    <div className="mawjood-map-root relative h-[280px] w-full overflow-hidden rounded-md border border-border-default bg-surface-product md:h-[330px]">
      <MapContainer
        center={center}
        zoom={13}
        scrollWheelZoom
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapController
          flyTarget={flyTarget}
          onSelect={(lat, lng) => {
            if (!disabled) onSelectCoordinates(lat, lng);
          }}
        />

        {hasPin && (
          <Marker
            position={[latitude, longitude]}
            icon={markerIcon}
            draggable={!disabled}
            eventHandlers={{
              dragend(e) {
                const pos = e.target.getLatLng();
                onSelectCoordinates(pos.lat, pos.lng);
              },
            }}
          />
        )}
      </MapContainer>

      {!hasPin && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-4">
          <span className="rounded-md border border-border-default bg-surface-elevated px-4 py-2 text-center text-label text-text-primary shadow-md">
            اضغط على الخريطة لتحدد المكان
          </span>
        </div>
      )}
    </div>
  );
}
