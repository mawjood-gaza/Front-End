const MAX_PAGE_BUTTONS = 7;

/** All pages when they fit, otherwise a window around the current page. */
function visiblePages(page: number, totalPages: number): number[] {
  const count = Math.min(MAX_PAGE_BUTTONS, totalPages);
  const first = Math.min(
    Math.max(1, page - Math.floor(count / 2)),
    totalPages - count + 1,
  );
  return Array.from({ length: count }, (_, i) => first + i);
}

const STEP_BUTTON_CLASS =
  "inline-flex h-10 cursor-pointer items-center justify-center rounded-md border border-border-default bg-surface-default px-3 text-label text-text-primary transition-colors hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-40";

/** "1 إلى 7 من 48 منتج" with the page buttons. */
export function Pagination({
  page,
  pageSize,
  itemsOnPage,
  total,
  hasNext = false,
  itemLabel = "منتج",
  onChange,
}: {
  page: number;
  pageSize: number;
  itemsOnPage: number;
  total: number;
  hasNext?: boolean;
  itemLabel?: string;
  onChange: (page: number) => void;
}) {
  if (total <= 0) return null;

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const rangeStart = itemsOnPage === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = rangeStart === 0 ? 0 : rangeStart + itemsOnPage - 1;

  return (
    <div className="flex flex-col items-center justify-between gap-3 pt-1 sm:flex-row">
      <p className="text-body-sm text-text-secondary">
        {rangeStart} إلى {rangeEnd} من {total} {itemLabel}
      </p>

      {totalPages > 1 && (
        <nav
          aria-label="ترقيم الصفحات"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onChange(page - 1)}
            className={STEP_BUTTON_CLASS}
          >
            السابق
          </button>

          {visiblePages(page, totalPages).map((pageNum) => {
            const isCurrent = pageNum === page;
            return (
              <button
                key={pageNum}
                type="button"
                aria-current={isCurrent ? "page" : undefined}
                onClick={() => onChange(pageNum)}
                className={`inline-flex size-10 cursor-pointer items-center justify-center rounded-md text-label transition-colors ${
                  isCurrent
                    ? "border border-border-strong bg-surface-elevated text-text-primary"
                    : "text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
                }`}
              >
                {pageNum}
              </button>
            );
          })}

          <button
            type="button"
            disabled={page >= totalPages && !hasNext}
            onClick={() => onChange(page + 1)}
            className={STEP_BUTTON_CLASS}
          >
            التالي
          </button>
        </nav>
      )}
    </div>
  );
}
