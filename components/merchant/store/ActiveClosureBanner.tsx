import Link from "next/link";
import { AlertIcon } from "@/components/icons/MawjoodIcons";
import { formatArabicDayMonth } from "@/lib/merchant/storeChangesHelpers";
import type { StoreClosureEntry } from "@/lib/merchant/storeProfileMock";

export function ActiveClosureBanner({
  closure,
  manageHref,
}: {
  closure: StoreClosureEntry | null | undefined;
  manageHref?: string;
}) {
  if (!closure || closure.status !== "active") {
    return null;
  }

  const returnDateText = formatArabicDayMonth(
    closure.endDate ?? closure.startDate,
  );

  return (
    <div
      role="status"
      className="flex flex-col gap-2 rounded-md border border-status-outdated/35 bg-status-outdated-surface px-4 py-3 text-start sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 inline-flex shrink-0 text-status-outdated">
          <AlertIcon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-label text-status-outdated">
            متجرك ظاهر كمغلق مؤقتاً
          </p>
          <p className="mt-0.5 text-body-sm text-text-primary">
            راجعين {returnDateText}. أسعارك وتوفرك ما تغيّروا.
          </p>
        </div>
      </div>

      {manageHref && (
        <Link
          href={manageHref}
          className="shrink-0 self-start text-button text-text-link hover:underline sm:self-center"
        >
          إدارة الإغلاق
        </Link>
      )}
    </div>
  );
}
