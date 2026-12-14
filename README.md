# HR SaaS — web frontends

The two React portals of the HR SaaS MVP (`../PRD.md` §3.1–3.5, under the constraints of §3.8 and §3.9). They talk to
the Go API in `../backend`.

| App                   | Who                           | Dev URL               | Package         |
| --------------------- | ----------------------------- | --------------------- | --------------- |
| **Merchant Portal**   | tenant_admin, hr, manager     | http://localhost:3000 | `apps/merchant` |
| **SaaS Admin Portal** | super_admin, support, finance | http://localhost:3001 | `apps/admin`    |

Stack (team `react` standard): Next.js 16 (App Router) · React 19 · TypeScript strict (`noUncheckedIndexedAccess`) ·
Tailwind CSS v4 · shadcn/ui (Base UI, `base-nova`) · react-hook-form + zod · sonner · next-themes · Leaflet /
OpenStreetMap · Vitest + Testing Library · pnpm workspaces.

## Running

Requirements: Node 22 (`.nvmrc`), pnpm 10.

```bash
pnpm install
cp apps/merchant/.env.example apps/merchant/.env.local   # optional
cp apps/admin/.env.example apps/admin/.env.local         # optional
pnpm dev:merchant      # :3000, proxies /api/* to API_PROXY_TARGET (default http://localhost:8080)
pnpm dev:admin         # :3001, same proxy
```

Start the backend (`../backend`, `make run`, needs PostgreSQL) for real data. Its default CORS allowlist already has
`:3000` and `:3001`, but with the dev proxy the browser only talks to the same origin anyway.

Quality gates (all run from the repo root, each recursively over every package/app):

```bash
pnpm format:check   # prettier (+ tailwind class sorting)
pnpm lint           # eslint (no inline CSS, no CSS imports, no any, type-only imports, react-hooks)
pnpm typecheck      # tsc --noEmit per package/app
pnpm test           # vitest
pnpm build          # next build for both apps (output: standalone)
pnpm check          # all of the above except build
```

## Environment variables

Per app (`apps/<app>/.env.example`):

| Variable                   | Where           | Meaning                                                                                                                                                                                                                                    |
| -------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `NEXT_PUBLIC_API_BASE_URL` | browser         | API base incl. `/api/v1`. Empty → same-origin `/api/v1` (dev proxy or production reverse proxy). Set e.g. `https://api.example.com/api/v1` to call the API directly (then add the portal origin to the backend `server.rest.corsOrigins`). |
| `API_PROXY_TARGET`         | `next dev` only | Backend origin for the dev rewrite of `/api/*` (default `http://localhost:8080`).                                                                                                                                                          |

Each portal is deployed with its own URL (e.g. `app.example.com` and `admin.example.com`, PRD 3.8). Don't bake
`NEXT_PUBLIC_API_BASE_URL` into a shared image if you need per-environment values.

## Structure

```
apps/
  merchant/src/
    app/(auth)/        login, signup, invite, forgot-password, reset-password   (public; PublicOnly wrapper)
    app/(app)/         every signed-in page (PortalGuard: auth guard + role route guard + AppShell)
    components/        auth-provider, tenant-provider (tz + formatters), portal-guard, map/ (Leaflet),
                       roster/ (grid, chips, warnings), leave/ (request dialog, calendar grid), master-data/,
                       status badges, review dialog, audit list
    hooks/             use-master-data (cached), use-employee-options (server search), use-roster
    lib/               api.ts (client instance), permissions, routes (guards), nav, session, schemas (zod),
                       roster helpers, csv precheck, employee/template form mapping, geo
  admin/src/           same layout for the platform portal (tenants, plans, platform users, audit)
packages/
  api/   @hr/api       typed fetch client + DTOs mirroring the Go DTOs
         core/         envelope types, ApiError, token store, client (refresh handling), download helper
         merchant/     auth, users, tenant (signup/company/settings), organization, employee, audit, attendance, roster, leave, overtime
         platform/     platform auth, tenants, plans, users, audit
  core/  @hr/core      i18n (EN + ID, provider, t()), civil-date helpers, timezone formatting, shared zod rules
  ui/    @hr/ui        shadcn components, design tokens (globals.css), AppShell, AuthLayout, FormField,
                       states, pagination, confirm dialog, SearchSelect, useApiList/useApiResource, applyApiErrors
```

Pages per functional requirement (Merchant Portal):

| FR      | Pages                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1     | `/signup` (company code 4–12 alnum, upper-cased, preview), `/company` (profile, status, trial end)                                                                                                                                                                                                                                                                                                                                                         |
| 1.4     | `/login` (company code + email + password, code remembered), `/invite`, `/forgot-password`, `/reset-password`, `/account/password`; silent token refresh                                                                                                                                                                                                                                                                                                   |
| 1.5     | role-based nav + route guards; `/users` (invite, change role, disable/enable, reset device)                                                                                                                                                                                                                                                                                                                                                                |
| 1.6     | `/settings` (timezone, locale, working week, attendance and roster policy)                                                                                                                                                                                                                                                                                                                                                                                 |
| 1.7     | `/company` plan card (employee cap + usage)                                                                                                                                                                                                                                                                                                                                                                                                                |
| 2.1/2.2 | `/employees` (search, 6 filters, pagination), `/employees/new`, `/employees/[id]`, `/employees/[id]/edit`                                                                                                                                                                                                                                                                                                                                                  |
| 2.3     | `/employees/import` (precheck, per-row 422 errors, template), CSV export on `/employees`                                                                                                                                                                                                                                                                                                                                                                   |
| 2.4     | `/departments`, `/positions`, `/work-locations` (Leaflet geofence editor: click/drag center + radius)                                                                                                                                                                                                                                                                                                                                                      |
| 2.5/2.7 | photo upload, documents tab (upload/list/download/delete) on employee detail                                                                                                                                                                                                                                                                                                                                                                               |
| 2.6     | invite / deactivate / terminate on employee detail                                                                                                                                                                                                                                                                                                                                                                                                         |
| 2.8     | `/audit-logs` and the employee "Change history" tab                                                                                                                                                                                                                                                                                                                                                                                                        |
| 3.4/3.5 | `/attendance/approvals` (pending inbox, approve with note / reject with mandatory note)                                                                                                                                                                                                                                                                                                                                                                    |
| 3.8     | `/attendance/corrections`                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 3.9     | `/attendance/daily`, `/attendance/monthly` (filters, CSV export), `/attendance/events/[id]` (map: clock point + accuracy vs geofence)                                                                                                                                                                                                                                                                                                                      |
| 5.1     | `/leave/types` (create/edit dialog, soft delete; a 409 explains the type is in use and suggests deactivating)                                                                                                                                                                                                                                                                                                                                              |
| 5.2     | `/leave/balances` (year/department/type/employee filters, CSV export, set/adjust dialog with mandatory note, "Allocate year" with confirmation)                                                                                                                                                                                                                                                                                                            |
| 5.4/5.5 | `/leave/inbox` (pending requests the caller can decide; detail dialog with per-day breakdown, attachment, balance; approve with note / reject with mandatory note), `/leave/requests` (status/date/department/type/employee filters; HR/admin cancel of pending or upcoming approved leave, note mandatory when approved)                                                                                                                                  |
| 5.7     | `/leave/calendar` (month grid, approved solid / pending dashed, type colours, "+N more" day list), balance report above                                                                                                                                                                                                                                                                                                                                    |
| 6.1/6.2 | `/overtime/inbox` (pending requests and claims the caller can decide; detail dialog with date, tenant-local time range, requested vs rounded paid time, verified minutes for claims, source badge; approve with note / reject with mandatory note; a 422 from the rules re-check is shown in the dialog), `/overtime/requests` (status/source/department/employee/date filters; cancel via the detail dialog, note mandatory when the request is approved) |
| 6.3     | `/overtime/rules` (min duration, max hours per day/month, rounding step + mode with a live rounding example; zod + 422 field mapping; read-only for managers)                                                                                                                                                                                                                                                                                              |
| 6.4     | `/overtime/summary` (month picker, department filter, per-employee requests / requested / paid as h:mm, client-side totals row over all pages, CSV export)                                                                                                                                                                                                                                                                                                 |
| 4.1     | `/shifts` (colour, break, cross-midnight shown as `+1`)                                                                                                                                                                                                                                                                                                                                                                                                    |
| 4.2     | `/roster` grid (employees × days, week/month, click-to-assign, bulk assign, copy previous week, apply template), `/roster/templates`                                                                                                                                                                                                                                                                                                                       |
| 4.3     | day-off / holiday assignments in the grid, `/holidays` calendar (holidays shown in grid headers)                                                                                                                                                                                                                                                                                                                                                           |
| 4.4     | Publish (range or selected employees) with draft counter                                                                                                                                                                                                                                                                                                                                                                                                   |
| 4.5     | `/roster/team` (published team roster; managers = direct reports)                                                                                                                                                                                                                                                                                                                                                                                          |
| 4.6     | `warnings[]` of every roster write shown in a non-blocking panel + per-cell markers                                                                                                                                                                                                                                                                                                                                                                        |

SaaS Admin Portal: `/login` (email + password, no company code), `/tenants` (search/status filter, create),
`/tenants/[id]` (lifecycle transitions with reason, plan assignment with optional cap override, usage counts),
`/plans` (CRUD), `/users` (platform staff: create, role, enable/disable), `/audit-logs`.

## Decisions

- **Monorepo** (pnpm workspaces, no Turborepo): two Next.js apps + shared `@hr/ui`, `@hr/api`, `@hr/core`, consumed as
  TypeScript source through `transpilePackages`. Packages expose subpath exports (`@hr/api/merchant`,
  `@hr/api/platform`), so the admin app cannot accidentally import merchant APIs and vice versa.
- **Portal separation**: separate apps, separate API clients, separate token stores (`hr.merchant.session` vs
  `hr.admin.session`), separate refresh endpoints. The merchant client rejects `employee` logins client-side (the web
  portal is for admin/HR/manager; employees get a "use the mobile app" message and the fresh session is revoked); the
  admin client refuses non-platform roles.
- **Tokens & refresh**: access + refresh token in `localStorage` (the backend returns the refresh token in the JSON
  body; see gaps). `packages/api/src/core/client.ts` refreshes proactively 30 s before expiry and once on a 401, as a
  single flight per tab and serialised across tabs with the Web Locks API; inside the lock it re-reads the store and
  reuses a token another tab already rotated — replaying a rotated refresh token would trigger the backend's reuse
  detection and revoke every session. A rejected refresh clears the session and shows "session ended". Tabs follow each
  other's sign-in/sign-out through the `storage` event.
- **Suspended tenants**: a 403 at login shows the backend message prominently; a 403 with a tenant-status message
  during a session switches the whole portal to a "company access is blocked" screen.
- **Route guards** are a table (`lib/routes.ts`) mirroring the backend `RequireRoles` per router; nav is derived from the
  same permissions. The backend stays the authority — a 403 renders `<ForbiddenState>`.
- **Time zones**: instants (UTC from the API) are formatted with `Intl` in the **tenant** time zone from
  `GET /settings` (`useFormat()`); civil dates (`workDate`, roster `date`, holidays) are handled as zone-less dates.
  "Today" is the tenant's today. The SaaS Admin shows instants in the staff member's browser zone.
- **i18n**: dictionary-based (`@hr/core/i18n`), typed keys (`MessageKey`), `{placeholder}` interpolation. EN is complete;
  ID covers navigation, auth, enums, common actions and key labels — missing keys fall back to EN
  (`missingKeys("id")` lists them). Default locale = tenant setting unless the user picked one (stored per browser).
- **Styling**: no inline styles anywhere (lint-enforced). Tenant data colours (shift colours) are drawn as SVG `fill`
  attributes; Leaflet paths use token classes (`stroke-primary`). Leaflet's CSS is `@import`ed from the app's
  `globals.css`; design tokens live in `packages/ui/src/styles/globals.css` and are imported by each app's
  `globals.css` (the only stylesheets). Touch targets were raised to 40–44 px (buttons/inputs `h-10`).
- **Maps**: Leaflet + OSM tiles (no API key), loaded with `next/dynamic({ ssr: false })`. Markers are `divIcon`s (no
  image assets).
- **Roster grid** loads active employees (up to 500, 5 × 100) and joins the roster client-side because roster reads
  carry no names. Month view stays within the backend's 62-day limit.
- **Forms**: zod schemas mirror the backend `validate` tags; 422 field errors are mapped onto fields (incl. nested
  `emergencyContact.phone`), 409 onto the unique field, everything else is a form-level alert + toast.

- **Leave** (`lib/leave.ts`, `components/leave/`): the request detail is one dialog (`LeaveRequestDialog`) shared by the
  inbox, the request list and the calendar, so approve / reject / cancel behave the same everywhere. The leave inbox is a
  separate page (`/leave/inbox`) next to the attendance approval inbox rather than a merged one, because the two
  backend endpoints have different shapes. The calendar grid is hand-built (Monday-first weeks from `@hr/core/dates`,
  request range ≤ 42 days, inside the backend's 93-day cap); leave-type colours are a fixed token palette picked by a
  hash of the type code (the backend has no colour field) and pending leave is also dashed/italic, so colour is not the
  only signal. Day counts come from the backend (`days`, `breakdown`); the portal never recomputes working days.
  Cancel button rule mirrors the backend: HR/admin, pending or approved with `startDate` after the tenant's today.
  Leave routes: `/leave/types` HR/admin; everything else also managers (the backend scopes data to their team).
  `useEmployeeOptions` is reused for employee filters.

- **Overtime** (`lib/overtime.ts`, `components/overtime/`): one detail dialog (`OvertimeRequestDialog`) shared by the
  inbox and the list. Button visibility comes straight from the backend's `canDecide` / `canCancel` flags (no role
  re-derivation, unlike leave). Minutes are shown as `h:mm` (`formatHm`); the rounding helper mirrors the backend and is
  used only for the example on the rules page — paid time always comes from `paidMinutes`. The summary endpoint is
  paginated (max 100), so the view reads every page (`loadAllPages`) to make the client-side totals row cover all
  employees. Routes: `/overtime/inbox` and everything else for admin/HR/manager; the rules form is editable only with
  `overtime.manage` (admin/HR). The dashboard has a "Pending overtime" tile fed by the inbox count (leave has no such
  count, so nothing was added there). Employee-side submission (`createRequest`, `myRequests`, `mySummary`) exists in
  the API client only.

## Backend gaps / suggestions (backend was not modified)

1. **No dedicated error code for a blocked tenant** — suspended / trial-ended / terminated are `403 FORBIDDEN` with a
   message; the frontend matches the message text (`isTenantBlockedError`). A code such as `TENANT_SUSPENDED` would be
   more robust.
2. **Merchant cannot see its plan**: `GET /company` has `planId` and `maxEmployees` only — no plan name/features and no
   current employee count. The portal computes usage with two `GET /employees?pageSize=1` calls (all − terminated).
3. **Refresh token in the JSON body** forces web storage in `localStorage` (XSS-exposed). An httpOnly, `SameSite=Strict`
   refresh cookie for the web portals would be safer.
4. **Roster reads have no employee names** and `GET /employees` caps `pageSize` at 100, so large tenants need several
   calls to fill the grid (the grid currently loads at most 500 active employees).
5. **Audit logs return only `actorUserId`** (no actor name/email) for tenants; platform audit has `actorEmail`.
6. **Employee role can log in on the web endpoint** — portal restriction is client-side only. If employees must never
   use the web portal, the backend could issue tokens with a portal/app claim.
7. **`DELETE /roster-assignments/:id` returns 204** — warnings of neighbouring days (e.g. rest time) are not
   recomputed for the client after a delete.
8. **Attendance corrections list** has no date-range filter; **platform users list** has no search/role filter.
9. Platform portal has **no change-password / password-reset endpoint** for staff.
10. Employee photo/document downloads need the bearer header, so `<img src>` cannot be used; the UI fetches blobs.
    (Works, just noting the cost; signed short-lived URLs would allow caching.)

Leave (PRD 3.5), noticed while building the screens:

11. **No approver-capability flag on requests**: the inbox is correctly scoped, but `/leave-requests` does not say whether
    the caller may decide a pending row (manager vs `approverMode: hr_only`), so a manager can see Approve on a pending
    request of a non-direct report in the detail dialog and only gets a 403/409 on submit. An `canDecide` / `canCancel`
    boolean on `RequestOutput` would remove the guesswork.
12. **Leave types have no colour**, so calendars derive one client-side from the code.
13. **Balance report is per (employee, type, year) rows only**: no totals, and employees without a balance row do not
    appear at all (an HR cannot see "who still needs allocating"); `allocate-year` returns counts but not the names.
14. **No way to list the second approval level** (PRD FR-5.4 optional HR second level) — only a single decision exists.
15. **Request detail has no employee balance**; the portal makes an extra `GET /leave-balances?employeeId&leaveTypeId&year`
    call (managers are limited to their team there, so for others the balance line shows "not tracked").
16. **Calendar entries carry no half-day flag**, only `units` (< 1 is drawn as ½).
17. Day-off/holiday exclusion (FR-5.6) is invisible in the roster grid API (`/roster` has no "on leave" marker), so the
    roster planner does not show approved leave; only the attendance day status `on_leave` does.

Overtime (PRD 3.6), noticed while building the screens:

18. **Summary has no totals** and paginates in memory (all rows are computed, then sliced), so the portal reads every
    page to total client side; a `totals` object (or no pagination for ≤ a few hundred employees) would save calls.
19. **Requests carry no `departmentName`** (summary rows do), so the list shows no department column.
20. **No approval trail for the optional HR second level** (FR-6.2): a single decision exists, as with leave.
21. **Claim verification is a bare number**: `verifiedMinutes` has no link to the attendance day/event it was computed
    from, so the dialog cannot deep-link to `/attendance/events/[id]`.
22. **Rules have no per-department or per-employee override** (one rule set per tenant).

## Stubbed / skipped

- Employee mobile features (clock in/out, self-service, own roster) — Flutter app, out of scope.
- SaaS Admin: 2FA, IP allowlist, impersonation, announcements, invoices, platform dashboard (not in the backend).
- Shift swap (FR-4.7, post-MVP), employee-side overtime submission and own summary (mobile; the API client has `createRequest`, `myRequests`, `mySummary`), employee-side leave application and own balances (mobile; the API client has `createRequest`, `myRequests`, `myBalances` but the portal has no screen for them), Excel import (exports offer CSV and Excel).
- No end-to-end tests against a live backend (no PostgreSQL in this environment). Pages were smoke-tested with the API
  mocked in the browser (see the final report).
