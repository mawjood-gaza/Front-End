import { DownIcon } from "@/components/icons/MawjoodIcons";
import { StoreMapPreview } from "@/components/ui/StoreMapPreview";
import type { MajorChangeDiffRow } from "@/lib/merchant/storeChangesHelpers";

export function MajorChangeDiffRowCard({
  row,
  oldCaption,
  newCaption,
  storeName,
}: {
  row: MajorChangeDiffRow;
  oldCaption: string;
  newCaption: string;
  storeName: string;
}) {
  if (row.key === "location" && row.newCoords) {
    return (
      <div className="flex flex-col gap-3 rounded-md bg-surface-field px-4 py-3.5">
        <span className="text-label text-text-secondary">{row.label}</span>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {row.oldCoords && (
            <div className="flex flex-col gap-2">
              <StoreMapPreview
                latitude={row.oldCoords.lat}
                longitude={row.oldCoords.lng}
                storeName={storeName}
              />
              <span className="text-body-sm text-text-secondary">
                {oldCaption}
              </span>
            </div>
          )}
          <div className="flex flex-col gap-2">
            <StoreMapPreview
              latitude={row.newCoords.lat}
              longitude={row.newCoords.lng}
              storeName={storeName}
            />
            <span className="text-body-sm text-text-secondary">
              {newCaption}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-md bg-surface-field px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4">
      <span className="shrink-0 text-start text-label text-text-secondary sm:w-[150px]">
        {row.label}
      </span>

      {/* Current value + caption */}
      <div className="flex min-w-0 flex-1 flex-col gap-1 text-start">
        <span
          dir={row.isLtr ? "ltr" : undefined}
          className="text-start text-label-lg text-text-primary"
        >
          {row.oldValue}
        </span>
        <span className="text-body-sm text-text-secondary">{oldCaption}</span>
      </div>

      {/* Chevron pointing to new value */}
      <span
        aria-hidden="true"
        className="hidden shrink-0 items-center justify-center text-text-secondary sm:inline-flex"
      >
        <DownIcon className="size-[18px] rotate-90" />
      </span>

      {/* New value + caption */}
      <div className="flex min-w-0 flex-1 flex-col gap-1 text-start">
        <span
          dir={row.isLtr ? "ltr" : undefined}
          className="text-start text-label-lg text-text-primary"
        >
          {row.newValue}
        </span>
        <span className="text-body-sm text-text-secondary">{newCaption}</span>
      </div>
    </div>
  );
}
