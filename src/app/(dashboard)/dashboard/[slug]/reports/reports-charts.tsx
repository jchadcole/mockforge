"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ProjectReport } from "@/lib/reports";

// Colors from the dataviz skill's validated reference palette
// (references/palette.md) -- not invented here.
const SEQUENTIAL_BLUE = "#2a78d6"; // categorical slot 1 / sequential default
const MUTED = "#898781"; // axis/label ink
const GRIDLINE = "#e1e0d9"; // hairline gridline

const STATUS = {
  good: { color: "#0ca30c", label: "2xx success" },
  warning: { color: "#fab219", label: "4xx client error" },
  critical: { color: "#d03b3b", label: "5xx server error" },
} as const;

function formatDay(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" });
}

export function DailyVolumeChart({ daily }: { daily: ProjectReport["daily"] }) {
  const data = daily.map((d) => ({ ...d, label: formatDay(d.date) }));

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={GRIDLINE} vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: MUTED }}
            axisLine={{ stroke: GRIDLINE }}
            tickLine={false}
            interval={Math.ceil(data.length / 7) - 1}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: MUTED }}
            axisLine={false}
            tickLine={false}
            width={28}
          />
          <Tooltip
            cursor={{ fill: "rgba(0,0,0,0.04)" }}
            contentStyle={{ fontSize: 12, borderRadius: 6, borderColor: GRIDLINE }}
            formatter={(value: number) => [`${value}`, "requests"]}
          />
          <Bar dataKey="count" fill={SEQUENTIAL_BLUE} radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SummaryTiles({ report }: { report: ProjectReport }) {
  const { statusGroups, totalRequests, avgLatencyMs } = report;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      <StatTile label="Total requests" value={totalRequests} />
      <StatTile label="Avg latency" value={`${avgLatencyMs}ms`} />
      <StatTile
        label={STATUS.good.label}
        value={statusGroups.good}
        dotColor={STATUS.good.color}
      />
      <StatTile
        label={STATUS.warning.label}
        value={statusGroups.warning}
        dotColor={STATUS.warning.color}
      />
      <StatTile
        label={STATUS.critical.label}
        value={statusGroups.critical}
        dotColor={STATUS.critical.color}
      />
    </div>
  );
}

function StatTile({ label, value, dotColor }: { label: string; value: string | number; dotColor?: string }) {
  return (
    <div className="rounded border border-neutral-200 bg-white p-3">
      <div className="flex items-center gap-1.5 text-xs text-neutral-500">
        {dotColor && (
          <span className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: dotColor }} />
        )}
        {label}
      </div>
      <div className="mt-1 text-xl font-semibold text-neutral-900">{value}</div>
    </div>
  );
}

export function TopEndpointsTable({ topEndpoints }: { topEndpoints: ProjectReport["topEndpoints"] }) {
  if (topEndpoints.length === 0) {
    return <p className="text-sm text-neutral-500">No requests in this window yet.</p>;
  }

  return (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr className="border-b border-neutral-200 text-left text-neutral-500">
          <th className="py-1.5 pr-4 font-medium">Endpoint</th>
          <th className="py-1.5 pr-4 font-medium">Requests</th>
          <th className="py-1.5 font-medium">Avg latency</th>
        </tr>
      </thead>
      <tbody>
        {topEndpoints.map((e) => (
          <tr key={`${e.method} ${e.path}`} className="border-b border-neutral-100">
            <td className="py-1.5 pr-4">
              <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-neutral-700">
                {e.method}
              </span>{" "}
              <code className="text-neutral-900">{e.path}</code>
            </td>
            <td className="py-1.5 pr-4 tabular-nums text-neutral-700">{e.count}</td>
            <td className="py-1.5 tabular-nums text-neutral-700">{e.avgLatencyMs}ms</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
