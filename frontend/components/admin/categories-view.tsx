"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { LoadingSpinner } from "@/components/shared/loading-spinner"
import { EmptyState } from "@/components/shared/empty-state"
import {
  useCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
} from "@/lib/hooks/use-categories"
import { handleApiError } from "@/lib/utils/errors"
import { cn } from "@/lib/utils"
import type { Category } from "@/types/category"

const categorySchema = z.object({
  name: z.string().min(1, "El nombre es obligatorio").max(100),
  description: z.string().max(500, "Máximo 500 caracteres").optional(),
})

type CategoryFormValues = z.infer<typeof categorySchema>

function flattenCategories(categories: Category[]): (Category & { depth: number })[] {
  const result: (Category & { depth: number })[] = []
  const walk = (items: Category[], depth: number) => {
    for (const item of items) {
      result.push({ ...item, depth })
      if (item.children?.length) walk(item.children, depth + 1)
    }
  }
  walk(categories, 0)
  return result
}

function CategoryForm({
  category,
  onDone,
}: {
  category?: Category
  onDone: () => void
}) {
  const { mutate: createCategory, isPending: isCreating } = useCreateCategory()
  const { mutate: updateCategory, isPending: isUpdating } = useUpdateCategory()
  const isEdit = !!category
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: category
      ? { name: category.name, description: category.description ?? "" }
      : undefined,
  })

  const onSubmit = (data: CategoryFormValues) => {
    const body = { name: data.name, description: data.description || undefined }
    const callbacks = {
      onSuccess: () => {
        toast.success(isEdit ? "Categoría actualizada" : "Categoría creada")
        onDone()
      },
      onError: (err: unknown) => toast.error(handleApiError(err)),
    }
    if (isEdit) updateCategory({ id: category.id, ...body }, callbacks)
    else createCategory(body, callbacks)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <Label htmlFor="name">
          Nombre <span className="text-destructive">*</span>
        </Label>
        <Input
          id="name"
          placeholder="Ej: Vinos Tintos"
          className={cn("mt-1", errors.name && "border-destructive")}
          {...register("name")}
        />
        {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
      </div>

      <div>
        <Label htmlFor="description">Descripción</Label>
        <Input
          id="description"
          placeholder="Descripción breve (opcional)"
          className="mt-1"
          {...register("description")}
        />
        {errors.description && (
          <p className="mt-1 text-xs text-destructive">{errors.description.message}</p>
        )}
      </div>

      <div className="flex items-center gap-3 pt-2">
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? "Guardando..." : isEdit ? "Guardar cambios" : "Crear categoría"}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={onDone}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}

export function CategoriesView() {
  const { data: categories, isPending } = useCategories()
  const { mutate: deleteCategory } = useDeleteCategory()

  const [isCreating, setIsCreating] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)

  const handleDelete = (category: Category) => {
    if (!window.confirm(`¿Eliminar la categoría "${category.name}"?`)) return
    deleteCategory(category.id, {
      onSuccess: () => toast.success("Categoría eliminada"),
      onError: (err) => toast.error(handleApiError(err)),
    })
  }

  const flat = categories ? flattenCategories(categories) : []

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-foreground">Categorías</h1>
        <Button size="sm" onClick={() => setIsCreating(true)} className="gap-1.5">
          <Plus className="h-3.5 w-3.5" />
          Nueva categoría
        </Button>
      </div>

      {isPending ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner size="lg" />
        </div>
      ) : flat.length === 0 ? (
        <EmptyState message="No hay categorías" description="Creá la primera categoría." />
      ) : (
        <div className="rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead className="w-24 text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {flat.map((category) => (
                <TableRow key={category.id}>
                  <TableCell>
                    <span
                      className="font-medium text-foreground"
                      style={{ paddingLeft: `${category.depth * 16}px` }}
                    >
                      {category.depth > 0 && "└ "}
                      {category.name}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {category.description ?? "—"}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => setEditing(category)}
                        className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                        aria-label="Editar categoría"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(category)}
                        className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                        aria-label="Eliminar categoría"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={isCreating} onOpenChange={setIsCreating}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva categoría</DialogTitle>
          </DialogHeader>
          <CategoryForm onDone={() => setIsCreating(false)} />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar categoría</DialogTitle>
          </DialogHeader>
          {editing && <CategoryForm category={editing} onDone={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>
    </div>
  )
}
