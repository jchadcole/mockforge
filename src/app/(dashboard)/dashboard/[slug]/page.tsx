import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireProjectAccess } from "@/lib/project-auth";
import { EndpointList } from "./endpoint-list";

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const access = await requireProjectAccess(slug, "VIEWER");
  if (!access.ok) {
    notFound();
  }

  const endpoints = await prisma.endpoint.findMany({
    where: { projectId: access.project.id },
    orderBy: [{ path: "asc" }, { method: "asc" }],
  });

  const canEdit = access.role === "OWNER" || access.role === "EDITOR";
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-lg font-semibold text-neutral-900">{access.project.name}</h2>
          {access.project.description && <p className="text-sm text-neutral-500">{access.project.description}</p>}
        </div>
        <div className="flex gap-2">
          <Link href={`/dashboard/${slug}/data`} className="rounded border border-neutral-300 px-3 py-1.5 text-sm text-neutral-700 hover:bg-neutral-50">
            Data
          </Link>
          <Link href={`/dashboard/${slug}/reports`} className="rounded border border-neutral-300 px-3 py-1.5 text-sm text-neutral-700 hover:bg-neutral-50">
            Reports
          </Link>
          <Link href={`/dashboard/${slug}/settings`} className="rounded border border-neutral-300 px-3 py-1.5 text-sm text-neutral-700 hover:bg-neutral-50">
            Settings
          </Link>
          {access.role === "OWNER" && (
            <Link
              href={`/dashboard/${slug}/settings#members`}
              className="rounded border border-neutral-300 px-3 py-1.5 text-sm text-neutral-700 hover:bg-neutral-50"
            >
              Share
            </Link>
          )}
          {canEdit && (
            <>
              <Link href={`/dashboard/${slug}/endpoints/new`} className="rounded border border-neutral-300 px-3 py-1.5 text-sm text-neutral-700 hover:bg-neutral-50">
                Add Endpoint
              </Link>
              <Link href={`/dashboard/${slug}/generate`} className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-800">
                Generate with AI
              </Link>
            </>
          )}
        </div>
      </div>

      <EndpointList slug={slug} endpoints={endpoints} role={access.role} baseUrl={baseUrl} />
    </div>
  );
}
