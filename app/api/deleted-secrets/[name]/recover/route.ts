import { NextRequest, NextResponse } from "next/server";
import { recoverDeletedSecret } from "@/lib/azure/secrets-service";
import { toErrorResponse } from "@/lib/azure/errors";

type Ctx = { params: Promise<{ name: string }> };

export async function POST(_request: NextRequest, { params }: Ctx) {
  try {
    const { name } = await params;
    await recoverDeletedSecret(name);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return toErrorResponse(e);
  }
}
