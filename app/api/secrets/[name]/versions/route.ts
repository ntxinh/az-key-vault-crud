import { NextRequest, NextResponse } from "next/server";
import { listSecretVersions } from "@/lib/azure/secrets-service";
import { toErrorResponse } from "@/lib/azure/errors";

type Ctx = { params: Promise<{ name: string }> };

export async function GET(_request: NextRequest, { params }: Ctx) {
  try {
    const { name } = await params;
    const versions = await listSecretVersions(name);
    return NextResponse.json(versions);
  } catch (e) {
    return toErrorResponse(e);
  }
}
