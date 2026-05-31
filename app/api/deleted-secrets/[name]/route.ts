import { NextRequest, NextResponse } from "next/server";
import { purgeDeletedSecret } from "@/lib/azure/secrets-service";
import { toErrorResponse } from "@/lib/azure/errors";

type Ctx = { params: Promise<{ name: string }> };

export async function DELETE(_request: NextRequest, { params }: Ctx) {
  try {
    const { name } = await params;
    await purgeDeletedSecret(name);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return toErrorResponse(e);
  }
}
