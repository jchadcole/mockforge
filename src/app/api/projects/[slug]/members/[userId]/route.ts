import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireProjectAccess } from "@/lib/project-auth";
import { updateMemberRoleSchema } from "@/lib/zod-schemas";

type RouteParams = { params: Promise<{ slug: string; userId: string }> };

export async function PATCH(request: Request, { params }: RouteParams) {
  const { slug, userId } = await params;
  const access = await requireProjectAccess(slug, "OWNER");
  if (!access.ok) {
    return NextResponse.json({ error: "Not found" }, { status: access.status === 401 ? 401 : 404 });
  }
  if (userId === access.project.ownerId) {
    return NextResponse.json({ error: "Cannot change the project owner's role" }, { status: 400 });
  }

  const parsed = updateMemberRoleSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const membership = await prisma.projectMember.update({
    where: { projectId_userId: { projectId: access.project.id, userId } },
    data: { role: parsed.data.role },
    include: { member: true },
  });

  return NextResponse.json({ member: membership });
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const { slug, userId } = await params;
  const access = await requireProjectAccess(slug, "OWNER");
  if (!access.ok) {
    return NextResponse.json({ error: "Not found" }, { status: access.status === 401 ? 401 : 404 });
  }
  if (userId === access.project.ownerId) {
    return NextResponse.json({ error: "Cannot remove the project owner" }, { status: 400 });
  }

  await prisma.projectMember.delete({
    where: { projectId_userId: { projectId: access.project.id, userId } },
  });

  return new NextResponse(null, { status: 204 });
}
