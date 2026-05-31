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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    validators: { onSubmit: createSecretSchema as any },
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
