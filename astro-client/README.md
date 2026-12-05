# Auth0 Authentication System — Astro Client

## 1. Project Overview

`astro-client` is the Astro + React Islands frontend application in the multi-framework `auth0-authentication-system` platform:

- **Frontend Applications**: `angular-client`, `react-client`, `vue-client`, `astro-client`
- **Backend Applications**: `express-server`, `nest-server`, `fastify-server`, `hono-server`

All frontend and backend services authenticate against a shared Auth0 tenant using Universal Login, OAuth 2.0 Authorization Code Flow with PKCE, OpenID Connect, MFA, WebAuthn Passkeys, Social Identity Providers, canonical RBAC roles, granular permissions, and uniform JSON API response envelopes.

---

## 2. Technology Stack

| Technology | Version | Purpose |
|---|---|---|
| **Astro** | `^7.4.14` | Static-first page routing & Islands Architecture |
| **React** | `^19.3.1` | Interactive workspace, account, RBAC & admin islands (`@astrojs/react`) |
| **Auth0 React SDK** | `^2.31.0` | Universal Login, PKCE, silent token rotation, `mfa`, `passkey`, `myAccount` |
| **TypeScript** | `^6.0.3` | Strict static typing (`astro/tsconfigs/strict`) |
| **Tailwind CSS** | `^4.3.5` | Light/dark design system (`@tailwindcss/vite`) |
| **Zod** | `^4.6.7` | Runtime validation for env vars, forms, and API response envelopes |
| **Lucide Icons** | `^1.88.0` | Accessible vector icons (`lucide-react`) |
| **QRCode** | `^1.5.4` | Local in-browser QR code generation for TOTP/Guardian enrollment |
| **ESLint & Prettier** | `^10.16.0` / `^3.10.2` | Linting and formatting across `.ts`, `.tsx`, `.astro` |

---

## 3. Complete Architecture

### Single Island Provider Hierarchy (`AppShell.tsx`)
Because React Context does not cross separate Astro island boundaries, `BaseLayout.astro` mounts a single `<AppShell client:load />` root island containing:

1. `AppErrorBoundary` (safe recovery UI with no leaked stack traces)
2. `AuthProvider` (`@auth0/auth0-react` with `cacheLocation="memory"` and `useRefreshTokens={true}`)
3. `AuthorizationProvider` (synchronizes backend RBAC claims on authentication & resets on logout)
4. `NotificationProvider` (accessible `aria-live` toast banner queue)
5. Interactive Navigation + `DashboardFrame` (`React.lazy` code-split admin/session/audit/analytics views wrapped in `<ProtectedRoute>`)

---

## 4. Directory Structure

```text
astro-client/
├── public/
│   ├── _headers                    # Static security headers (X-Frame-Options, Referrer-Policy, etc.)
│   ├── favicon.ico
│   ├── favicon.svg
│   └── images/auth0-shield.svg
├── src/
│   ├── components/
│   │   ├── auth/                   # AuthArchitecturePanel.astro
│   │   ├── common/                 # AppErrorBoundary.tsx, ThemeToggle.tsx, EmptyState.astro, ErrorState.astro
│   │   ├── layout/                 # AppShell.tsx, Header.astro, Footer.astro, Sidebar.astro
│   │   └── ui/                     # Button, Input, Card, Container, Badge, LoadingIndicator
│   ├── features/
│   │   ├── account/                # AccountOverview, ProfileEditor, SecurityDashboard, ConnectedAccounts, Preferences, EmailVerification
│   │   ├── administration/
│   │   │   ├── components/
│   │   │   │   ├── shared/         # ConfirmDialog, StatMetricCard, BarBreakdownChart
│   │   │   │   ├── AdminOverview.tsx
│   │   │   │   ├── AdminUsersManager.tsx
│   │   │   │   ├── AdminRolesManager.tsx
│   │   │   │   ├── AdminPermissionsManager.tsx
│   │   │   │   ├── AuditLogsDashboard.tsx
│   │   │   │   ├── SecurityEventsDashboard.tsx
│   │   │   │   ├── AuthAnalyticsDashboard.tsx
│   │   │   │   └── AdminSettingsView.tsx
│   │   │   └── rbac.constants.ts
│   │   ├── authentication/         # AuthProvider, hooks, Universal Login/Signup/Callback/Social/Passkey/MFA components
│   │   ├── authorization/          # AuthorizationProvider, ProtectedRoute, RoleGuard, PermissionGuard, AccessDenied, AuthorizationDashboard
│   │   ├── dashboard/              # DashboardAuthView.tsx
│   │   ├── mfa/                    # MFAEnrollment, MFAChallenge, MFAMethodList, MFAVerificationForm, MFASecurityView
│   │   ├── notifications/          # NotificationProvider, notification-context, useNotifications
│   │   ├── passkeys/               # PasskeyRegistration, PasskeyAuthentication, PasskeyList, PasskeysSecurityView
│   │   ├── profile/                # ProfileAuthView.tsx
│   │   └── sessions/               # SessionManagementView.tsx (shared account & admin session UI)
│   ├── layouts/                    # BaseLayout.astro, AuthLayout.astro, DashboardLayout.astro
│   ├── lib/
│   │   ├── config/                 # env.ts, app.config.ts
│   │   ├── constants/              # routes.ts, navigation.ts, roles.ts, permissions.ts, theme.ts
│   │   ├── utils/                  # cn.ts, format.ts, ui-classes.ts
│   │   └── validation/             # env.schema.ts, profile.schema.ts
│   ├── pages/
│   │   ├── index.astro, login.astro, signup.astro, forbidden.astro, 404.astro
│   │   ├── auth/callback.astro
│   │   ├── dashboard/index.astro, profile/index.astro
│   │   ├── account/                # index, profile, security/{index,mfa,passkeys}, connections, sessions, authorization, verify-email, preferences
│   │   ├── admin/                  # index, users, roles, permissions, sessions, audit-logs, security-events, analytics, settings
│   │   └── error/                  # 401.astro, 403.astro, 404.astro, 500.astro
│   └── services/api/               # api-client.ts, api-config.ts, api-error.ts, api-types.ts, contracts.ts, endpoints.ts, interceptors/auth.interceptor.ts
├── .env.example
├── .env.development.example
├── .env.staging.example
├── .env.production.example
├── astro.config.mjs
├── eslint.config.js
├── package.json
└── tsconfig.json
```

---

## 5. Installation Instructions

```bash
cd astro-client
npm install
cp .env.development.example .env
```

---

## 6. Environment Configuration

Environment variables are validated at runtime via Zod (`src/lib/validation/env.schema.ts` and `src/lib/config/env.ts`). Templates are provided for all environments (`.env.development.example`, `.env.staging.example`, `.env.production.example`).

| Variable | Required | Description |
|---|---|---|
| `PUBLIC_APP_ENV` | Optional (`development`) | Target environment: `development` \| `staging` \| `production` |
| `PUBLIC_SITE_URL` | Optional (`http://localhost:4321`) | Public site origin configured in `astro.config.mjs` |
| `PUBLIC_AUTH0_DOMAIN` | Yes | Auth0 tenant domain (e.g., `your-tenant.us.auth0.com`) |
| `PUBLIC_AUTH0_CLIENT_ID` | Yes | Public Auth0 SPA Client ID |
| `PUBLIC_AUTH0_AUDIENCE` | Yes | Backend API audience URI (`https://api.auth0-auth-system.local`) |
| `PUBLIC_AUTH0_REDIRECT_URI` | Yes | OAuth callback URL (`.../auth/callback`) |
| `PUBLIC_API_BASE_URL` | Yes | Backend REST API URL (`.../api/v1`) |
| `PUBLIC_AUTH0_ROLES_NAMESPACE` | Optional | Custom Auth0 claim namespace (`https://api.auth0-auth-system.local/roles`) |
| `PUBLIC_AUTH0_CONNECTION_*` | Optional | Direct social connection names (`GOOGLE`, `GITHUB`, `MICROSOFT`, `APPLE`, `FACEBOOK`) |

Never store `AUTH0_CLIENT_SECRET`, Auth0 Management API tokens, or signing keys in `PUBLIC_*` variables.

---

## 7. Auth0 Configuration

1. Create a **Single Page Web Application (SPA)** in Auth0 Dashboard (`Token Endpoint Authentication Method: None`).
2. Configure **Allowed Callback URLs**: `http://localhost:4321/auth/callback` (dev), `https://staging.your-domain.com/auth/callback`, `https://app.your-domain.com/auth/callback`.
3. Configure **Allowed Logout URLs** & **Allowed Web Origins** matching `PUBLIC_SITE_URL` for each environment.
4. Enable **Authorization Code** and **Refresh Token** grants with **Refresh Token Rotation** enabled.

---

## 8. Authentication Flow

- **OAuth 2.0 Authorization Code Flow + PKCE** via `@auth0/auth0-react`.
- **In-memory token storage** (`cacheLocation="memory"`): No access tokens or refresh tokens are written to `localStorage` or `sessionStorage`.
- `/login` and `/signup` redirect through Auth0 Universal Login with sanitized internal `returnTo` targets (`sanitizeReturnTo` prevents open redirects).
- `/auth/callback` exchanges authorization codes cleanly and restores the intended route.

---

## 9. MFA Configuration

- Managed at `/account/security/mfa` using Auth0 `mfa` and `myAccount` SDK clients alongside local `qrcode` SVG rendering.
- Requires enabling desired factors under **Auth0 Dashboard → Security → Multi-factor Auth** (TOTP, Guardian Push, SMS/Email OTP, WebAuthn) and enabling **Auth0 My Account API** (`read:me:factors`, `read/create/delete:me:authentication_methods`).

---

## 10. Passkey Configuration

- Managed at `/account/security/passkeys`.
- Requires **Authentication → Database → Passkeys** enabled in Auth0 Dashboard and HTTPS in staging/production (`http://localhost` works in development).

---

## 11. Social Login Configuration

- Enable social connections under **Authentication → Social** in Auth0 Dashboard and assign them to the Astro SPA app.
- Direct social buttons appear when corresponding `PUBLIC_AUTH0_CONNECTION_*` env variables are set; secondary account linking via `/account/connections` requires backend `GET/DELETE /api/v1/account/connections` or My Account API.

---

## 12. RBAC Architecture

Aligned 1:1 with `express-server`, `nest-server`, `fastify-server`, and `hono-server`:

- `SUPER_ADMIN` (unrestricted platform wildcard `*` override)
- `ADMIN`
- `MANAGER`
- `USER`
- `VIEWER`

Custom roles can also be created and edited (`POST /api/v1/roles`, `PATCH /api/v1/roles/:id`) in `/admin/roles`, while canonical system roles cannot be deleted or renamed.

---

## 13. Permission Architecture

13 canonical permissions (`src/lib/constants/permissions.ts`):
`users:read`, `users:create`, `users:update`, `users:delete`, `roles:read`, `roles:create`, `roles:update`, `roles:delete`, `roles:assign`, `permissions:read`, `permissions:manage`, `dashboard:read`, `audit-logs:read`.

UI permissions are synchronized from `GET /api/v1/users/me` and `GET /api/v1/auth/me` via `AuthorizationProvider`, and checked declaratively with `<RoleGuard>`, `<PermissionGuard>`, and `usePermissions()`.

---

## 14. Protected Route Architecture

- **Frontend Guards**: `<ProtectedRoute>` handles session verification loading, safe unauthenticated `/login?returnTo=...` redirects (loop-guarded), and accessible HTTP `403` `AccessDenied` screens.
- **Architectural Security Boundary**: `astro-client` builds static pages and stores tokens in browser memory (`cacheLocation="memory"`). Therefore, **Astro HTML pages are not BFF cookie-enforced at delivery time**; navigation visibility and `<ProtectedRoute>` enhance UX, while **backend JWT validation and RBAC guards remain the authoritative security boundary**.

---

## 15. Backend API Integration

Centralized `ApiClient` (`src/services/api/api-client.ts`) paired with `ApiAuthInterceptor` (`src/services/api/interceptors/auth.interceptor.ts`):

| Endpoint | Method | Backend Status | Purpose |
|---|---|---|---|
| `/api/v1/auth/status` | `GET` | ✅ Implemented | Backend Auth0 configuration health check |
| `/api/v1/auth/me` | `GET` | ✅ Implemented | Verified JWT claims, roles, scopes & permissions |
| `/api/v1/users/me` | `GET` / `PATCH` | ✅ Implemented | JIT `ApplicationUser` profile & RBAC sync |
| `/api/v1/users` | `GET` | ✅ Implemented | Paginated user listing + filters (`users:read`) |
| `/api/v1/users/:id` | `GET` / `PATCH` | ✅ Implemented | User detail & admin profile update (`users:update`) |
| `/api/v1/users/:id/status` | `PATCH` | ✅ Implemented | Activate/deactivate/block user (`users:update`) |
| `/api/v1/users/:id/roles` | `POST` / `DELETE` | ✅ Implemented | Assign/revoke roles on user (`roles:assign`) |
| `/api/v1/roles` | `GET` / `POST` | ✅ Implemented | List & create custom RBAC roles |
| `/api/v1/roles/:id` | `GET` / `PATCH` / `DELETE` | ✅ Implemented | Inspect, update, and delete custom roles |
| `/api/v1/roles/:id/permissions` | `GET` / `PUT` | ✅ Implemented | Read & update role permission bindings (`permissions:manage`) |
| `/api/v1/permissions` | `GET` | ✅ Implemented | Canonical permissions catalog (`permissions:read`) |
| `/api/v1/admin/dashboard` | `GET` | ✅ Implemented | Admin dashboard KPIs & system health |
| `/api/v1/admin/users/statistics` | `GET` | ✅ Implemented | User verification/status/role stats |
| `/api/v1/admin/roles/statistics` | `GET` | ✅ Implemented | Role & permission distribution metrics |
| `/api/v1/audit-logs` | `GET` | ✅ Implemented | Read-only filterable audit log stream (`audit-logs:read`) |
| `/api/v1/users/me/sessions` | `GET` / `DELETE` | ⚠️ Pending Backend | User active session list & revocation |
| `/api/v1/admin/sessions` | `GET` / `DELETE` | ⚠️ Pending Backend | Admin fleet session listing & revocation |
| `/api/v1/auth/verify-email/resend` | `POST` | ⚠️ Pending Backend | Trigger Auth0 verification email safely |
| `/api/v1/account/connections` | `GET` / `DELETE` | ⚠️ Pending Backend | Secondary connected social identities |
| `/api/v1/account/preferences` | `GET` / `PATCH` | ⚠️ Pending Backend | Account preference persistence |

---

## 16. Admin Dashboard

`/admin` aggregates real metrics from `/admin/dashboard`, `/admin/users/statistics`, `/admin/roles/statistics`, `/auth/status`, and recent `/audit-logs`, with date-range controls (`24h`, `7d`, `30d`), CSS bar charts (`BarBreakdownChart`), and transparent `Contract Unavailable` indicators for unsupported Auth0-only metrics.

---

## 17. User Management

`/admin/users` provides paginated querying (`search`, `role`, `isActive`, `isBlocked`), client email verification filtering & sorting, user inspector drawer (`User ID`, `Auth0 ID`, `createdAt`, `lastLoginAt`, effective permissions), Zod-validated edits (`PATCH /users/:id`), account activation/suspension (`PATCH /users/:id/status`), role assign/revoke (`POST/DELETE /users/:id/roles`), confirmation modals, self-administration blocks, and toast notifications.

---

## 18. Session Management

- `/account/sessions` & `/admin/sessions` share `SessionManagementView`.
- Distinguishes **in-memory `@auth0/auth0-react` tokens**, **Auth0 IdP SSO cookies**, and **backend application sessions**.
- Automatically switches to a clear `Missing Backend Contract` explainer when backend returns `404`/`501` rather than fabricating fake sessions.

---

## 19. Audit Logging & Security Events

- `/admin/audit-logs`: Paginated, read-only audit explorer filtering by `action`, `resource`, `status`, `actorUserId`, and UTC date range, with sanitized JSON export and redacted secret fields.
- `/admin/security-events`: Surfaces security-relevant audit streams and failures, explicitly stating that real-time threat/anomaly blocking runs inside Auth0 Attack Protection and tenant Log Streams.

---

## 20. Analytics

`/admin/analytics` displays live charts across selectable `7d`/`30d`/`90d` windows from `users/statistics`, `roles/statistics`, and `audit-logs`, while explicitly flagging MFA/Passkey/Social/Session trend cards as pending backend/Auth0 telemetry contracts.

---

## 21. Security Considerations

- **No localStorage tokens** (`cacheLocation="memory"`).
- **No frontend Auth0 Management API credentials** or client secrets.
- **CSP Compatibility Note**: `public/_headers` configures `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`. When adding a CDN/proxy `Content-Security-Policy`, allow your `PUBLIC_AUTH0_DOMAIN` (`https://<your-tenant>.auth0.com`) in `connect-src`, `frame-src` (silent token refresh iframes), and `img-src`, plus `PUBLIC_API_BASE_URL` in `connect-src`.
- **SameSite & Cookies**: If later adding a cookie-based Astro SSR BFF layer, configure `HttpOnly`, `Secure`, `SameSite=Lax`, and CSRF tokens on mutating endpoints.

---

## 22. Production Deployment

```bash
cd astro-client
npm run typecheck
npm run lint
npm run build
```

Deploy the generated `dist/` static output (plus `public/_headers` on Cloudflare Pages / Netlify or equivalent header rules on Nginx/Vercel) with environment-specific `.env.production` values configured in your CI/hosting platform and matching callback/logout/web-origin URLs registered in Auth0 Dashboard.

---

## 23. Known Limitations

1. **Stateless Backend Sessions**: Backend servers use stateless Auth0 JWTs + Redis RBAC cache without persisted session tables yet (`/account/sessions` and `/admin/sessions` await backend endpoints).
2. **Auth0 Tenant Telemetry**: MFA adoption %, Passkey adoption %, and social login distribution require Auth0 Management API aggregation or Auth0 Log Streams forwarded into backend storage.
3. **Static Astro Delivery**: Client-side `<ProtectedRoute>` guards UX rather than server-enforcing HTML responses before JS hydration.

---

## 24. Future Improvements

- Optional Astro SSR adapter + HttpOnly BFF session layer for server-side route rendering gates.
- Backend session ledger endpoints (`/users/me/sessions`, `/admin/sessions`) wired to refresh token family revocation.
- Auth0 Log Stream ingestion worker feeding `/admin/analytics` and `/admin/security-events`.
- Automated unit, integration, and Playwright E2E test suites executed during dedicated verification.
