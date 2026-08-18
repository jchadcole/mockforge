import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireProjectAccess } from "@/lib/project-auth";
import { updateProjectSchema } from "@/lib/zod-schemas";

type RouteParams = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, { params }: RouteParams) {
  const { slug } = await params;
  const access = await requireProjectAccess(slug, "VIEWER");
  if (!access.ok) {
    return NextResponse.json({ error: "Not found" }, { status: access.status === 401 ? 401 : 404 });
  }
  return NextResponse.json({ project: access.project, role: access.role });
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const { slug } = await params;
  const access = await requireProjectAccess(slug, "EDITOR");
  if (!access.ok) {
    return NextResponse.json({ error: "Not found" }, { status: access.status === 401 ? 401 : 404 });
  }

  const parsed = updateProjectSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const project = await prisma.project.update({
    where: { id: access.project.id },
    data: parsed.data,
  });

  return NextResponse.json({ project });
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const { slug } = await params;
  const access = await requireProjectAccess(slug, "OWNER");
  if (!access.ok) {
    return NextResponse.json({ error: "Not found" }, { status: access.status === 401 ? 401 : 404 });
  }

  await prisma.project.delete({ where: { id: access.project.id } });
  return new NextResponse(null, { status: 204 });
}
