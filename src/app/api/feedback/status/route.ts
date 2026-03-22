import { updateFeedbackStatus } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = await request.json();
  const { id, status } = body;
  updateFeedbackStatus(id, status);
  return NextResponse.json({ ok: true });
}
