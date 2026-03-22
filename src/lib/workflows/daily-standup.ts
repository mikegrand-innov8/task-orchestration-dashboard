import { getDb } from "@/lib/db";

interface Update {
  member_name: string;
  role: string;
  department: string;
  status: string;
  summary: string;
  blockers: string | null;
}

export function runDailyStandup(): string {
  const db = getDb();
  const today = new Date().toISOString().split("T")[0];

  // Get today's updates, fall back to most recent date with updates
  let updates = db.prepare(
    `SELECT du.*, tm.name as member_name, tm.role, tm.department
     FROM daily_updates du
     JOIN team_members tm ON du.team_member_id = tm.id
     WHERE du.date = ?
     ORDER BY tm.department, tm.name`
  ).all(today) as Update[];

  if (updates.length === 0) {
    const latestDate = db.prepare(
      "SELECT DISTINCT date FROM daily_updates ORDER BY date DESC LIMIT 1"
    ).get() as { date: string } | undefined;

    if (latestDate) {
      updates = db.prepare(
        `SELECT du.*, tm.name as member_name, tm.role, tm.department
         FROM daily_updates du
         JOIN team_members tm ON du.team_member_id = tm.id
         WHERE du.date = ?
         ORDER BY tm.department, tm.name`
      ).all(latestDate.date) as Update[];
    }
  }

  const onTrack = updates.filter((u) => u.status === "on_track");
  const blocked = updates.filter((u) => u.status === "blocked");
  const atRisk = updates.filter((u) => u.status === "at_risk");

  // Group by department
  const byDept: Record<string, Update[]> = {};
  for (const u of updates) {
    if (!byDept[u.department]) byDept[u.department] = [];
    byDept[u.department].push(u);
  }

  let output = `# Daily Standup Digest — ${today}\n\n`;
  output += `## Team Status Overview\n`;
  output += `- **On Track**: ${onTrack.length} members\n`;
  output += `- **Blocked**: ${blocked.length} member${blocked.length !== 1 ? "s" : ""}\n`;
  output += `- **At Risk**: ${atRisk.length} member${atRisk.length !== 1 ? "s" : ""}\n\n`;

  if (blocked.length > 0) {
    output += `## Blockers Requiring Attention\n`;
    for (const u of blocked) {
      output += `- **${u.member_name}** (${u.department}): ${u.blockers}\n`;
      output += `  - *Current work*: ${u.summary}\n`;
    }
    output += `\n`;
  }

  if (atRisk.length > 0) {
    output += `## At Risk\n`;
    for (const u of atRisk) {
      output += `- **${u.member_name}** (${u.department}): ${u.summary}\n`;
    }
    output += `\n`;
  }

  output += `## Department Updates\n`;
  for (const [dept, members] of Object.entries(byDept)) {
    output += `\n### ${dept}\n`;
    for (const m of members) {
      const emoji = m.status === "on_track" ? "✅" : m.status === "blocked" ? "🚫" : "⚠️";
      output += `- ${emoji} **${m.member_name}** (${m.role}): ${m.summary}\n`;
    }
  }

  output += `\n## Action Items\n`;
  let actionNum = 1;
  for (const u of blocked) {
    output += `${actionNum++}. Unblock ${u.member_name} — ${u.blockers}\n`;
  }
  for (const u of atRisk) {
    output += `${actionNum++}. Check in with ${u.member_name} — at risk\n`;
  }
  if (actionNum === 1) {
    output += `No action items — all clear!\n`;
  }

  return output;
}
