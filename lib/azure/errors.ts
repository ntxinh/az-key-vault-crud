import "server-only";
import { RestError } from "@azure/core-rest-pipeline";
import { NextResponse } from "next/server";

export type ApiError = { error: string; code: string; status: number };

export function toErrorResponse(e: unknown): NextResponse<ApiError> {
  if (e instanceof RestError) {
    const status = e.statusCode ?? 500;
    const code = e.code ?? "AzureError";
    let message = e.message;
    if (status === 403) message = "Access denied. Check the app's Key Vault RBAC/access policy.";
    if (status === 404) message = "Secret not found.";
    if (status === 409) message = "Conflict — the secret may be in a deleted or pending state.";
    if (status === 429) message = "Azure is throttling requests. Try again shortly.";
    return NextResponse.json({ error: message, code, status }, { status });
  }
  return NextResponse.json(
    { error: e instanceof Error ? e.message : "Unknown error", code: "Unknown", status: 500 },
    { status: 500 },
  );
}
