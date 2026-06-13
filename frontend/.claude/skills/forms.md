# Skill: Forms (React Hook Form + Zod)

---

## Setup

Install once per project:
```bash
npm i react-hook-form @hookform/resolvers zod
```

---

## Standard Form Pattern

```tsx
"use client"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { z } from "zod"
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { handleApiError } from "@/lib/utils/errors"

// 1. Define schema
const schema = z.object({
  field: z.string().min(1, "Requerido"),
})
type FormValues = z.infer<typeof schema>

// 2. Build form component
export function ExampleForm() {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { field: "" },
  })

  const { mutate, isPending } = useMutation({
    mutationFn: someApi.create,
    onSuccess: () => toast.success("Guardado"),
    onError: (err) => toast.error(handleApiError(err)),
  })

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit((data) => mutate(data))} className="space-y-4">
        <FormField
          control={form.control}
          name="field"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Campo</FormLabel>
              <FormControl><Input {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={isPending}>
          {isPending ? "Guardando..." : "Guardar"}
        </Button>
      </form>
    </Form>
  )
}
```

The `Form` wrapper from shadcn connects `react-hook-form` context to `FormField`/`FormMessage` automatically. Always use it.

---

## All Validation Schemas

### `lib/validations/auth.schema.ts`

```ts
import { z } from "zod"

export const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(1, "Contraseña requerida"),
})

export const registerSchema = z
  .object({
    name: z.string().min(2, "Mínimo 2 caracteres"),
    email: z.string().email("Email inválido"),
    password: z.string().min(8, "Mínimo 8 caracteres"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  })

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
```

### `lib/validations/product.schema.ts`

```ts
import { z } from "zod"

export const productSchema = z.object({
  name: z.string().min(2, "Mínimo 2 caracteres"),
  description: z.string().optional(),
  price: z.coerce.number().positive("El precio debe ser positivo"),
  stock: z.coerce.number().int().nonnegative("El stock no puede ser negativo"),
  categoryId: z.coerce.number().int().positive("Seleccioná una categoría"),
  imageUrl: z.string().url("URL de imagen inválida").optional().or(z.literal("")),
})

export type ProductInput = z.infer<typeof productSchema>
```

### `lib/validations/address.schema.ts`

```ts
import { z } from "zod"

export const addressSchema = z.object({
  street: z.string().min(3, "Dirección requerida"),
  city: z.string().min(2, "Ciudad requerida"),
  province: z.string().min(2, "Provincia requerida"),
  postalCode: z.string().regex(/^\d{4}$/, "Código postal de 4 dígitos"),
  country: z.string().default("Argentina"),
  label: z.string().optional(),
})

export type AddressInput = z.infer<typeof addressSchema>
```

### `lib/validations/review.schema.ts`

```ts
import { z } from "zod"

export const reviewSchema = z.object({
  productId: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(10, "Mínimo 10 caracteres").max(500),
})

export type ReviewInput = z.infer<typeof reviewSchema>
```

### `lib/validations/order.schema.ts`

```ts
import { z } from "zod"

export const createOrderSchema = z.object({
  addressId: z.number().int().positive("Seleccioná una dirección"),
  discountCode: z.string().optional(),
  notes: z.string().max(300).optional(),
})

export type CreateOrderInput = z.infer<typeof createOrderSchema>
```

---

## Select / Enum Fields

Use shadcn's `Select` component with a `Controller` from react-hook-form:

```tsx
<FormField
  control={form.control}
  name="categoryId"
  render={({ field }) => (
    <FormItem>
      <FormLabel>Categoría</FormLabel>
      <Select onValueChange={(v) => field.onChange(Number(v))} defaultValue={String(field.value)}>
        <FormControl>
          <SelectTrigger><SelectValue placeholder="Seleccioná" /></SelectTrigger>
        </FormControl>
        <SelectContent>
          {categories.map((c) => (
            <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FormMessage />
    </FormItem>
  )}
/>
```

---

## File Upload (Product Image)

Use an uncontrolled `<input type="file">` outside of RHF. Upload to a storage bucket first, then set the resulting URL into the form with `form.setValue("imageUrl", url)`.

Do not send binary files to the backend REST API — the backend stores image URLs, not files.

---

## Error Utility: `lib/utils/errors.ts`

```ts
import { isAxiosError } from "axios"

export function handleApiError(error: unknown): string {
  if (isAxiosError(error)) {
    return error.response?.data?.error ?? "Error inesperado"
  }
  return "Error inesperado"
}
```

---

## Resetting Forms After Success

```ts
const { mutate } = useMutation({
  mutationFn: reviewsApi.create,
  onSuccess: () => {
    form.reset()
    toast.success("Reseña enviada")
  },
})
```
