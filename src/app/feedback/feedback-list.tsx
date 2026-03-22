"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Feedback {
  id: number;
  date: string;
  customer_name: string;
  channel: string;
  category: string;
  sentiment: string;
  content: string;
  status: string;
}

const categoryColors: Record<string, string> = {
  bug: "bg-red-100 text-red-700",
  feature: "bg-purple-100 text-purple-700",
  praise: "bg-green-100 text-green-700",
  complaint: "bg-orange-100 text-orange-700",
};

const sentimentColors: Record<string, string> = {
  positive: "bg-green-100 text-green-700",
  neutral: "bg-gray-100 text-gray-700",
  negative: "bg-red-100 text-red-700",
};

const statusColors: Record<string, string> = {
  new: "bg-blue-100 text-blue-700",
  reviewed: "bg-yellow-100 text-yellow-700",
  actioned: "bg-green-100 text-green-700",
};

export function FeedbackList({ feedback }: { feedback: Feedback[] }) {
  const [filter, setFilter] = useState<string>("all");
  const router = useRouter();

  const filtered = filter === "all" ? feedback : feedback.filter((f) => f.status === filter);

  async function updateStatus(id: number, status: string) {
    await fetch("/api/feedback/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    router.refresh();
  }

  return (
    <div>
      <div className="flex gap-2 mb-6">
        {["all", "new", "reviewed", "actioned"].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
              filter === s ? "bg-blue-600 text-white" : "bg-white text-gray-600 border border-gray-300 hover:bg-gray-50"
            }`}
          >
            {s.charAt(0).toUpperCase() + s.slice(1)}
            {s !== "all" && ` (${feedback.filter((f) => f.status === s).length})`}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filtered.map((f) => (
          <div key={f.id} className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-start justify-between mb-3">
              <div>
                <span className="font-medium text-gray-900 text-sm">{f.customer_name}</span>
                <span className="text-xs text-gray-500 ml-2">
                  via {f.channel} &middot; {new Date(f.date + "T12:00:00").toLocaleDateString()}
                </span>
              </div>
              <div className="flex gap-1.5">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${categoryColors[f.category]}`}>
                  {f.category}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${sentimentColors[f.sentiment]}`}>
                  {f.sentiment}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[f.status]}`}>
                  {f.status}
                </span>
              </div>
            </div>
            <p className="text-sm text-gray-700 mb-3">{f.content}</p>
            {f.status !== "actioned" && (
              <div className="flex gap-2">
                {f.status === "new" && (
                  <button
                    onClick={() => updateStatus(f.id, "reviewed")}
                    className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                  >
                    Mark Reviewed
                  </button>
                )}
                <button
                  onClick={() => updateStatus(f.id, "actioned")}
                  className="text-xs text-green-600 hover:text-green-800 font-medium"
                >
                  Mark Actioned
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
