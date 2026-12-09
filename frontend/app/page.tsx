import type { Metadata } from "next"
import Link from "next/link"
import { Header } from "@/components/layout/header"
import { CartSheet } from "@/components/cart/cart-sheet"
import { FeaturedProducts } from "@/components/home/featured-products"

export const metadata: Metadata = {
  title: "Mi Terruño — Vinos Argentinos en Río Cuarto",
  description:
    "Distribuidora oficial de Bodega Mi Terruño en Río Cuarto, Córdoba. Malbec, Torrontés, Cabernet Sauvignon y los mejores vinos mendocinos.",
}

/* ── Sección: Terroir pillars ───────────────────────────────────────── */
function TerroirSection() {
  const pillars = [
    {
      num: "01",
      title: "Viñedos propios",
      desc: "Controlamos cada etapa desde la vid hasta la botella, en Maipú, Luján de Cuyo y Valle de Uco.",
    },
    {
      num: "02",
      title: "Cosecha manual",
      desc: "Seleccionamos cada racimo a mano, respetando los tiempos de maduración óptimos de cada varietal.",
    },
    {
      num: "03",
      title: "Envío a Río Cuarto",
      desc: "Entregamos en Río Cuarto y la región con packaging especial para que tu vino llegue en perfectas condiciones.",
    },
  ]

  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {pillars.map((p) => (
            <div key={p.num} className="flex flex-col gap-4 px-0 py-12 sm:px-8 sm:first:pl-0 sm:last:pr-0">
              <span
                className="text-5xl font-light leading-none text-border"
                style={{ fontFamily: "var(--font-cormorant, Georgia, serif)" }}
              >
                {p.num}
              </span>
              <h3
                className="text-xl font-normal text-foreground"
                style={{ fontFamily: "var(--font-cormorant, Georgia, serif)" }}
              >
                {p.title}
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground">{p.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── Sección: Editorial viñedos ─────────────────────────────────────── */
function EditorialSection() {
  return (
    <section className="border-t border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-0 sm:grid-cols-2 sm:divide-x sm:divide-border">
          {/* Left */}
          <div className="flex flex-col justify-center gap-6 py-16 sm:pr-12">
            <p className="text-[10px] font-medium uppercase tracking-[.22em] text-muted-foreground">
              Nuestros viñedos
            </p>
            <h2
              className="text-4xl font-light leading-tight text-foreground"
              style={{ fontFamily: "var(--font-cormorant, Georgia, serif)" }}
            >
              Nuestros<br />Viñedos
            </h2>
            <div className="h-px w-10 bg-border" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              La Bodega Mi Terruño está ubicada en Maipú, Mendoza, con viñedos en los terruños más
              prestigiosos: Santa Rosa, Maipú, Luján de Cuyo y Valle de Uco. Entre 450 y 1.200 metros
              sobre el nivel del mar, donde las condiciones únicas dan origen a vinos de carácter.
            </p>
            <Link
              href="/products"
              className="inline-flex w-fit items-center border border-border px-5 py-2.5 text-[10px] font-medium uppercase tracking-[.15em] text-muted-foreground transition-all hover:border-foreground hover:text-foreground"
            >
              Ver vinos
            </Link>
          </div>

          {/* Right */}
          <div className="flex flex-col justify-center gap-6 py-16 sm:pl-12">
            <p className="text-[10px] font-medium uppercase tracking-[.22em] text-muted-foreground">
              Mendoza, Argentina
            </p>
            <h2
              className="text-4xl font-light leading-tight text-foreground"
              style={{ fontFamily: "var(--font-cormorant, Georgia, serif)" }}
            >
              Un lugar<br />
              <em className="font-normal italic text-primary">Privilegiado</em>
            </h2>
            <div className="h-px w-10 bg-border" />
            <blockquote className="border-l-2 border-primary pl-4 text-sm font-light italic leading-relaxed text-muted-foreground">
              "Región de más de 25.000 hectáreas, regadas por el Río Mendoza, cuna de las grandes familias bodegueras de Argentina."
            </blockquote>
            <h3
              className="text-xl font-normal text-foreground"
              style={{ fontFamily: "var(--font-cormorant, Georgia, serif)" }}
            >
              Zona alta Río Mendoza
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              A más de 1.000 metros sobre el nivel del mar, amplitudes térmicas excepcionales concentran
              color, aromas y taninos en cada racimo que se cosecha a mano.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ── Footer editorial ──────────────────────────────────────────────── */
function HomeFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-4">
          {/* Brand */}
          <div className="col-span-2 sm:col-span-1 flex flex-col gap-3">
            <span
              className="text-base uppercase tracking-[.3em] text-foreground"
              style={{ fontFamily: "var(--font-cormorant, Georgia, serif)" }}
            >
              Mi Terruño
            </span>
            <span className="text-[8px] uppercase tracking-[.25em] text-muted-foreground">
              Distribuidora · Río Cuarto
            </span>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground max-w-[220px]">
              Distribuidora oficial de Bodega Mi Terruño en Río Cuarto, Córdoba.
            </p>
          </div>

          {/* Vinos */}
          <div className="flex flex-col gap-4">
            <h4 className="text-[9px] font-medium uppercase tracking-[.2em] text-muted-foreground">Vinos</h4>
            <ul className="flex flex-col gap-2.5">
              {["Línea Uvas", "Expresión", "Reserva", "Res. Limitada", "Ícono"].map((item) => (
                <li key={item}>
                  <Link href="/products" className="text-xs text-muted-foreground transition-colors hover:text-foreground">
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Mi cuenta */}
          <div className="flex flex-col gap-4">
            <h4 className="text-[9px] font-medium uppercase tracking-[.2em] text-muted-foreground">Mi cuenta</h4>
            <ul className="flex flex-col gap-2.5">
              {[
                { label: "Mis pedidos", href: "/account/orders" },
                { label: "Mis direcciones", href: "/account/addresses" },
                { label: "Mi perfil", href: "/account/profile" },
                { label: "Iniciar sesión", href: "/login" },
              ].map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="text-xs text-muted-foreground transition-colors hover:text-foreground">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Bodega */}
          <div className="flex flex-col gap-4">
            <h4 className="text-[9px] font-medium uppercase tracking-[.2em] text-muted-foreground">Bodega</h4>
            <ul className="flex flex-col gap-2.5">
              {["Nuestra historia", "Viñedos", "Contacto"].map((item) => (
                <li key={item}>
                  <Link href="/products" className="text-xs text-muted-foreground transition-colors hover:text-foreground">
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 sm:flex-row">
          <p className="text-[11px] text-muted-foreground/60">
            © {new Date().getFullYear()} Mi Terruño — Distribuidora Oficial Río Cuarto
          </p>
          <div className="flex gap-4">
            {["Instagram", "Facebook"].map((s) => (
              <span key={s} className="text-[10px] uppercase tracking-widest text-muted-foreground/40">
                {s}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}

/* ── Hero ──────────────────────────────────────────────────────────── */
function Hero() {
  return (
    <section
      className="relative flex min-h-[100svh] items-center overflow-hidden"
      style={{ background: "radial-gradient(ellipse 55% 70% at 60% 65%, #1a0a2e 0%, transparent 55%), radial-gradient(ellipse 35% 45% at 65% 85%, #2d1a0e 0%, transparent 50%), oklch(0.09 0.004 295)" }}
    >
      {/* Suave viñeta al fondo */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-48"
        style={{ background: "radial-gradient(ellipse 80% 100% at 50% 100%, #1a0e08 0%, transparent 65%)" }}
      />

      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-4 py-28 sm:grid-cols-2 sm:px-6 sm:py-0">
        {/* Columna izquierda: botella CSS */}
        <div className="hidden sm:flex items-end justify-center pb-8">
          {/* Botella decorativa — reemplazar con <Image> cuando haya foto hero */}
          <div className="relative h-[380px] w-[90px]">
            {/* Cuerpo */}
            <div
              className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[60px] h-[280px] rounded-sm"
              style={{
                background: "linear-gradient(135deg, #2a2a2a 0%, #1a1a1a 40%, #0a0a0a 100%)",
                boxShadow: "inset -6px 0 12px rgba(255,255,255,.04), 2px 8px 32px rgba(0,0,0,.8)",
              }}
            />
            {/* Cuello */}
            <div
              className="absolute left-1/2 -translate-x-1/2 w-[22px] h-[90px] rounded-t-sm"
              style={{ bottom: "280px", background: "linear-gradient(to bottom, #1f1f1f, #2a2a2a)" }}
            />
            {/* Etiqueta */}
            <div
              className="absolute left-1/2 -translate-x-1/2 w-[46px] h-[66px] rounded-sm flex flex-col items-center justify-center gap-1"
              style={{ bottom: "90px", background: "linear-gradient(135deg, #f5f0e8, #e8e0d0)" }}
            >
              <div className="h-5 w-5 rounded-sm" style={{ background: "oklch(0.52 0.20 300)" }} />
              <span className="text-[5px] font-bold uppercase tracking-tight text-gray-700 text-center">
                Mi<br />Terruño
              </span>
            </div>
          </div>
        </div>

        {/* Columna derecha: texto */}
        <div className="flex flex-col gap-6">
          <p className="text-[10px] font-medium uppercase tracking-[.22em] text-muted-foreground">
            Distribuidora oficial · Río Cuarto
          </p>
          <h1
            className="text-5xl font-light leading-[1.1] text-foreground sm:text-6xl"
            style={{ fontFamily: "var(--font-cormorant, Georgia, serif)" }}
          >
            <em className="font-normal italic text-primary">Vinos de mi tierra</em>
            <br />
            en Río Cuarto
          </h1>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            La distribuidora oficial de Bodega Mi Terruño en Córdoba. Malbec, Torrontés, Cabernet
            Sauvignon y los mejores vinos mendocinos, directo a tu puerta.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/products"
              className="inline-flex items-center bg-primary px-7 py-3 text-[11px] font-medium uppercase tracking-[.15em] text-primary-foreground transition-all hover:bg-primary/85"
            >
              Ver catálogo
            </Link>
            <Link
              href="/products"
              className="inline-flex items-center border border-border px-7 py-3 text-[11px] font-medium uppercase tracking-[.15em] text-muted-foreground transition-all hover:border-foreground hover:text-foreground"
            >
              Nuestra bodega
            </Link>
          </div>
        </div>
      </div>

      {/* Scroll hint */}
      <div className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 sm:flex">
        <div
          className="h-10 w-px animate-pulse"
          style={{ background: "linear-gradient(to bottom, oklch(0.58 0.010 295), transparent)" }}
        />
        <span className="text-[9px] uppercase tracking-[.2em] text-muted-foreground">Descubrir</span>
      </div>
    </section>
  )
}

/* ── Page ──────────────────────────────────────────────────────────── */
export default function HomePage() {
  return (
    <>
      <Header transparent />
      <CartSheet />
      <main>
        <Hero />
        <FeaturedProducts />
        <EditorialSection />
        <TerroirSection />
      </main>
      <HomeFooter />
    </>
  )
}
