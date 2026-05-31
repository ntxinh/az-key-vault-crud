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
