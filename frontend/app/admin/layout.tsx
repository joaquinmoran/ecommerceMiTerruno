import Link from "next/link"

const NAV_LINKS = [
  { href: "/admin/products", label: "Productos" },
  { href: "/admin/categories", label: "Categorías" },
  { href: "/admin/orders", label: "Pedidos" },
  { href: "/admin/users", label: "Usuarios" },
  { href: "/admin/discounts", label: "Cupones" },
]

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Link href="/admin/products" className="font-semibold text-foreground">
            Panel Admin — Mi Terruño
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
            <span className="text-border">|</span>
            <Link
              href="/products"
              className="text-primary transition-colors hover:text-primary/80"
            >
              Ver catálogo
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8">{children}</main>
    </div>
  )
}
