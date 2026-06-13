"use client"

import { useRouter } from "next/navigation"
import { useForm, useFieldArray, Controller, type Resolver } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { X, Plus, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useCategories } from "@/lib/hooks/use-categories"
import {
  useCreateProduct,
  useUpdateProduct,
  useAddProductImage,
} from "@/lib/hooks/use-products"
import { handleApiError } from "@/lib/utils/errors"
import {
  productWithImagesSchema,
  type ProductWithImagesFormValues,
} from "@/lib/validations/product.schema"
import { cn } from "@/lib/utils"
import type { Product } from "@/types/product"

const inputCls =
  "h-8 w-full rounded-lg border border-input bg-input px-2.5 py-1 text-sm text-foreground outline-none placeholder:text-muted-foreground transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50"

const textareaCls =
  "w-full rounded-lg border border-input bg-input px-2.5 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50 min-h-24 resize-y"

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-4 mt-8 first:mt-0">
      <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
        {children}
      </h2>
      <div className="mt-2 border-t border-border" />
    </div>
  )
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="mt-1 text-xs text-destructive">{message}</p>
}

export function ProductForm({ product }: { product?: Product }) {
  const router = useRouter()
  const isEdit = !!product
  const { data: categories, isPending: categoriesPending } = useCategories()
  const { mutateAsync: createProduct } = useCreateProduct()
  const { mutateAsync: updateProduct } = useUpdateProduct(product?.id ?? "")
  const { mutateAsync: addImage } = useAddProductImage()

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<ProductWithImagesFormValues>({
    // Cast needed because z.coerce fields report `unknown` as input type in Zod v4,
    // but at runtime zodResolver correctly transforms values before RHF sees them.
    resolver: zodResolver(productWithImagesSchema) as Resolver<ProductWithImagesFormValues>,
    defaultValues: product
      ? {
          name: product.name,
          description: product.description ?? "",
          price: Number(product.price),
          stock: product.stock,
          categoryId: product.categoryId ?? undefined,
          sku: product.sku ?? "",
          winery: product.winery ?? "",
          grapeVariety: product.grapeVariety ?? "",
          region: product.region ?? "",
          country: product.country ?? "",
          vintageYear: product.vintageYear ?? undefined,
          alcoholContent: product.alcoholContent ? Number(product.alcoholContent) : undefined,
          volumeMl: product.volumeMl ?? 750,
          isActive: product.isActive,
          images: [],
        }
      : {
          stock: 0,
          volumeMl: 750,
          isActive: true,
          images: [],
        },
  })

  const { fields, append, remove, update } = useFieldArray({
    control,
    name: "images",
  })

  const onSubmit = async (data: ProductWithImagesFormValues) => {
    try {
      const { images, ...rest } = data

      const cleanedData = {
        ...rest,
        categoryId: rest.categoryId || undefined,
        sku: rest.sku || undefined,
        winery: rest.winery || undefined,
        grapeVariety: rest.grapeVariety || undefined,
        region: rest.region || undefined,
        country: rest.country || undefined,
        description: rest.description || undefined,
      }

      const saved = isEdit ? await updateProduct(cleanedData) : await createProduct(cleanedData)

      for (const img of images) {
        await addImage({
          productId: saved.id,
          body: {
            url: img.url,
            altText: img.altText || undefined,
            isPrimary: img.isPrimary,
            sortOrder: img.sortOrder,
          },
        })
      }

      toast.success(isEdit ? "Vino actualizado correctamente" : "Vino creado correctamente")
      router.push("/admin/products")
    } catch (err) {
      toast.error(handleApiError(err))
    }
  }

  const handleSetPrimary = (index: number, checked: boolean) => {
    if (checked) {
      // Unmark all other images as primary when a new primary is selected
      fields.forEach(({ id: _id, ...values }, i) => {
        if (i !== index) {
          update(i, { ...values, isPrimary: false })
        }
      })
    }
    const { id: _id, ...currentValues } = fields[index]
    update(index, { ...currentValues, isPrimary: checked })
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-foreground">
          {isEdit ? "Editar vino" : "Nuevo vino"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Completá los datos del producto. Solo el nombre y el precio son obligatorios.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-0">
        {/* ── Sección 1: Información básica ── */}
        <SectionTitle>Información básica</SectionTitle>

        <div className="space-y-4">
          {/* Nombre */}
          <div>
            <Label htmlFor="name">
              Nombre <span className="text-destructive">*</span>
            </Label>
            <Input
              id="name"
              placeholder="Ej: Malbec Reserva 2022"
              className={cn("mt-1", errors.name && "border-destructive")}
              {...register("name")}
            />
            <FieldError message={errors.name?.message} />
          </div>

          {/* Descripción */}
          <div>
            <Label htmlFor="description">Descripción</Label>
            <textarea
              id="description"
              placeholder="Notas de cata, maridaje, características del vino..."
              className={cn(textareaCls, "mt-1", errors.description && "border-destructive")}
              {...register("description")}
            />
            <FieldError message={errors.description?.message} />
          </div>

          {/* Precio / Stock */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="price">
                Precio (ARS) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                className={cn("mt-1", errors.price && "border-destructive")}
                {...register("price")}
              />
              <FieldError message={errors.price?.message} />
            </div>
            <div>
              <Label htmlFor="stock">Stock</Label>
              <Input
                id="stock"
                type="number"
                min="0"
                placeholder="0"
                className={cn("mt-1", errors.stock && "border-destructive")}
                {...register("stock")}
              />
              <FieldError message={errors.stock?.message} />
            </div>
          </div>

          {/* Categoría / SKU */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="categoryId">Categoría</Label>
              <Controller
                control={control}
                name="categoryId"
                render={({ field }) => (
                  <Select
                    value={field.value ?? null}
                    onValueChange={(val) => field.onChange(val ?? undefined)}
                    disabled={categoriesPending}
                  >
                    <SelectTrigger
                      id="categoryId"
                      className={cn(
                        "mt-1 w-full",
                        errors.categoryId && "border-destructive"
                      )}
                    >
                      <SelectValue placeholder="Sin categoría" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories?.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError message={errors.categoryId?.message} />
            </div>
            <div>
              <Label htmlFor="sku">SKU</Label>
              <Input
                id="sku"
                placeholder="Ej: MALB-RES-22"
                className={cn("mt-1", errors.sku && "border-destructive")}
                {...register("sku")}
              />
              <FieldError message={errors.sku?.message} />
            </div>
          </div>
        </div>

        {/* ── Sección 2: Detalles del vino ── */}
        <SectionTitle>Detalles del vino</SectionTitle>

        <div className="space-y-4">
          {/* Bodega / Varietal */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="winery">Bodega</Label>
              <Input
                id="winery"
                placeholder="Ej: Bodega Norton"
                className="mt-1"
                {...register("winery")}
              />
            </div>
            <div>
              <Label htmlFor="grapeVariety">Varietal / Uva</Label>
              <Input
                id="grapeVariety"
                placeholder="Ej: Malbec, Torrontés"
                className="mt-1"
                {...register("grapeVariety")}
              />
            </div>
          </div>

          {/* Región / País */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="region">Región</Label>
              <Input
                id="region"
                placeholder="Ej: Mendoza, Valle de Uco"
                className="mt-1"
                {...register("region")}
              />
            </div>
            <div>
              <Label htmlFor="country">País</Label>
              <Input
                id="country"
                placeholder="Ej: Argentina"
                className="mt-1"
                {...register("country")}
              />
            </div>
          </div>

          {/* Año / Alcohol / Volumen */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="vintageYear">Cosecha</Label>
              <Input
                id="vintageYear"
                type="number"
                min="1800"
                max={new Date().getFullYear()}
                placeholder="Ej: 2022"
                className={cn("mt-1", errors.vintageYear && "border-destructive")}
                {...register("vintageYear")}
              />
              <FieldError message={errors.vintageYear?.message} />
            </div>
            <div>
              <Label htmlFor="alcoholContent">Alcohol (%)</Label>
              <Input
                id="alcoholContent"
                type="number"
                step="0.1"
                min="0"
                max="100"
                placeholder="ej: 14.5"
                className={cn("mt-1", errors.alcoholContent && "border-destructive")}
                {...register("alcoholContent")}
              />
              <FieldError message={errors.alcoholContent?.message} />
            </div>
            <div>
              <Label htmlFor="volumeMl">Volumen (ml)</Label>
              <Input
                id="volumeMl"
                type="number"
                min="1"
                placeholder="750"
                className={cn("mt-1", errors.volumeMl && "border-destructive")}
                {...register("volumeMl")}
              />
              <FieldError message={errors.volumeMl?.message} />
            </div>
          </div>

          {/* Activo */}
          <div>
            <Controller
              control={control}
              name="isActive"
              render={({ field }) => (
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={field.value}
                    onChange={(e) => field.onChange(e.target.checked)}
                    className="h-4 w-4 rounded border-input accent-primary"
                  />
                  <span className="text-sm font-medium text-foreground">
                    Producto activo (visible en el catálogo)
                  </span>
                </label>
              )}
            />
          </div>
        </div>

        {/* ── Sección 3: Imágenes ── */}
        <SectionTitle>Imágenes</SectionTitle>

        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Pegá la URL pública de la imagen (debe estar alojada en un servicio externo).
          </p>

          {(product?.images?.length ?? 0) > 0 && (
            <div>
              <p className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">
                Imágenes actuales
              </p>
              <div className="flex flex-wrap gap-2">
                {product?.images?.map((img) => (
                  <a
                    key={img.id}
                    href={img.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group relative h-20 w-16 overflow-hidden rounded-lg border border-border"
                    title={img.altText ?? img.url}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.url}
                      alt={img.altText ?? "Imagen del producto"}
                      className="h-full w-full object-cover"
                    />
                    {img.isPrimary && (
                      <span className="absolute bottom-0 left-0 right-0 bg-primary/80 text-center text-[9px] font-semibold uppercase text-primary-foreground">
                        Principal
                      </span>
                    )}
                  </a>
                ))}
              </div>
            </div>
          )}

          {fields.length > 0 && (
            <div className="space-y-3">
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="flex items-start gap-2 rounded-lg border border-border bg-card p-3"
                >
                  {/* URL */}
                  <div className="flex-1">
                    <input
                      type="url"
                      placeholder="https://s3.amazonaws.com/..."
                      className={cn(
                        inputCls,
                        errors.images?.[index]?.url && "border-destructive"
                      )}
                      {...register(`images.${index}.url`)}
                    />
                    <FieldError message={errors.images?.[index]?.url?.message} />
                  </div>

                  {/* Alt text */}
                  <div className="w-40">
                    <input
                      type="text"
                      placeholder="Texto alternativo"
                      className={inputCls}
                      {...register(`images.${index}.altText`)}
                    />
                  </div>

                  {/* Principal */}
                  <label className="flex shrink-0 cursor-pointer items-center gap-1.5 pt-1.5 text-xs text-muted-foreground">
                    <Controller
                      control={control}
                      name={`images.${index}.isPrimary`}
                      render={({ field: checkField }) => (
                        <input
                          type="checkbox"
                          checked={checkField.value}
                          onChange={(e) => handleSetPrimary(index, e.target.checked)}
                          className="h-3.5 w-3.5 rounded border-input accent-primary"
                        />
                      )}
                    />
                    Principal
                  </label>

                  {/* Eliminar */}
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    aria-label="Eliminar imagen"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => append({ url: "", altText: "", isPrimary: false, sortOrder: fields.length })}
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Agregar imagen
          </Button>
        </div>

        {/* ── Footer ── */}
        <div className="mt-8 flex items-center gap-3 border-t border-border pt-6">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                {isEdit ? "Guardando..." : "Creando..."}
              </>
            ) : isEdit ? (
              "Guardar cambios"
            ) : (
              "Crear vino"
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => router.back()}
          >
            Cancelar
          </Button>
        </div>
      </form>
    </div>
  )
}
