import { getDashboardSummary } from "@/lib/db";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default function Dashboard() {
  const summary = getDashboardSummary();

  const cards = [
    { label: "Team Members", value: summary.teamCount, href: "/team", color: "blue" },
    { label: "Open Blockers", value: summary.openBlockers, href: "/team", color: summary.openBlockers > 0 ? "red" : "green" },
    { label: "MRR", value: `$${summary.mrr.toLocaleString()}`, href: "/metrics", color: "green" },
    { label: "Runway", value: `${summary.runwayMonths} mo`, href: "/metrics", color: summary.runwayMonths < 6 ? "red" : "blue" },
    { label: "Unread Feedback", value: summary.unreadFeedback, href: "/feedback", color: summary.unreadFeedback > 5 ? "yellow" : "blue" },
  ];

  const colorMap: Record<string, string> = {
    blue: "bg-blue-50 text-blue-700 border-blue-200",
    green: "bg-green-50 text-green-700 border-green-200",
    red: "bg-red-50 text-red-700 border-red-200",
    yellow: "bg-yellow-50 text-yellow-700 border-yellow-200",
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Your startup at a glance</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className={`border rounded-xl p-4 transition-shadow hover:shadow-md ${colorMap[card.color]}`}
          >
            <p className="text-sm font-medium opacity-75">{card.label}</p>
            <p className="text-2xl font-bold mt-1">{card.value}</p>
          </Link>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Recent Workflow Runs</h2>
          <Link href="/workflows" className="text-sm text-blue-600 hover:text-blue-800 font-medium">
            View all
          </Link>
        </div>
        {(summary.recentRuns as Array<{ id: number; workflow_name: string; started_at: string; status: string }>).length === 0 ? (
          <p className="text-gray-500 text-sm">No workflow runs yet. Go to Workflows to run one!</p>
        ) : (
          <div className="space-y-3">
            {(summary.recentRuns as Array<{ id: number; workflow_name: string; started_at: string; status: string }>).map(
              (run) => (
                <div
                  key={run.id}
                  className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                >
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{run.workflow_name}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(run.started_at).toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      run.status === "completed"
                        ? "bg-green-100 text-green-700"
                        : run.status === "failed"
                        ? "bg-red-100 text-red-700"
                        : "bg-yellow-100 text-yellow-700"
                    }`}
                  >
                    {run.status}
                  </span>
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
