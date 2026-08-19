import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireProjectAccess } from "@/lib/project-auth";
import { createEndpointSchema } from "@/lib/zod-schemas";

type RouteParams = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, { params }: RouteParams) {
  const { slug } = await params;
  const access = await requireProjectAccess(slug, "VIEWER");
  if (!access.ok) {
    return NextResponse.json({ error: "Not found" }, { status: access.status === 401 ? 401 : 404 });
  }

  const endpoints = await prisma.endpoint.findMany({
    where: { projectId: access.project.id },
    orderBy: [{ path: "asc" }, { method: "asc" }],
  });

  return NextResponse.json({ endpoints });
}

export async function POST(request: Request, { params }: RouteParams) {
  const { slug } = await params;
  const access = await requireProjectAccess(slug, "EDITOR");
  if (!access.ok) {
    return NextResponse.json({ error: "Not found" }, { status: access.status === 401 ? 401 : 404 });
  }

  const parsed = createEndpointSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  if (parsed.data.responseMode === "CRUD" && !parsed.data.collection) {
    return NextResponse.json({ error: "collection is required for CRUD endpoints" }, { status: 400 });
  }

  try {
    const endpoint = await prisma.endpoint.create({
      data: {
        ...parsed.data,
        staticResponse:
          parsed.data.staticResponse === undefined ? undefined : (parsed.data.staticResponse as Prisma.InputJsonValue),
        projectId: access.project.id,
      },
    });
    return NextResponse.json({ endpoint }, { status: 201 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json({ error: "That method + path already exists on this project" }, { status: 409 });
    }
    throw err;
  }
}
