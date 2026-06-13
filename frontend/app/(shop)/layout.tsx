import { Header } from "@/components/layout/header"
import { CartSheet } from "@/components/cart/cart-sheet"

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <CartSheet />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border/60 py-8 mt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col items-center gap-2 text-center sm:flex-row sm:justify-between sm:text-left">
            <div>
              <p className="font-heading text-sm font-medium text-foreground">Mi Terruño</p>
              <p className="text-xs text-muted-foreground">Distribuidora Oficial · Río Cuarto, Córdoba</p>
            </div>
            <p className="text-xs text-muted-foreground">
              © {new Date().getFullYear()} Mi Terruño. Todos los derechos reservados.
            </p>
          </div>
        </div>
      </footer>
    </>
  )
}
