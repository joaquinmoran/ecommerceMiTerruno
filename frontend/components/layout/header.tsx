"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { Wine, ShoppingCart, User, LogOut, ChevronDown, Package, MapPin, ShieldCheck } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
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
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { handleApiError } from "@/lib/utils/errors"

function AdminButton() {
  return (
    <Link
      href="/admin"
      className="flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:border-primary hover:bg-primary/20"
      aria-label="Panel de administración"
    >
      <ShieldCheck className="h-3.5 w-3.5" />
      <span className="hidden sm:inline">Panel Admin</span>
      <span className="sm:hidden">Admin</span>
    </Link>
  )
}

function CartButton() {
  const { openCart } = useUIStore()
  const { data: cart } = useCart()
  const count = cart?.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0

  return (
    <button
      onClick={openCart}
      className="relative flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary"
      aria-label="Abrir carrito"
    >
      <ShoppingCart className="h-4 w-4" />
      {count > 0 && (
        <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </button>
  )
}

function AuthSection() {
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
      <div className="flex items-center gap-2">
        <Link
          href="/login"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "text-muted-foreground hover:text-primary"
          )}
        >
          Iniciar sesión
        </Link>
        <Link
          href="/register"
          className={cn(
            buttonVariants({ size: "sm" }),
            "bg-primary text-primary-foreground hover:bg-primary/90"
          )}
        >
          Registrarse
        </Link>
      </div>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-primary">
        <User className="h-3.5 w-3.5" />
        <span className="max-w-[100px] truncate">{user ? user.firstName : "Mi cuenta"}</span>
        <ChevronDown className="h-3 w-3" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48 bg-popover border-border">
        {isAdmin && (
          <>
            <DropdownMenuItem
              onClick={() => router.push("/admin")}
              className="cursor-pointer text-primary"
            >
              Panel Admin
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem
          onClick={() => router.push("/account/orders")}
          className="cursor-pointer"
        >
          <Package className="mr-2 h-4 w-4" />
          Mis pedidos
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => router.push("/account/addresses")}
          className="cursor-pointer"
        >
          <MapPin className="mr-2 h-4 w-4" />
          Mis direcciones
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => router.push("/account/profile")}
          className="cursor-pointer"
        >
          <User className="mr-2 h-4 w-4" />
          Mi perfil
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={handleLogout}
          variant="destructive"
          className="cursor-pointer"
        >
          <LogOut className="mr-2 h-4 w-4" />
          Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function AdminBadgeSlot() {
  // El componente se renderiza solo si el usuario es admin.
  // useAuth se evalúa client-side; durante SSR queda oculto (isAdmin = false).
  const { isAdmin } = useAuth()
  if (!isAdmin) return null
  return <AdminButton />
}

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Logo */}
        <Link href="/products" className="flex items-center gap-2.5 group">
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-primary/40 bg-primary/10 transition-colors group-hover:border-primary/70">
            <Wine className="h-4 w-4 text-primary" />
          </div>
          <div className="leading-none">
            <p className="font-heading text-base font-semibold tracking-wide text-foreground">
              Mi Terruño
            </p>
            <p className="text-[10px] text-muted-foreground tracking-widest uppercase">
              Distribuidora · Río Cuarto
            </p>
          </div>
        </Link>

        {/* Nav — desktop */}
        <nav className="hidden md:flex items-center gap-6">
          <Link
            href="/products"
            className="text-sm text-muted-foreground transition-colors hover:text-primary"
          >
            Vinos
          </Link>
        </nav>

        {/* Right: admin badge (si corresponde) + cart + auth */}
        <div className="flex items-center gap-2 sm:gap-3">
          <AdminBadgeSlot />
          <CartButton />
          <AuthSection />
        </div>
      </div>
    </header>
  )
}
