import { NextResponse } from "next/server";
import { exportSecrets } from "@/lib/azure/secrets-service";
import { toErrorResponse } from "@/lib/azure/errors";

export const maxDuration = 60;

export async function GET() {
  try {
    const data = await exportSecrets();
    return NextResponse.json(data);
  } catch (e) {
    return toErrorResponse(e);
  }
}
