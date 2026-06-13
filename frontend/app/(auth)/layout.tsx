import Link from "next/link"
import { Wine } from "lucide-react"

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      {/* Logo */}
      <Link href="/products" className="mb-10 flex items-center gap-3 group">
        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-primary/40 bg-primary/10 transition-colors group-hover:border-primary/70">
          <Wine className="h-5 w-5 text-primary" />
        </div>
        <div className="leading-none">
          <p className="font-heading text-lg font-semibold tracking-wide text-foreground">
            Mi Terruño
          </p>
          <p className="text-[10px] text-muted-foreground tracking-widest uppercase">
            Distribuidora · Río Cuarto
          </p>
        </div>
      </Link>

      {/* Content */}
      {children}

      {/* Back link */}
      <Link
        href="/products"
        className="mt-8 text-xs text-muted-foreground transition-colors hover:text-primary"
      >
        ← Volver al catálogo
      </Link>
    </div>
  )
}
