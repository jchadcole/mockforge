import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireProjectAccess } from "@/lib/project-auth";
import { generateApiKey } from "@/lib/api-keys";

type RouteParams = { params: Promise<{ slug: string }> };

const createKeySchema = z.object({ label: z.string().min(1).max(60) });

export async function GET(_request: Request, { params }: RouteParams) {
  const { slug } = await params;
  const access = await requireProjectAccess(slug, "VIEWER");
  if (!access.ok) {
    return NextResponse.json({ error: "Not found" }, { status: access.status === 401 ? 401 : 404 });
  }

  const keys = await prisma.apiKey.findMany({
    where: { projectId: access.project.id },
    select: { id: true, label: true, keyPrefix: true, createdAt: true, lastUsedAt: true, revokedAt: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ keys });
}

// POST /api/projects/[slug]/keys — issue a new key. The raw value is
// returned only in this response; it is never retrievable again.
export async function POST(request: Request, { params }: RouteParams) {
  const { slug } = await params;
  const access = await requireProjectAccess(slug, "OWNER");
  if (!access.ok) {
    return NextResponse.json({ error: "Not found" }, { status: access.status === 401 ? 401 : 404 });
  }

  const parsed = createKeySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { raw, hash, prefix } = generateApiKey();
  const key = await prisma.apiKey.create({
    data: { projectId: access.project.id, label: parsed.data.label, keyHash: hash, keyPrefix: prefix },
  });

  return NextResponse.json({ key: { id: key.id, label: key.label, raw } }, { status: 201 });
}
