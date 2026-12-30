"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiError, apiDelete, apiPatch, apiPost } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import {
  mapOfferDto,
  type MerchantOfferItem,
  type OfferResponseDto,
} from "@/lib/merchant/offers";

type UpdateOfferDetailsDto = components["schemas"]["UpdateOfferDetailsDto"];
type CreateCatalogSpecReportDto =
  components["schemas"]["CreateCatalogSpecReportDto"];
type CatalogSpecReportResponseDto =
  components["schemas"]["CatalogSpecReportResponseDto"];

export type DeleteOfferResponse = {
  deleted?: boolean;
  id?: string;
};

export function useUpdateOfferDetails({
  isMocked,
  mockFailSave,
}: {
  isMocked: boolean;
  mockFailSave: boolean;
}) {
  const queryClient = useQueryClient();

  return useMutation<
    MerchantOfferItem | null,
    ApiError,
    { offerId: string; payload: UpdateOfferDetailsDto }
  >({
    mutationFn: async ({ offerId, payload }) => {
      if (isMocked) {
        await new Promise((resolve) => window.setTimeout(resolve, 450));
        if (mockFailSave) {
          throw new ApiError({
            status: 500,
            code: "NETWORK_ERROR",
            message: "ما انحفظ التعديل",
          });
        }
        return null;
      }

      const updated = await apiPatch<OfferResponseDto>(
        `/merchant/offers/${offerId}`,
        payload,
      );
      return mapOfferDto(updated);
    },
    onSuccess: (updated, { offerId }) => {
      if (isMocked) return;
      if (updated) {
        queryClient.setQueryData(["merchant", "offer", offerId], updated);
      }
      void queryClient.invalidateQueries({ queryKey: ["merchant", "offers"] });
      void queryClient.invalidateQueries({
        queryKey: ["merchant", "offer", offerId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["merchant", "dashboard"],
      });
    },
  });
}

export function useDeleteOffer({
  isMocked,
  mockFailRemove,
}: {
  isMocked: boolean;
  mockFailRemove: boolean;
}) {
  const queryClient = useQueryClient();

  return useMutation<DeleteOfferResponse, ApiError, { offerId: string }>({
    mutationFn: async ({ offerId }) => {
      if (isMocked) {
        await new Promise((resolve) => window.setTimeout(resolve, 450));
        if (mockFailRemove) {
          throw new ApiError({
            status: 500,
            code: "NETWORK_ERROR",
            message: "تعذر إزالة المنتج. حاول مرة ثانية.",
          });
        }
        return { deleted: true, id: offerId };
      }

      return apiDelete<DeleteOfferResponse>(`/merchant/offers/${offerId}`);
    },
    onSuccess: (_res, { offerId }) => {
      if (isMocked) return;
      queryClient.removeQueries({ queryKey: ["merchant", "offer", offerId] });
      void queryClient.invalidateQueries({ queryKey: ["merchant", "offers"] });
      void queryClient.invalidateQueries({
        queryKey: ["merchant", "dashboard"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["merchant", "my-catalog-offer-map"],
      });
    },
  });
}

export function useReportCatalogSpec(isMocked: boolean) {
  return useMutation<
    CatalogSpecReportResponseDto,
    ApiError,
    { catalogProductId: string; payload: CreateCatalogSpecReportDto }
  >({
    mutationFn: async ({ catalogProductId, payload }) => {
      if (isMocked) {
        await new Promise((resolve) => window.setTimeout(resolve, 400));
        return {
          id: `mock-spec-report-${Date.now()}`,
          catalog_product_id: catalogProductId,
          field: payload.field,
          suggested_value: payload.suggested_value,
          note: (payload.note ?? null) as unknown as Record<string, never> | null,
          status: "pending",
          created_at: new Date().toISOString(),
        };
      }

      return apiPost<CatalogSpecReportResponseDto>(
        `/merchant/catalog/products/${catalogProductId}/spec-report`,
        payload,
      );
    },
  });
}
