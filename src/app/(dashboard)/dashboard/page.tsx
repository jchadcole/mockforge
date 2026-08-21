import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Scoped at the query level (not Postgres RLS) — see PLAN.md security
  // notes: Prisma connects directly to Postgres via the pooler, bypassing
  // RLS unless FORCE ROW LEVEL SECURITY + a non-owner role is set up.
  // Every control-plane query must filter by membership like this one does.
  const projects = user
    ? await prisma.project.findMany({
        where: { members: { some: { userId: user.id } } },
        orderBy: { updatedAt: "desc" },
      })
    : [];

  const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
  const requestCounts = await Promise.all(
    projects.map((project) =>
      prisma.requestLog.count({ where: { projectId: project.id, requestedAt: { gte: since } } }),
    ),
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-neutral-900">Projects</h2>
        <div className="flex items-center gap-4">
          <a
            href="https://claude.ai/code/artifact/fa6ec3ec-e5a9-4964-90d5-923872d71114"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-neutral-500 hover:text-neutral-900 hover:underline"
          >
            User Guide ↗
          </a>
          <Link
            href="/dashboard/new"
            className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-800"
          >
            New Project
          </Link>
        </div>
      </div>

      {projects.length === 0 ? (
        <p className="rounded border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500">
          No projects yet.{" "}
          <Link href="/dashboard/new" className="underline">
            Create one
          </Link>
          .
        </p>
      ) : (
        <ul className="divide-y divide-neutral-200 rounded border border-neutral-200 bg-white">
          {projects.map((project, i) => (
            <li key={project.id} className="flex items-center justify-between gap-4 p-4">
              <div>
                <Link href={`/dashboard/${project.slug}`} className="font-medium text-neutral-900 hover:underline">
                  {project.name}
                </Link>
                {project.description && <p className="text-sm text-neutral-500">{project.description}</p>}
              </div>
              <Link
                href={`/dashboard/${project.slug}/reports`}
                className="shrink-0 text-right text-sm text-neutral-500 hover:underline"
              >
                {requestCounts[i]} requests
                <span className="block text-xs text-neutral-400">last 14 days</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
