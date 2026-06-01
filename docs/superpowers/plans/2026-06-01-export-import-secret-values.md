# Export / Import Secret Values Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an Export button that downloads all secret values as a JSON file, and an Import dialog that bulk-upserts secret values from a JSON file (update existing, create new) after a preview/confirm step.

**Architecture:** Two new server routes (`GET /api/secrets/export`, `POST /api/secrets/import`) wrap new service functions in `secrets-service.ts`. Client stays thin: export downloads a Blob; import parses + validates the file client-side, previews a diff against the already-loaded secrets list, then POSTs the array for the server to apply.

**Tech Stack:** Next.js 16 (App Router, route handlers), `@azure/keyvault-secrets`, Zod, TanStack React Query, ky, Radix Dialog, Zustand.

**Verification:** Repo has no test runner. Each task is verified with `npm run typecheck` and `npm run lint`, plus a manual dashboard check at the end. Commit after each task.

---

### Task 1: Import schema

**Files:**
- Modify: `lib/schemas/secret.ts`

- [ ] **Step 1: Add the import schemas**

Append to `lib/schemas/secret.ts` (after `updateSecretSchema`, before the `export type` lines). Reuses the existing `secretName` constant defined at the top of the file.

```ts
export const importEntrySchema = z.object({
  name: secretName,
  value: z.string().min(1, "Value is required"),
});

export const importSecretsSchema = z
  .array(importEntrySchema)
  .min(1, "File must contain at least one secret")
  .max(500, "Import is limited to 500 secrets at a time");

export type ImportEntry = z.infer<typeof importEntrySchema>;
```

- [ ] **Step 2: Verify typecheck + lint**

Run: `npm run typecheck && npm run lint`
Expected: PASS, no errors.

- [ ] **Step 3: Commit**

```bash
git add lib/schemas/secret.ts
git commit -m "feat: add import secrets zod schema"
```

---

### Task 2: Service functions (export + import)

**Files:**
- Modify: `lib/azure/secrets-service.ts`

- [ ] **Step 1: Add the import-result type and import the entry type**

At the top of `lib/azure/secrets-service.ts`, below the existing `import { getSecretClient } from "./secret-client";` line, add:

```ts
import type { ImportEntry } from "@/lib/schemas/secret";
```

Then add this type near the other exported types (e.g. after `DeletedSecretSummary`):

```ts
export type ImportResult = {
  name: string;
  action: "created" | "updated" | "error";
  error?: string;
};
```

- [ ] **Step 2: Add `exportSecrets`**

Append to `lib/azure/secrets-service.ts`:

```ts
export async function exportSecrets(): Promise<{ name: string; value: string | undefined }[]> {
  const summaries = await listSecrets();
  const out: { name: string; value: string | undefined }[] = [];
  for (const s of summaries) {
    const full = await getSecretValue(s.name);
    out.push({ name: s.name, value: full.value });
  }
  return out;
}
```

- [ ] **Step 3: Add `importSecrets`**

Append to `lib/azure/secrets-service.ts`:

```ts
export async function importSecrets(entries: ImportEntry[]): Promise<ImportResult[]> {
  const existing = new Set((await listSecrets()).map((s) => s.name));
  const results: ImportResult[] = [];
  for (const entry of entries) {
    const action = existing.has(entry.name) ? "updated" : "created";
    try {
      await setSecret({ name: entry.name, value: entry.value });
      results.push({ name: entry.name, action });
    } catch (e) {
      results.push({
        name: entry.name,
        action: "error",
        error: e instanceof Error ? e.message : "Unknown error",
      });
    }
  }
  return results;
}
```

- [ ] **Step 4: Verify typecheck + lint**

Run: `npm run typecheck && npm run lint`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/azure/secrets-service.ts
git commit -m "feat: add exportSecrets and importSecrets service functions"
```

---

### Task 3: API routes

**Files:**
- Create: `app/api/secrets/export/route.ts`
- Create: `app/api/secrets/import/route.ts`

- [ ] **Step 1: Create the export route**

Create `app/api/secrets/export/route.ts`:

```ts
import { NextResponse } from "next/server";
import { exportSecrets } from "@/lib/azure/secrets-service";
import { toErrorResponse } from "@/lib/azure/errors";

export async function GET() {
  try {
    const data = await exportSecrets();
    return NextResponse.json(data);
  } catch (e) {
    return toErrorResponse(e);
  }
}
```

- [ ] **Step 2: Create the import route**

Create `app/api/secrets/import/route.ts`:

```ts
import { NextRequest, NextResponse } from "next/server";
import { importSecrets } from "@/lib/azure/secrets-service";
import { toErrorResponse } from "@/lib/azure/errors";
import { importSecretsSchema } from "@/lib/schemas/secret";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = importSecretsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message, code: "ValidationError", status: 400 },
        { status: 400 },
      );
    }
    const results = await importSecrets(parsed.data);
    const summary = {
      created: results.filter((r) => r.action === "created").length,
      updated: results.filter((r) => r.action === "updated").length,
      errors: results.filter((r) => r.action === "error").length,
    };
    return NextResponse.json({ results, summary });
  } catch (e) {
    return toErrorResponse(e);
  }
}
```

- [ ] **Step 3: Verify typecheck + lint**

Run: `npm run typecheck && npm run lint`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add app/api/secrets/export/route.ts app/api/secrets/import/route.ts
git commit -m "feat: add export and import API routes"
```

---

### Task 4: Query hooks

**Files:**
- Modify: `lib/queries/secrets.ts`

- [ ] **Step 1: Add the import-result types**

In `lib/queries/secrets.ts`, add near the top (below the existing type imports):

```ts
export type ImportResultItem = {
  name: string;
  action: "created" | "updated" | "error";
  error?: string;
};

export type ImportResponse = {
  results: ImportResultItem[];
  summary: { created: number; updated: number; errors: number };
};

export type ExportEntry = { name: string; value: string | undefined };
```

Also import the entry type at the top with the other type imports:

```ts
import type { CreateSecretInput, UpdateSecretInput, ImportEntry } from "@/lib/schemas/secret";
```

(Replace the existing `import type { CreateSecretInput, UpdateSecretInput }` line with the one above.)

- [ ] **Step 2: Add `fetchExport`**

Append to `lib/queries/secrets.ts`:

```ts
export async function fetchExport(): Promise<ExportEntry[]> {
  return api.get("secrets/export").json<ExportEntry[]>();
}
```

- [ ] **Step 3: Add `useImportSecrets`**

Append to `lib/queries/secrets.ts`:

```ts
export function useImportSecrets() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (entries: ImportEntry[]) =>
      api.post("secrets/import", { json: entries }).json<ImportResponse>(),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.secrets }),
  });
}
```

- [ ] **Step 4: Verify typecheck + lint**

Run: `npm run typecheck && npm run lint`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/queries/secrets.ts
git commit -m "feat: add export fetch and import mutation hooks"
```

---

### Task 5: Import dialog UI state

**Files:**
- Modify: `lib/store/ui.ts`

- [ ] **Step 1: Add `importOpen` to the store type**

In `lib/store/ui.ts`, add to the `UiState` type, next to `createOpen: boolean;`:

```ts
  importOpen: boolean;
```

And in the action signatures, next to `setCreateOpen`:

```ts
  setImportOpen: (open: boolean) => void;
```

- [ ] **Step 2: Add the initial value and setter**

In the `create<UiState>` body, add the initial value next to `createOpen: false,`:

```ts
  importOpen: false,
```

And the setter next to `setCreateOpen`:

```ts
  setImportOpen: (open) => set({ importOpen: open }),
```

- [ ] **Step 3: Verify typecheck + lint**

Run: `npm run typecheck && npm run lint`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add lib/store/ui.ts
git commit -m "feat: add importOpen UI state"
```

---

### Task 6: Import dialog component

**Files:**
- Create: `components/secrets/import-secrets-dialog.tsx`

- [ ] **Step 1: Create the dialog component**

Create `components/secrets/import-secrets-dialog.tsx`. It reads a file, validates with `importSecretsSchema`, previews the diff against the loaded secrets list, then applies via `useImportSecrets`.

```tsx
"use client";
import { useState } from "react";
import { Modal } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useUiStore } from "@/lib/store/ui";
import { useSecrets, useImportSecrets } from "@/lib/queries/secrets";
import { importSecretsSchema, type ImportEntry } from "@/lib/schemas/secret";
import { useToasts } from "@/components/ui/toast";

export function ImportSecretsDialog() {
  const { importOpen, setImportOpen } = useUiStore();
  const { data: secrets = [] } = useSecrets();
  const importMut = useImportSecrets();
  const push = useToasts((s) => s.push);

  const [entries, setEntries] = useState<ImportEntry[] | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [summary, setSummary] = useState<{ created: number; updated: number; errors: number } | null>(null);
  const [errorNames, setErrorNames] = useState<string[]>([]);

  function reset() {
    setEntries(null);
    setParseError(null);
    setSummary(null);
    setErrorNames([]);
  }

  function close(open: boolean) {
    if (!open) reset();
    setImportOpen(open);
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    reset();
    const file = e.target.files?.[0];
    if (!file) return;
    let json: unknown;
    try {
      json = JSON.parse(await file.text());
    } catch {
      setParseError("File is not valid JSON.");
      return;
    }
    const result = importSecretsSchema.safeParse(json);
    if (!result.success) {
      setParseError(result.error.issues[0].message);
      return;
    }
    setEntries(result.data);
  }

  const existing = new Set(secrets.map((s) => s.name));
  const toUpdate = entries?.filter((en) => existing.has(en.name)) ?? [];
  const toCreate = entries?.filter((en) => !existing.has(en.name)) ?? [];

  async function apply() {
    if (!entries) return;
    try {
      const res = await importMut.mutateAsync(entries);
      setSummary(res.summary);
      setErrorNames(res.results.filter((r) => r.action === "error").map((r) => r.name));
      push(`Imported ${res.summary.created + res.summary.updated} secret(s)`);
    } catch (err) {
      push(err instanceof Error ? err.message : "Import failed", "error");
    }
  }

  return (
    <Modal open={importOpen} onOpenChange={close} title="Import Secrets">
      <div className="flex flex-col gap-4">
        {!summary && (
          <>
            <p className="text-sm text-muted">
              Select a JSON file of <code>{`[{ "name", "value" }]`}</code>. Existing secrets get a new
              value version; unknown names are created.
            </p>
            <input
              type="file"
              accept="application/json,.json"
              onChange={onFile}
              className="text-sm text-body"
            />
            {parseError && <p className="text-xs text-trading-down">{parseError}</p>}

            {entries && (
              <div className="rounded-md bg-surface-elevated-dark p-4 text-sm text-body">
                <p>{toUpdate.length} to update, {toCreate.length} to create</p>
                {toCreate.length > 0 && (
                  <p className="mt-2 text-xs text-muted">New: {toCreate.map((e) => e.name).join(", ")}</p>
                )}
              </div>
            )}
          </>
        )}

        {summary && (
          <div className="rounded-md bg-surface-elevated-dark p-4 text-sm text-body">
            <p>Created: {summary.created} · Updated: {summary.updated} · Errors: {summary.errors}</p>
            {errorNames.length > 0 && (
              <p className="mt-2 text-xs text-trading-down">Failed: {errorNames.join(", ")}</p>
            )}
          </div>
        )}

        <div className="mt-2 flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={() => close(false)}>
            {summary ? "Close" : "Cancel"}
          </Button>
          {!summary && (
            <Button
              type="button"
              onClick={apply}
              disabled={!entries || importMut.isPending}
            >
              {importMut.isPending ? "Importing…" : "Import"}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
```

- [ ] **Step 2: Verify typecheck + lint**

Run: `npm run typecheck && npm run lint`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add components/secrets/import-secrets-dialog.tsx
git commit -m "feat: add import secrets dialog with preview"
```

---

### Task 7: Wire Export + Import buttons into the dashboard

**Files:**
- Modify: `components/secrets/secrets-dashboard.tsx`

- [ ] **Step 1: Update imports**

In `components/secrets/secrets-dashboard.tsx`, update the queries import to include `fetchExport`:

```tsx
import { useSecrets, useDeleteSecret, fetchExport } from "@/lib/queries/secrets";
```

Add the dialog import next to the other component imports:

```tsx
import { ImportSecretsDialog } from "./import-secrets-dialog";
```

Add `setImportOpen` to the destructured store hook (the line starting `const { search, ... } = useUiStore();`):

```tsx
  const { search, setSearch, filter, setFilter, selected, clearSelected, setCreateOpen, setImportOpen } = useUiStore();
```

- [ ] **Step 2: Add the export handler**

Inside `SecretsDashboard`, below the `bulkDelete` function, add:

```tsx
  async function handleExport() {
    if (!window.confirm("Export will download all secret VALUES in plaintext. Continue?")) return;
    try {
      const data = await fetchExport();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "secrets-export.json";
      a.click();
      URL.revokeObjectURL(url);
      push(`Exported ${data.length} secret(s)`);
    } catch (e) {
      push(e instanceof Error ? e.message : "Export failed", "error");
    }
  }
```

- [ ] **Step 3: Add the toolbar buttons**

Replace the header block:

```tsx
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-on-dark">Secrets</h1>
        <Button onClick={() => setCreateOpen(true)}>+ New Secret</Button>
      </div>
```

with:

```tsx
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-on-dark">Secrets</h1>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={handleExport}>Export</Button>
          <Button variant="secondary" onClick={() => setImportOpen(true)}>Import</Button>
          <Button onClick={() => setCreateOpen(true)}>+ New Secret</Button>
        </div>
      </div>
```

- [ ] **Step 4: Mount the dialog**

Replace the closing component block:

```tsx
      <CreateSecretDialog />
      <SecretDetailDrawer />
    </div>
```

with:

```tsx
      <CreateSecretDialog />
      <ImportSecretsDialog />
      <SecretDetailDrawer />
    </div>
```

- [ ] **Step 5: Verify typecheck + lint**

Run: `npm run typecheck && npm run lint`
Expected: PASS.

- [ ] **Step 6: Manual verification**

Run: `npm run dev`, open the dashboard.
- Click **Export** → confirm dialog → `secrets-export.json` downloads with `[{name,value}]` entries.
- Edit the file (change a value, add a new `{name,value}` with a fresh name), click **Import** → select file → preview shows "N to update, M to create" → **Import** → summary shows created/updated counts → table reflects updated values.
- Try a malformed JSON file → inline "File is not valid JSON." error, no write.

- [ ] **Step 7: Commit**

```bash
git add components/secrets/secrets-dashboard.tsx
git commit -m "feat: wire export and import buttons into dashboard"
```

---

## Notes for the implementer

- **`secretName` is already defined** at the top of `lib/schemas/secret.ts` — reuse it, do not redefine.
- **`setSecret`** in `secrets-service.ts` accepts `{ name, value, ...optional }`; import only passes `name` + `value`, which always writes a new version.
- **created-vs-updated** is decided server-side from a single `listSecrets()` call, not from the client's preview — the client preview is advisory only.
- **No test runner** in this repo: verification is `npm run typecheck`, `npm run lint`, and the manual check in Task 7. Do not add a test framework unless asked.
- Read the relevant guide in `node_modules/next/dist/docs/` before touching route handlers if anything about the App Router API is unclear (per AGENTS.md — this Next.js version may differ from training data).
