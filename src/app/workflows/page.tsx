import { getWorkflows, getWorkflowRuns } from "@/lib/db";
import { WorkflowsList } from "./workflows-list";

export const dynamic = "force-dynamic";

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

export default function WorkflowsPage() {
  const workflows = getWorkflows() as Workflow[];
  const runs = getWorkflowRuns(undefined, 50) as WorkflowRun[];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Workflows</h1>
        <p className="text-gray-500 mt-1">Automated tasks that keep your startup running</p>
      </div>

      <WorkflowsList workflows={workflows} runs={runs} />
    </div>
  );
}
