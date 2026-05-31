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
