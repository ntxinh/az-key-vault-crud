import { NextRequest, NextResponse } from "next/server";
import { listSecrets, setSecret } from "@/lib/azure/secrets-service";
import { toErrorResponse } from "@/lib/azure/errors";
import { createSecretSchema } from "@/lib/schemas/secret";

export async function GET() {
  try {
    const secrets = await listSecrets();
    return NextResponse.json(secrets);
  } catch (e) {
    return toErrorResponse(e);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createSecretSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message, code: "ValidationError", status: 400 },
        { status: 400 },
      );
    }
    const created = await setSecret(parsed.data);
    return NextResponse.json(created, { status: 201 });
  } catch (e) {
    return toErrorResponse(e);
  }
}
