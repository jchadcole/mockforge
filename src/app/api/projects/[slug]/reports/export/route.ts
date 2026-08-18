import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireProjectAccess } from "@/lib/project-auth";

type RouteParams = { params: Promise<{ slug: string }> };

const WINDOW_DAYS = 14;
const MAX_ROWS = 5000;

function csvField(value: string | number | null): string {
  const str = String(value ?? "");
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

// GET /api/projects/[slug]/reports/export — raw request-log rows for the
// same window shown on the Reports page, as a CSV download.
export async function GET(_request: Request, { params }: RouteParams) {
  const { slug } = await params;
  const access = await requireProjectAccess(slug, "VIEWER");
  if (!access.ok) {
    return NextResponse.json({ error: "Not found" }, { status: access.status === 401 ? 401 : 404 });
  }

  const since = new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000);
  const logs = await prisma.requestLog.findMany({
    where: { projectId: access.project.id, requestedAt: { gte: since } },
    orderBy: { requestedAt: "desc" },
    take: MAX_ROWS,
  });

  const header = ["requestedAt", "method", "path", "statusCode", "latencyMs", "apiKeyId", "ip", "userAgent"];
  const rows = logs.map((log) =>
    [
      log.requestedAt.toISOString(),
      log.method,
      log.path,
      log.statusCode,
      log.latencyMs,
      log.apiKeyId,
      log.ip,
      log.userAgent,
    ]
      .map(csvField)
      .join(","),
  );
  const csv = [header.join(","), ...rows].join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}-requests.csv"`,
    },
  });
}
