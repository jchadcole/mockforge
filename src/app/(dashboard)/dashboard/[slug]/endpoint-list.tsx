"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api-client";
import type { Endpoint, Role } from "@prisma/client";

export function EndpointList({
  slug,
  endpoints,
  role,
  baseUrl,
}: {
  slug: string;
  endpoints: Endpoint[];
  role: Role;
  baseUrl: string;
}) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string>();
  const [copiedId, setCopiedId] = useState<string>();
  const canEdit = role === "OWNER" || role === "EDITOR";

  async function handleCopy(id: string, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId((current) => (current === id ? undefined : current)), 1500);
    } catch {
      alert("Couldn't copy — your browser blocked clipboard access.");
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this endpoint? This cannot be undone.")) return;
    setPendingId(id);
    try {
      await apiFetch(`/api/projects/${slug}/endpoints/${id}`, { method: "DELETE" });
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete endpoint");
    } finally {
      setPendingId(undefined);
    }
  }

  if (endpoints.length === 0) {
    return (
      <p className="rounded border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500">
        No endpoints yet.{" "}
        {canEdit && (
          <Link href={`/dashboard/${slug}/endpoints/new`} className="underline">
            Add one
          </Link>
        )}
      </p>
    );
  }

  return (
    <ul className="divide-y divide-neutral-200 rounded border border-neutral-200 bg-white">
      {endpoints.map((endpoint) => (
        <li key={endpoint.id} className="flex items-center justify-between gap-4 p-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-neutral-700">
                {endpoint.method}
              </span>
              <code className="text-sm text-neutral-900">{endpoint.path}</code>
              {!endpoint.authRequired && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">public</span>
              )}
              {endpoint.responseMode === "CRUD" && (
                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-xs text-emerald-800">
                  live data · {endpoint.collection}
                </span>
              )}
            </div>
            {endpoint.description && <p className="mt-1 text-sm text-neutral-500">{endpoint.description}</p>}
            <div className="mt-1 flex items-center gap-2">
              <p className="truncate font-mono text-xs text-neutral-400">
                {baseUrl}/api/m/{slug}
                {endpoint.path}
              </p>
              <button
                type="button"
                onClick={() => handleCopy(endpoint.id, `${baseUrl}/api/m/${slug}${endpoint.path}`)}
                className="shrink-0 text-xs text-neutral-500 hover:text-neutral-900 hover:underline"
              >
                {copiedId === endpoint.id ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>
          {canEdit && (
            <div className="flex shrink-0 gap-3 text-sm">
              <Link href={`/dashboard/${slug}/endpoints/${endpoint.id}/edit`} className="text-neutral-600 hover:underline">
                Edit
              </Link>
              <button
                type="button"
                onClick={() => handleDelete(endpoint.id)}
                disabled={pendingId === endpoint.id}
                className="text-red-600 hover:underline disabled:opacity-50"
              >
                Delete
              </button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
