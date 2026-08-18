import { prisma } from "@/lib/prisma";

const WINDOW_DAYS = 14;
const MAX_ROWS = 5000;

export type DailyCount = { date: string; count: number };
export type StatusGroups = { good: number; warning: number; critical: number };
export type TopEndpoint = { method: string; path: string; count: number; avgLatencyMs: number };

export type ProjectReport = {
  totalRequests: number;
  avgLatencyMs: number;
  daily: DailyCount[];
  statusGroups: StatusGroups;
  topEndpoints: TopEndpoint[];
  windowDays: number;
};

// Aggregates in JS from a single bounded query rather than several groupBy
// queries -- simplest correct approach at small-team log volume, and it
// keeps "daily buckets" (which Postgres would need date_trunc raw SQL for)
// consistent with the other aggregates without a second query shape.
export async function getProjectReport(projectId: string): Promise<ProjectReport> {
  const since = new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000);

  const logs = await prisma.requestLog.findMany({
    where: { projectId, requestedAt: { gte: since } },
    select: { requestedAt: true, statusCode: true, latencyMs: true, method: true, path: true, endpointId: true },
    orderBy: { requestedAt: "asc" },
    take: MAX_ROWS,
  });

  // Group by endpointId, not the literal logged path -- a parameterized
  // endpoint like "/tickets/:id" is hit at different literal paths
  // ("/tickets/TCK-1001", "/tickets/TCK-1002", ...) and those must roll up
  // together rather than fragment into one row per id value.
  const endpointIds = [...new Set(logs.map((l) => l.endpointId).filter((id): id is string => id !== null))];
  const endpointPatterns = new Map(
    (await prisma.endpoint.findMany({ where: { id: { in: endpointIds } }, select: { id: true, method: true, path: true } })).map(
      (e) => [e.id, e],
    ),
  );

  const dailyMap = new Map<string, number>();
  for (let i = WINDOW_DAYS - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    dailyMap.set(d.toISOString().slice(0, 10), 0);
  }

  const statusGroups: StatusGroups = { good: 0, warning: 0, critical: 0 };
  const endpointMap = new Map<string, { count: number; totalLatency: number }>();
  let totalLatency = 0;

  for (const log of logs) {
    const day = log.requestedAt.toISOString().slice(0, 10);
    dailyMap.set(day, (dailyMap.get(day) ?? 0) + 1);

    if (log.statusCode < 400) statusGroups.good++;
    else if (log.statusCode < 500) statusGroups.warning++;
    else statusGroups.critical++;

    const pattern = log.endpointId ? endpointPatterns.get(log.endpointId) : undefined;
    const key = pattern ? `${pattern.method} ${pattern.path}` : `${log.method} ${log.path}`;
    const entry = endpointMap.get(key) ?? { count: 0, totalLatency: 0 };
    entry.count++;
    entry.totalLatency += log.latencyMs;
    endpointMap.set(key, entry);

    totalLatency += log.latencyMs;
  }

  const topEndpoints: TopEndpoint[] = [...endpointMap.entries()]
    .map(([key, { count, totalLatency }]) => {
      const [method, ...pathParts] = key.split(" ");
      return { method: method!, path: pathParts.join(" "), count, avgLatencyMs: Math.round(totalLatency / count) };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return {
    totalRequests: logs.length,
    avgLatencyMs: logs.length > 0 ? Math.round(totalLatency / logs.length) : 0,
    daily: [...dailyMap.entries()].map(([date, count]) => ({ date, count })),
    statusGroups,
    topEndpoints,
    windowDays: WINDOW_DAYS,
  };
}
