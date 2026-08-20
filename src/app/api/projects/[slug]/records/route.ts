import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireProjectAccess } from "@/lib/project-auth";
import { createRecordSchema } from "@/lib/zod-schemas";
import { createRecord } from "@/lib/crud-engine";

type RouteParams = { params: Promise<{ slug: string }> };

// GET /api/projects/[slug]/records?collection=X — records for one
// collection, or (with no ?collection) the distinct collection names in
// this project, unioning Endpoint.collection and MockRecord.collection so
// an empty collection (a CRUD endpoint with no records yet) still shows up.
export async function GET(request: Request, { params }: RouteParams) {
  const { slug } = await params;
  const access = await requireProjectAccess(slug, "VIEWER");
  if (!access.ok) {
    return NextResponse.json({ error: "Not found" }, { status: access.status === 401 ? 401 : 404 });
  }

  const collection = new URL(request.url).searchParams.get("collection");
  if (collection) {
    const records = await prisma.mockRecord.findMany({
      where: { projectId: access.project.id, collection },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ records });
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

  return NextResponse.json({ collections });
}

export async function POST(request: Request, { params }: RouteParams) {
  const { slug } = await params;
  const access = await requireProjectAccess(slug, "EDITOR");
  if (!access.ok) {
    return NextResponse.json({ error: "Not found" }, { status: access.status === 401 ? 401 : 404 });
  }

  const parsed = createRecordSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  // Shares the exact same auto-id/conflict logic the mock gateway uses for
  // POST, so a record added here behaves identically to one created by
  // calling the live endpoint directly.
  const result = await createRecord(access.project.id, parsed.data.collection, parsed.data.data);
  if (result.conflict) {
    return NextResponse.json({ error: "A record with that id already exists" }, { status: 409 });
  }
  return NextResponse.json({ record: result.record }, { status: 201 });
}
