# Azure Key Vault Secrets CRUD — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A single-page Next.js admin app to fully manage Azure Key Vault **secrets** (list, reveal, create, edit properties, delete, versions, soft-delete recovery, search/filter/bulk), with Azure credentials kept server-side only.

**Architecture:** Browser Client Components call the app's own Next.js Route Handlers via `ky` + TanStack Query. Route handlers use the Azure SDK (`@azure/identity` + `@azure/keyvault-secrets`) server-side; the four credentials live in env vars and never reach the browser. UI is dark-theme, styled per `DESIGN.md` with Radix primitives + Tailwind v4.

**Tech Stack:** Next.js 16 (App Router), TypeScript, Tailwind v4, Radix UI, Zustand, TanStack Query/Table/Form, Zod, ky, Mise, `@azure/identity`, `@azure/keyvault-secrets`.

**Testing note:** Per project decision, there are **no automated tests**. Each task ends with a manual verification step (typecheck/lint/build, `curl` against the dev server, or a browser check) plus a commit.

**Conventions for every API route handler:**
- Dynamic params are a `Promise` in Next 16 — always `await params`.
- Wrap Azure calls in the `secrets-service` helpers; never instantiate the Azure client in a route file.
- On error, return the mapped JSON from `toErrorResponse` (Task 4).

---

## Task 1: Scaffold project + Mise + dependencies

**Files:**
- Create: whole Next.js app at repo root
- Create: `.mise.toml`
- Modify: `package.json` (scripts)
- Create: `.gitignore` (created by scaffold; verify `.env*` ignored)

- [ ] **Step 1: Scaffold Next.js 16 at repo root**

The repo already contains `DESIGN.md` and `docs/`. Scaffold into the current directory (answer "yes" to proceed in a non-empty dir if prompted):

```bash
npx create-next-app@latest . \
  --typescript --tailwind --eslint --app \
  --no-src-dir --import-alias "@/*" --turbopack --use-npm
```

Expected: creates `app/`, `package.json`, `tsconfig.json`, `next.config.ts`, `app/globals.css`, `postcss.config.mjs`. Tailwind v4 is installed (no `tailwind.config.js`).

- [ ] **Step 2: Install runtime + Azure dependencies**

```bash
npm install @azure/identity @azure/keyvault-secrets \
  @tanstack/react-query @tanstack/react-table @tanstack/react-form \
  zustand zod ky server-only \
  @radix-ui/react-dialog @radix-ui/react-alert-dialog \
  @radix-ui/react-tabs @radix-ui/react-toast \
  @radix-ui/react-switch @radix-ui/react-tooltip
```

- [ ] **Step 3: Create `.mise.toml`**

```toml
[tools]
node = "22"

[tasks.dev]
run = "npm run dev"

[tasks.build]
run = "npm run build"

[tasks.lint]
run = "npm run lint"

[tasks.typecheck]
run = "npx tsc --noEmit"
```

- [ ] **Step 4: Add a typecheck script to `package.json`**

In the `"scripts"` block, add:

```json
"typecheck": "tsc --noEmit"
```

- [ ] **Step 5: Verify `.gitignore` ignores env files**

Confirm `.gitignore` contains a line matching `.env*` (create-next-app adds `.env*`). If absent, add:

```
# local env files
.env*
!.env.example
```

- [ ] **Step 6: Verify build**

Run: `npm run build`
Expected: build completes with no errors (default starter page).

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js 16 app with deps and mise"
```

---

## Task 2: DESIGN.md theme tokens + fonts

**Files:**
- Modify: `app/globals.css`
- Modify: `app/layout.tsx`

- [ ] **Step 1: Replace `app/globals.css` with DESIGN.md tokens**

Tailwind v4 reads design tokens from `@theme`. This maps `DESIGN.md` colors, radii, and spacing to utilities (e.g. `bg-canvas-dark`, `text-primary`, `rounded-xl`).

```css
@import "tailwindcss";

@theme {
  /* Brand & accent */
  --color-primary: #fcd535;
  --color-primary-active: #f0b90b;
  --color-primary-disabled: #3a3a1f;

  /* Surfaces (dark) */
  --color-canvas-dark: #0b0e11;
  --color-surface-card-dark: #1e2329;
  --color-surface-elevated-dark: #2b3139;

  /* Hairlines */
  --color-hairline-dark: #2b3139;
  --color-border-strong: #cdd1d6;

  /* Text */
  --color-ink: #181a20;
  --color-body: #eaecef;
  --color-muted: #707a8a;
  --color-muted-strong: #929aa5;
  --color-on-primary: #181a20;
  --color-on-dark: #ffffff;

  /* Trading semantics (price direction ONLY — do not repurpose) */
  --color-trading-up: #0ecb81;
  --color-trading-down: #f6465d;

  /* Info / focus */
  --color-info: #3b82f6;

  /* Radius */
  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 8px;
  --radius-xl: 12px;

  /* Fonts (BinanceNova/Plex substitutes per DESIGN.md) */
  --font-sans: var(--font-inter), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --font-mono: var(--font-jetbrains), "JetBrains Mono", monospace;
}

html, body {
  background-color: var(--color-canvas-dark);
  color: var(--color-body);
  font-family: var(--font-sans);
}

/* Focus ring per DESIGN.md elevation table */
:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-info) 50%, transparent);
}
```

- [ ] **Step 2: Wire fonts in `app/layout.tsx`**

Replace the file with:

```tsx
import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains" });

export const metadata: Metadata = {
  title: "Key Vault Secrets",
  description: "Azure Key Vault secrets manager",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrains.variable}`}>
      <body>{children}</body>
    </html>
  );
}
```

- [ ] **Step 3: Sanity-check a token renders**

Temporarily set `app/page.tsx` body to `<main className="p-8"><h1 className="text-primary text-4xl font-bold">VAULT</h1></main>` and run `npm run dev`. Open http://localhost:3000 — heading should be Binance-yellow on near-black. Revert the temporary edit after confirming.

- [ ] **Step 4: Commit**

```bash
git add app/globals.css app/layout.tsx
git commit -m "feat: add DESIGN.md theme tokens and fonts"
```

---

## Task 3: Server-side env validation

**Files:**
- Create: `config/env.ts`
- Create: `.env.example`

- [ ] **Step 1: Create `.env.example`**

```bash
# Azure Key Vault — server-side only. Never exposed to the browser.
AZURE_KEY_VAULT_NAME=my-vault
AZURE_TENANT_ID=00000000-0000-0000-0000-000000000000
AZURE_CLIENT_ID=00000000-0000-0000-0000-000000000000
AZURE_CLIENT_SECRET=your-client-secret
```

- [ ] **Step 2: Create `config/env.ts`**

```ts
import "server-only";
import { z } from "zod";

const envSchema = z.object({
  AZURE_KEY_VAULT_NAME: z.string().min(1, "AZURE_KEY_VAULT_NAME is required"),
  AZURE_TENANT_ID: z.string().min(1, "AZURE_TENANT_ID is required"),
  AZURE_CLIENT_ID: z.string().min(1, "AZURE_CLIENT_ID is required"),
  AZURE_CLIENT_SECRET: z.string().min(1, "AZURE_CLIENT_SECRET is required"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  - ${i.message}`).join("\n");
  throw new Error(`Invalid environment configuration:\n${issues}`);
}

export const env = parsed.data;

export const vaultUrl = `https://${env.AZURE_KEY_VAULT_NAME}.vault.azure.net`;
```

- [ ] **Step 3: Create your real `.env.local`**

```bash
cp .env.example .env.local
```

Then edit `.env.local` and fill in your real `KeyVaultName`, `TenantId`, `ClientId`, `ClientSecret`. (`.env.local` is git-ignored.)

- [ ] **Step 4: Verify typecheck**

Run: `npm run typecheck`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add config/env.ts .env.example
git commit -m "feat: add server-side env validation"
```

---

## Task 4: Azure secrets service (server-only)

**Files:**
- Create: `lib/azure/secret-client.ts`
- Create: `lib/azure/errors.ts`
- Create: `lib/azure/secrets-service.ts`

- [ ] **Step 1: Create `lib/azure/secret-client.ts`**

```ts
import "server-only";
import { ClientSecretCredential } from "@azure/identity";
import { SecretClient } from "@azure/keyvault-secrets";
import { env, vaultUrl } from "@/config/env";

let cached: SecretClient | null = null;

export function getSecretClient(): SecretClient {
  if (cached) return cached;
  const credential = new ClientSecretCredential(
    env.AZURE_TENANT_ID,
    env.AZURE_CLIENT_ID,
    env.AZURE_CLIENT_SECRET,
  );
  cached = new SecretClient(vaultUrl, credential);
  return cached;
}
```

- [ ] **Step 2: Create `lib/azure/errors.ts`**

```ts
import "server-only";
import { RestError } from "@azure/core-rest-pipeline";
import { NextResponse } from "next/server";

export type ApiError = { error: string; code: string; status: number };

export function toErrorResponse(e: unknown): NextResponse<ApiError> {
  if (e instanceof RestError) {
    const status = e.statusCode ?? 500;
    const code = e.code ?? "AzureError";
    let message = e.message;
    if (status === 403) message = "Access denied. Check the app's Key Vault RBAC/access policy.";
    if (status === 404) message = "Secret not found.";
    if (status === 409) message = "Conflict — the secret may be in a deleted or pending state.";
    if (status === 429) message = "Azure is throttling requests. Try again shortly.";
    return NextResponse.json({ error: message, code, status }, { status });
  }
  return NextResponse.json(
    { error: e instanceof Error ? e.message : "Unknown error", code: "Unknown", status: 500 },
    { status: 500 },
  );
}
```

> Note: `RestError` is re-exported from `@azure/core-rest-pipeline`, a transitive dependency of the Azure SDK. If your editor cannot resolve it, import from `@azure/keyvault-secrets`'s peer instead; both expose the same class.

- [ ] **Step 3: Create `lib/azure/secrets-service.ts`**

This is the only module that talks to Azure. It returns plain serializable objects (no SDK class instances), so route handlers can `NextResponse.json` them directly.

```ts
import "server-only";
import { getSecretClient } from "./secret-client";

export type SecretSummary = {
  name: string;
  enabled: boolean;
  createdOn: string | null;
  updatedOn: string | null;
  expiresOn: string | null;
  notBefore: string | null;
  contentType: string | null;
  tags: Record<string, string>;
  version: string | null;
};

export type SecretWithValue = SecretSummary & { value: string | undefined };

export type DeletedSecretSummary = {
  name: string;
  deletedOn: string | null;
  scheduledPurgeDate: string | null;
  recoveryId: string | null;
};

function iso(d: Date | undefined): string | null {
  return d ? d.toISOString() : null;
}

type Props = {
  name: string;
  version?: string;
  enabled?: boolean;
  createdOn?: Date;
  updatedOn?: Date;
  expiresOn?: Date;
  notBefore?: Date;
  contentType?: string;
  tags?: Record<string, string>;
};

function toSummary(p: Props): SecretSummary {
  return {
    name: p.name,
    enabled: p.enabled ?? true,
    createdOn: iso(p.createdOn),
    updatedOn: iso(p.updatedOn),
    expiresOn: iso(p.expiresOn),
    notBefore: iso(p.notBefore),
    contentType: p.contentType ?? null,
    tags: p.tags ?? {},
    version: p.version ?? null,
  };
}

export async function listSecrets(): Promise<SecretSummary[]> {
  const client = getSecretClient();
  const out: SecretSummary[] = [];
  for await (const p of client.listPropertiesOfSecrets()) {
    out.push(toSummary({ ...p, name: nameFromId(p.name) }));
  }
  return out;
}

// listPropertiesOfSecrets gives plain names already; helper kept for clarity.
function nameFromId(name: string): string {
  return name;
}

export async function getSecretProperties(name: string): Promise<SecretSummary> {
  const client = getSecretClient();
  const s = await client.getSecret(name);
  return toSummary({ ...s.properties, name: s.name });
}

export async function getSecretValue(name: string, version?: string): Promise<SecretWithValue> {
  const client = getSecretClient();
  const s = await client.getSecret(name, version ? { version } : undefined);
  return { ...toSummary({ ...s.properties, name: s.name }), value: s.value };
}

export async function setSecret(input: {
  name: string;
  value: string;
  contentType?: string;
  enabled?: boolean;
  expiresOn?: string;
  notBefore?: string;
  tags?: Record<string, string>;
}): Promise<SecretSummary> {
  const client = getSecretClient();
  const s = await client.setSecret(input.name, input.value, {
    contentType: input.contentType,
    enabled: input.enabled,
    expiresOn: input.expiresOn ? new Date(input.expiresOn) : undefined,
    notBefore: input.notBefore ? new Date(input.notBefore) : undefined,
    tags: input.tags,
  });
  return toSummary({ ...s.properties, name: s.name });
}

export async function updateSecretProperties(input: {
  name: string;
  version: string;
  enabled?: boolean;
  contentType?: string;
  expiresOn?: string;
  notBefore?: string;
  tags?: Record<string, string>;
}): Promise<SecretSummary> {
  const client = getSecretClient();
  const p = await client.updateSecretProperties(input.name, input.version, {
    enabled: input.enabled,
    contentType: input.contentType,
    expiresOn: input.expiresOn ? new Date(input.expiresOn) : undefined,
    notBefore: input.notBefore ? new Date(input.notBefore) : undefined,
    tags: input.tags,
  });
  return toSummary({ ...p, name: input.name });
}

export async function deleteSecret(name: string): Promise<void> {
  const client = getSecretClient();
  const poller = await client.beginDeleteSecret(name);
  await poller.pollUntilDone();
}

export async function listSecretVersions(name: string): Promise<SecretSummary[]> {
  const client = getSecretClient();
  const out: SecretSummary[] = [];
  for await (const p of client.listPropertiesOfSecretVersions(name)) {
    out.push(toSummary({ ...p, name }));
  }
  return out;
}

export async function listDeletedSecrets(): Promise<DeletedSecretSummary[]> {
  const client = getSecretClient();
  const out: DeletedSecretSummary[] = [];
  for await (const d of client.listDeletedSecrets()) {
    out.push({
      name: d.name,
      deletedOn: iso(d.deletedOn),
      scheduledPurgeDate: iso(d.scheduledPurgeDate),
      recoveryId: d.recoveryId ?? null,
    });
  }
  return out;
}

export async function recoverDeletedSecret(name: string): Promise<void> {
  const client = getSecretClient();
  const poller = await client.beginRecoverDeletedSecret(name);
  await poller.pollUntilDone();
}

export async function purgeDeletedSecret(name: string): Promise<void> {
  const client = getSecretClient();
  await client.purgeDeletedSecret(name);
}
```

- [ ] **Step 2 (verify): Typecheck**

Run: `npm run typecheck`
Expected: no errors. (If `RestError` import fails, switch its import per the note in Step 2.)

- [ ] **Step 3: Commit**

```bash
git add lib/azure
git commit -m "feat: add server-side Azure secrets service with error mapping"
```

---

## Task 5: Shared Zod schemas

**Files:**
- Create: `lib/schemas/secret.ts`

- [ ] **Step 1: Create `lib/schemas/secret.ts`**

Used by route handlers (input validation) and TanStack Form (field rules).

```ts
import { z } from "zod";

// Azure secret name rule: 1–127 chars, alphanumeric and dashes only.
const secretName = z
  .string()
  .min(1, "Name is required")
  .max(127, "Name must be 127 characters or fewer")
  .regex(/^[0-9a-zA-Z-]+$/, "Only letters, numbers, and dashes are allowed");

const isoDateOptional = z
  .string()
  .datetime({ message: "Must be an ISO date-time" })
  .optional()
  .or(z.literal("").transform(() => undefined));

export const createSecretSchema = z.object({
  name: secretName,
  value: z.string().min(1, "Value is required"),
  contentType: z.string().max(255).optional().or(z.literal("").transform(() => undefined)),
  enabled: z.boolean().default(true),
  expiresOn: isoDateOptional,
  notBefore: isoDateOptional,
  tags: z.record(z.string(), z.string()).optional(),
});

export const updateSecretSchema = z.object({
  version: z.string().min(1, "Version is required"),
  enabled: z.boolean().optional(),
  contentType: z.string().max(255).optional().or(z.literal("").transform(() => undefined)),
  expiresOn: isoDateOptional,
  notBefore: isoDateOptional,
  tags: z.record(z.string(), z.string()).optional(),
});

export type CreateSecretInput = z.infer<typeof createSecretSchema>;
export type UpdateSecretInput = z.infer<typeof updateSecretSchema>;
```

- [ ] **Step 2: Verify typecheck**

Run: `npm run typecheck`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add lib/schemas/secret.ts
git commit -m "feat: add shared Zod schemas for secrets"
```

---

## Task 6: API — list + create secrets

**Files:**
- Create: `app/api/secrets/route.ts`

- [ ] **Step 1: Create `app/api/secrets/route.ts`**

```ts
import { NextRequest, NextResponse } from "next/server";
import { listSecrets, setSecret } from "@/lib/azure/secrets-service";
import { toErrorResponse } from "@/lib/azure/errors";
import { createSecretSchema } from "@/lib/schemas/secret";

export async function GET() {
  try {
    const secrets = await listSecrets();
    return NextResponse.json(secrets);
  } catch (e) {
    return toErrorResponse(e);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createSecretSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message, code: "ValidationError", status: 400 },
        { status: 400 },
      );
    }
    const created = await setSecret(parsed.data);
    return NextResponse.json(created, { status: 201 });
  } catch (e) {
    return toErrorResponse(e);
  }
}
```

- [ ] **Step 2: Verify against the real vault**

Start the dev server: `npm run dev`. In another terminal:

```bash
curl -s http://localhost:3000/api/secrets | head -c 500
```

Expected: a JSON array (`[]` if the vault is empty, or `[{"name":...}]`). Then create one:

```bash
curl -s -X POST http://localhost:3000/api/secrets \
  -H "Content-Type: application/json" \
  -d '{"name":"plan-test","value":"hello"}'
```

Expected: `201` with the new secret summary JSON. Re-run the GET — `plan-test` should appear.

- [ ] **Step 3: Commit**

```bash
git add app/api/secrets/route.ts
git commit -m "feat: add list and create secrets API"
```

---

## Task 7: API — get / update / delete one secret

**Files:**
- Create: `app/api/secrets/[name]/route.ts`

- [ ] **Step 1: Create `app/api/secrets/[name]/route.ts`**

```ts
import { NextRequest, NextResponse } from "next/server";
import { getSecretProperties, updateSecretProperties, deleteSecret } from "@/lib/azure/secrets-service";
import { toErrorResponse } from "@/lib/azure/errors";
import { updateSecretSchema } from "@/lib/schemas/secret";

type Ctx = { params: Promise<{ name: string }> };

export async function GET(_request: NextRequest, { params }: Ctx) {
  try {
    const { name } = await params;
    const secret = await getSecretProperties(name);
    return NextResponse.json(secret);
  } catch (e) {
    return toErrorResponse(e);
  }
}

export async function PATCH(request: NextRequest, { params }: Ctx) {
  try {
    const { name } = await params;
    const body = await request.json();
    const parsed = updateSecretSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message, code: "ValidationError", status: 400 },
        { status: 400 },
      );
    }
    const updated = await updateSecretProperties({ name, ...parsed.data });
    return NextResponse.json(updated);
  } catch (e) {
    return toErrorResponse(e);
  }
}

export async function DELETE(_request: NextRequest, { params }: Ctx) {
  try {
    const { name } = await params;
    await deleteSecret(name);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return toErrorResponse(e);
  }
}
```

- [ ] **Step 2: Verify against the real vault**

With `npm run dev` running:

```bash
curl -s http://localhost:3000/api/secrets/plan-test
```

Expected: JSON summary for `plan-test` (note its `version`). Update its enabled flag (use the version from the GET):

```bash
curl -s -X PATCH http://localhost:3000/api/secrets/plan-test \
  -H "Content-Type: application/json" \
  -d '{"version":"<VERSION_FROM_GET>","enabled":false}'
```

Expected: JSON with `"enabled":false`. (Deletion is verified in Task 10's flow to keep the test secret around.)

- [ ] **Step 3: Commit**

```bash
git add "app/api/secrets/[name]/route.ts"
git commit -m "feat: add get/update/delete single secret API"
```

---

## Task 8: API — reveal secret value (isolated endpoint)

**Files:**
- Create: `app/api/secrets/[name]/value/route.ts`

- [ ] **Step 1: Create `app/api/secrets/[name]/value/route.ts`**

The value travels only through this endpoint, only on explicit request. An optional `?version=` query reveals a specific version.

```ts
import { NextRequest, NextResponse } from "next/server";
import { getSecretValue } from "@/lib/azure/secrets-service";
import { toErrorResponse } from "@/lib/azure/errors";

type Ctx = { params: Promise<{ name: string }> };

export async function GET(request: NextRequest, { params }: Ctx) {
  try {
    const { name } = await params;
    const version = request.nextUrl.searchParams.get("version") ?? undefined;
    const result = await getSecretValue(name, version);
    return NextResponse.json({ value: result.value });
  } catch (e) {
    return toErrorResponse(e);
  }
}
```

- [ ] **Step 2: Verify**

```bash
curl -s http://localhost:3000/api/secrets/plan-test/value
```

Expected: `{"value":"hello"}`.

- [ ] **Step 3: Commit**

```bash
git add "app/api/secrets/[name]/value/route.ts"
git commit -m "feat: add isolated secret value reveal API"
```

---

## Task 9: API — version history

**Files:**
- Create: `app/api/secrets/[name]/versions/route.ts`

- [ ] **Step 1: Create `app/api/secrets/[name]/versions/route.ts`**

```ts
import { NextRequest, NextResponse } from "next/server";
import { listSecretVersions } from "@/lib/azure/secrets-service";
import { toErrorResponse } from "@/lib/azure/errors";

type Ctx = { params: Promise<{ name: string }> };

export async function GET(_request: NextRequest, { params }: Ctx) {
  try {
    const { name } = await params;
    const versions = await listSecretVersions(name);
    return NextResponse.json(versions);
  } catch (e) {
    return toErrorResponse(e);
  }
}
```

- [ ] **Step 2: Verify**

Create a second version first, then list:

```bash
curl -s -X POST http://localhost:3000/api/secrets \
  -H "Content-Type: application/json" -d '{"name":"plan-test","value":"hello-v2"}' > /dev/null
curl -s http://localhost:3000/api/secrets/plan-test/versions | head -c 500
```

Expected: a JSON array with two entries (two versions), each with a distinct `version`.

- [ ] **Step 3: Commit**

```bash
git add "app/api/secrets/[name]/versions/route.ts"
git commit -m "feat: add secret version history API"
```

> Note: a per-version reveal already works via `GET /api/secrets/[name]/value?version=<v>` (Task 8). No separate version-value route is needed.

---

## Task 10: API — deleted secrets (list / recover / purge)

**Files:**
- Create: `app/api/deleted-secrets/route.ts`
- Create: `app/api/deleted-secrets/[name]/route.ts`
- Create: `app/api/deleted-secrets/[name]/recover/route.ts`

- [ ] **Step 1: Create `app/api/deleted-secrets/route.ts`**

```ts
import { NextResponse } from "next/server";
import { listDeletedSecrets } from "@/lib/azure/secrets-service";
import { toErrorResponse } from "@/lib/azure/errors";

export async function GET() {
  try {
    const deleted = await listDeletedSecrets();
    return NextResponse.json(deleted);
  } catch (e) {
    return toErrorResponse(e);
  }
}
```

- [ ] **Step 2: Create `app/api/deleted-secrets/[name]/route.ts`** (purge)

```ts
import { NextRequest, NextResponse } from "next/server";
import { purgeDeletedSecret } from "@/lib/azure/secrets-service";
import { toErrorResponse } from "@/lib/azure/errors";

type Ctx = { params: Promise<{ name: string }> };

export async function DELETE(_request: NextRequest, { params }: Ctx) {
  try {
    const { name } = await params;
    await purgeDeletedSecret(name);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return toErrorResponse(e);
  }
}
```

- [ ] **Step 3: Create `app/api/deleted-secrets/[name]/recover/route.ts`**

```ts
import { NextRequest, NextResponse } from "next/server";
import { recoverDeletedSecret } from "@/lib/azure/secrets-service";
import { toErrorResponse } from "@/lib/azure/errors";

type Ctx = { params: Promise<{ name: string }> };

export async function POST(_request: NextRequest, { params }: Ctx) {
  try {
    const { name } = await params;
    await recoverDeletedSecret(name);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return toErrorResponse(e);
  }
}
```

- [ ] **Step 4: Verify the full delete→recover→purge flow**

```bash
# delete (soft) — waits for the poller, may take a few seconds
curl -s -X DELETE http://localhost:3000/api/secrets/plan-test
# it should now appear among deleted secrets
curl -s http://localhost:3000/api/deleted-secrets | head -c 500
# recover it
curl -s -X POST http://localhost:3000/api/deleted-secrets/plan-test/recover
# confirm it's back in the live list
curl -s http://localhost:3000/api/secrets | head -c 500
```

Expected: delete returns `{"ok":true}`; deleted list contains `plan-test`; recover returns `{"ok":true}`; live list contains `plan-test` again. (Purge is exercised from the UI in Task 19; do not purge the test secret yet.)

- [ ] **Step 5: Commit**

```bash
git add app/api/deleted-secrets
git commit -m "feat: add deleted secrets list/recover/purge API"
```

---

## Task 11: Browser API client + TanStack Query setup + hooks

**Files:**
- Create: `lib/api/client.ts`
- Create: `lib/api/types.ts`
- Create: `app/providers.tsx`
- Modify: `app/layout.tsx`
- Create: `lib/queries/secrets.ts`

- [ ] **Step 1: Create `lib/api/types.ts`** (browser-safe mirrors of the service types)

```ts
export type SecretSummary = {
  name: string;
  enabled: boolean;
  createdOn: string | null;
  updatedOn: string | null;
  expiresOn: string | null;
  notBefore: string | null;
  contentType: string | null;
  tags: Record<string, string>;
  version: string | null;
};

export type DeletedSecretSummary = {
  name: string;
  deletedOn: string | null;
  scheduledPurgeDate: string | null;
  recoveryId: string | null;
};
```

- [ ] **Step 2: Create `lib/api/client.ts`**

```ts
import ky from "ky";

export const api = ky.create({
  prefixUrl: "/api",
  retry: 0,
  hooks: {
    beforeError: [
      async (error) => {
        try {
          const body = (await error.response.json()) as { error?: string };
          if (body?.error) error.message = body.error;
        } catch {
          /* keep default message */
        }
        return error;
      },
    ],
  },
});
```

- [ ] **Step 3: Create `app/providers.tsx`**

```tsx
"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as Toast from "@radix-ui/react-toast";
import { useState } from "react";

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 10_000, refetchOnWindowFocus: false } },
  }));
  return (
    <QueryClientProvider client={client}>
      <Toast.Provider swipeDirection="right">
        {children}
        <Toast.Viewport className="fixed bottom-4 right-4 z-50 flex w-96 flex-col gap-2 outline-none" />
      </Toast.Provider>
    </QueryClientProvider>
  );
}
```

- [ ] **Step 4: Wrap the app in `app/layout.tsx`**

Import and wrap `{children}`:

```tsx
import { Providers } from "./providers";
// ...
        <body><Providers>{children}</Providers></body>
```

- [ ] **Step 5: Create `lib/queries/secrets.ts`** (query + mutation hooks)

```ts
"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { SecretSummary, DeletedSecretSummary } from "@/lib/api/types";
import type { CreateSecretInput, UpdateSecretInput } from "@/lib/schemas/secret";

export const keys = {
  secrets: ["secrets"] as const,
  versions: (name: string) => ["secrets", name, "versions"] as const,
  deleted: ["deleted-secrets"] as const,
};

export function useSecrets() {
  return useQuery({
    queryKey: keys.secrets,
    queryFn: () => api.get("secrets").json<SecretSummary[]>(),
  });
}

export function useSecretVersions(name: string, enabled: boolean) {
  return useQuery({
    queryKey: keys.versions(name),
    queryFn: () => api.get(`secrets/${encodeURIComponent(name)}/versions`).json<SecretSummary[]>(),
    enabled,
  });
}

export function useDeletedSecrets(enabled: boolean) {
  return useQuery({
    queryKey: keys.deleted,
    queryFn: () => api.get("deleted-secrets").json<DeletedSecretSummary[]>(),
    enabled,
  });
}

export async function fetchSecretValue(name: string, version?: string): Promise<string | undefined> {
  const search = version ? `?version=${encodeURIComponent(version)}` : "";
  const res = await api.get(`secrets/${encodeURIComponent(name)}/value${search}`).json<{ value?: string }>();
  return res.value;
}

export function useCreateSecret() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSecretInput) => api.post("secrets", { json: input }).json<SecretSummary>(),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.secrets }),
  });
}

export function useUpdateSecret(name: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateSecretInput) =>
      api.patch(`secrets/${encodeURIComponent(name)}`, { json: input }).json<SecretSummary>(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.secrets });
      qc.invalidateQueries({ queryKey: keys.versions(name) });
    },
  });
}

export function useDeleteSecret() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => api.delete(`secrets/${encodeURIComponent(name)}`).json(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.secrets });
      qc.invalidateQueries({ queryKey: keys.deleted });
    },
  });
}

export function useRecoverSecret() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => api.post(`deleted-secrets/${encodeURIComponent(name)}/recover`).json(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.secrets });
      qc.invalidateQueries({ queryKey: keys.deleted });
    },
  });
}

export function usePurgeSecret() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => api.delete(`deleted-secrets/${encodeURIComponent(name)}`).json(),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.deleted }),
  });
}
```

- [ ] **Step 6: Verify typecheck**

Run: `npm run typecheck`
Expected: no errors.

- [ ] **Step 7: Commit**

```bash
git add lib/api app/providers.tsx app/layout.tsx lib/queries
git commit -m "feat: add ky client, query provider, and secret query hooks"
```

---

## Task 12: Zustand UI store

**Files:**
- Create: `lib/store/ui.ts`

- [ ] **Step 1: Create `lib/store/ui.ts`**

```ts
import { create } from "zustand";

export type FilterTab = "all" | "enabled" | "disabled" | "expired" | "deleted";

type UiState = {
  search: string;
  filter: FilterTab;
  selected: Set<string>;
  detailName: string | null;
  createOpen: boolean;
  revealed: Set<string>; // names whose value is currently shown

  setSearch: (s: string) => void;
  setFilter: (f: FilterTab) => void;
  toggleSelected: (name: string) => void;
  clearSelected: () => void;
  openDetail: (name: string) => void;
  closeDetail: () => void;
  setCreateOpen: (open: boolean) => void;
  toggleRevealed: (name: string) => void;
};

export const useUiStore = create<UiState>((set) => ({
  search: "",
  filter: "all",
  selected: new Set(),
  detailName: null,
  createOpen: false,
  revealed: new Set(),

  setSearch: (s) => set({ search: s }),
  setFilter: (f) => set({ filter: f }),
  toggleSelected: (name) =>
    set((st) => {
      const next = new Set(st.selected);
      next.has(name) ? next.delete(name) : next.add(name);
      return { selected: next };
    }),
  clearSelected: () => set({ selected: new Set() }),
  openDetail: (name) => set({ detailName: name }),
  closeDetail: () => set({ detailName: null, revealed: new Set() }),
  setCreateOpen: (open) => set({ createOpen: open }),
  toggleRevealed: (name) =>
    set((st) => {
      const next = new Set(st.revealed);
      next.has(name) ? next.delete(name) : next.add(name);
      return { revealed: next };
    }),
}));
```

- [ ] **Step 2: Verify typecheck**

Run: `npm run typecheck`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add lib/store/ui.ts
git commit -m "feat: add Zustand UI store"
```

---

## Task 13: Styled UI primitives (Radix + Tailwind)

**Files:**
- Create: `components/ui/button.tsx`
- Create: `components/ui/dialog.tsx`
- Create: `components/ui/toast.tsx`

- [ ] **Step 1: Create `components/ui/button.tsx`** (DESIGN.md button variants)

```tsx
import { forwardRef } from "react";

type Variant = "primary" | "secondary" | "tertiary" | "danger";

const base =
  "inline-flex items-center justify-center font-semibold text-sm rounded-md px-6 h-10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-active",
  secondary: "bg-surface-card-dark text-on-dark hover:bg-surface-elevated-dark",
  tertiary: "bg-transparent text-body hover:text-on-dark px-2",
  danger: "bg-trading-down text-on-dark hover:opacity-90",
};

export const Button = forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }
>(function Button({ variant = "primary", className = "", ...props }, ref) {
  return <button ref={ref} className={`${base} ${variants[variant]} ${className}`} {...props} />;
});
```

> The `danger` variant uses `trading-down` red. This is the one allowed use of a trading color outside price direction — destructive confirm buttons — kept distinct from status pills (which never use trading colors).

- [ ] **Step 2: Create `components/ui/dialog.tsx`** (Radix Dialog shell)

```tsx
"use client";
import * as Dialog from "@radix-ui/react-dialog";

export function Modal({
  open,
  onOpenChange,
  title,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/60" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(560px,92vw)] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-surface-card-dark p-8 shadow-xl">
          <Dialog.Title className="text-xl font-semibold text-on-dark">{title}</Dialog.Title>
          <div className="mt-6">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
```

- [ ] **Step 3: Create `components/ui/toast.tsx`** (toast helper hook backed by Radix)

```tsx
"use client";
import * as Toast from "@radix-ui/react-toast";
import { create } from "zustand";

type ToastItem = { id: number; title: string; kind: "info" | "error" };
type ToastState = {
  items: ToastItem[];
  nextId: number;
  push: (title: string, kind?: "info" | "error") => void;
  dismiss: (id: number) => void;
};

export const useToasts = create<ToastState>((set) => ({
  items: [],
  nextId: 1,
  push: (title, kind = "info") =>
    set((s) => ({ items: [...s.items, { id: s.nextId, title, kind }], nextId: s.nextId + 1 })),
  dismiss: (id) => set((s) => ({ items: s.items.filter((t) => t.id !== id) })),
}));

export function Toasts() {
  const { items, dismiss } = useToasts();
  return (
    <>
      {items.map((t) => (
        <Toast.Root
          key={t.id}
          duration={4000}
          onOpenChange={(open) => !open && dismiss(t.id)}
          className="rounded-lg border border-hairline-dark bg-surface-elevated-dark p-4 text-sm text-body"
        >
          <Toast.Title className={t.kind === "error" ? "text-trading-down" : "text-info"}>
            {t.kind === "error" ? "Error" : "Done"}
          </Toast.Title>
          <Toast.Description className="mt-1 text-body">{t.title}</Toast.Description>
        </Toast.Root>
      ))}
    </>
  );
}
```

> Toast titles use `info` (success) and `trading-down` only as an error *text* accent — not as a surface fill, consistent with DESIGN.md.

- [ ] **Step 4: Mount `<Toasts />` in `app/providers.tsx`**

Inside the `Toast.Provider`, before `Toast.Viewport`, render `{children}` then `<Toasts />`:

```tsx
import { Toasts } from "@/components/ui/toast";
// ...
        {children}
        <Toasts />
        <Toast.Viewport className="fixed bottom-4 right-4 z-50 flex w-96 flex-col gap-2 outline-none" />
```

- [ ] **Step 5: Verify typecheck**

Run: `npm run typecheck`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add components/ui app/providers.tsx
git commit -m "feat: add Radix+Tailwind UI primitives (button, modal, toast)"
```

---

## Task 14: App shell — top nav + page layout

**Files:**
- Create: `components/layout/top-nav.tsx`
- Modify: `app/page.tsx`

- [ ] **Step 1: Create `components/layout/top-nav.tsx`**

```tsx
export function TopNav({ vaultName }: { vaultName: string }) {
  return (
    <header className="flex h-16 items-center justify-between border-b border-hairline-dark px-6">
      <div className="flex items-center gap-3">
        <span className="text-xl font-bold tracking-tight text-primary">VAULT</span>
        <span className="text-sm text-muted">{vaultName}</span>
      </div>
    </header>
  );
}
```

- [ ] **Step 2: Expose the vault name to the client safely via `app/page.tsx`**

The page is a Server Component; it reads the env name (not the secret) and passes it down. Replace `app/page.tsx`:

```tsx
import { env } from "@/config/env";
import { TopNav } from "@/components/layout/top-nav";
import { SecretsDashboard } from "@/components/secrets/secrets-dashboard";

export default function Page() {
  return (
    <div className="min-h-screen">
      <TopNav vaultName={env.AZURE_KEY_VAULT_NAME} />
      <main className="mx-auto max-w-[1280px] px-6 py-8">
        <SecretsDashboard />
      </main>
    </div>
  );
}
```

> `SecretsDashboard` is created in Task 15. Until then this import will fail typecheck — that is expected; proceed to Task 15 before verifying.

- [ ] **Step 3: Commit**

```bash
git add components/layout/top-nav.tsx app/page.tsx
git commit -m "feat: add top nav and page shell"
```

---

## Task 15: Secrets table + search + filter tabs + bulk delete

**Files:**
- Create: `components/secrets/status-pill.tsx`
- Create: `components/secrets/secrets-table.tsx`
- Create: `components/secrets/secrets-dashboard.tsx`

- [ ] **Step 1: Create `components/secrets/status-pill.tsx`** (no trading colors — per DESIGN decision)

```tsx
import type { SecretSummary } from "@/lib/api/types";

export function statusOf(s: SecretSummary): "enabled" | "disabled" | "expired" {
  if (!s.enabled) return "disabled";
  if (s.expiresOn && new Date(s.expiresOn).getTime() < Date.now()) return "expired";
  return "enabled";
}

export function StatusPill({ secret }: { secret: SecretSummary }) {
  const status = statusOf(secret);
  const cls =
    status === "enabled"
      ? "text-body"
      : status === "disabled"
        ? "text-muted"
        : "text-muted-strong";
  const label = status === "enabled" ? "Enabled" : status === "disabled" ? "Disabled" : "Expired";
  return <span className={`text-sm ${cls}`}>{status === "expired" ? "⏱ " : ""}{label}</span>;
}
```

- [ ] **Step 2: Create `components/secrets/secrets-table.tsx`**

```tsx
"use client";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useMemo } from "react";
import type { SecretSummary } from "@/lib/api/types";
import { StatusPill, statusOf } from "./status-pill";
import { useUiStore } from "@/lib/store/ui";

const col = createColumnHelper<SecretSummary>();

function fmt(d: string | null) {
  return d ? new Date(d).toLocaleDateString() : "—";
}

export function SecretsTable({ data }: { data: SecretSummary[] }) {
  const { selected, toggleSelected, openDetail } = useUiStore();

  const columns = useMemo(
    () => [
      col.display({
        id: "select",
        header: () => null,
        cell: (ctx) => (
          <input
            type="checkbox"
            checked={selected.has(ctx.row.original.name)}
            onChange={(e) => {
              e.stopPropagation();
              toggleSelected(ctx.row.original.name);
            }}
            onClick={(e) => e.stopPropagation()}
          />
        ),
      }),
      col.accessor("name", { header: "Name", cell: (c) => <span className="font-medium text-on-dark">{c.getValue()}</span> }),
      col.display({ id: "status", header: "Status", cell: (c) => <StatusPill secret={c.row.original} /> }),
      col.accessor("updatedOn", { header: "Updated", cell: (c) => <span className="text-muted">{fmt(c.getValue())}</span> }),
      col.accessor("expiresOn", { header: "Expires", cell: (c) => <span className="text-muted">{fmt(c.getValue())}</span> }),
      col.accessor("contentType", { header: "Content-Type", cell: (c) => <span className="text-muted">{c.getValue() ?? "—"}</span> }),
    ],
    [selected, toggleSelected],
  );

  const table = useReactTable({ data, columns, getCoreRowModel: getCoreRowModel() });

  return (
    <div className="overflow-x-auto rounded-xl bg-surface-card-dark p-6">
      <table className="w-full text-left text-sm">
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id} className="text-muted">
              {hg.headers.map((h) => (
                <th key={h.id} className="pb-3 font-medium">
                  {flexRender(h.column.columnDef.header, h.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              onClick={() => openDetail(row.original.name)}
              className="cursor-pointer border-t border-hairline-dark hover:bg-surface-elevated-dark"
            >
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="py-3 pr-4">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {data.length === 0 && <p className="py-8 text-center text-muted">No secrets match.</p>}
    </div>
  );
}

export { statusOf };
```

- [ ] **Step 3: Create `components/secrets/secrets-dashboard.tsx`** (search, tabs, bulk bar, wiring)

```tsx
"use client";
import { useMemo } from "react";
import { useSecrets, useDeleteSecret } from "@/lib/queries/secrets";
import { useUiStore, type FilterTab } from "@/lib/store/ui";
import { Button } from "@/components/ui/button";
import { SecretsTable, statusOf } from "./secrets-table";
import { CreateSecretDialog } from "./create-secret-dialog";
import { SecretDetailDrawer } from "./secret-detail-drawer";
import { DeletedSecretsPanel } from "./deleted-secrets-panel";
import { useToasts } from "@/components/ui/toast";

const TABS: { key: FilterTab; label: string }[] = [
  { key: "all", label: "All" },
  { key: "enabled", label: "Enabled" },
  { key: "disabled", label: "Disabled" },
  { key: "expired", label: "Expired" },
  { key: "deleted", label: "Deleted" },
];

export function SecretsDashboard() {
  const { data: secrets = [], isLoading, error } = useSecrets();
  const { search, setSearch, filter, setFilter, selected, clearSelected, setCreateOpen } = useUiStore();
  const del = useDeleteSecret();
  const push = useToasts((s) => s.push);

  const filtered = useMemo(() => {
    return secrets
      .filter((s) => s.name.toLowerCase().includes(search.toLowerCase()))
      .filter((s) => {
        if (filter === "all") return true;
        if (filter === "enabled") return statusOf(s) === "enabled";
        if (filter === "disabled") return statusOf(s) === "disabled";
        if (filter === "expired") return statusOf(s) === "expired";
        return true;
      });
  }, [secrets, search, filter]);

  async function bulkDelete() {
    const names = [...selected];
    for (const name of names) {
      try {
        await del.mutateAsync(name);
      } catch (e) {
        push(e instanceof Error ? e.message : `Failed to delete ${name}`, "error");
      }
    }
    push(`Deleted ${names.length} secret(s)`);
    clearSelected();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-on-dark">Secrets</h1>
        <Button onClick={() => setCreateOpen(true)}>+ New Secret</Button>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search secrets"
          className="h-10 w-64 rounded-lg bg-surface-card-dark px-4 text-sm text-on-dark placeholder:text-muted"
        />
        <div className="flex gap-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setFilter(t.key)}
              className={`rounded-md px-3 py-1.5 text-sm ${
                filter === t.key ? "bg-surface-elevated-dark text-on-dark" : "text-muted hover:text-on-dark"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {selected.size > 0 && filter !== "deleted" && (
        <div className="flex items-center gap-4 rounded-lg bg-surface-elevated-dark px-4 py-3">
          <span className="text-sm text-body">{selected.size} selected</span>
          <Button variant="danger" className="h-8 px-4" onClick={bulkDelete} disabled={del.isPending}>
            Delete selected
          </Button>
          <Button variant="tertiary" className="h-8" onClick={clearSelected}>Clear</Button>
        </div>
      )}

      {filter === "deleted" ? (
        <DeletedSecretsPanel />
      ) : error ? (
        <p className="text-trading-down">{error instanceof Error ? error.message : "Failed to load"}</p>
      ) : isLoading ? (
        <p className="text-muted">Loading…</p>
      ) : (
        <SecretsTable data={filtered} />
      )}

      <CreateSecretDialog />
      <SecretDetailDrawer />
    </div>
  );
}
```

> `CreateSecretDialog`, `SecretDetailDrawer`, and `DeletedSecretsPanel` are built in Tasks 16–19. Typecheck will fail until those exist — proceed through Task 19, then verify.

- [ ] **Step 4: Commit**

```bash
git add components/secrets/status-pill.tsx components/secrets/secrets-table.tsx components/secrets/secrets-dashboard.tsx
git commit -m "feat: add secrets table, search, filter tabs, bulk delete"
```

---

## Task 16: Create Secret dialog (TanStack Form + Zod)

**Files:**
- Create: `components/secrets/create-secret-dialog.tsx`

- [ ] **Step 1: Create `components/secrets/create-secret-dialog.tsx`**

```tsx
"use client";
import { useForm } from "@tanstack/react-form";
import { Modal } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useUiStore } from "@/lib/store/ui";
import { useCreateSecret } from "@/lib/queries/secrets";
import { createSecretSchema } from "@/lib/schemas/secret";
import { useToasts } from "@/components/ui/toast";

const inputCls = "h-10 w-full rounded-md bg-surface-elevated-dark px-3 text-sm text-on-dark placeholder:text-muted";
const labelCls = "mb-1 block text-sm text-muted";

export function CreateSecretDialog() {
  const { createOpen, setCreateOpen } = useUiStore();
  const create = useCreateSecret();
  const push = useToasts((s) => s.push);

  const form = useForm({
    defaultValues: { name: "", value: "", contentType: "", expiresOn: "", notBefore: "", enabled: true },
    validators: { onSubmit: createSecretSchema },
    onSubmit: async ({ value }) => {
      try {
        await create.mutateAsync({
          name: value.name,
          value: value.value,
          contentType: value.contentType || undefined,
          enabled: value.enabled,
          expiresOn: value.expiresOn || undefined,
          notBefore: value.notBefore || undefined,
        });
        push(`Created "${value.name}"`);
        form.reset();
        setCreateOpen(false);
      } catch (e) {
        push(e instanceof Error ? e.message : "Failed to create secret", "error");
      }
    },
  });

  return (
    <Modal open={createOpen} onOpenChange={setCreateOpen} title="New Secret">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          form.handleSubmit();
        }}
        className="flex flex-col gap-4"
      >
        <form.Field name="name">
          {(field) => (
            <div>
              <label className={labelCls}>Name</label>
              <input
                className={inputCls}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                placeholder="my-secret-name"
              />
              {field.state.meta.errors[0] && (
                <p className="mt-1 text-xs text-trading-down">{String(field.state.meta.errors[0])}</p>
              )}
            </div>
          )}
        </form.Field>

        <form.Field name="value">
          {(field) => (
            <div>
              <label className={labelCls}>Value</label>
              <textarea
                className={`${inputCls} h-24 py-2`}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
              {field.state.meta.errors[0] && (
                <p className="mt-1 text-xs text-trading-down">{String(field.state.meta.errors[0])}</p>
              )}
            </div>
          )}
        </form.Field>

        <form.Field name="contentType">
          {(field) => (
            <div>
              <label className={labelCls}>Content-Type (optional)</label>
              <input className={inputCls} value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} placeholder="text/plain" />
            </div>
          )}
        </form.Field>

        <div className="flex gap-4">
          <form.Field name="notBefore">
            {(field) => (
              <div className="flex-1">
                <label className={labelCls}>Activation (notBefore)</label>
                <input type="datetime-local" className={inputCls} value={field.state.value} onChange={(e) => field.handleChange(toIso(e.target.value))} />
              </div>
            )}
          </form.Field>
          <form.Field name="expiresOn">
            {(field) => (
              <div className="flex-1">
                <label className={labelCls}>Expiry</label>
                <input type="datetime-local" className={inputCls} value={field.state.value} onChange={(e) => field.handleChange(toIso(e.target.value))} />
              </div>
            )}
          </form.Field>
        </div>

        <form.Field name="enabled">
          {(field) => (
            <label className="flex items-center gap-2 text-sm text-body">
              <input type="checkbox" checked={field.state.value} onChange={(e) => field.handleChange(e.target.checked)} />
              Enabled
            </label>
          )}
        </form.Field>

        <div className="mt-2 flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button type="submit" disabled={create.isPending}>{create.isPending ? "Creating…" : "Create"}</Button>
        </div>
      </form>
    </Modal>
  );
}

// datetime-local gives "YYYY-MM-DDTHH:mm"; Zod wants a full ISO string.
function toIso(local: string): string {
  return local ? new Date(local).toISOString() : "";
}
```

- [ ] **Step 2: Commit**

```bash
git add components/secrets/create-secret-dialog.tsx
git commit -m "feat: add create secret dialog form"
```

---

## Task 17: Secret detail drawer — props, reveal, edit, delete

**Files:**
- Create: `components/secrets/secret-detail-drawer.tsx`

- [ ] **Step 1: Create `components/secrets/secret-detail-drawer.tsx`**

```tsx
"use client";
import * as Tabs from "@radix-ui/react-tabs";
import { useState } from "react";
import { useUiStore } from "@/lib/store/ui";
import { useSecrets, useDeleteSecret, fetchSecretValue } from "@/lib/queries/secrets";
import { Button } from "@/components/ui/button";
import { useToasts } from "@/components/ui/toast";
import { EditSecretForm } from "./edit-secret-form";
import { VersionsTab } from "./versions-tab";
import * as Dialog from "@radix-ui/react-dialog";

export function SecretDetailDrawer() {
  const { detailName, closeDetail } = useUiStore();
  const { data: secrets = [] } = useSecrets();
  const secret = secrets.find((s) => s.name === detailName) ?? null;

  return (
    <Dialog.Root open={!!detailName} onOpenChange={(open) => !open && closeDetail()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/60" />
        <Dialog.Content className="fixed right-0 top-0 z-50 h-full w-[min(520px,96vw)] overflow-y-auto border-l border-hairline-dark bg-surface-card-dark p-6">
          {secret && (
            <>
              <div className="flex items-center justify-between">
                <Dialog.Title className="text-xl font-semibold text-on-dark">{secret.name}</Dialog.Title>
                <Dialog.Close className="text-muted hover:text-on-dark">✕</Dialog.Close>
              </div>

              <Tabs.Root defaultValue="props" className="mt-6">
                <Tabs.List className="flex gap-1 border-b border-hairline-dark">
                  {["props", "value", "versions"].map((v) => (
                    <Tabs.Trigger
                      key={v}
                      value={v}
                      className="px-3 py-2 text-sm text-muted data-[state=active]:text-on-dark data-[state=active]:border-b-2 data-[state=active]:border-primary"
                    >
                      {v === "props" ? "Properties" : v === "value" ? "Value" : "Versions"}
                    </Tabs.Trigger>
                  ))}
                </Tabs.List>

                <Tabs.Content value="props" className="pt-4">
                  <EditSecretForm secret={secret} />
                  <DeleteRow name={secret.name} />
                </Tabs.Content>

                <Tabs.Content value="value" className="pt-4">
                  <RevealValue name={secret.name} />
                </Tabs.Content>

                <Tabs.Content value="versions" className="pt-4">
                  <VersionsTab name={secret.name} />
                </Tabs.Content>
              </Tabs.Root>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function RevealValue({ name }: { name: string }) {
  const { revealed, toggleRevealed } = useUiStore();
  const [value, setValue] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const push = useToasts((s) => s.push);
  const shown = revealed.has(name);

  async function reveal() {
    if (shown) {
      toggleRevealed(name);
      return;
    }
    setLoading(true);
    try {
      const v = await fetchSecretValue(name);
      setValue(v);
      toggleRevealed(name);
    } catch (e) {
      push(e instanceof Error ? e.message : "Failed to reveal value", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="min-h-12 break-all rounded-md bg-surface-elevated-dark p-3 font-mono text-sm text-on-dark">
        {shown ? (value ?? "(empty)") : "•••••••••••••••"}
      </div>
      <Button variant="secondary" className="self-start" onClick={reveal} disabled={loading}>
        {loading ? "Loading…" : shown ? "Hide" : "Reveal value"}
      </Button>
    </div>
  );
}

function DeleteRow({ name }: { name: string }) {
  const del = useDeleteSecret();
  const { closeDetail } = useUiStore();
  const push = useToasts((s) => s.push);

  async function onDelete() {
    try {
      await del.mutateAsync(name);
      push(`Deleted "${name}"`);
      closeDetail();
    } catch (e) {
      push(e instanceof Error ? e.message : "Failed to delete", "error");
    }
  }

  return (
    <div className="mt-8 border-t border-hairline-dark pt-4">
      <Button variant="danger" onClick={onDelete} disabled={del.isPending}>
        {del.isPending ? "Deleting…" : "Delete secret"}
      </Button>
      <p className="mt-2 text-xs text-muted">Soft-deletes the secret. Recover it from the Deleted tab.</p>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add components/secrets/secret-detail-drawer.tsx
git commit -m "feat: add secret detail drawer with reveal and delete"
```

---

## Task 18: Edit-properties form + Versions tab

**Files:**
- Create: `components/secrets/edit-secret-form.tsx`
- Create: `components/secrets/versions-tab.tsx`

- [ ] **Step 1: Create `components/secrets/edit-secret-form.tsx`**

```tsx
"use client";
import { useForm } from "@tanstack/react-form";
import type { SecretSummary } from "@/lib/api/types";
import { useUpdateSecret } from "@/lib/queries/secrets";
import { Button } from "@/components/ui/button";
import { useToasts } from "@/components/ui/toast";

const inputCls = "h-10 w-full rounded-md bg-surface-elevated-dark px-3 text-sm text-on-dark";
const labelCls = "mb-1 block text-sm text-muted";

function toLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16);
}

export function EditSecretForm({ secret }: { secret: SecretSummary }) {
  const update = useUpdateSecret(secret.name);
  const push = useToasts((s) => s.push);

  const form = useForm({
    defaultValues: {
      enabled: secret.enabled,
      contentType: secret.contentType ?? "",
      expiresOn: toLocal(secret.expiresOn),
      notBefore: toLocal(secret.notBefore),
    },
    onSubmit: async ({ value }) => {
      if (!secret.version) {
        push("No version available to update", "error");
        return;
      }
      try {
        await update.mutateAsync({
          version: secret.version,
          enabled: value.enabled,
          contentType: value.contentType || undefined,
          expiresOn: value.expiresOn ? new Date(value.expiresOn).toISOString() : undefined,
          notBefore: value.notBefore ? new Date(value.notBefore).toISOString() : undefined,
        });
        push(`Updated "${secret.name}"`);
      } catch (e) {
        push(e instanceof Error ? e.message : "Failed to update", "error");
      }
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
      className="flex flex-col gap-4"
    >
      <form.Field name="enabled">
        {(field) => (
          <label className="flex items-center gap-2 text-sm text-body">
            <input type="checkbox" checked={field.state.value} onChange={(e) => field.handleChange(e.target.checked)} />
            Enabled
          </label>
        )}
      </form.Field>
      <form.Field name="contentType">
        {(field) => (
          <div>
            <label className={labelCls}>Content-Type</label>
            <input className={inputCls} value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} />
          </div>
        )}
      </form.Field>
      <form.Field name="notBefore">
        {(field) => (
          <div>
            <label className={labelCls}>Activation (notBefore)</label>
            <input type="datetime-local" className={inputCls} value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} />
          </div>
        )}
      </form.Field>
      <form.Field name="expiresOn">
        {(field) => (
          <div>
            <label className={labelCls}>Expiry</label>
            <input type="datetime-local" className={inputCls} value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} />
          </div>
        )}
      </form.Field>
      <Button type="submit" className="self-start" disabled={update.isPending}>
        {update.isPending ? "Saving…" : "Save properties"}
      </Button>
      <p className="text-xs text-muted">To change the value, create a new version from “+ New Secret” with the same name.</p>
    </form>
  );
}
```

- [ ] **Step 2: Create `components/secrets/versions-tab.tsx`**

```tsx
"use client";
import { useState } from "react";
import { useSecretVersions, fetchSecretValue } from "@/lib/queries/secrets";
import { Button } from "@/components/ui/button";
import { useToasts } from "@/components/ui/toast";

function fmt(d: string | null) {
  return d ? new Date(d).toLocaleString() : "—";
}

export function VersionsTab({ name }: { name: string }) {
  const { data: versions = [], isLoading } = useSecretVersions(name, true);
  const [openValue, setOpenValue] = useState<Record<string, string | undefined>>({});
  const push = useToasts((s) => s.push);

  async function reveal(version: string) {
    try {
      const v = await fetchSecretValue(name, version);
      setOpenValue((m) => ({ ...m, [version]: v }));
    } catch (e) {
      push(e instanceof Error ? e.message : "Failed to reveal version", "error");
    }
  }

  if (isLoading) return <p className="text-muted">Loading versions…</p>;

  return (
    <div className="flex flex-col gap-2">
      {versions.map((v) => (
        <div key={v.version} className="rounded-md border border-hairline-dark p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-xs text-on-dark">{v.version}</p>
              <p className="text-xs text-muted">{v.enabled ? "Enabled" : "Disabled"} · updated {fmt(v.updatedOn)}</p>
            </div>
            <Button variant="secondary" className="h-8 px-4" onClick={() => v.version && reveal(v.version)}>
              Reveal
            </Button>
          </div>
          {v.version && openValue[v.version] !== undefined && (
            <div className="mt-2 break-all rounded bg-surface-elevated-dark p-2 font-mono text-xs text-on-dark">
              {openValue[v.version] || "(empty)"}
            </div>
          )}
        </div>
      ))}
      {versions.length === 0 && <p className="text-muted">No versions.</p>}
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add components/secrets/edit-secret-form.tsx components/secrets/versions-tab.tsx
git commit -m "feat: add edit-properties form and versions tab"
```

---

## Task 19: Deleted secrets panel — recover + purge (typed-name confirm)

**Files:**
- Create: `components/secrets/deleted-secrets-panel.tsx`

- [ ] **Step 1: Create `components/secrets/deleted-secrets-panel.tsx`**

```tsx
"use client";
import { useState } from "react";
import * as AlertDialog from "@radix-ui/react-alert-dialog";
import { useDeletedSecrets, useRecoverSecret, usePurgeSecret } from "@/lib/queries/secrets";
import { Button } from "@/components/ui/button";
import { useToasts } from "@/components/ui/toast";

function fmt(d: string | null) {
  return d ? new Date(d).toLocaleString() : "—";
}

export function DeletedSecretsPanel() {
  const { data: deleted = [], isLoading, error } = useDeletedSecrets(true);
  const recover = useRecoverSecret();
  const purge = usePurgeSecret();
  const push = useToasts((s) => s.push);
  const [confirmName, setConfirmName] = useState<string | null>(null);
  const [typed, setTyped] = useState("");

  if (error) return <p className="text-trading-down">{error instanceof Error ? error.message : "Failed to load"}</p>;
  if (isLoading) return <p className="text-muted">Loading…</p>;

  async function onRecover(name: string) {
    try {
      await recover.mutateAsync(name);
      push(`Recovered "${name}"`);
    } catch (e) {
      push(e instanceof Error ? e.message : "Failed to recover", "error");
    }
  }

  async function onPurge() {
    if (!confirmName) return;
    try {
      await purge.mutateAsync(confirmName);
      push(`Purged "${confirmName}" permanently`);
    } catch (e) {
      push(e instanceof Error ? e.message : "Failed to purge", "error");
    } finally {
      setConfirmName(null);
      setTyped("");
    }
  }

  return (
    <div className="overflow-x-auto rounded-xl bg-surface-card-dark p-6">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="text-muted">
            <th className="pb-3 font-medium">Name</th>
            <th className="pb-3 font-medium">Deleted</th>
            <th className="pb-3 font-medium">Scheduled purge</th>
            <th className="pb-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {deleted.map((d) => (
            <tr key={d.name} className="border-t border-hairline-dark">
              <td className="py-3 pr-4 font-medium text-on-dark">{d.name}</td>
              <td className="py-3 pr-4 text-muted">{fmt(d.deletedOn)}</td>
              <td className="py-3 pr-4 text-muted">{fmt(d.scheduledPurgeDate)}</td>
              <td className="py-3 pr-4">
                <div className="flex gap-2">
                  <Button variant="secondary" className="h-8 px-4" onClick={() => onRecover(d.name)} disabled={recover.isPending}>
                    Recover
                  </Button>
                  <Button variant="danger" className="h-8 px-4" onClick={() => { setConfirmName(d.name); setTyped(""); }}>
                    Purge
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {deleted.length === 0 && <p className="py-8 text-center text-muted">No deleted secrets.</p>}

      <AlertDialog.Root open={!!confirmName} onOpenChange={(open) => !open && setConfirmName(null)}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-40 bg-black/60" />
          <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(480px,92vw)] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-surface-card-dark p-8">
            <AlertDialog.Title className="text-lg font-semibold text-on-dark">Purge permanently?</AlertDialog.Title>
            <AlertDialog.Description className="mt-2 text-sm text-muted">
              This permanently destroys <span className="text-on-dark">{confirmName}</span>. It cannot be recovered.
              Type the name to confirm.
            </AlertDialog.Description>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              className="mt-4 h-10 w-full rounded-md bg-surface-elevated-dark px-3 text-sm text-on-dark"
              placeholder={confirmName ?? ""}
            />
            <div className="mt-6 flex justify-end gap-3">
              <AlertDialog.Cancel asChild>
                <Button variant="secondary">Cancel</Button>
              </AlertDialog.Cancel>
              <Button variant="danger" disabled={typed !== confirmName || purge.isPending} onClick={onPurge}>
                {purge.isPending ? "Purging…" : "Purge"}
              </Button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  );
}
```

- [ ] **Step 2: Full typecheck (all imports from Tasks 14–18 now resolve)**

Run: `npm run typecheck`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add components/secrets/deleted-secrets-panel.tsx
git commit -m "feat: add deleted secrets panel with recover and typed-name purge"
```

---

## Task 20: Build + end-to-end manual verification

**Files:** none (verification + final commit)

- [ ] **Step 1: Lint + typecheck + build**

```bash
npm run lint && npm run typecheck && npm run build
```

Expected: all pass with no errors.

- [ ] **Step 2: End-to-end browser walkthrough**

Start `npm run dev`, open http://localhost:3000, and confirm each:

1. Top nav shows yellow "VAULT" + your vault name. Dark canvas.
2. Secrets table lists existing secrets (incl. `plan-test`).
3. Search filters by name; filter tabs (All/Enabled/Disabled/Expired) change the rows.
4. "+ New Secret" → fill name + value → Create → toast appears, row shows up.
5. Click a row → drawer opens. Properties tab edits enabled/expiry → Save → toast. Value tab → Reveal shows value, Hide masks it. Versions tab lists versions with per-version reveal.
6. Select row checkboxes → bulk "Delete selected" → toast, rows leave the list.
7. "Deleted" tab → deleted secrets listed → Recover restores one (toast). Purge opens confirm; the Purge button stays disabled until the typed name matches; purging removes it permanently.
8. Resize to mobile width — the table scrolls horizontally rather than breaking layout.

- [ ] **Step 3: Clean up the test secret**

In the Deleted tab, purge `plan-test` (or recover then delete) so the vault is left clean. Confirm it's gone from both lists.

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "chore: verify full secrets CRUD flow"
```

---

## Self-Review Notes (author check — already reconciled)

- **Spec coverage:** list (T6), create (T6/T16), reveal value isolated (T8/T17), edit props (T7/T18), delete (T7/T17), versions (T9/T18), soft-delete recover+purge (T10/T19), search/filter/bulk (T15), env-only server creds (T3/T4), ky+TanStack Query+Table+Form+Zod+Zustand+Radix all used, dark DESIGN.md theme (T2, all UI), status colors avoid trading green/red except danger buttons + error text (T13/T15), responsive table scroll (T15/T20). No app auth gate (matches spec).
- **Type consistency:** `SecretSummary` shape identical in service (T4) and browser types (T11); `version` threaded through update (T7/T18) and value reveal (T8/T17); query keys centralized in `keys` (T11).
- **No placeholders:** every code step is complete. Cross-task forward references (T14/T15 importing not-yet-built components) are called out explicitly with "verify after Task N".
