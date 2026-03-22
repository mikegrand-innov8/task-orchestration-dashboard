import { getDb } from "@/lib/db";

interface MetricRow {
  date: string;
  metric_name: string;
  value: number;
}

export function runInvestorUpdate(): string {
  const db = getDb();
  const today = new Date().toISOString().split("T")[0];

  // Get last 14 days of metrics
  const metrics = db.prepare(
    "SELECT * FROM metrics WHERE date >= date(?, '-14 days') ORDER BY date ASC"
  ).all(today) as MetricRow[];

  // Get latest and week-ago values for each metric
  const byMetric: Record<string, MetricRow[]> = {};
  for (const m of metrics) {
    if (!byMetric[m.metric_name]) byMetric[m.metric_name] = [];
    byMetric[m.metric_name].push(m);
  }

  function getChange(name: string): { current: number; previous: number; change: number; pct: string } {
    const data = byMetric[name] || [];
    const current = data.length > 0 ? data[data.length - 1].value : 0;
    const midpoint = Math.floor(data.length / 2);
    const previous = data.length > midpoint ? data[midpoint].value : current;
    const change = current - previous;
    const pct = previous !== 0 ? ((change / previous) * 100).toFixed(1) : "0.0";
    return { current, previous, change, pct };
  }

  const mrr = getChange("mrr");
  const burnRate = getChange("burn_rate");
  const activeUsers = getChange("active_users");
  const churnRate = getChange("churn_rate");
  const nps = getChange("nps");
  const runway = getChange("runway_months");

  const arrow = (pct: string, inverted = false) => {
    const val = parseFloat(pct);
    if (val > 0) return inverted ? "📉" : "📈";
    if (val < 0) return inverted ? "📈" : "📉";
    return "➡️";
  };

  let output = `# Weekly Investor Update — ${today}\n\n`;
  output += `Dear Investors,\n\n`;
  output += `Here's your weekly update on our key metrics and progress.\n\n`;

  output += `## Key Metrics\n\n`;
  output += `| Metric | Current | WoW Change |\n`;
  output += `|--------|---------|------------|\n`;
  output += `| MRR | $${mrr.current.toLocaleString()} | ${arrow(mrr.pct)} ${mrr.pct}% |\n`;
  output += `| Active Users | ${activeUsers.current.toLocaleString()} | ${arrow(activeUsers.pct)} ${activeUsers.pct}% |\n`;
  output += `| Churn Rate | ${churnRate.current.toFixed(1)}% | ${arrow(churnRate.pct, true)} ${churnRate.pct}% |\n`;
  output += `| NPS | ${nps.current} | ${arrow(nps.pct)} ${nps.pct}% |\n`;
  output += `| Monthly Burn | $${burnRate.current.toLocaleString()} | ${arrow(burnRate.pct, true)} ${burnRate.pct}% |\n`;
  output += `| Runway | ${runway.current.toFixed(1)} months | ${arrow(runway.pct)} ${runway.pct}% |\n\n`;

  output += `## Highlights\n`;
  if (parseFloat(mrr.pct) > 0) {
    output += `- MRR grew ${mrr.pct}% week-over-week to $${mrr.current.toLocaleString()}\n`;
  }
  if (parseFloat(activeUsers.pct) > 0) {
    output += `- Active users increased to ${activeUsers.current.toLocaleString()}\n`;
  }
  output += `- Current runway: ${runway.current.toFixed(1)} months at current burn rate\n\n`;

  output += `## Concerns\n`;
  const concerns: string[] = [];
  if (parseFloat(churnRate.pct) > 5) {
    concerns.push(`- Churn rate trending up (${churnRate.current.toFixed(1)}%) — investigating root causes`);
  }
  if (runway.current < 8) {
    concerns.push(`- Runway below 8 months — accelerating fundraising timeline`);
  }
  if (parseFloat(burnRate.pct) > 5) {
    concerns.push(`- Burn rate increased ${burnRate.pct}% — reviewing non-essential spending`);
  }
  if (concerns.length === 0) {
    output += `No major concerns this week.\n\n`;
  } else {
    output += concerns.join("\n") + "\n\n";
  }

  output += `## Next Week's Focus\n`;
  output += `1. Continue optimizing conversion funnel\n`;
  output += `2. Close 2 enterprise pilot agreements\n`;
  output += `3. Ship v2 onboarding flow\n\n`;
  output += `Best regards,\nThe Startup Team\n`;

  return output;
}
