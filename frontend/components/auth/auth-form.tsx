"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter, useSearchParams } from "next/navigation"
import { useMutation } from "@tanstack/react-query"
import { Eye, EyeOff } from "lucide-react"
import { authApi } from "@/lib/api/auth"
import { useAuthStore } from "@/lib/stores/auth.store"
import {
  loginSchema,
  registerSchema,
  type LoginFormValues,
  type RegisterFormValues,
} from "@/lib/validations/auth.schema"
import { handleApiError } from "@/lib/utils/errors"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

type Tab = "login" | "register"

// Shared input styles matching the shadcn/ui Input component
const inputCls =
  "h-11 w-full rounded-lg border border-input bg-input px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground/60 transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50"

// Shared submit button styles
const submitBtnCls =
  "mt-2 h-11 w-full rounded-lg bg-primary px-4 text-sm font-medium tracking-wide text-primary-foreground transition-colors hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"

// ─── Field wrapper ────────────────────────────────────────────────
function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-foreground/80">{label}</label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}

// ─── Password input — native <input> to avoid @base-ui Field.Control issues
function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input
        {...props}
        type={show ? "text" : "password"}
        className={cn(inputCls, "pr-10", props.className)}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
        tabIndex={-1}
        aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  )
}

// ─── Login form ───────────────────────────────────────────────────
function LoginForm({ onSuccess }: { onSuccess: (role: string) => void }) {
  const { setTokens, setUser } = useAuthStore()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) })

  const { mutate, isPending } = useMutation({
    mutationFn: authApi.login,
    onSuccess: ({ user, tokens }) => {
      setTokens(tokens)
      setUser(user)
      toast.success(`Bienvenido, ${user.firstName}`)
      onSuccess(user.role)
    },
    onError: (err) => toast.error(handleApiError(err)),
  })

  return (
    <form onSubmit={handleSubmit((data) => mutate(data))} className="space-y-4">
      <Field label="Email" error={errors.email?.message}>
        <input
          type="email"
          placeholder="vos@ejemplo.com"
          autoComplete="email"
          className={inputCls}
          {...register("email")}
        />
      </Field>

      <Field label="Contraseña" error={errors.password?.message}>
        <PasswordInput
          placeholder="Tu contraseña"
          autoComplete="current-password"
          {...register("password")}
        />
      </Field>

      <button type="submit" disabled={isPending} className={submitBtnCls}>
        {isPending ? "Ingresando..." : "Ingresar"}
      </button>
    </form>
  )
}

// ─── Register form ────────────────────────────────────────────────
function RegisterForm({ onSuccess }: { onSuccess: (role: string) => void }) {
  const { setTokens, setUser } = useAuthStore()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({ resolver: zodResolver(registerSchema) })

  const { mutate, isPending } = useMutation({
    mutationFn: (data: RegisterFormValues) =>
      authApi.register({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        password: data.password,
      }),
    onSuccess: ({ user, tokens }) => {
      setTokens(tokens)
      setUser(user)
      toast.success(`¡Cuenta creada! Bienvenido, ${user.firstName}`)
      onSuccess(user.role)
    },
    onError: (err) => toast.error(handleApiError(err)),
  })

  return (
    <form onSubmit={handleSubmit((data) => mutate(data))} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Nombre" error={errors.firstName?.message}>
          <input
            type="text"
            placeholder="Juan"
            autoComplete="given-name"
            className={inputCls}
            {...register("firstName")}
          />
        </Field>
        <Field label="Apellido" error={errors.lastName?.message}>
          <input
            type="text"
            placeholder="Pérez"
            autoComplete="family-name"
            className={inputCls}
            {...register("lastName")}
          />
        </Field>
      </div>

      <Field label="Email" error={errors.email?.message}>
        <input
          type="email"
          placeholder="vos@ejemplo.com"
          autoComplete="email"
          className={inputCls}
          {...register("email")}
        />
      </Field>

      <Field label="Contraseña" error={errors.password?.message}>
        <PasswordInput
          placeholder="Mínimo 8 caracteres, una mayúscula y un número"
          autoComplete="new-password"
          {...register("password")}
        />
      </Field>

      <Field label="Confirmar contraseña" error={errors.confirmPassword?.message}>
        <PasswordInput
          placeholder="Repetí tu contraseña"
          autoComplete="new-password"
          {...register("confirmPassword")}
        />
      </Field>

      <button type="submit" disabled={isPending} className={submitBtnCls}>
        {isPending ? "Creando cuenta..." : "Crear cuenta"}
      </button>
    </form>
  )
}

// ─── Main auth form (tabbed) ──────────────────────────────────────
export function AuthForm({ defaultTab = "login" }: { defaultTab?: Tab }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectTo = searchParams.get("redirect") ?? "/products"

  const [tab, setTab] = useState<Tab>(defaultTab)

  const handleSuccess = (role: string) => {
  if (redirectTo && redirectTo !== "/products") {
    window.location.href = redirectTo
    return
  }
  window.location.href = role === "admin" ? "/admin" : "/products"
}

  const tabs: { key: Tab; label: string }[] = [
    { key: "login", label: "Ingresar" },
    { key: "register", label: "Crear cuenta" },
  ]

  return (
    <div className="w-full max-w-sm">
      <div className="rounded-2xl border border-border bg-card p-8 shadow-sm">
        {/* Decorative top accent */}
        <div className="mb-6 h-px w-full bg-gradient-to-r from-transparent via-primary/50 to-transparent" />

        {/* Tabs */}
        <div className="mb-8 flex rounded-lg bg-muted p-1">
          {tabs.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                "flex-1 rounded-md py-2 text-sm font-medium transition-all duration-200",
                tab === key
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Title */}
        <div className="mb-6">
          <h1 className="font-heading text-2xl font-semibold text-foreground">
            {tab === "login" ? "Bienvenido de vuelta" : "Creá tu cuenta"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {tab === "login"
              ? "Ingresá para ver tus pedidos y el carrito."
              : "Registrate para comprar vinos de Bodega Mi Terruño."}
          </p>
        </div>

        {/* Form */}
        {tab === "login" ? (
          <LoginForm onSuccess={handleSuccess} />
        ) : (
          <RegisterForm onSuccess={handleSuccess} />
        )}

        {/* Bottom toggle */}
        <p className="mt-6 text-center text-xs text-muted-foreground">
          {tab === "login" ? (
            <>
              ¿No tenés cuenta?{" "}
              <button
                type="button"
                onClick={() => setTab("register")}
                className="font-medium text-primary hover:underline"
              >
                Registrate
              </button>
            </>
          ) : (
            <>
              ¿Ya tenés cuenta?{" "}
              <button
                type="button"
                onClick={() => setTab("login")}
                className="font-medium text-primary hover:underline"
              >
                Ingresá
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  )
}