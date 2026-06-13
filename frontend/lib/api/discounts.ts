import { apiGet, apiGetPaginated, apiPost, apiPut, apiDelete } from "./client"
import type {
  Discount,
  CreateDiscountInput,
  UpdateDiscountInput,
  ValidateDiscountResponse,
} from "@/types/discount"
import type { PaginatedResponse, PaginationParams } from "@/types/api"

export const discountsApi = {
  list: (params?: PaginationParams): Promise<PaginatedResponse<Discount>> =>
    apiGetPaginated<Discount>("/discounts", params as Record<string, unknown>),

  get: (id: string): Promise<Discount> => apiGet<Discount>(`/discounts/${id}`),

  create: (body: CreateDiscountInput): Promise<Discount> => apiPost<Discount>("/discounts", body),

  validate: (code: string, orderAmount: number): Promise<ValidateDiscountResponse> =>
    apiPost<ValidateDiscountResponse>("/discounts/validate", { code, orderAmount }),

  update: (id: string, body: UpdateDiscountInput): Promise<Discount> =>
    apiPut<Discount>(`/discounts/${id}`, body),

  remove: (id: string): Promise<void> => apiDelete(`/discounts/${id}`),
}
