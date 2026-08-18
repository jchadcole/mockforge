import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireProjectAccess } from "@/lib/project-auth";
import { inviteMemberSchema } from "@/lib/zod-schemas";

type RouteParams = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, { params }: RouteParams) {
  const { slug } = await params;
  const access = await requireProjectAccess(slug, "VIEWER");
  if (!access.ok) {
    return NextResponse.json({ error: "Not found" }, { status: access.status === 401 ? 401 : 404 });
  }

  const members = await prisma.projectMember.findMany({
    where: { projectId: access.project.id },
    include: { member: true },
    orderBy: { role: "asc" },
  });

  return NextResponse.json({ members });
}

// POST /api/projects/[slug]/members — invite an existing MockForge user by
// email. There's no email-invite flow yet (Phase 2 scope): the invitee must
// already have a Profile row, i.e. have signed up before.
export async function POST(request: Request, { params }: RouteParams) {
  const { slug } = await params;
  const access = await requireProjectAccess(slug, "OWNER");
  if (!access.ok) {
    return NextResponse.json({ error: "Not found" }, { status: access.status === 401 ? 401 : 404 });
  }

  const parsed = inviteMemberSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const invitee = await prisma.profile.findUnique({ where: { email: parsed.data.email } });
  if (!invitee) {
    return NextResponse.json(
      { error: "No MockForge account found for that email — they need to sign up first." },
      { status: 404 },
    );
  }

  try {
    const membership = await prisma.projectMember.create({
      data: { projectId: access.project.id, userId: invitee.id, role: parsed.data.role },
      include: { member: true },
    });
    return NextResponse.json({ member: membership }, { status: 201 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json({ error: "Already a member of this project" }, { status: 409 });
    }
    throw err;
  }
}
