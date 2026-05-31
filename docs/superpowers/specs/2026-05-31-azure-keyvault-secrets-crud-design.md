# Azure Key Vault Secrets CRUD — Design

**Date:** 2026-05-31
**Status:** Approved
**Scope:** Single-page admin tool to manage Azure Key Vault **Secrets** (only). Local/trusted environment, no app login gate.

## Overview

A Next.js web app for full lifecycle management of Azure Key Vault secrets: list, reveal value, create, edit properties, delete, plus version history, soft-delete recovery, metadata editing, and search/filter/bulk operations.

The four Azure credentials (`KeyVaultName`, `TenantId`, `ClientId`, `ClientSecret`) are supplied via environment variables and stay **server-side only**. The browser talks exclusively to the app's own API routes; it never sees the credentials and never calls Azure directly.

## Tech Stack

- **Next.js v16** (App Router, Route Handlers)
- **TypeScript**
- **Zustand** — ephemeral UI state
- **TanStack Query** — server-state caching/invalidation
- **TanStack Table** — secrets list
- **TanStack Form** — create/edit forms
- **Zod** — validation (shared: route input + forms + env)
- **ky** — browser HTTP client → own API routes
- **Radix UI** — accessible primitives
- **TailwindCSS** — styling, driven by `DESIGN.md` tokens
- **Mise** — toolchain pinning + task runner
- **@azure/identity** + **@azure/keyvault-secrets** — server-side Azure access
- No automated testing (per request)

## Architecture

```
Browser (Client Components)
  TanStack Query hooks ──ky──> Next Route Handlers (/api/*)
  TanStack Table (list)                  │
  TanStack Form + Zod (create/edit)      │ server-only
  Zustand (ephemeral UI state)           ▼
  Radix UI + Tailwind (DESIGN.md)   secrets-service.ts
                                         │ Azure SDK
                                         ▼
                          @azure/identity ClientSecretCredential
                          @azure/keyvault-secrets SecretClient
                                         │
                                         ▼
                                  Azure Key Vault
```

### Layer boundaries

- **Server-only boundary:** Azure SDK + credentials live in `lib/azure/*`, imported only by route handlers. An `import 'server-only'` guard prevents accidental client bundling.
- **Env validation:** `config/env.ts` parses the four vars with Zod at startup. App fails fast with a clear error if any are missing or malformed.
- **State split (no overlap):**
  - TanStack Query owns server state — secrets list, individual secret props, versions, deleted secrets. Handles cache + invalidation after mutations.
  - Zustand owns ephemeral UI state only — which secret values are currently revealed, selected row ids for bulk actions, active drawer/modal.

### Approach rationale

Chosen: **Route Handlers + TanStack Query** (browser → ky → Next API → Azure SDK). Matches the specified stack exactly and keeps a clean credential boundary. Rejected: Server Actions (doesn't use ky/TanStack Query as specced); client-direct Azure calls (leaks `ClientSecret` — never).

## API Surface (Route Handlers)

| Method + path | Azure SDK call | Notes |
|---|---|---|
| `GET /api/secrets` | `listPropertiesOfSecrets` | names + props, no values |
| `POST /api/secrets` | `setSecret` | create / new version |
| `GET /api/secrets/[name]` | `getSecret` | latest props (no value in payload) |
| `GET /api/secrets/[name]/value` | `getSecret` | **value reveal — on-demand only** |
| `PATCH /api/secrets/[name]` | `updateSecretProperties` | enabled / expiry / tags / contentType |
| `DELETE /api/secrets/[name]` | `beginDeleteSecret` | soft delete |
| `GET /api/secrets/[name]/versions` | `listPropertiesOfSecretVersions` | version history |
| `GET /api/secrets/[name]/versions/[v]` | `getSecret(name, v)` | specific version |
| `GET /api/deleted-secrets` | `listDeletedSecrets` | soft-deleted list |
| `POST /api/deleted-secrets/[name]/recover` | `beginRecoverDeletedSecret` | restore |
| `DELETE /api/deleted-secrets/[name]` | `purgeDeletedSecret` | **destructive — confirm in UI** |

### API conventions

- **Value isolation:** secret value is fetched only through the dedicated `/value` endpoint, never bundled into list or detail responses. Value travels over the wire only when explicitly requested by the user.
- **Error mapping:** Azure `RestError` is caught and normalized to `{ error, code, status }` JSON. Explicit handling for 403 (RBAC/access policy), 404 (not found), 409 (deleted/conflict state), 429 (throttling).
- **Validation:** Zod schemas in `lib/schemas/secret.ts` are shared — they validate route handler input and drive the TanStack Form fields/messages.

## UI

Single dashboard. Dark canvas throughout (admin/dashboard surface → dark per `DESIGN.md`). All tokens (`{colors.*}`, `{typography.*}`, `{rounded.*}`, `{spacing.*}`, components) reference `DESIGN.md`.

- **Top nav** (`top-nav-dark`): yellow "VAULT" wordmark + active vault name. No auth cluster.
- **Secrets table** (`markets-table-card` + `markets-row` styling, TanStack Table): columns Name / Status / Updated / Expires / Content-Type / Actions.
  - `search-input-on-dark` for name search.
  - Filter tabs styled like the markets tab row: All / Enabled / Disabled / Expired / Deleted.
  - Row checkboxes for multi-select bulk delete.
- **New Secret** (`button-primary`): Radix `Dialog` + TanStack Form — name, value, contentType, enabled switch, notBefore, expiresOn, tags.
- **Detail drawer** (row click): props panel; **Reveal value** button (Zustand toggle → fetches `/value` on demand; masked by default); Radix `Tabs` → Versions sub-table; edit-props form; delete (`button-secondary` → `AlertDialog` confirm).
- **Deleted tab**: soft-deleted rows with Recover / Purge. Purge uses Radix `AlertDialog` with typed-name confirmation (destructive guard).
- **Toasts** (Radix `Toast`) for success/error feedback.
- **Responsive**: table reflows to a horizontally-scrollable card-per-secret on mobile, per `DESIGN.md` markets-table strategy.

### Status color decision

Trading green/red (`{colors.trading-up}` / `{colors.trading-down}`) are reserved for price direction per `DESIGN.md` and are **not** repurposed for generic status. Status treatment:

- Enabled → `{colors.body}`
- Disabled → `{colors.muted}`
- Expired → `{colors.muted-strong}` + clock icon
- Toasts → `{colors.info}` for both success and error states (no green/red)

## Directory Structure

```
.mise.toml              # pin node, tasks: dev / build / lint
.env.example            # the 4 vars documented
config/env.ts           # Zod-validated env (server-only)
lib/azure/              # SecretClient factory + secrets-service (server-only)
lib/api/client.ts       # ky instance (browser)
lib/queries/            # TanStack Query hooks
lib/schemas/            # Zod (shared)
lib/store/ui.ts         # Zustand
app/api/...             # route handlers (see API Surface)
app/page.tsx            # dashboard
components/ui/          # Radix-wrapped, Tailwind-styled primitives
components/secrets/     # table, form, detail, versions, deleted
```

## Security Notes

- `ClientSecret` and the other three credentials are server-only env vars; never serialized to the client, never in any API response.
- No app-level auth gate — the app assumes a local/trusted host. Whoever can reach the app can read/write the vault. Hosting responsibility is on the operator. `.env` is the only secret.
- The value-reveal endpoint is the single path by which a secret value reaches the browser, and only on explicit user action.
- Purge (permanent delete) is gated behind a typed-name confirmation dialog.

## Out of Scope (YAGNI)

- Keys and Certificates object types.
- App login / multi-user / RBAC inside the app.
- Automated tests.
- Runtime vault-switching UI (creds are fixed via env).
- Light-theme transactional surfaces (single dark theme).
