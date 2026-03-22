import { addDailyUpdate } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = await request.json();
  const { teamMemberId, date, status, summary, blockers } = body;
  addDailyUpdate(teamMemberId, date, status, summary, blockers);
  return NextResponse.json({ ok: true });
}
