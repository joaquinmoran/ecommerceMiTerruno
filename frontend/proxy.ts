import { NextRequest, NextResponse } from "next/server"
import { jwtDecode } from "jwt-decode"
import type { JwtPayload } from "@/types/auth"

// Must match AUTH_COOKIE_KEY in lib/stores/auth.store.ts
const AUTH_COOKIE = "terruno-auth"

const CUSTOMER_ROUTES = ["/cart", "/checkout", "/account"]
const ADMIN_ROUTES = ["/admin"]

function getAccessToken(req: NextRequest): string | null {
  // NextRequest.cookies.get() returns the value already URL-decoded by
  // @edge-runtime/cookies' parseCookie. Calling decodeURIComponent here
  // would be a double-decode that can throw URIError on otherwise-valid
  // JSON containing a literal `%` followed by non-hex characters.
  const raw = req.cookies.get(AUTH_COOKIE)?.value
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    return parsed?.state?.accessToken ?? null
  } catch {
    return null
  }
}

function decodeToken(token: string): JwtPayload | null {
  try {
    const payload = jwtDecode<JwtPayload>(token)
    if (Date.now() / 1000 > payload.exp) return null
    return payload
  } catch {
    return null
  }
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl

  const isCustomer = CUSTOMER_ROUTES.some((p) => pathname.startsWith(p))
  const isAdmin = ADMIN_ROUTES.some((p) => pathname.startsWith(p))

  if (!isCustomer && !isAdmin) return NextResponse.next()

  const token = getAccessToken(req)
  const payload = token ? decodeToken(token) : null

  if (!payload) {
    const url = req.nextUrl.clone()
    url.pathname = "/login"
    url.searchParams.set("redirect", pathname)
    return NextResponse.redirect(url)
  }

  if (isAdmin && payload.role !== "admin") {
    return NextResponse.redirect(new URL("/products", req.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/cart/:path*",
    "/checkout/:path*",
    "/account/:path*",
    "/admin/:path*",
  ],
}