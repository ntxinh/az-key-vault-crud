import { NextRequest, NextResponse } from "next/server";
import { getSecretProperties, updateSecretProperties, deleteSecret } from "@/lib/azure/secrets-service";
import { toErrorResponse } from "@/lib/azure/errors";
import { updateSecretSchema } from "@/lib/schemas/secret";

type Ctx = { params: Promise<{ name: string }> };

export async function GET(_request: NextRequest, { params }: Ctx) {
  try {
    const { name } = await params;
    const secret = await getSecretProperties(name);
    return NextResponse.json(secret);
  } catch (e) {
    return toErrorResponse(e);
  }
}

export async function PATCH(request: NextRequest, { params }: Ctx) {
  try {
    const { name } = await params;
    const body = await request.json();
    const parsed = updateSecretSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message, code: "ValidationError", status: 400 },
        { status: 400 },
      );
    }
    const updated = await updateSecretProperties({ name, ...parsed.data });
    return NextResponse.json(updated);
  } catch (e) {
    return toErrorResponse(e);
  }
}

export async function DELETE(_request: NextRequest, { params }: Ctx) {
  try {
    const { name } = await params;
    await deleteSecret(name);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return toErrorResponse(e);
  }
}
