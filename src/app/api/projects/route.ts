import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentProfile } from "@/lib/auth";
import { createProjectSchema } from "@/lib/zod-schemas";

// GET /api/projects — list projects the current user is a member of.
export async function GET() {
  const current = await getCurrentProfile();
  if (!current || current.profile.status !== "APPROVED") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const projects = await prisma.project.findMany({
    where: { members: { some: { userId: current.userId } } },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ projects });
}

// POST /api/projects — create a project; creator becomes OWNER.
export async function POST(request: Request) {
  const current = await getCurrentProfile();
  if (!current || current.profile.status !== "APPROVED") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = createProjectSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const project = await prisma.project.create({
      data: {
        ...parsed.data,
        ownerId: current.userId,
        members: { create: { userId: current.userId, role: "OWNER" } },
      },
    });
    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json({ error: "That slug is already taken" }, { status: 409 });
    }
    throw err;
  }
}
