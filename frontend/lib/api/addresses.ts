import { apiGet, apiPost, apiPut, apiPatch, apiDelete } from "./client"
import type { Address, CreateAddressInput, UpdateAddressInput } from "@/types/address"

export const addressesApi = {
  list: (): Promise<Address[]> => apiGet<Address[]>("/addresses"),

  create: (body: CreateAddressInput): Promise<Address> => apiPost<Address>("/addresses", body),

  update: (id: string, body: UpdateAddressInput): Promise<Address> =>
    apiPut<Address>(`/addresses/${id}`, body),

  remove: (id: string): Promise<void> => apiDelete(`/addresses/${id}`),

  setDefault: (id: string): Promise<Address> => apiPatch<Address>(`/addresses/${id}/default`),
}
