import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireProjectAccess } from "@/lib/project-auth";
import { updateEndpointSchema } from "@/lib/zod-schemas";

type RouteParams = { params: Promise<{ slug: string; endpointId: string }> };

export async function PATCH(request: Request, { params }: RouteParams) {
  const { slug, endpointId } = await params;
  const access = await requireProjectAccess(slug, "EDITOR");
  if (!access.ok) {
    return NextResponse.json({ error: "Not found" }, { status: access.status === 401 ? 401 : 404 });
  }

  const parsed = updateEndpointSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  if (parsed.data.responseMode === "CRUD" && !parsed.data.collection) {
    return NextResponse.json({ error: "collection is required for CRUD endpoints" }, { status: 400 });
  }

  const endpoint = await prisma.endpoint.updateMany({
    where: { id: endpointId, projectId: access.project.id },
    data: {
      ...parsed.data,
      staticResponse:
        parsed.data.staticResponse === undefined
          ? undefined
          : (parsed.data.staticResponse as Prisma.InputJsonValue),
    },
  });
  if (endpoint.count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await prisma.endpoint.findUnique({ where: { id: endpointId } });
  return NextResponse.json({ endpoint: updated });
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const { slug, endpointId } = await params;
  const access = await requireProjectAccess(slug, "EDITOR");
  if (!access.ok) {
    return NextResponse.json({ error: "Not found" }, { status: access.status === 401 ? 401 : 404 });
  }

  const deleted = await prisma.endpoint.deleteMany({
    where: { id: endpointId, projectId: access.project.id },
  });
  if (deleted.count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return new NextResponse(null, { status: 204 });
}
