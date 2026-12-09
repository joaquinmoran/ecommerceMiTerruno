"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { ShoppingCart, User, LogOut, ChevronDown, Package, MapPin, Menu, X } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuth } from "@/lib/hooks/use-auth"
import { useUIStore } from "@/lib/stores/ui.store"
import { useCart } from "@/lib/hooks/use-cart"
import { toast } from "sonner"
import { handleApiError } from "@/lib/utils/errors"
import { cn } from "@/lib/utils"

function CartButton() {
  const { openCart } = useUIStore()
  const { data: cart } = useCart()
  const count = cart?.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0

  return (
    <button
      onClick={openCart}
      aria-label="Abrir carrito"
      className="relative flex items-center gap-2 text-[11px] font-medium uppercase tracking-[.12em] text-muted-foreground transition-colors hover:text-foreground"
    >
      <ShoppingCart className="h-4 w-4" />
      {count > 0 && (
        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </button>
  )
}

function AuthSection({ compact }: { compact?: boolean }) {
  const { user, isAuthenticated, isAdmin, logout } = useAuth()
  const router = useRouter()

  const handleLogout = async () => {
    try {
      await logout()
      toast.success("Sesión cerrada")
      router.push("/products")
    } catch (err) {
      toast.error(handleApiError(err))
    }
  }

  if (!isAuthenticated) {
    return (
      <Link
        href="/login"
        className="text-[11px] font-medium uppercase tracking-[.12em] text-muted-foreground transition-colors hover:text-foreground"
      >
        {compact ? "Ingresar" : "Mi cuenta"}
      </Link>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[.12em] text-muted-foreground transition-colors hover:text-foreground">
        <User className="h-3.5 w-3.5" />
        <span className="max-w-[80px] truncate">{user?.firstName ?? "Cuenta"}</span>
        <ChevronDown className="h-3 w-3" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48 bg-popover border-border">
        {isAdmin && (
          <>
            <DropdownMenuItem onClick={() => router.push("/admin")} className="cursor-pointer text-primary">
              Panel Admin
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem onClick={() => router.push("/account/orders")} className="cursor-pointer">
          <Package className="mr-2 h-4 w-4" />
          Mis pedidos
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push("/account/addresses")} className="cursor-pointer">
          <MapPin className="mr-2 h-4 w-4" />
          Mis direcciones
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push("/account/profile")} className="cursor-pointer">
          <User className="mr-2 h-4 w-4" />
          Mi perfil
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleLogout} variant="destructive" className="cursor-pointer">
          <LogOut className="mr-2 h-4 w-4" />
          Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function Header({ transparent = false }: { transparent?: boolean }) {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    if (!transparent) return
    const handler = () => setScrolled(window.scrollY > 60)
    handler()
    window.addEventListener("scroll", handler, { passive: true })
    return () => window.removeEventListener("scroll", handler)
  }, [transparent])

  const filled = !transparent || scrolled

  return (
    <header
      className={cn(
        "top-0 z-50 w-full transition-all duration-300",
        transparent ? "fixed" : "sticky border-b border-border/60 bg-background/95 backdrop-blur-sm",
        transparent && filled && "bg-background/95 backdrop-blur-sm border-b border-border/60",
        transparent && !filled && "bg-transparent"
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Nav — desktop left */}
        <nav className="hidden w-48 md:flex items-center gap-7">
          <Link
            href="/products"
            className="text-[11px] font-medium uppercase tracking-[.15em] text-muted-foreground transition-colors hover:text-foreground"
          >
            Vinos
          </Link>
          <Link
            href="/products"
            className="text-[11px] font-medium uppercase tracking-[.15em] text-muted-foreground transition-colors hover:text-foreground"
          >
            Bodega
          </Link>
        </nav>

        {/* Logo — centro */}
        <Link href="/" className="flex flex-col items-center leading-none">
          <span
            className="font-serif text-lg font-normal uppercase tracking-[.35em] text-foreground"
            style={{ fontFamily: "var(--font-cormorant, Georgia, serif)" }}
          >
            Mi Terruño
          </span>
          <span className="mt-0.5 text-[8px] font-medium uppercase tracking-[.3em] text-muted-foreground">
            Distribuidora · Río Cuarto
          </span>
        </Link>

        {/* Right — desktop */}
        <div className="hidden w-48 md:flex items-center justify-end gap-6">
          <AuthSection />
          <CartButton />
        </div>

        {/* Mobile: carrito + hamburguesa */}
        <div className="flex md:hidden items-center gap-4">
          <CartButton />
          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="text-muted-foreground hover:text-foreground"
            aria-label="Menú"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-background/98 px-4 py-6 flex flex-col gap-5">
          <Link
            href="/products"
            onClick={() => setMobileOpen(false)}
            className="text-[11px] font-medium uppercase tracking-[.15em] text-muted-foreground"
          >
            Vinos
          </Link>
          <div className="pt-2 border-t border-border">
            <AuthSection compact />
          </div>
        </div>
      )}
    </header>
  )
}
