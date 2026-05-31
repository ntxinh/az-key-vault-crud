import "server-only";
import { z } from "zod";

const envSchema = z.object({
  AZURE_KEY_VAULT_NAME: z.string().min(1, "AZURE_KEY_VAULT_NAME is required"),
  AZURE_TENANT_ID: z.string().min(1, "AZURE_TENANT_ID is required"),
  AZURE_CLIENT_ID: z.string().min(1, "AZURE_CLIENT_ID is required"),
  AZURE_CLIENT_SECRET: z.string().min(1, "AZURE_CLIENT_SECRET is required"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  - ${i.message}`).join("\n");
  throw new Error(`Invalid environment configuration:\n${issues}`);
}

export const env = parsed.data;

export const vaultUrl = `https://${env.AZURE_KEY_VAULT_NAME}.vault.azure.net`;
