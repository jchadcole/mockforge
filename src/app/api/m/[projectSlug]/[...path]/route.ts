import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashApiKey } from "@/lib/api-keys";
import { matchPath, specificity, lastParamValue } from "@/lib/path-match";
import { handleCrud } from "@/lib/crud-engine";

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

  // Path patterns use :param segments (e.g. "/tickets/:id"), so this can't
  // be an exact-match lookup -- fetch this project+method's endpoints and
  // pattern-match, preferring the most specific (most literal-segment) match.
  const candidates = await prisma.endpoint.findMany({
    where: { projectId: project.id, method },
  });
  const endpoint = candidates
    .filter((e) => matchPath(e.path, path))
    .sort((a, b) => specificity(b.path) - specificity(a.path))[0];
  if (!endpoint) {
    return NextResponse.json({ error: "No matching mock endpoint" }, { status: 404 });
  }

  let apiKeyId: string | undefined;
  if (endpoint.authRequired) {
    const authHeader = request.headers.get("authorization");
    const key = authHeader?.replace(/^Bearer\s+/i, "");
    if (!key) {
      return NextResponse.json({ error: "Missing API key" }, { status: 401 });
    }

    const apiKey = await prisma.apiKey.findUnique({ where: { keyHash: hashApiKey(key) } });
    if (!apiKey || apiKey.projectId !== project.id || apiKey.revokedAt) {
      return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
    }
    apiKeyId = apiKey.id;

    // Fire-and-forget — must never block or fail the response.
    prisma.apiKey
      .update({ where: { id: apiKey.id }, data: { lastUsedAt: new Date() } })
      .catch((err) => console.error("api key lastUsedAt update failed", err));

    // TODO(Phase 8): apply Upstash rate limiting per key.
  }

  if (endpoint.latencyMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, endpoint.latencyMs));
  }

  let body: unknown;
  let statusCode: number;
  if (endpoint.responseMode === "CRUD" && endpoint.collection) {
    const itemId = lastParamValue(endpoint.path, path);
    const result = await handleCrud(request, method, project.id, endpoint.collection, itemId);
    body = result.body;
    statusCode = result.statusCode;
  } else {
    body = endpoint.staticResponse;
    statusCode = endpoint.statusCode;
  }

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
        apiKeyId,
        ip: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      },
    })
    .catch((err) => console.error("request log failed", err));

  // A 204 (successful DELETE) must not carry a body.
  return statusCode === 204
    ? new NextResponse(null, { status: 204 })
    : NextResponse.json(body, { status: statusCode });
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
