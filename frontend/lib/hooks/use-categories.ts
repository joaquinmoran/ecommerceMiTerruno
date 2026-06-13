import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { categoriesApi } from "@/lib/api/categories"
import { QK } from "@/lib/query-keys"
import type { CreateCategoryInput, UpdateCategoryInput } from "@/types/category"

export function useCategories() {
  return useQuery({
    queryKey: QK.categories.all(),
    queryFn: categoriesApi.list,
    staleTime: 1000 * 60 * 10,
  })
}

export function useCreateCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateCategoryInput) => categoriesApi.create(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.categories.all() }),
  })
}

export function useUpdateCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & UpdateCategoryInput) =>
      categoriesApi.update(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.categories.all() }),
  })
}

export function useDeleteCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => categoriesApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.categories.all() }),
  })
}
