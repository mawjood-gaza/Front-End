"use client";

import { useSearchParams } from "next/navigation";
import { ExcelImportFlow } from "@/components/merchant/import/ExcelImportFlow";
import { ImportHome } from "@/components/merchant/import/ImportHome";
import { ImportStatusView } from "@/components/merchant/import/ImportStatusView";
import { VideoImportFlow } from "@/components/merchant/import/VideoImportFlow";
import {
  getMockStatusId,
  parseImportMockFlags,
  resolveImportStep,
} from "@/lib/merchant/importMock";

export function ImportView() {
  const searchParams = useSearchParams();
  const flags = parseImportMockFlags(searchParams);
  const step = resolveImportStep(searchParams);
  const mockStatusId = getMockStatusId(flags);
  // Each mock URL starts from its own fixed screen.
  const key = `${flags.scenario}-${flags.fail}`;

  if (mockStatusId) return <ImportStatusView key={mockStatusId} importId={mockStatusId} />;
  if (step === "excel") return <ExcelImportFlow key={key} flags={flags} />;
  if (step === "video") return <VideoImportFlow key={key} flags={flags} />;
  return <ImportHome isMocked={flags.isMocked} />;
}
