import { NextResponse } from "next/server";
import { listDeletedSecrets } from "@/lib/azure/secrets-service";
import { toErrorResponse } from "@/lib/azure/errors";

export async function GET() {
  try {
    const deleted = await listDeletedSecrets();
    return NextResponse.json(deleted);
  } catch (e) {
    return toErrorResponse(e);
  }
}
