import { createWorkflowRun, completeWorkflowRun, getDb } from "@/lib/db";
import { NextResponse } from "next/server";
import { runDailyStandup } from "@/lib/workflows/daily-standup";
import { runInvestorUpdate } from "@/lib/workflows/investor-update";
import { runFeedbackDigest } from "@/lib/workflows/feedback-digest";
import { runRunwayAlert } from "@/lib/workflows/runway-alert";

const workflowFunctions: Record<string, () => string> = {
  "daily-standup": runDailyStandup,
  "investor-update": runInvestorUpdate,
  "feedback-digest": runFeedbackDigest,
  "runway-alert": runRunwayAlert,
};

export async function POST(request: Request) {
  const body = await request.json();
  const { name } = body;

  const workflowFn = workflowFunctions[name];
  if (!workflowFn) {
    return NextResponse.json({ error: "Unknown workflow" }, { status: 400 });
  }

  const runId = createWorkflowRun(name);

  try {
    const output = workflowFn();
    completeWorkflowRun(runId, output, "completed");
    return NextResponse.json({ ok: true, runId: Number(runId) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    completeWorkflowRun(runId, `Error: ${message}`, "failed");
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
