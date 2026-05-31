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
