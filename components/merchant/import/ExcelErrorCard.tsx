import type { ReactNode } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { FileChip, ImportCard, UploadZone } from "@/components/merchant/import/ImportParts";
import {
  formatFileSize,
  IMPORT_FILE_RULES,
  type ImportFailure,
} from "@/lib/merchant/importHelpers";

export const EXCEL_CARD_TITLE = "ارفع ملف المنتجات";
export const EXCEL_CARD_DESCRIPTION =
  "ملف xlsx، حتى 500 صف. لازم يكون فيه اسم المنتج والسعر.";
export const EXCEL_ZONE_HINT = "ملف xlsx، حتى 500 صف";

function getCopy(failure: ImportFailure, missingColumns: string | null) {
  switch (failure.reason) {
    case "many":
      return {
        title: "الملف فيه أكثر من 500 صف",
        body: "الحد 500 صف بالمرة. اقسم الملف لملفين وارفعهم ورا بعض.",
        note: "أكثر من 500 صف",
      };
    case "cols": {
      const column = missingColumns ?? "السعر أو اسم المنتج";
      return {
        title: `عمود ${column} ناقص`,
        body: `ضيف ${
          column === "السعر" ? "عمود للسعر" : "العمود"
        } بالملف، أو طابقه بنفسك إذا اسمه مختلف.`,
        note: `ما لقينا عمود ${column}`,
      };
    }
    case "size":
      return {
        title: "الملف أكبر من الحد المسموح",
        body: failure.maxBytes
          ? `الحد ${formatFileSize(failure.maxBytes)}. اقسم الملف وارفعه على مرتين.`
          : "اقسم الملف وارفعه على مرتين.",
        note: "حجم الملف كبير",
      };
    default:
      return {
        title: "هالملف مش Excel",
        body: "احفظ القائمة بصيغة xlsx وارفعها مرة ثانية.",
        note: "هالنوع مش مدعوم",
      };
  }
}

/** exBad, exMany, exCols and the size error share one layout. */
export function ExcelErrorCard({
  failure,
  fileName,
  missingColumns = null,
  onRemove,
  onSelect,
  children,
}: {
  failure: ImportFailure;
  fileName: string;
  missingColumns?: string | null;
  onRemove: () => void;
  onSelect: (file: File) => void;
  children?: ReactNode;
}) {
  const copy = getCopy(failure, missingColumns);
  return (
    <ImportCard title={EXCEL_CARD_TITLE} description={EXCEL_CARD_DESCRIPTION}>
      <AuthAlert variant="error" title={copy.title} body={copy.body} />
      <FileChip
        name={fileName}
        note={copy.note}
        isError
        actionLabel="إزالة الملف"
        onAction={onRemove}
      />
      <UploadZone
        title="اختار ملف ثاني"
        hint={EXCEL_ZONE_HINT}
        accept={IMPORT_FILE_RULES.excel.accept}
        onSelect={onSelect}
      />
      {children}
    </ImportCard>
  );
}
