import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// Backs ResponseMode.CRUD endpoints with real MockRecord rows. Supports
// exactly the standard REST shape: GET/POST on a collection path, and
// GET/PUT/PATCH/DELETE on a collection path ending in one :param segment
// (the record's own "id" field inside its JSON, matched via Postgres JSON
// path filtering -- not MockRecord's own cuid, so AI-generated or
// hand-entered ids like "TCK-1001" work directly in the URL). Nested
// sub-resources or custom action paths aren't CRUD-mode candidates; use
// STATIC for those.

type JsonRecord = Record<string, unknown>;

function extractId(data: unknown): string | undefined {
  if (data && typeof data === "object" && "id" in data) {
    const id = (data as JsonRecord).id;
    if (typeof id === "string") return id;
    if (typeof id === "number") return String(id);
  }
  return undefined;
}

export async function listRecords(projectId: string, collection: string): Promise<unknown[]> {
  const rows = await prisma.mockRecord.findMany({
    where: { projectId, collection },
    orderBy: { createdAt: "asc" },
  });
  return rows.map((r) => r.data);
}

export async function findRecordByDataId(projectId: string, collection: string, idValue: string) {
  return prisma.mockRecord.findFirst({
    where: { projectId, collection, data: { path: ["id"], equals: idValue } },
  });
}

export async function createRecord(
  projectId: string,
  collection: string,
  body: unknown,
): Promise<{ conflict: true } | { conflict: false; record: Awaited<ReturnType<typeof prisma.mockRecord.create>> }> {
  const draft: JsonRecord = body && typeof body === "object" ? { ...(body as JsonRecord) } : {};
  const suppliedId = extractId(draft);

  if (suppliedId) {
    const existing = await findRecordByDataId(projectId, collection, suppliedId);
    if (existing) return { conflict: true };
  } else {
    draft.id = randomUUID();
  }

  const record = await prisma.mockRecord.create({
    data: { projectId, collection, data: draft as Prisma.InputJsonValue },
  });
  return { conflict: false, record };
}

export async function updateRecord(
  projectId: string,
  collection: string,
  idValue: string,
  patch: unknown,
  replace: boolean,
): Promise<unknown | null> {
  const existing = await findRecordByDataId(projectId, collection, idValue);
  if (!existing) return null;

  const existingData = (existing.data ?? {}) as JsonRecord;
  const patchData: JsonRecord = patch && typeof patch === "object" ? (patch as JsonRecord) : {};
  // id is always preserved from the URL, regardless of what the body says.
  const merged: JsonRecord = replace ? { ...patchData, id: idValue } : { ...existingData, ...patchData, id: idValue };

  const updated = await prisma.mockRecord.update({
    where: { id: existing.id },
    data: { data: merged as Prisma.InputJsonValue },
  });
  return updated.data;
}

export async function deleteRecord(projectId: string, collection: string, idValue: string): Promise<boolean> {
  const existing = await findRecordByDataId(projectId, collection, idValue);
  if (!existing) return false;
  await prisma.mockRecord.delete({ where: { id: existing.id } });
  return true;
}

async function readJsonBody(request: Request): Promise<unknown> {
  try {
    const text = await request.text();
    return text ? JSON.parse(text) : {};
  } catch {
    return {};
  }
}

export type CrudResult = { statusCode: number; body: unknown };

// The one entry point the mock gateway calls. `itemId` is the value at the
// endpoint pattern's trailing :param segment, or undefined for a
// collection-level path (see matchPath / lastParamValue in path-match.ts).
export async function handleCrud(
  request: Request,
  method: string,
  projectId: string,
  collection: string,
  itemId: string | undefined,
): Promise<CrudResult> {
  if (method === "GET" && !itemId) {
    // Enveloped under the collection's own name (e.g. {"customers": [...]})
    // rather than a bare array -- matches how most real list APIs shape a
    // response, and plenty of API-gateway/schema-validation tooling (e.g.
    // Genesys Cloud Data Actions) rejects a bare array outright.
    const records = await listRecords(projectId, collection);
    return { statusCode: 200, body: { [collection]: records } };
  }

  if (method === "GET" && itemId) {
    const record = await findRecordByDataId(projectId, collection, itemId);
    return record ? { statusCode: 200, body: record.data } : { statusCode: 404, body: { error: "Not found" } };
  }

  if (method === "POST") {
    const result = await createRecord(projectId, collection, await readJsonBody(request));
    return result.conflict
      ? { statusCode: 409, body: { error: "A record with that id already exists" } }
      : { statusCode: 201, body: result.record.data };
  }

  if ((method === "PATCH" || method === "PUT") && itemId) {
    const updated = await updateRecord(projectId, collection, itemId, await readJsonBody(request), method === "PUT");
    return updated ? { statusCode: 200, body: updated } : { statusCode: 404, body: { error: "Not found" } };
  }

  if (method === "DELETE" && itemId) {
    const ok = await deleteRecord(projectId, collection, itemId);
    return ok ? { statusCode: 204, body: undefined } : { statusCode: 404, body: { error: "Not found" } };
  }

  return {
    statusCode: 400,
    body: { error: `${method} is not supported on this CRUD endpoint shape` },
  };
}
