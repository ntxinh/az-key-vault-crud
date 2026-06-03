import "server-only";
import { getSecretClient } from "./secret-client";
import type { ImportEntry } from "@/lib/schemas/secret";

export type SecretSummary = {
  name: string;
  enabled: boolean;
  createdOn: string | null;
  updatedOn: string | null;
  expiresOn: string | null;
  notBefore: string | null;
  contentType: string | null;
  tags: Record<string, string>;
  version: string | null;
};

export type SecretWithValue = SecretSummary & { value: string | undefined };

export type DeletedSecretSummary = {
  name: string;
  deletedOn: string | null;
  scheduledPurgeDate: string | null;
  recoveryId: string | null;
};

export type ImportResult = {
  name: string;
  action: "created" | "updated" | "error";
  error?: string;
};

function iso(d: Date | undefined): string | null {
  return d ? d.toISOString() : null;
}

type Props = {
  name: string;
  version?: string;
  enabled?: boolean;
  createdOn?: Date;
  updatedOn?: Date;
  expiresOn?: Date;
  notBefore?: Date;
  contentType?: string;
  tags?: Record<string, string>;
};

function toSummary(p: Props): SecretSummary {
  return {
    name: p.name,
    enabled: p.enabled ?? true,
    createdOn: iso(p.createdOn),
    updatedOn: iso(p.updatedOn),
    expiresOn: iso(p.expiresOn),
    notBefore: iso(p.notBefore),
    contentType: p.contentType ?? null,
    tags: p.tags ?? {},
    version: p.version ?? null,
  };
}

export async function listSecrets(): Promise<SecretSummary[]> {
  const client = getSecretClient();
  const out: SecretSummary[] = [];
  for await (const p of client.listPropertiesOfSecrets()) {
    out.push(toSummary({ ...p, name: nameFromId(p.name) }));
  }
  return out;
}

// listPropertiesOfSecrets gives plain names already; helper kept for clarity.
function nameFromId(name: string): string {
  return name;
}

export async function getSecretProperties(name: string): Promise<SecretSummary> {
  const client = getSecretClient();
  const s = await client.getSecret(name);
  return toSummary({ ...s.properties, name: s.name });
}

export async function getSecretValue(name: string, version?: string): Promise<SecretWithValue> {
  const client = getSecretClient();
  const s = await client.getSecret(name, version ? { version } : undefined);
  return { ...toSummary({ ...s.properties, name: s.name }), value: s.value };
}

export async function setSecret(input: {
  name: string;
  value: string;
  contentType?: string;
  enabled?: boolean;
  expiresOn?: string;
  notBefore?: string;
  tags?: Record<string, string>;
}): Promise<SecretSummary> {
  const client = getSecretClient();
  const s = await client.setSecret(input.name, input.value, {
    contentType: input.contentType,
    enabled: input.enabled,
    expiresOn: input.expiresOn ? new Date(input.expiresOn) : undefined,
    notBefore: input.notBefore ? new Date(input.notBefore) : undefined,
    tags: input.tags,
  });
  return toSummary({ ...s.properties, name: s.name });
}

export async function updateSecretProperties(input: {
  name: string;
  version: string;
  enabled?: boolean;
  contentType?: string;
  expiresOn?: string;
  notBefore?: string;
  tags?: Record<string, string>;
}): Promise<SecretSummary> {
  const client = getSecretClient();
  const p = await client.updateSecretProperties(input.name, input.version, {
    enabled: input.enabled,
    contentType: input.contentType,
    expiresOn: input.expiresOn ? new Date(input.expiresOn) : undefined,
    notBefore: input.notBefore ? new Date(input.notBefore) : undefined,
    tags: input.tags,
  });
  return toSummary({ ...p, name: input.name });
}

export async function deleteSecret(name: string): Promise<void> {
  const client = getSecretClient();
  const poller = await client.beginDeleteSecret(name);
  await poller.pollUntilDone();
}

export async function listSecretVersions(name: string): Promise<SecretSummary[]> {
  const client = getSecretClient();
  const out: SecretSummary[] = [];
  for await (const p of client.listPropertiesOfSecretVersions(name)) {
    out.push(toSummary({ ...p, name }));
  }
  return out;
}

export async function listDeletedSecrets(): Promise<DeletedSecretSummary[]> {
  const client = getSecretClient();
  const out: DeletedSecretSummary[] = [];
  for await (const d of client.listDeletedSecrets()) {
    out.push({
      name: d.name,
      deletedOn: iso(d.deletedOn),
      scheduledPurgeDate: iso(d.scheduledPurgeDate),
      recoveryId: d.recoveryId ?? null,
    });
  }
  return out;
}

export async function recoverDeletedSecret(name: string): Promise<void> {
  const client = getSecretClient();
  const poller = await client.beginRecoverDeletedSecret(name);
  await poller.pollUntilDone();
}

export async function purgeDeletedSecret(name: string): Promise<void> {
  const client = getSecretClient();
  await client.purgeDeletedSecret(name);
}

const EXPORT_CONCURRENCY = 10;

export async function exportSecrets(): Promise<{ name: string; value: string | undefined }[]> {
  const summaries = await listSecrets();
  const out: { name: string; value: string | undefined }[] = new Array(summaries.length);
  let next = 0;
  async function worker() {
    while (next < summaries.length) {
      const i = next++;
      const full = await getSecretValue(summaries[i].name);
      out[i] = { name: summaries[i].name, value: full.value };
    }
  }
  const workers = Array.from({ length: Math.min(EXPORT_CONCURRENCY, summaries.length) }, worker);
  await Promise.all(workers);
  return out;
}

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
