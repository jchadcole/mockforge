import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProjectAccess } from "@/lib/project-auth";
import { getProjectReport } from "@/lib/reports";
import { DailyVolumeChart, SummaryTiles, TopEndpointsTable } from "./reports-charts";

export default async function ReportsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const access = await requireProjectAccess(slug, "VIEWER");
  if (!access.ok) {
    notFound();
  }

  const report = await getProjectReport(access.project.id);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-neutral-900">Reports</h2>
        <a
          href={`/api/projects/${slug}/reports/export`}
          className="rounded border border-neutral-300 px-3 py-1.5 text-sm text-neutral-700 hover:bg-neutral-50"
        >
          Export CSV
        </a>
      </div>
      <p className="-mt-4 text-sm text-neutral-500">Last {report.windowDays} days</p>

      <SummaryTiles report={report} />

      <section>
        <h3 className="mb-2 text-sm font-semibold text-neutral-900">Requests per day</h3>
        <div className="rounded border border-neutral-200 bg-white p-3">
          <DailyVolumeChart daily={report.daily} />
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold text-neutral-900">Top endpoints</h3>
        <div className="rounded border border-neutral-200 bg-white p-3">
          <TopEndpointsTable topEndpoints={report.topEndpoints} />
        </div>
      </section>

      <Link href={`/dashboard/${slug}`} className="text-sm text-neutral-500 hover:underline">
        ← Back to project
      </Link>
    </div>
  );
}
