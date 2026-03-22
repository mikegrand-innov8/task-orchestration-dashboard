import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "data", "startup.db");

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    initSchema(db);
  }
  return db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS team_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      department TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS daily_updates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      team_member_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('on_track', 'blocked', 'at_risk')),
      summary TEXT NOT NULL,
      blockers TEXT,
      FOREIGN KEY (team_member_id) REFERENCES team_members(id)
    );

    CREATE TABLE IF NOT EXISTS metrics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      metric_name TEXT NOT NULL,
      value REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customer_feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      channel TEXT NOT NULL CHECK(channel IN ('email', 'chat', 'survey')),
      category TEXT NOT NULL CHECK(category IN ('bug', 'feature', 'praise', 'complaint')),
      sentiment TEXT NOT NULL CHECK(sentiment IN ('positive', 'neutral', 'negative')),
      content TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new', 'reviewed', 'actioned'))
    );

    CREATE TABLE IF NOT EXISTS workflows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL,
      schedule TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS workflow_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workflow_name TEXT NOT NULL,
      started_at TEXT NOT NULL,
      completed_at TEXT,
      status TEXT NOT NULL DEFAULT 'running' CHECK(status IN ('running', 'completed', 'failed')),
      output TEXT
    );
  `);
}

// --- Data access functions ---

export function getTeamMembers() {
  return getDb().prepare("SELECT * FROM team_members ORDER BY department, name").all();
}

export function getDailyUpdates(date?: string) {
  const db = getDb();
  if (date) {
    return db
      .prepare(
        `SELECT du.*, tm.name as member_name, tm.role, tm.department
         FROM daily_updates du
         JOIN team_members tm ON du.team_member_id = tm.id
         WHERE du.date = ?
         ORDER BY tm.department, tm.name`
      )
      .all(date);
  }
  return db
    .prepare(
      `SELECT du.*, tm.name as member_name, tm.role, tm.department
       FROM daily_updates du
       JOIN team_members tm ON du.team_member_id = tm.id
       ORDER BY du.date DESC, tm.department, tm.name`
    )
    .all();
}

export function addDailyUpdate(teamMemberId: number, date: string, status: string, summary: string, blockers?: string) {
  return getDb()
    .prepare("INSERT INTO daily_updates (team_member_id, date, status, summary, blockers) VALUES (?, ?, ?, ?, ?)")
    .run(teamMemberId, date, status, summary, blockers || null);
}

export function getMetrics(metricName?: string, days?: number) {
  const db = getDb();
  let query = "SELECT * FROM metrics";
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (metricName) {
    conditions.push("metric_name = ?");
    params.push(metricName);
  }
  if (days) {
    conditions.push("date >= date('now', '-' || ? || ' days')");
    params.push(days);
  }
  if (conditions.length > 0) {
    query += " WHERE " + conditions.join(" AND ");
  }
  query += " ORDER BY date ASC, metric_name";
  return db.prepare(query).all(...params);
}

export function getCustomerFeedback(status?: string) {
  const db = getDb();
  if (status) {
    return db
      .prepare("SELECT * FROM customer_feedback WHERE status = ? ORDER BY date DESC")
      .all(status);
  }
  return db.prepare("SELECT * FROM customer_feedback ORDER BY date DESC").all();
}

export function addCustomerFeedback(
  date: string, customerName: string, channel: string,
  category: string, sentiment: string, content: string
) {
  return getDb()
    .prepare(
      "INSERT INTO customer_feedback (date, customer_name, channel, category, sentiment, content) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .run(date, customerName, channel, category, sentiment, content);
}

export function updateFeedbackStatus(id: number, status: string) {
  return getDb()
    .prepare("UPDATE customer_feedback SET status = ? WHERE id = ?")
    .run(status, id);
}

export function getWorkflows() {
  return getDb().prepare("SELECT * FROM workflows ORDER BY name").all();
}

export function toggleWorkflow(id: number, enabled: boolean) {
  return getDb()
    .prepare("UPDATE workflows SET enabled = ? WHERE id = ?")
    .run(enabled ? 1 : 0, id);
}

export function getWorkflowRuns(workflowName?: string, limit = 20) {
  const db = getDb();
  if (workflowName) {
    return db
      .prepare("SELECT * FROM workflow_runs WHERE workflow_name = ? ORDER BY started_at DESC LIMIT ?")
      .all(workflowName, limit);
  }
  return db
    .prepare("SELECT * FROM workflow_runs ORDER BY started_at DESC LIMIT ?")
    .all(limit);
}

export function getWorkflowRun(id: number) {
  return getDb().prepare("SELECT * FROM workflow_runs WHERE id = ?").get(id);
}

export function createWorkflowRun(workflowName: string) {
  const now = new Date().toISOString();
  const result = getDb()
    .prepare("INSERT INTO workflow_runs (workflow_name, started_at, status) VALUES (?, ?, 'running')")
    .run(workflowName, now);
  return result.lastInsertRowid;
}

export function completeWorkflowRun(id: number | bigint, output: string, status: "completed" | "failed" = "completed") {
  const now = new Date().toISOString();
  return getDb()
    .prepare("UPDATE workflow_runs SET completed_at = ?, status = ?, output = ? WHERE id = ?")
    .run(now, status, output, id);
}

// Dashboard summary
export function getDashboardSummary() {
  const db = getDb();
  const teamCount = db.prepare("SELECT COUNT(*) as count FROM team_members").get() as { count: number };
  const blockers = db.prepare(
    "SELECT COUNT(*) as count FROM daily_updates WHERE status = 'blocked' AND date = date('now')"
  ).get() as { count: number };
  const latestMRR = db.prepare(
    "SELECT value FROM metrics WHERE metric_name = 'mrr' ORDER BY date DESC LIMIT 1"
  ).get() as { value: number } | undefined;
  const latestRunway = db.prepare(
    "SELECT value FROM metrics WHERE metric_name = 'runway_months' ORDER BY date DESC LIMIT 1"
  ).get() as { value: number } | undefined;
  const unreadFeedback = db.prepare(
    "SELECT COUNT(*) as count FROM customer_feedback WHERE status = 'new'"
  ).get() as { count: number };
  const recentRuns = db.prepare(
    "SELECT * FROM workflow_runs ORDER BY started_at DESC LIMIT 5"
  ).all();

  return {
    teamCount: teamCount.count,
    openBlockers: blockers.count,
    mrr: latestMRR?.value ?? 0,
    runwayMonths: latestRunway?.value ?? 0,
    unreadFeedback: unreadFeedback.count,
    recentRuns,
  };
}
