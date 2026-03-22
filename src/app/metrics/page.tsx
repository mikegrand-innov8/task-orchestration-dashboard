import { getMetrics } from "@/lib/db";
import { MetricsCharts } from "./metrics-charts";

export const dynamic = "force-dynamic";

interface Metric {
  id: number;
  date: string;
  metric_name: string;
  value: number;
}

export default function MetricsPage() {
  const allMetrics = getMetrics() as Metric[];

  // Group metrics by name
  const grouped: Record<string, Array<{ date: string; value: number }>> = {};
  for (const m of allMetrics) {
    if (!grouped[m.metric_name]) grouped[m.metric_name] = [];
    grouped[m.metric_name].push({ date: m.date, value: m.value });
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Metrics</h1>
        <p className="text-gray-500 mt-1">Key business metrics over time</p>
      </div>

      <MetricsCharts data={grouped} />
    </div>
  );
}
