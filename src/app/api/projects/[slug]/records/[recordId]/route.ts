import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireProjectAccess } from "@/lib/project-auth";
import { updateRecordSchema } from "@/lib/zod-schemas";

type RouteParams = { params: Promise<{ slug: string; recordId: string }> };

export async function PATCH(request: Request, { params }: RouteParams) {
  const { slug, recordId } = await params;
  const access = await requireProjectAccess(slug, "EDITOR");
  if (!access.ok) {
    return NextResponse.json({ error: "Not found" }, { status: access.status === 401 ? 401 : 404 });
  }

  const parsed = updateRecordSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const updated = await prisma.mockRecord.updateMany({
    where: { id: recordId, projectId: access.project.id },
    data: { data: parsed.data.data as Prisma.InputJsonValue },
  });
  if (updated.count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const record = await prisma.mockRecord.findUnique({ where: { id: recordId } });
  return NextResponse.json({ record });
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const { slug, recordId } = await params;
  const access = await requireProjectAccess(slug, "EDITOR");
  if (!access.ok) {
    return NextResponse.json({ error: "Not found" }, { status: access.status === 401 ? 401 : 404 });
  }

  const deleted = await prisma.mockRecord.deleteMany({
    where: { id: recordId, projectId: access.project.id },
  });
  if (deleted.count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return new NextResponse(null, { status: 204 });
}
