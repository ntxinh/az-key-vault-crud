import { z } from "zod";

// Azure secret name rule: 1–127 chars, alphanumeric and dashes only.
const secretName = z
  .string()
  .min(1, "Name is required")
  .max(127, "Name must be 127 characters or fewer")
  .regex(/^[0-9a-zA-Z-]+$/, "Only letters, numbers, and dashes are allowed");

const isoDateOptional = z
  .string()
  .datetime({ message: "Must be an ISO date-time" })
  .optional()
  .or(z.literal("").transform(() => undefined));

export const createSecretSchema = z.object({
  name: secretName,
  value: z.string().min(1, "Value is required"),
  contentType: z.string().max(255).optional().or(z.literal("").transform(() => undefined)),
  enabled: z.boolean().default(true),
  expiresOn: isoDateOptional,
  notBefore: isoDateOptional,
  tags: z.record(z.string(), z.string()).optional(),
});

export const updateSecretSchema = z.object({
  version: z.string().min(1, "Version is required"),
  enabled: z.boolean().optional(),
  contentType: z.string().max(255).optional().or(z.literal("").transform(() => undefined)),
  expiresOn: isoDateOptional,
  notBefore: isoDateOptional,
  tags: z.record(z.string(), z.string()).optional(),
});

export const importEntrySchema = z.object({
  name: secretName,
  value: z.string().min(1, "Value is required"),
});

export const importSecretsSchema = z
  .array(importEntrySchema)
  .min(1, "File must contain at least one secret")
  .max(500, "Import is limited to 500 secrets at a time");

export type ImportEntry = z.infer<typeof importEntrySchema>;

export type CreateSecretInput = z.infer<typeof createSecretSchema>;
export type UpdateSecretInput = z.infer<typeof updateSecretSchema>;
