import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { updateUserAdminSchema } from "@/lib/zod-schemas";

type RouteParams = { params: Promise<{ userId: string }> };

export async function PATCH(request: Request, { params }: RouteParams) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const { userId } = await params;

  const parsed = updateUserAdminSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  if (userId === admin.userId && parsed.data.platformRole === "USER") {
    return NextResponse.json({ error: "You cannot demote yourself" }, { status: 400 });
  }

  try {
    const profile = await prisma.profile.update({ where: { id: userId }, data: parsed.data });
    return NextResponse.json({ profile });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    throw err;
  }
}

// Removes the Profile + all project memberships/ownership references this
// user held. Does not delete the underlying Supabase auth user (would need
// the service-role key, not wired up) -- the dashboard layout treats a
// valid session with no Profile as "account removed" and blocks access.
export async function DELETE(_request: Request, { params }: RouteParams) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const { userId } = await params;

  if (userId === admin.userId) {
    return NextResponse.json({ error: "You cannot delete your own account" }, { status: 400 });
  }

  const ownsProjects = await prisma.project.count({ where: { ownerId: userId } });
  if (ownsProjects > 0) {
    return NextResponse.json(
      { error: `This user owns ${ownsProjects} project(s). Delete or reassign those first.` },
      { status: 409 },
    );
  }

  try {
    await prisma.profile.delete({ where: { id: userId } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    throw err;
  }

  return new NextResponse(null, { status: 204 });
}
