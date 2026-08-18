import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireProjectAccess } from "@/lib/project-auth";

type RouteParams = { params: Promise<{ slug: string; keyId: string }> };

// Revoke, not delete: keeps the RequestLog trail meaningful for reporting.
export async function DELETE(_request: Request, { params }: RouteParams) {
  const { slug, keyId } = await params;
  const access = await requireProjectAccess(slug, "OWNER");
  if (!access.ok) {
    return NextResponse.json({ error: "Not found" }, { status: access.status === 401 ? 401 : 404 });
  }

  const revoked = await prisma.apiKey.updateMany({
    where: { id: keyId, projectId: access.project.id },
    data: { revokedAt: new Date() },
  });
  if (revoked.count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return new NextResponse(null, { status: 204 });
}
