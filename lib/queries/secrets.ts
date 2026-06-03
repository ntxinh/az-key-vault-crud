"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { SecretSummary, DeletedSecretSummary } from "@/lib/api/types";
import type { CreateSecretInput, UpdateSecretInput, ImportEntry } from "@/lib/schemas/secret";

export type ImportResultItem = {
  name: string;
  action: "created" | "updated" | "error";
  error?: string;
};

export type ImportResponse = {
  results: ImportResultItem[];
  summary: { created: number; updated: number; errors: number };
};

export type ExportEntry = { name: string; value: string | undefined };

export const keys = {
  secrets: ["secrets"] as const,
  versions: (name: string) => ["secrets", name, "versions"] as const,
  deleted: ["deleted-secrets"] as const,
};

export function useSecrets() {
  return useQuery({
    queryKey: keys.secrets,
    queryFn: () => api.get("secrets").json<SecretSummary[]>(),
  });
}

export function useSecretVersions(name: string, enabled: boolean) {
  return useQuery({
    queryKey: keys.versions(name),
    queryFn: () => api.get(`secrets/${encodeURIComponent(name)}/versions`).json<SecretSummary[]>(),
    enabled,
  });
}

export function useDeletedSecrets(enabled: boolean) {
  return useQuery({
    queryKey: keys.deleted,
    queryFn: () => api.get("deleted-secrets").json<DeletedSecretSummary[]>(),
    enabled,
  });
}

export async function fetchSecretValue(name: string, version?: string): Promise<string | undefined> {
  const search = version ? `?version=${encodeURIComponent(version)}` : "";
  const res = await api.get(`secrets/${encodeURIComponent(name)}/value${search}`).json<{ value?: string }>();
  return res.value;
}

export function useCreateSecret() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSecretInput) => api.post("secrets", { json: input }).json<SecretSummary>(),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.secrets }),
  });
}

export function useUpdateSecret(name: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateSecretInput) =>
      api.patch(`secrets/${encodeURIComponent(name)}`, { json: input }).json<SecretSummary>(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.secrets });
      qc.invalidateQueries({ queryKey: keys.versions(name) });
    },
  });
}

export function useDeleteSecret() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => api.delete(`secrets/${encodeURIComponent(name)}`).json(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.secrets });
      qc.invalidateQueries({ queryKey: keys.deleted });
    },
  });
}

export function useRecoverSecret() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => api.post(`deleted-secrets/${encodeURIComponent(name)}/recover`).json(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.secrets });
      qc.invalidateQueries({ queryKey: keys.deleted });
    },
  });
}

export function usePurgeSecret() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => api.delete(`deleted-secrets/${encodeURIComponent(name)}`).json(),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.deleted }),
  });
}

export async function fetchExport(): Promise<ExportEntry[]> {
  // Export fetches every secret value server-side; allow more time than the ky default (10s).
  return api.get("secrets/export", { timeout: 60_000 }).json<ExportEntry[]>();
}

export function useImportSecrets() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (entries: ImportEntry[]) =>
      api.post("secrets/import", { json: entries }).json<ImportResponse>(),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.secrets }),
  });
}
