import { isAxiosError } from "axios"
import type { ApiError } from "@/types/api"

const FALLBACK = "Error inesperado. Intentá de nuevo."

export function handleApiError(error: unknown): string {
  if (isAxiosError(error)) {
    const data = error.response?.data as ApiError | undefined
    if (data?.errors?.length) {
      return data.errors.map((e) => e.message).join(". ")
    }
    return data?.message ?? FALLBACK
  }
  return FALLBACK
}
