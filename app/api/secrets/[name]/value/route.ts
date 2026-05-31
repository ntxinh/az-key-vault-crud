import { NextRequest, NextResponse } from "next/server";
import { getSecretValue } from "@/lib/azure/secrets-service";
import { toErrorResponse } from "@/lib/azure/errors";

type Ctx = { params: Promise<{ name: string }> };

export async function GET(request: NextRequest, { params }: Ctx) {
  try {
    const { name } = await params;
    const version = request.nextUrl.searchParams.get("version") ?? undefined;
    const result = await getSecretValue(name, version);
    return NextResponse.json({ value: result.value });
  } catch (e) {
    return toErrorResponse(e);
  }
}
