/**
 * Standalone script to run a workflow from the command line.
 * Used by Claude Code scheduled tasks.
 *
 * Usage: npx tsx scripts/run-workflow.ts <workflow-name>
 *
 * Available workflows:
 *   daily-standup    - Generate daily standup digest
 *   investor-update  - Generate weekly investor update
 *   feedback-digest  - Generate customer feedback digest
 *   runway-alert     - Check runway and generate alert
 */

import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "data", "startup.db");
const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

const workflowName = process.argv[2];

if (!workflowName) {
  console.error("Usage: npx tsx scripts/run-workflow.ts <workflow-name>");
  console.error("Available: daily-standup, investor-update, feedback-digest, runway-alert");
  process.exit(1);
}

// Record run start
const now = new Date().toISOString();
const result = db.prepare(
  "INSERT INTO workflow_runs (workflow_name, started_at, status) VALUES (?, ?, 'running')"
).run(workflowName, now);
const runId = result.lastInsertRowid;

try {
  let output: string;

  switch (workflowName) {
    case "daily-standup":
      output = generateStandup();
      break;
    case "investor-update":
      output = generateInvestorUpdate();
      break;
    case "feedback-digest":
      output = generateFeedbackDigest();
      break;
    case "runway-alert":
      output = generateRunwayAlert();
      break;
    default:
      throw new Error(`Unknown workflow: ${workflowName}`);
  }

  // Record completion
  db.prepare(
    "UPDATE workflow_runs SET completed_at = ?, status = 'completed', output = ? WHERE id = ?"
  ).run(new Date().toISOString(), output, runId);

  console.log(output);
  console.log("\n---\nWorkflow completed successfully. Run ID:", Number(runId));
} catch (error) {
  const message = error instanceof Error ? error.message : "Unknown error";
  db.prepare(
    "UPDATE workflow_runs SET completed_at = ?, status = 'failed', output = ? WHERE id = ?"
  ).run(new Date().toISOString(), `Error: ${message}`, runId);

  console.error("Workflow failed:", message);
  process.exit(1);
} finally {
  db.close();
}

// --- Workflow implementations (self-contained for CLI use) ---

function generateStandup(): string {
  const today = new Date().toISOString().split("T")[0];
  let updates = db.prepare(
    `SELECT du.*, tm.name as member_name, tm.role, tm.department
     FROM daily_updates du JOIN team_members tm ON du.team_member_id = tm.id
     WHERE du.date = ? ORDER BY tm.department, tm.name`
  ).all(today) as any[];

  if (updates.length === 0) {
    const latest = db.prepare("SELECT DISTINCT date FROM daily_updates ORDER BY date DESC LIMIT 1").get() as any;
    if (latest) {
      updates = db.prepare(
        `SELECT du.*, tm.name as member_name, tm.role, tm.department
         FROM daily_updates du JOIN team_members tm ON du.team_member_id = tm.id
         WHERE du.date = ? ORDER BY tm.department, tm.name`
      ).all(latest.date) as any[];
    }
  }

  const blocked = updates.filter((u: any) => u.status === "blocked");
  const atRisk = updates.filter((u: any) => u.status === "at_risk");
  const onTrack = updates.filter((u: any) => u.status === "on_track");

  let out = `# Daily Standup Digest — ${today}\n\n`;
  out += `## Status: ${onTrack.length} on track, ${blocked.length} blocked, ${atRisk.length} at risk\n\n`;

  if (blocked.length > 0) {
    out += `## Blockers\n`;
    for (const u of blocked) out += `- **${u.member_name}**: ${u.blockers}\n`;
    out += `\n`;
  }

  for (const u of updates) {
    const emoji = u.status === "on_track" ? "✅" : u.status === "blocked" ? "🚫" : "⚠️";
    out += `${emoji} **${u.member_name}** (${u.department}): ${u.summary}\n`;
  }
  return out;
}

function generateInvestorUpdate(): string {
  const today = new Date().toISOString().split("T")[0];
  const metrics = db.prepare(
    "SELECT * FROM metrics WHERE date >= date(?, '-14 days') ORDER BY date ASC"
  ).all(today) as any[];

  const byMetric: Record<string, any[]> = {};
  for (const m of metrics) {
    if (!byMetric[m.metric_name]) byMetric[m.metric_name] = [];
    byMetric[m.metric_name].push(m);
  }

  const latest = (name: string) => {
    const d = byMetric[name] || [];
    return d.length > 0 ? d[d.length - 1].value : 0;
  };

  let out = `# Weekly Investor Update — ${today}\n\n`;
  out += `| Metric | Value |\n|--------|-------|\n`;
  out += `| MRR | $${latest("mrr").toLocaleString()} |\n`;
  out += `| Active Users | ${latest("active_users").toLocaleString()} |\n`;
  out += `| Churn Rate | ${latest("churn_rate").toFixed(1)}% |\n`;
  out += `| NPS | ${latest("nps")} |\n`;
  out += `| Burn Rate | $${latest("burn_rate").toLocaleString()} |\n`;
  out += `| Runway | ${latest("runway_months").toFixed(1)} months |\n`;
  return out;
}

function generateFeedbackDigest(): string {
  const today = new Date().toISOString().split("T")[0];
  const feedback = db.prepare(
    "SELECT * FROM customer_feedback WHERE status = 'new' ORDER BY date DESC"
  ).all() as any[];

  let out = `# Feedback Digest — ${today}\n\n`;
  out += `**${feedback.length} new items to review**\n\n`;

  const byCategory: Record<string, any[]> = {};
  for (const f of feedback) {
    if (!byCategory[f.category]) byCategory[f.category] = [];
    byCategory[f.category].push(f);
  }

  for (const [cat, items] of Object.entries(byCategory)) {
    out += `## ${cat.charAt(0).toUpperCase() + cat.slice(1)} (${items.length})\n`;
    for (const f of items) out += `- **${f.customer_name}**: ${f.content.substring(0, 100)}...\n`;
    out += `\n`;
  }
  return out;
}

function generateRunwayAlert(): string {
  const today = new Date().toISOString().split("T")[0];
  const burn = (db.prepare("SELECT value FROM metrics WHERE metric_name='burn_rate' ORDER BY date DESC LIMIT 1").get() as any)?.value ?? 0;
  const runway = (db.prepare("SELECT value FROM metrics WHERE metric_name='runway_months' ORDER BY date DESC LIMIT 1").get() as any)?.value ?? 0;
  const mrr = (db.prepare("SELECT value FROM metrics WHERE metric_name='mrr' ORDER BY date DESC LIMIT 1").get() as any)?.value ?? 0;

  const status = runway < 3 ? "🚨 CRITICAL" : runway < 6 ? "⚠️ WARNING" : "✅ OK";

  let out = `# Runway Alert — ${today}\n\n`;
  out += `## Status: ${status}\n\n`;
  out += `| Metric | Value |\n|--------|-------|\n`;
  out += `| Burn Rate | $${Math.round(burn).toLocaleString()}/mo |\n`;
  out += `| MRR | $${Math.round(mrr).toLocaleString()}/mo |\n`;
  out += `| Runway | ${runway.toFixed(1)} months |\n`;
  return out;
}
