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
      <p className="text-xs text-muted">To change the value, create a new version from &quot;+ New Secret&quot; with the same name.</p>
    </form>
  );
}
