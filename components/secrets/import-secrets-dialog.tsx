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
    e.target.value = "";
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
