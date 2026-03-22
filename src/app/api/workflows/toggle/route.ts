import { toggleWorkflow } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = await request.json();
  const { id, enabled } = body;
  toggleWorkflow(id, enabled);
  return NextResponse.json({ ok: true });
}
