import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { productsApi } from "@/lib/api/products"
import type { ProductsParams, CreateProductInput, UpdateProductInput, AddImageInput } from "@/types/product"
import { QK } from "@/lib/query-keys"

export function useProducts(params?: ProductsParams) {
  return useQuery({
    queryKey: QK.products.list(params),
    queryFn: () => productsApi.list(params),
  })
}

export function useProduct(id: string) {
  return useQuery({
    queryKey: QK.products.detail(id),
    queryFn: () => productsApi.get(id),
    enabled: !!id,
  })
}

export function useCreateProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateProductInput) => productsApi.create(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.products.all() }),
  })
}

export function useUpdateProduct(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: UpdateProductInput) => productsApi.update(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QK.products.detail(id) })
      qc.invalidateQueries({ queryKey: QK.products.all() })
    },
  })
}

export function useDeleteProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => productsApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.products.all() }),
  })
}

export function useAddProductImage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ productId, body }: { productId: string; body: AddImageInput }) =>
      productsApi.addImage(productId, body),
    onSuccess: (_data, { productId }) => {
      qc.invalidateQueries({ queryKey: QK.products.detail(productId) })
    },
  })
}
