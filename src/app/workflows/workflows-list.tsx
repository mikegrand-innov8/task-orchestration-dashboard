"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Workflow {
  id: number;
  name: string;
  description: string;
  schedule: string;
  enabled: number;
}

interface WorkflowRun {
  id: number;
  workflow_name: string;
  started_at: string;
  completed_at: string | null;
  status: string;
  output: string | null;
}

export function WorkflowsList({ workflows, runs }: { workflows: Workflow[]; runs: WorkflowRun[] }) {
  const router = useRouter();
  const [runningWorkflow, setRunningWorkflow] = useState<string | null>(null);
  const [expandedRun, setExpandedRun] = useState<number | null>(null);

  async function toggleEnabled(id: number, enabled: boolean) {
    await fetch("/api/workflows/toggle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, enabled }),
    });
    router.refresh();
  }

  async function runNow(name: string) {
    setRunningWorkflow(name);
    await fetch("/api/workflows/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    setRunningWorkflow(null);
    router.refresh();
  }

  return (
    <div className="space-y-8">
      {/* Workflow Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {workflows.map((wf) => (
          <div key={wf.id} className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="font-semibold text-gray-900">{wf.name}</h3>
                <p className="text-xs text-gray-500 mt-0.5">{wf.schedule}</p>
              </div>
              <button
                onClick={() => toggleEnabled(wf.id, !wf.enabled)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  wf.enabled ? "bg-blue-600" : "bg-gray-300"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    wf.enabled ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
            <p className="text-sm text-gray-600 mb-4">{wf.description}</p>
            <button
              onClick={() => runNow(wf.name)}
              disabled={runningWorkflow === wf.name}
              className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {runningWorkflow === wf.name ? "Running..." : "Run Now"}
            </button>
          </div>
        ))}
      </div>

      {/* Run History */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="font-semibold text-gray-900">Run History</h2>
        </div>
        <div className="divide-y divide-gray-100">
          {runs.length === 0 ? (
            <p className="px-6 py-4 text-gray-500 text-sm">No runs yet. Click &quot;Run Now&quot; on a workflow!</p>
          ) : (
            runs.map((run) => (
              <div key={run.id}>
                <button
                  onClick={() => setExpandedRun(expandedRun === run.id ? null : run.id)}
                  className="w-full px-6 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors text-left"
                >
                  <div>
                    <span className="font-medium text-gray-900 text-sm">{run.workflow_name}</span>
                    <span className="text-xs text-gray-500 ml-3">
                      {new Date(run.started_at).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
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
                    <svg
                      className={`w-4 h-4 text-gray-400 transition-transform ${expandedRun === run.id ? "rotate-180" : ""}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </button>
                {expandedRun === run.id && run.output && (
                  <div className="px-6 pb-4">
                    <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-700 whitespace-pre-wrap font-mono leading-relaxed">
                      {run.output}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
