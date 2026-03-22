"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface ChartData {
  date: string;
  value: number;
}

interface Props {
  data: Record<string, ChartData[]>;
}

const chartConfig: Record<string, { label: string; color: string; format: (v: number) => string }> = {
  mrr: { label: "Monthly Recurring Revenue", color: "#2563eb", format: (v) => `$${v.toLocaleString()}` },
  burn_rate: { label: "Monthly Burn Rate", color: "#dc2626", format: (v) => `$${v.toLocaleString()}` },
  runway_months: { label: "Runway (Months)", color: "#7c3aed", format: (v) => `${v.toFixed(1)} mo` },
  active_users: { label: "Active Users", color: "#059669", format: (v) => v.toLocaleString() },
  churn_rate: { label: "Churn Rate", color: "#d97706", format: (v) => `${v.toFixed(1)}%` },
  nps: { label: "Net Promoter Score", color: "#0891b2", format: (v) => v.toString() },
};

export function MetricsCharts({ data }: Props) {
  const metricNames = Object.keys(chartConfig);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {metricNames.map((name) => {
        const config = chartConfig[name];
        const chartData = data[name] || [];
        const latestValue = chartData.length > 0 ? chartData[chartData.length - 1].value : 0;

        return (
          <div key={name} className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="mb-4">
              <h3 className="text-sm font-medium text-gray-500">{config.label}</h3>
              <p className="text-2xl font-bold text-gray-900">{config.format(latestValue)}</p>
            </div>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(d) => new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => config.format(v)} width={80} />
                  <Tooltip
                    formatter={(value: number) => [config.format(value), config.label]}
                    labelFormatter={(d) => new Date(d + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                  />
                  <Line type="monotone" dataKey="value" stroke={config.color} strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        );
      })}
    </div>
  );
}
