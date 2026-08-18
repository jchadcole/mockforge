import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// The mock-serving gateway. This is what external callers (Postman, curl,
// another app under test) hit — keep it fast and dependency-light.
// Auth here is per-project API keys, not Supabase sessions.

async function handle(request: Request, method: string, params: { projectSlug: string; path: string[] }) {
  const start = Date.now();
  const path = "/" + params.path.join("/");

  const project = await prisma.project.findUnique({ where: { slug: params.projectSlug } });
  if (!project) {
    return NextResponse.json({ error: "Unknown project" }, { status: 404 });
  }

  const endpoint = await prisma.endpoint.findFirst({
    where: { projectId: project.id, method, path },
  });
  if (!endpoint) {
    return NextResponse.json({ error: "No matching mock endpoint" }, { status: 404 });
  }

  if (endpoint.authRequired) {
    const authHeader = request.headers.get("authorization");
    const key = authHeader?.replace(/^Bearer\s+/i, "");
    if (!key) {
      return NextResponse.json({ error: "Missing API key" }, { status: 401 });
    }
    // TODO(Phase 8): hash `key`, look up ApiKey by keyHash, check revokedAt,
    // update lastUsedAt, and apply Upstash rate limiting.
  }

  if (endpoint.latencyMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, endpoint.latencyMs));
  }

  // Phase 3 ships STATIC only; TEMPLATED (faker) and CRUD (MockRecord-backed)
  // land in Phases 5-6 per PLAN.md.
  const body = endpoint.responseMode === "STATIC" ? endpoint.staticResponse : { message: "Not implemented yet" };

  const statusCode = endpoint.statusCode;

  // Fire-and-forget request log — must never block or fail the response.
  prisma.requestLog
    .create({
      data: {
        projectId: project.id,
        endpointId: endpoint.id,
        method,
        path,
        statusCode,
        latencyMs: Date.now() - start,
        ip: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      },
    })
    .catch((err) => console.error("request log failed", err));

  return NextResponse.json(body, { status: statusCode });
}

type RouteParams = { params: Promise<{ projectSlug: string; path: string[] }> };

export async function GET(request: Request, ctx: RouteParams) {
  return handle(request, "GET", await ctx.params);
}
export async function POST(request: Request, ctx: RouteParams) {
  return handle(request, "POST", await ctx.params);
}
export async function PUT(request: Request, ctx: RouteParams) {
  return handle(request, "PUT", await ctx.params);
}
export async function PATCH(request: Request, ctx: RouteParams) {
  return handle(request, "PATCH", await ctx.params);
}
export async function DELETE(request: Request, ctx: RouteParams) {
  return handle(request, "DELETE", await ctx.params);
}
