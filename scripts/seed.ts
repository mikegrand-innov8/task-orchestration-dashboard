import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "startup.db");

// Ensure data directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

// Remove old database if it exists
if (fs.existsSync(DB_PATH)) {
  fs.unlinkSync(DB_PATH);
}

const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Create schema
db.exec(`
  CREATE TABLE team_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    department TEXT NOT NULL
  );

  CREATE TABLE daily_updates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    team_member_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('on_track', 'blocked', 'at_risk')),
    summary TEXT NOT NULL,
    blockers TEXT,
    FOREIGN KEY (team_member_id) REFERENCES team_members(id)
  );

  CREATE TABLE metrics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    metric_name TEXT NOT NULL,
    value REAL NOT NULL
  );

  CREATE TABLE customer_feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    channel TEXT NOT NULL CHECK(channel IN ('email', 'chat', 'survey')),
    category TEXT NOT NULL CHECK(category IN ('bug', 'feature', 'praise', 'complaint')),
    sentiment TEXT NOT NULL CHECK(sentiment IN ('positive', 'neutral', 'negative')),
    content TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new', 'reviewed', 'actioned'))
  );

  CREATE TABLE workflows (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    schedule TEXT NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE workflow_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workflow_name TEXT NOT NULL,
    started_at TEXT NOT NULL,
    completed_at TEXT,
    status TEXT NOT NULL DEFAULT 'running' CHECK(status IN ('running', 'completed', 'failed')),
    output TEXT
  );
`);

// --- Seed Team Members ---
const insertMember = db.prepare("INSERT INTO team_members (name, role, department) VALUES (?, ?, ?)");
const members = [
  ["Alex Chen", "CEO / Co-founder", "Leadership"],
  ["Jordan Rivera", "CTO / Co-founder", "Engineering"],
  ["Sam Patel", "Full-Stack Engineer", "Engineering"],
  ["Taylor Kim", "Frontend Engineer", "Engineering"],
  ["Morgan Lee", "Head of Product", "Product"],
  ["Casey Zhang", "Product Designer", "Product"],
  ["Riley Johnson", "Head of Growth", "Marketing"],
  ["Avery Thompson", "Content Marketing", "Marketing"],
  ["Quinn Davis", "Customer Success Lead", "Operations"],
  ["Drew Martinez", "Sales Development Rep", "Sales"],
];
for (const [name, role, dept] of members) {
  insertMember.run(name, role, dept);
}

// --- Seed Daily Updates (last 14 days) ---
const insertUpdate = db.prepare(
  "INSERT INTO daily_updates (team_member_id, date, status, summary, blockers) VALUES (?, ?, ?, ?, ?)"
);

const updates: Record<number, { summaries: string[]; blockerChance: number }> = {
  1: { summaries: ["Met with potential Series A investors", "Reviewed Q1 financial projections", "Aligned on product roadmap with Jordan", "Prepared board deck for next week", "Customer discovery calls — 3 completed", "Finalized partnership terms with DataCo", "Worked on hiring plan for Q2", "Reviewed competitive landscape report"], blockerChance: 0.05 },
  2: { summaries: ["Shipped auth service refactor to staging", "Code review for payment integration PR", "Set up CI/CD pipeline improvements", "Investigated and fixed production memory leak", "Architected new notification system", "Migrated database to new schema", "Pair-programmed with Sam on API endpoints", "Performance optimization — reduced load time 40%"], blockerChance: 0.1 },
  3: { summaries: ["Built REST API for customer dashboard", "Fixed 3 bugs in the billing module", "Added unit tests for payment flow", "Implemented webhook handler for Stripe events", "Optimized database queries — 2x faster", "Set up error monitoring with Sentry", "Worked on data export feature", "Refactored user settings backend"], blockerChance: 0.15 },
  4: { summaries: ["Redesigned onboarding flow — 3 new screens", "Implemented responsive navbar", "Built chart components for analytics page", "Fixed CSS issues on mobile Safari", "Created reusable form components", "A/B test setup for landing page", "Styled email templates", "Accessibility audit and fixes"], blockerChance: 0.1 },
  5: { summaries: ["Wrote PRD for enterprise features", "User interview — key insights on onboarding friction", "Prioritized Q2 backlog with team", "Analyzed feature usage metrics", "Mapped customer journey for upgrade flow", "Sprint planning and grooming", "Competitive analysis — 3 new entrants", "Defined success metrics for v2 launch"], blockerChance: 0.05 },
  6: { summaries: ["Wireframed settings page redesign", "Created design system components in Figma", "User testing session — 5 participants", "Designed empty states for all pages", "Iterated on dashboard layout based on feedback", "Icon set updates and documentation", "Prototyped new notification center", "Designed pricing page variants"], blockerChance: 0.05 },
  7: { summaries: ["Launched LinkedIn ad campaign — $500 budget", "Analyzed last week's funnel conversion rates", "Set up new attribution tracking", "A/B tested email subject lines — 22% lift", "Published blog post on startup metrics", "Optimized Google Ads — reduced CPA 15%", "Planned webinar for next month", "Reviewed referral program performance"], blockerChance: 0.1 },
  8: { summaries: ["Drafted case study with TechFlow customer", "Published 2 blog posts this week", "Social media content calendar for March", "Wrote email drip sequence for trial users", "SEO audit — identified 12 quick wins", "Created sales enablement one-pager", "Newsletter sent — 34% open rate", "Updated product screenshots on website"], blockerChance: 0.05 },
  9: { summaries: ["Resolved 8 support tickets", "Onboarded 3 new enterprise customers", "Built FAQ section from common questions", "Conducted NPS survey — score: 42", "Escalated billing issue to engineering", "Created customer health dashboard", "Quarterly business review with Acme Corp", "Documented common troubleshooting steps"], blockerChance: 0.15 },
  10: { summaries: ["Cold outreach — 50 emails sent", "Booked 4 demo calls for next week", "Qualified 2 inbound leads", "Updated CRM pipeline notes", "Prepared custom proposal for MegaCorp", "Attended virtual networking event", "Follow-up calls with 6 warm leads", "Sales deck updated with new case studies"], blockerChance: 0.1 },
};

const statuses: Array<"on_track" | "blocked" | "at_risk"> = ["on_track", "blocked", "at_risk"];
const blockerExamples = [
  "Waiting on API credentials from third-party vendor",
  "Blocked by pending design review",
  "Need access to production logs — ticket submitted",
  "Dependent on billing feature (in progress)",
  "Waiting for legal review of partnership agreement",
  "CI pipeline broken — investigating",
  "Need stakeholder sign-off before proceeding",
  "Blocked by infrastructure team on deployment",
];

const today = new Date();
for (let dayOffset = 13; dayOffset >= 0; dayOffset--) {
  const date = new Date(today);
  date.setDate(date.getDate() - dayOffset);
  // Skip weekends
  if (date.getDay() === 0 || date.getDay() === 6) continue;
  const dateStr = date.toISOString().split("T")[0];

  for (let memberId = 1; memberId <= 10; memberId++) {
    const memberData = updates[memberId];
    const summary = memberData.summaries[Math.floor(Math.random() * memberData.summaries.length)];
    const isBlocked = Math.random() < memberData.blockerChance;
    const isAtRisk = !isBlocked && Math.random() < 0.1;
    const status = isBlocked ? "blocked" : isAtRisk ? "at_risk" : "on_track";
    const blocker = isBlocked ? blockerExamples[Math.floor(Math.random() * blockerExamples.length)] : null;

    insertUpdate.run(memberId, dateStr, status, summary, blocker);
  }
}

// --- Seed Metrics (last 14 days) ---
const insertMetric = db.prepare("INSERT INTO metrics (date, metric_name, value) VALUES (?, ?, ?)");

let mrr = 28500;
let burnRate = 45000;
let activeUsers = 1240;
let churnRate = 3.2;
let nps = 42;

for (let dayOffset = 13; dayOffset >= 0; dayOffset--) {
  const date = new Date(today);
  date.setDate(date.getDate() - dayOffset);
  const dateStr = date.toISOString().split("T")[0];

  // Simulate gradual growth with some noise
  mrr += Math.round((Math.random() * 800 - 200) * 100) / 100;
  burnRate += Math.round((Math.random() * 1000 - 600) * 100) / 100;
  activeUsers += Math.round(Math.random() * 30 - 5);
  churnRate += Math.round((Math.random() * 0.4 - 0.25) * 100) / 100;
  nps += Math.round(Math.random() * 4 - 1.5);

  churnRate = Math.max(0.5, Math.min(8, churnRate));
  nps = Math.max(20, Math.min(80, nps));
  const runway = Math.round(((500000 - (13 - dayOffset) * burnRate / 30) / burnRate) * 10) / 10;

  insertMetric.run(dateStr, "mrr", Math.round(mrr * 100) / 100);
  insertMetric.run(dateStr, "burn_rate", Math.round(burnRate * 100) / 100);
  insertMetric.run(dateStr, "runway_months", Math.max(0, runway));
  insertMetric.run(dateStr, "active_users", activeUsers);
  insertMetric.run(dateStr, "churn_rate", Math.round(churnRate * 100) / 100);
  insertMetric.run(dateStr, "nps", nps);
}

// --- Seed Customer Feedback ---
const insertFeedback = db.prepare(
  "INSERT INTO customer_feedback (date, customer_name, channel, category, sentiment, content, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
);

const feedbackEntries = [
  { customer: "Sarah at TechFlow", channel: "email", category: "praise", sentiment: "positive", content: "Your dashboard has saved our ops team at least 5 hours per week. The automation features are exactly what we needed.", status: "reviewed" },
  { customer: "Mike from Acme Corp", channel: "chat", category: "bug", sentiment: "negative", content: "The export to CSV feature is broken — it only exports the first 100 rows even when I have 500+ records. Please fix ASAP.", status: "actioned" },
  { customer: "Lisa at CloudNine", channel: "survey", category: "feature", sentiment: "neutral", content: "Would love to see Slack integration so we get notifications directly in our team channels instead of email.", status: "reviewed" },
  { customer: "Tom from StartupXYZ", channel: "email", category: "complaint", sentiment: "negative", content: "The onboarding process is confusing. I spent 30 minutes trying to figure out how to connect my first data source. Need better documentation.", status: "new" },
  { customer: "Emma at DataDrive", channel: "chat", category: "praise", sentiment: "positive", content: "Just wanted to say the new chart visualizations look amazing. Our investors were really impressed during the board meeting.", status: "new" },
  { customer: "James from RetailPro", channel: "survey", category: "feature", sentiment: "neutral", content: "Can you add support for custom date ranges in the analytics? Currently limited to preset time periods.", status: "new" },
  { customer: "Nina at GrowthLab", channel: "email", category: "bug", sentiment: "negative", content: "Getting a 500 error when trying to generate the weekly report. Started happening after the last update.", status: "new" },
  { customer: "Carlos from MegaCorp", channel: "chat", category: "praise", sentiment: "positive", content: "The API documentation is excellent. We integrated your platform into our stack in less than a day.", status: "reviewed" },
  { customer: "Priya at FinEdge", channel: "survey", category: "complaint", sentiment: "negative", content: "Pricing is too high for early-stage startups. We love the product but might have to switch to a cheaper alternative.", status: "new" },
  { customer: "Derek at LogiFlow", channel: "email", category: "feature", sentiment: "positive", content: "Any plans for a mobile app? Would be great to check metrics on the go. Happy to beta test!", status: "new" },
  { customer: "Aisha from EduTech", channel: "chat", category: "bug", sentiment: "negative", content: "The notifications settings page doesn't save changes. I toggle things off but they reset when I refresh.", status: "new" },
  { customer: "Ben at CryptoBase", channel: "survey", category: "praise", sentiment: "positive", content: "Switched from Mixpanel and your product is so much easier to use. The team actually uses it now.", status: "new" },
];

for (let i = 0; i < feedbackEntries.length; i++) {
  const f = feedbackEntries[i];
  const date = new Date(today);
  date.setDate(date.getDate() - Math.floor(i * 1.2));
  const dateStr = date.toISOString().split("T")[0];
  insertFeedback.run(dateStr, f.customer, f.channel, f.category, f.sentiment, f.content, f.status);
}

// --- Seed Workflows ---
const insertWorkflow = db.prepare(
  "INSERT INTO workflows (name, description, schedule, enabled) VALUES (?, ?, ?, ?)"
);

insertWorkflow.run("daily-standup", "Aggregates team updates, identifies blockers, and generates a formatted standup digest", "Every day at 8:00 AM", 1);
insertWorkflow.run("investor-update", "Compiles weekly metrics, calculates trends, and drafts an investor-ready update email", "Every Monday at 9:00 AM", 1);
insertWorkflow.run("feedback-digest", "Categorizes new customer feedback by theme, identifies top issues, and suggests priorities", "Every day at 5:00 PM", 1);
insertWorkflow.run("runway-alert", "Checks burn rate vs cash on hand, calculates runway, and alerts if below 6 months", "Every day at 7:00 AM", 1);

// --- Seed a couple example workflow runs ---
const insertRun = db.prepare(
  "INSERT INTO workflow_runs (workflow_name, started_at, completed_at, status, output) VALUES (?, ?, ?, ?, ?)"
);

const yesterday = new Date(today);
yesterday.setDate(yesterday.getDate() - 1);
const yesterdayStr = yesterday.toISOString().split("T")[0];

insertRun.run(
  "daily-standup",
  `${yesterdayStr}T08:00:00.000Z`,
  `${yesterdayStr}T08:00:12.000Z`,
  "completed",
  `# Daily Standup Digest — ${yesterdayStr}\n\n## Team Status Overview\n- **On Track**: 8 members\n- **Blocked**: 1 member\n- **At Risk**: 1 member\n\n## Blockers Requiring Attention\n- **Sam Patel** (Engineering): Waiting on API credentials from third-party vendor\n  - *Impact*: Payment integration delayed\n  - *Suggested action*: Follow up with vendor support\n\n## Key Highlights\n- Jordan shipped auth service refactor to staging\n- Riley launched LinkedIn ad campaign ($500 budget)\n- Drew booked 4 demo calls for this week\n- Quinn resolved 8 support tickets\n\n## Action Items\n1. Unblock Sam — escalate vendor API credentials request\n2. Review Jordan's staging deployment before production push\n3. Prepare for Riley's webinar next month`
);

insertRun.run(
  "runway-alert",
  `${yesterdayStr}T07:00:00.000Z`,
  `${yesterdayStr}T07:00:05.000Z`,
  "completed",
  `# Runway Alert Check — ${yesterdayStr}\n\n## Status: OK\n\n| Metric | Value |\n|--------|-------|\n| Cash on Hand | $485,200 |\n| Monthly Burn Rate | $45,320 |\n| Current Runway | 10.7 months |\n\n## Trend\n- Burn rate increased 2.1% week-over-week\n- MRR growing at 3.4% weekly — on track to cover burn by Month 8\n\n## No alerts triggered\nRunway is above the 6-month threshold.`
);

db.close();
console.log("Database seeded successfully at", DB_PATH);
