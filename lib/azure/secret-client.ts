import "server-only";
import { ClientSecretCredential } from "@azure/identity";
import { SecretClient } from "@azure/keyvault-secrets";
import { env, vaultUrl } from "@/config/env";

let cached: SecretClient | null = null;

export function getSecretClient(): SecretClient {
  if (cached) return cached;
  const credential = new ClientSecretCredential(
    env.AZURE_TENANT_ID,
    env.AZURE_CLIENT_ID,
    env.AZURE_CLIENT_SECRET,
    { additionallyAllowedTenants: ["*"] },
  );
  cached = new SecretClient(vaultUrl, credential);
  return cached;
}
