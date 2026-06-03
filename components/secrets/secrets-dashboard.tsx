"use client";
import { useMemo, useState } from "react";
import { useSecrets, useDeleteSecret, fetchExport } from "@/lib/queries/secrets";
import { useUiStore, type FilterTab } from "@/lib/store/ui";
import { Button } from "@/components/ui/button";
import { SecretsTable, statusOf } from "./secrets-table";
import { CreateSecretDialog } from "./create-secret-dialog";
import { ImportSecretsDialog } from "./import-secrets-dialog";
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
  const { search, setSearch, filter, setFilter, selected, clearSelected, setCreateOpen, setImportOpen } = useUiStore();
  const del = useDeleteSecret();
  const push = useToasts((s) => s.push);
  const [isExporting, setIsExporting] = useState(false);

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

  async function handleExport() {
    if (!window.confirm("Export will download all secret VALUES in plaintext. Continue?")) return;
    setIsExporting(true);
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
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-on-dark">Secrets</h1>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={handleExport} disabled={isExporting}>
            {isExporting ? "Exporting…" : "Export"}
          </Button>
          <Button variant="secondary" onClick={() => setImportOpen(true)}>Import</Button>
          <Button onClick={() => setCreateOpen(true)}>+ New Secret</Button>
        </div>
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
      <ImportSecretsDialog />
      <SecretDetailDrawer />
    </div>
  );
}
