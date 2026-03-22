import { getDb } from "@/lib/db";

interface MetricRow {
  date: string;
  metric_name: string;
  value: number;
}

export function runRunwayAlert(): string {
  const db = getDb();
  const today = new Date().toISOString().split("T")[0];

  // Get latest metrics
  const latestBurn = db.prepare(
    "SELECT value FROM metrics WHERE metric_name = 'burn_rate' ORDER BY date DESC LIMIT 1"
  ).get() as { value: number } | undefined;

  const latestRunway = db.prepare(
    "SELECT value FROM metrics WHERE metric_name = 'runway_months' ORDER BY date DESC LIMIT 1"
  ).get() as { value: number } | undefined;

  const latestMRR = db.prepare(
    "SELECT value FROM metrics WHERE metric_name = 'mrr' ORDER BY date DESC LIMIT 1"
  ).get() as { value: number } | undefined;

  // Get burn rate trend (last 7 days)
  const burnTrend = db.prepare(
    "SELECT * FROM metrics WHERE metric_name = 'burn_rate' ORDER BY date DESC LIMIT 7"
  ).all() as MetricRow[];

  const mrrTrend = db.prepare(
    "SELECT * FROM metrics WHERE metric_name = 'mrr' ORDER BY date DESC LIMIT 7"
  ).all() as MetricRow[];

  const burnRate = latestBurn?.value ?? 0;
  const runway = latestRunway?.value ?? 0;
  const mrr = latestMRR?.value ?? 0;

  // Calculate week-over-week burn change
  const burnWoW = burnTrend.length >= 7
    ? ((burnTrend[0].value - burnTrend[6].value) / burnTrend[6].value * 100).toFixed(1)
    : "N/A";

  const mrrWoW = mrrTrend.length >= 7
    ? ((mrrTrend[0].value - mrrTrend[6].value) / mrrTrend[6].value * 100).toFixed(1)
    : "N/A";

  // Estimate cash on hand
  const cashOnHand = burnRate * runway;

  // Determine alert level
  let alertLevel: string;
  let alertEmoji: string;
  if (runway < 3) {
    alertLevel = "CRITICAL";
    alertEmoji = "🚨";
  } else if (runway < 6) {
    alertLevel = "WARNING";
    alertEmoji = "⚠️";
  } else {
    alertLevel = "OK";
    alertEmoji = "✅";
  }

  let output = `# Runway Alert Check — ${today}\n\n`;
  output += `## Status: ${alertEmoji} ${alertLevel}\n\n`;

  output += `| Metric | Value |\n`;
  output += `|--------|-------|\n`;
  output += `| Cash on Hand | $${Math.round(cashOnHand).toLocaleString()} |\n`;
  output += `| Monthly Burn Rate | $${Math.round(burnRate).toLocaleString()} |\n`;
  output += `| Monthly Revenue (MRR) | $${Math.round(mrr).toLocaleString()} |\n`;
  output += `| Net Monthly Burn | $${Math.round(burnRate - mrr).toLocaleString()} |\n`;
  output += `| Current Runway | ${runway.toFixed(1)} months |\n\n`;

  output += `## Trends\n`;
  output += `- Burn rate WoW change: ${burnWoW}%\n`;
  output += `- MRR WoW change: ${mrrWoW}%\n`;
  if (mrr > 0 && burnRate > 0) {
    const monthsToBreakeven = burnRate > mrr ? Math.ceil((burnRate - mrr) / (mrr * 0.03)) : 0;
    if (monthsToBreakeven > 0) {
      output += `- Estimated months to breakeven (at 3% MoM growth): ${monthsToBreakeven}\n`;
    } else {
      output += `- Revenue exceeds burn rate — cash flow positive!\n`;
    }
  }
  output += `\n`;

  if (alertLevel === "CRITICAL") {
    output += `## 🚨 CRITICAL ALERT\n`;
    output += `Runway is below 3 months. Immediate action required:\n`;
    output += `1. Freeze all non-essential hiring\n`;
    output += `2. Review and cut discretionary spending\n`;
    output += `3. Accelerate fundraising — schedule investor meetings this week\n`;
    output += `4. Explore bridge financing options\n`;
  } else if (alertLevel === "WARNING") {
    output += `## ⚠️ WARNING\n`;
    output += `Runway is below 6 months. Recommended actions:\n`;
    output += `1. Begin fundraising process if not already started\n`;
    output += `2. Review hiring plan — consider delaying non-critical roles\n`;
    output += `3. Identify areas to reduce burn rate\n`;
    output += `4. Focus on accelerating revenue growth\n`;
  } else {
    output += `## No Alerts\n`;
    output += `Runway is above 6 months. Continue monitoring weekly.\n`;
  }

  return output;
}
