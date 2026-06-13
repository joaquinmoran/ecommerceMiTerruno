import type { Metadata } from "next"
import Link from "next/link"
import { CheckCircle2 } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Compra confirmada",
}

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string }>
}) {
  const { orderId } = await searchParams

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10">
        <CheckCircle2 className="h-8 w-8 text-emerald-500" />
      </div>

      <h1 className="mt-6 font-heading text-3xl font-semibold text-foreground">
        ¡Gracias por tu compra!
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Tu pedido fue registrado y el pago se procesó correctamente. Te avisaremos cuando esté en
        camino.
      </p>

      {orderId && (
        <p className="mt-2 text-xs text-muted-foreground">
          N° de pedido: <span className="font-mono text-foreground">{orderId}</span>
        </p>
      )}

      <div className="mt-8 flex items-center gap-3">
        {orderId && (
          <Link href={`/account/orders/${orderId}`} className={cn(buttonVariants())}>
            Ver mi pedido
          </Link>
        )}
        <Link href="/products" className={cn(buttonVariants({ variant: "outline" }))}>
          Seguir comprando
        </Link>
      </div>
    </div>
  )
}
