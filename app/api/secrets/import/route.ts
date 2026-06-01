import { NextRequest, NextResponse } from "next/server";
import { importSecrets } from "@/lib/azure/secrets-service";
import { toErrorResponse } from "@/lib/azure/errors";
import { importSecretsSchema } from "@/lib/schemas/secret";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = importSecretsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message, code: "ValidationError", status: 400 },
        { status: 400 },
      );
    }
    const results = await importSecrets(parsed.data);
    const summary = {
      created: results.filter((r) => r.action === "created").length,
      updated: results.filter((r) => r.action === "updated").length,
      errors: results.filter((r) => r.action === "error").length,
    };
    return NextResponse.json({ results, summary });
  } catch (e) {
    return toErrorResponse(e);
  }
}
