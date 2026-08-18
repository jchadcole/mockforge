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

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-neutral-900">Projects</h2>
        {/* Wired up in Phase 3/5: manual + AI-powered project creation. */}
        <button
          type="button"
          disabled
          className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white opacity-50"
          title="Coming in Phase 3"
        >
          New Project
        </button>
      </div>

      {projects.length === 0 ? (
        <p className="rounded border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500">
          No projects yet. Project creation ships in Phase 3 of the build plan.
        </p>
      ) : (
        <ul className="divide-y divide-neutral-200 rounded border border-neutral-200 bg-white">
          {projects.map((project) => (
            <li key={project.id} className="p-4">
              <Link href={`/dashboard/${project.slug}`} className="font-medium text-neutral-900 hover:underline">
                {project.name}
              </Link>
              {project.description && <p className="text-sm text-neutral-500">{project.description}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
