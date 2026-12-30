import { Button } from "@/components/ui/Button";
import { formatLocalPhoneDisplay } from "@/lib/format/phone";

function SummaryRow({
  label,
  value,
  dir = "auto",
}: {
  label: string;
  value: string;
  dir?: "auto" | "ltr" | "rtl";
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-body">
      <span className="text-text-secondary">{label}</span>
      <span className="text-label text-text-primary" dir={dir}>
        {value}
      </span>
    </div>
  );
}

export function StoreReviewSummary({
  name,
  categoryLabel,
  areaLabel,
  address,
  whatsapp,
  phone,
  hoursSummary,
  description,
  imageUrl,
  imageName,
  onEditStep,
  disabled = false,
}: {
  name: string;
  categoryLabel: string;
  areaLabel: string;
  address?: string;
  whatsapp?: string;
  phone?: string;
  hoursSummary: string;
  description?: string;
  imageUrl?: string;
  imageName?: string;
  onEditStep?: (step: 1 | 2 | 3) => void;
  disabled?: boolean;
}) {
  const cleanAddress = address?.trim() ?? "";
  const formattedWhatsapp = formatLocalPhoneDisplay(whatsapp);
  const formattedPhone = formatLocalPhoneDisplay(phone);
  const cleanDesc = description?.trim() ?? "";

  return (
    <div className="flex w-full flex-col gap-4">
      <section className="flex flex-col gap-2 border-t border-border-subtle pt-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-h3 text-text-primary">معلومات المتجر</h2>
          {onEditStep && (
            <Button
              variant="text"
              size="sm"
              disabled={disabled}
              onClick={() => onEditStep(1)}
            >
              تعديل
            </Button>
          )}
        </div>
        <SummaryRow label="الاسم" value={name || "—"} />
        <SummaryRow label="الفئة" value={categoryLabel || "—"} />
      </section>

      <section className="flex flex-col gap-2 border-t border-border-subtle pt-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-h3 text-text-primary">الموقع</h2>
          {onEditStep && (
            <Button
              variant="text"
              size="sm"
              disabled={disabled}
              onClick={() => onEditStep(2)}
            >
              تعديل
            </Button>
          )}
        </div>
        <SummaryRow label="المنطقة" value={areaLabel || "—"} />
        {cleanAddress && <SummaryRow label="العنوان" value={cleanAddress} />}
      </section>

      <section className="flex flex-col gap-2 border-t border-border-subtle pt-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-h3 text-text-primary">التواصل والدوام</h2>
          {onEditStep && (
            <Button
              variant="text"
              size="sm"
              disabled={disabled}
              onClick={() => onEditStep(3)}
            >
              تعديل
            </Button>
          )}
        </div>
        {formattedWhatsapp && (
          <SummaryRow label="واتساب" value={formattedWhatsapp} dir="ltr" />
        )}
        {formattedPhone && (
          <SummaryRow
            label="التواصل مع الإدارة"
            value={formattedPhone}
            dir="ltr"
          />
        )}
        <SummaryRow label="الدوام" value={hoursSummary} />
        {cleanDesc && <SummaryRow label="الوصف" value={cleanDesc} />}
        {imageUrl && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-body">
            <span className="text-text-secondary">صورة المتجر</span>
            <div className="flex items-center gap-2">
              {!imageUrl.startsWith("mock") && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageUrl}
                  alt={imageName || "صورة المتجر"}
                  className="size-10 rounded-sm border border-border-default object-cover"
                />
              )}
              <span className="text-label text-text-primary">
                {imageName || "مرفقة"}
              </span>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
