import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireProjectAccess } from "@/lib/project-auth";
import { BackToProjectLink } from "../back-to-project-link";
import { DataExplorer } from "./data-explorer";

export default async function DataPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const access = await requireProjectAccess(slug, "VIEWER");
  if (!access.ok) {
    notFound();
  }

  const [fromEndpoints, fromRecords] = await Promise.all([
    prisma.endpoint.findMany({
      where: { projectId: access.project.id, responseMode: "CRUD", collection: { not: null } },
      select: { collection: true },
      distinct: ["collection"],
    }),
    prisma.mockRecord.findMany({
      where: { projectId: access.project.id },
      select: { collection: true },
      distinct: ["collection"],
    }),
  ]);
  const collections = [
    ...new Set([...fromEndpoints.map((e) => e.collection), ...fromRecords.map((r) => r.collection)].filter(
      (c): c is string => Boolean(c),
    )),
  ].sort();

  return (
    <div className="flex flex-col gap-4">
      <BackToProjectLink slug={slug} />
      <h2 className="-mt-2 text-lg font-semibold text-neutral-900">Data</h2>
      <p className="-mt-3 text-sm text-neutral-500">
        Records backing this project&apos;s live-data (CRUD) endpoints. Add a collection here even before wiring an
        endpoint to it.
      </p>
      <DataExplorer slug={slug} initialCollections={collections} />
    </div>
  );
}
