# Export / Import Secret Values — Design

**Date:** 2026-06-01
**Status:** Approved (design)

## Goal

Add the ability to **export** all Key Vault secrets to a JSON file and **import** a
JSON file to bulk-modify secret values. Import upserts: existing names get a new
value version, unknown names are created.

## Decisions

| Question | Decision |
|----------|----------|
| Export contents | `[{ name, value }]` — name + value only |
| Export set | All secrets in the vault |
| Import scope | Upsert — update existing, create new |
| Import flow | Preview diff, then confirm before any write |

## Architecture (Approach A — dedicated batch endpoints)

Two new server routes, symmetric with the existing route-per-concern pattern
(`/value`, `/versions`, `/recover`). Client stays thin; all vault calls stay
server-side.

### 1. Schema — `lib/schemas/secret.ts`

```ts
export const importEntrySchema = z.object({
  name: secretName,                 // reuse existing 1–127 char, [0-9a-zA-Z-] regex
  value: z.string().min(1, "Value is required"),
});
export const importSecretsSchema = z.array(importEntrySchema).min(1).max(500);

export type ImportEntry = z.infer<typeof importEntrySchema>;
```

- Reuses existing `secretName` rule.
- Cap of 500 entries guards against oversized files.
- No skip-unchanged: every imported entry writes a new value version.

### 2. Service — `lib/azure/secrets-service.ts`

```ts
export type ImportResult = {
  name: string;
  action: "created" | "updated" | "error";
  error?: string;
};

exportSecrets(): Promise<{ name: string; value: string | undefined }[]>;
importSecrets(entries: ImportEntry[]): Promise<ImportResult[]>;
```

- `exportSecrets`: `listSecrets()` → for each, `getSecretValue(name)` → collect
  `{ name, value }`. Sequential fetches (vault throttles); acceptable for vault-sized sets.
- `importSecrets`: per entry, determine existence (catch 404 from
  `getSecretProperties`) → `created` vs `updated` → `setSecret(name, value)`.
  Per-entry `try/catch`: one failing entry records `action: "error"` and does not
  abort the batch. Server is the source of truth for created-vs-updated.

### 3. API routes

- `GET /api/secrets/export` → `exportSecrets()` → JSON array.
- `POST /api/secrets/import` → body validated by `importSecretsSchema`
  (400 with first issue message on failure) → `importSecrets()` →
  `{ results: ImportResult[], summary: { created: number, updated: number, errors: number } }`.
- Route-level Azure errors go through existing `toErrorResponse`.

### 4. Queries — `lib/queries/secrets.ts`

- `fetchExport(): Promise<{name,value}[]>` — `GET secrets/export`. Caller builds a
  `Blob` and triggers a `<a download>` for `secrets-export.json`.
- `useImportSecrets()` — mutation `POST secrets/import`; `onSuccess` invalidates
  `keys.secrets`.

### 5. UI

Two toolbar buttons in the dashboard: **Export**, **Import**.

- **Export**: confirm warning (plaintext values) → `fetchExport()` → download
  `secrets-export.json`. Toast on success / error.
- **Import**: opens a dialog (`@radix-ui/react-dialog`, existing pattern):
  1. File input → read text → `JSON.parse` + `importSecretsSchema.safeParse`.
     Parse / validation errors shown inline; no request sent.
  2. **Preview**: diff entries against the loaded `useSecrets()` list — counts of
     "X to update" / "Y to create", with names listed.
  3. Confirm → `useImportSecrets`.
  4. Result summary: created / updated / error counts + names of any errors.

## Data flow

```
Export:  [Export btn] → confirm → GET /api/secrets/export → exportSecrets()
         → [{name,value}] → Blob → download

Import:  [Import btn] → file → parse + zod (client) → preview diff (vs loaded list)
         → confirm → POST /api/secrets/import → importSecrets() (loop setSecret)
         → {results, summary} → summary view → invalidate secrets query
```

## Error handling

- Malformed JSON / schema failure → inline dialog error, no network call.
- Import partial failure → per-entry `error` recorded in `results`; successful
  vault writes persist. Summary shows error names.
- Server route errors → existing `toErrorResponse`.

## Security

- Export writes **plaintext secret values** to a file on the user's disk.
  - Export button shows a confirm warning before download.
  - No secret values logged server-side.
- Import sends plaintext values over the local API; same trust boundary as the
  existing create/edit flows.

## Testing

- **Schema** unit tests: valid array, invalid name, oversize (>500), empty value,
  empty array.
- **Service** (mock `getSecretClient`): export maps values; import created /
  updated / error paths.
- **Route**: 400 on invalid body; success shape `{results, summary}`.

## Out of scope (YAGNI)

- Skip-unchanged value comparison.
- Metadata (contentType, tags, enabled, dates) in export/import.
- Encrypted export files.
- Selective / filtered export sets.
