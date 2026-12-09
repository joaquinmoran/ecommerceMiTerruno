import Link from "next/link"
import { Header } from "@/components/layout/header"
import { CartSheet } from "@/components/cart/cart-sheet"

function ShopFooter() {
  return (
    <footer className="border-t border-border bg-card mt-20">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex flex-col items-center gap-1 sm:items-start">
            <span
              className="text-sm uppercase tracking-[.3em] text-foreground"
              style={{ fontFamily: "var(--font-cormorant, Georgia, serif)" }}
            >
              Mi Terruño
            </span>
            <span className="text-[9px] uppercase tracking-[.25em] text-muted-foreground">
              Distribuidora Oficial · Río Cuarto, Córdoba
            </span>
          </div>
          <div className="flex gap-6">
            <Link href="/products" className="text-[10px] uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors">
              Vinos
            </Link>
            <Link href="/account/orders" className="text-[10px] uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors">
              Mis pedidos
            </Link>
          </div>
          <p className="text-[11px] text-muted-foreground/50">
            © {new Date().getFullYear()} Mi Terruño
          </p>
        </div>
      </div>
    </footer>
  )
}

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <CartSheet />
      <main className="flex-1">{children}</main>
      <ShopFooter />
    </>
  )
}
