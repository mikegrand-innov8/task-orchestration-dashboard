import { getDailyUpdates, getTeamMembers } from "@/lib/db";
import { AddUpdateForm } from "./add-update-form";

export const dynamic = "force-dynamic";

interface DailyUpdate {
  id: number;
  team_member_id: number;
  date: string;
  status: string;
  summary: string;
  blockers: string | null;
  member_name: string;
  role: string;
  department: string;
}

export default function TeamPage() {
  const updates = getDailyUpdates() as DailyUpdate[];
  const members = getTeamMembers() as Array<{ id: number; name: string; role: string; department: string }>;

  // Group updates by date
  const byDate: Record<string, DailyUpdate[]> = {};
  for (const u of updates) {
    if (!byDate[u.date]) byDate[u.date] = [];
    byDate[u.date].push(u);
  }
  const dates = Object.keys(byDate).sort().reverse();

  const statusColors: Record<string, string> = {
    on_track: "bg-green-100 text-green-700",
    blocked: "bg-red-100 text-red-700",
    at_risk: "bg-yellow-100 text-yellow-700",
  };

  const statusLabels: Record<string, string> = {
    on_track: "On Track",
    blocked: "Blocked",
    at_risk: "At Risk",
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Team Updates</h1>
        <p className="text-gray-500 mt-1">Daily standups and status from the team</p>
      </div>

      <AddUpdateForm members={members} />

      <div className="space-y-6">
        {dates.slice(0, 5).map((date) => (
          <div key={date} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
              <h3 className="font-semibold text-gray-700 text-sm">
                {new Date(date + "T12:00:00").toLocaleDateString("en-US", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </h3>
            </div>
            <div className="divide-y divide-gray-100">
              {byDate[date].map((update) => (
                <div key={update.id} className="px-6 py-4 flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-gray-900 text-sm">{update.member_name}</span>
                      <span className="text-xs text-gray-500">{update.role} &middot; {update.department}</span>
                    </div>
                    <p className="text-sm text-gray-700">{update.summary}</p>
                    {update.blockers && (
                      <p className="text-sm text-red-600 mt-1">Blocker: {update.blockers}</p>
                    )}
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium shrink-0 ${statusColors[update.status]}`}>
                    {statusLabels[update.status]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
