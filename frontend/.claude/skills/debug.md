# Skill: Debug — Mi Terruño Frontend

## Trigger

Use when the user reports:
- A form that doesn't redirect / doesn't submit
- Behavior that only appears in the browser (not in tests)
- "[HMR] connected" appearing unexpectedly in the console
- A route that redirects to `/login` even after successful authentication
- API calls returning 500 or empty responses

---

## Stack context (always verify before debugging)

| Layer | Tool | Notes |
|---|---|---|
| Proxy/Middleware | `proxy.ts` (root) | Next.js 16 renamed `middleware.ts` → `proxy.ts` |
| Auth state | Zustand v5 + `persist` | Stored in cookie `terruno-auth` (URL-encoded JSON) |
| API client | Axios in `lib/api/client.ts` | Intercepts 401 → refresh flow |
| Backend URL | `NEXT_PUBLIC_API_URL` in `.env.local` | Must point to Express backend, NOT to Next.js |
| Dev ports | Backend: 3000, Next.js: 3001 | Backend must start FIRST |

---

## Debug protocol — ordered by frequency of occurrence

### 1. Check if the backend is running

```bash
# Expected: backend at 3000, Next.js at 3001
curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/api/v1/categories
# Expected: 200 (or 401 if auth required) — NOT 500 or 000

# Check what port Next.js is on:
curl -s -o /dev/null -w "%{http_code}" http://localhost:3001/login
# Expected: 200
```

**500 on `/api/v1/*`** = Next.js looping to itself (backend not running, rewrite creates circular call).  
**000** = connection refused (nothing on that port).

---

### 2. Verify the proxy is working

```bash
# Without auth cookie → should redirect to login
curl -s -o /dev/null -w "Status: %{http_code} | Redirect: %{redirect_url}\n" \
  http://localhost:<NEXTJS_PORT>/admin/products/new

# Expected: Status: 307 | Redirect: http://localhost:<port>/login?redirect=%2Fadmin%2Fproducts%2Fnew
```

If it returns 200 without a cookie → the proxy is NOT running (check `proxy.ts` exists at project root and exports `proxy` function by that exact name).

If it returns 404 → Next.js hasn't compiled the route yet, wait and retry.

---

### 3. Simulate a valid cookie to test the full proxy flow

```bash
FAKE_JWT="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjMiLCJlbWFpbCI6ImFkbWluQHRlc3QuY29tIiwicm9sZSI6ImFkbWluIiwiZXhwIjo5OTk5OTk5OTk5LCJpYXQiOjE3MTcwMDAwMDB9.test"
STATE="{\"state\":{\"accessToken\":\"$FAKE_JWT\",\"user\":{\"id\":\"1\",\"name\":\"Admin\",\"email\":\"a@a.com\",\"role\":\"admin\"},\"isAuthenticated\":true},\"version\":0}"
COOKIE=$(python3 -c "import urllib.parse,sys; print(urllib.parse.quote(sys.argv[1],safe=''))" "$STATE")

curl -s -o /dev/null -w "Status: %{http_code}\n" \
  -H "Cookie: terruno-auth=$COOKIE" \
  http://localhost:<NEXTJS_PORT>/admin/products/new

# Expected: 200 (page renders)
# If 307 to /login → proxy can't read the cookie (see section 5)
```

---

### 4. Debug the auth-form redirect logic

The `handleSuccess` function in `components/auth/auth-form.tsx`:

```typescript
const redirectTo = searchParams.get("redirect") ?? "/products"

const handleSuccess = () => {
  const role = useAuthStore.getState().getRole()
  const destination =
    redirectTo !== "/products" ? redirectTo : role === "admin" ? "/admin" : "/products"
  window.location.href = destination
}
```

**Common failure modes:**

| Symptom | Cause | Check |
|---|---|---|
| Stays on login, no toast | Backend not running → mutation fails silently | Open Network tab, look for failed POST to `/auth/login` |
| Redirects to `/products` instead of `/admin` | `getRole()` returns null | Check if JWT `exp` is in the past or JWT is malformed |
| Redirects to `/login` in a loop | Cookie not sent with navigation request | See section 5 |
| No navigation at all | `window.location.href` didn't fire | Add `console.log(destination)` before it |

To add temporary debug:
```typescript
// In handleSuccess, before window.location.href:
console.log('[AUTH] role:', role, 'redirectTo:', redirectTo, 'destination:', destination)
console.log('[AUTH] cookie present?', document.cookie.includes('terruno-auth'))
```

---

### 5. Debug cookie read/write in the proxy

The cookie `terruno-auth` stores Zustand's persisted state as URL-encoded JSON. The proxy reads it in `proxy.ts`:

```typescript
function getAccessToken(req: NextRequest): string | null {
  const raw = req.cookies.get(AUTH_COOKIE)?.value  // ← edge-runtime auto-decodes
  // raw is ALREADY decoded by RequestCookies (parseCookie calls decodeURIComponent)
  // double decodeURIComponent below is harmless for ASCII-only content
  const decoded = decodeURIComponent(raw)
  const parsed = JSON.parse(decoded)
  return parsed?.state?.accessToken ?? null
}
```

**To verify what the browser is sending:**

In browser DevTools → Application → Cookies → look for `terruno-auth`. The value should be a URL-encoded JSON string starting with `%7B%22state%22` (= `{"state"`).

**If the cookie exists but proxy ignores it:**
- Check the cookie domain matches (localhost for localhost, IP for IP access)
- Check `SameSite=Lax` isn't blocking (it won't for same-origin navigation)
- Add a `console.error` inside the `catch` blocks in `getAccessToken` to see what's throwing

---

### 6. Verify Zustand persist writes correctly

In browser console after login:
```javascript
// Should show the cookie with state:
document.cookie.split(';').find(c => c.includes('terruno-auth'))

// Should show the access token:
JSON.parse(decodeURIComponent(
  document.cookie.match(/terruno-auth=([^;]+)/)?.[1] ?? ''
))?.state?.accessToken
```

---

### 7. Common TypeScript / runtime errors

```bash
# Check for TypeScript errors:
npx tsc --noEmit

# Check for runtime errors in the Next.js terminal:
# Look for red text in npm run dev output after navigating to a route
```

---

## Checklist — "user stays on login after clicking Ingresar"

- [ ] Is the backend running? `curl localhost:3000/api/v1/categories`
- [ ] Does Next.js show an error in terminal when POST to `/auth/login` arrives?
- [ ] Does the browser Network tab show the POST request? What status?
- [ ] Is there an error toast (red notification top-right)?
- [ ] Does "[HMR] connected" appear ONCE (initial load) or TWICE (navigation happened)?
- [ ] Is the `terruno-auth` cookie present in Application → Cookies after clicking login?
- [ ] Does `/admin/products/new` redirect correctly with the curl test (section 3)?

---

## Known gotchas

- **Next.js 16**: middleware was renamed from `middleware.ts` to `proxy.ts`. If you see a `middleware.ts` in docs or tutorials, it's outdated — use `proxy.ts`.
- **Dev port conflict**: backend MUST start before Next.js. If Next.js takes 3000, all API calls loop and return 500.
- **Zustand persist hydration**: the store rehydrates asynchronously on first render, but `getState()` always returns the in-memory state (which is set synchronously by `setAccessToken`).
- **`req.cookies.get().value` in proxy**: edge-runtime auto-decodes the cookie value via `parseCookie`. The extra `decodeURIComponent` in `getAccessToken` is a double-decode that's harmless for ASCII content but would fail on names/emails with non-ASCII characters already decoded.
