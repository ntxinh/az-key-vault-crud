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
