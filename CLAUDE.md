@AGENTS.md

# MAWJOOD Frontend — rules

## Product
Merchant dashboard + admin dashboard for MAWJOOD (find local products and prices in Gaza). Arabic, RTL.

## Stack
Next 16, React 19, Tailwind 4, TypeScript, App Router, React Query.
API types: `npm run api:types` → lib/api/schema.d.ts (from the backend Swagger).
Backend: https://mawjood-backend-43gz.onrender.com/api/v1 (Render free tier, may be asleep; ServerWakeBanner handles it).
Production: https://www.mawjood-gaza.app (Vercel, deploys on push to main).

## Auth and security
- Tokens live only in httpOnly cookies via app/api/auth/* and app/api/proxy/[...path]. Never localStorage, never log tokens.
- proxy.ts guards routes.
- Never commit .env.local.
- Never register real accounts or send real credentials to the backend while testing.

## API envelopes
- Success: { success, data, meta?, request_id, timestamp }
- Error: { success: false, error_code, message, details? }. details is currently an array of Arabic strings.

## UI conventions
- Arabic UI text, Western digits: Intl with "ar-u-nu-latn", timezone Asia/Gaza. Currency word: "شيكل".
- Use lib/format/date.ts and lib/format/phone.ts (display phones as 059 000 0000).
- Logical RTL classes only (ms/me/ps/pe/start/end). No hex colors: use the design tokens.
- Reuse existing components before making new ones (components/ui, SpecLine, Drawer, OfferPriceInlineEditor, ProductDetailDrawer, WorkingHoursRows, StoreMapPreview, MajorChangeDiffRow, useUnsavedChangesGuard, lib/merchant/*).
- Mixed Arabic/English values: wrap in <bdi>, do not set dir=ltr on whole blocks.

## Dev modes
- `?mock=<mode>` and `?mockFail=<mode>` are dev-only and must be ignored in production. Mock mode must never call the real server.

## Workflow
- Do NOT git commit or push until I explicitly approve.
- Do NOT run `next start` or any long-running server. I run `npm run dev` myself on localhost:3000.
- You may run `npm run lint`, `npx tsc --noEmit` and `npm run build` to verify.
- After each task, report: files changed, what to test, and which ?mock URLs to open.

## Project map
- `proxy.ts` — Next 16 route guard (replaces middleware). Reads auth/role cookies, sends MERCHANT to `/merchant`, ADMIN to `/admin`; `/dev/*` is not guarded.
- `app/`
  - `layout.tsx`, `globals.css`, `mawjood-tokens.css` (design tokens), `error.tsx`, `not-found.tsx`.
  - `(auth)/` — login, register, verify-email, forgot-password, reset-password.
  - `api/auth/*` — login, logout, register, me, google, verify-email route handlers that set/clear the httpOnly cookies.
  - `api/proxy/[...path]` — forwards browser calls to the backend with the cookie token (and refreshes it).
  - `merchant/` — overview, products (list, `[id]`, `[id]/edit`, `new`, `new/custom`), store (profile, `edit`, `hours`, `changes`, `changes/new`, `closures/new`), store-application (apply, `fix`, `status`), opportunities, notifications, import, settings.
  - `admin/` — store-applications (+ `[id]`), stores, store-edits, store-requests, product-catalog, product-requests, custom-products, availability-proofs, reports, opportunities, consumers, areas, content-rules, audit-log, settings. Many are still placeholders.
  - `dev/ui` — component showcase (dev only).
- `components/`
  - `ui/` — shared primitives: Button, IconButton, TextField, PasswordField, OtpInput, Select, Checkbox, Dialog, Drawer, Table, StatusBadge, Skeleton, Spinner, Toast, EmptyState, ErrorState, SpecLine, StoreMapPreview (Leaflet).
  - `layout/` — ServerWakeBanner, PlaceholderPage, `merchant/` and `admin/` shells (Header, Sidebar, MobileNav).
  - `merchant/overview`, `merchant/products` (MyProductsView, ProductDetailDrawer, OfferPriceInlineEditor, EditProductView, BulkConfirmDialog), `merchant/add-product` (catalog + custom wizards), `merchant/store` (profile, edit, hours, major changes + MajorChangeDiffRow, closures).
  - `store-application/` (application wizard, WorkingHoursRows, HoursDialog), `admin/store-applications/`, `auth/`, `providers/QueryProvider`, `theme/`, `icons/`, `dev/`.
- `lib/`
  - `api/` — `client.ts` (apiGet/apiGetList/apiPost/apiPatch/apiDelete, ApiError, via the proxy), `server.ts` (backend fetch + cookie helpers for route handlers), `constants.ts` (cookie names, roles), `errors.ts` (Arabic error messages, field errors), `wakeStore.ts` (server-waking state), `logout.ts`, `schema.d.ts` (generated, do not edit by hand).
  - `merchant/` — React Query hooks (useMyProducts, useAddProduct, useEditProduct, useStoreProfile, useMerchantOverview, useStoreAccess), `offers.ts`, `storeChangesHelpers.ts`, and `*Mock.ts` files that return `null` in production.
  - `admin/storeApplications.ts`, `format/` (date, phone), `hooks/` (useMe, useOverlayDialog, useUnsavedChangesGuard), `mock/shell.ts` (shell mock data), `nav.ts` (merchant/admin nav and route titles).
