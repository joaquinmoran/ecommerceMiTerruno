import type { Metadata } from "next"
import { Suspense } from "react"
import { AuthForm } from "@/components/auth/auth-form"

export const metadata: Metadata = {
  title: "Crear cuenta",
}

export default function RegisterPage() {
  return (
    <Suspense>
      <AuthForm defaultTab="register" />
    </Suspense>
  )
}
