"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import type { Endpoint } from "@prisma/client";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

export function EndpointForm({ slug, endpoint }: { slug: string; endpoint?: Endpoint }) {
  const router = useRouter();
  const isEdit = Boolean(endpoint);

  const [method, setMethod] = useState(endpoint?.method ?? "GET");
  const [path, setPath] = useState(endpoint?.path ?? "/");
  const [description, setDescription] = useState(endpoint?.description ?? "");
  const [staticResponse, setStaticResponse] = useState(
    endpoint ? JSON.stringify(endpoint.staticResponse, null, 2) : '{\n  "message": "hello"\n}',
  );
  const [statusCode, setStatusCode] = useState(endpoint?.statusCode ?? 200);
  const [latencyMs, setLatencyMs] = useState(endpoint?.latencyMs ?? 0);
  const [authRequired, setAuthRequired] = useState(endpoint?.authRequired ?? false);
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);

    let parsedResponse: unknown;
    try {
      parsedResponse = JSON.parse(staticResponse);
    } catch {
      setError("Response body must be valid JSON");
      return;
    }

    setPending(true);
    try {
      const payload = {
        method,
        path,
        description: description || undefined,
        responseMode: "STATIC" as const,
        staticResponse: parsedResponse,
        statusCode,
        latencyMs,
        authRequired,
      };
      if (isEdit && endpoint) {
        await apiFetch(`/api/projects/${slug}/endpoints/${endpoint.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch(`/api/projects/${slug}/endpoints`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      router.push(`/dashboard/${slug}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setPending(false);
    }
  }

  async function handleDelete() {
    if (!endpoint || !confirm("Delete this endpoint? This cannot be undone.")) return;
    setPending(true);
    try {
      await apiFetch(`/api/projects/${slug}/endpoints/${endpoint.id}`, { method: "DELETE" });
      router.push(`/dashboard/${slug}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete endpoint");
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-lg flex-col gap-3">
      <div className="flex gap-3">
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Method
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as typeof method)}
            className="rounded border border-neutral-300 px-3 py-2 text-sm"
          >
            {METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-1 flex-col gap-1 text-sm text-neutral-700">
          Path
          <input
            type="text"
            required
            value={path}
            onChange={(e) => setPath(e.target.value)}
            placeholder="/todos/:id"
            className="rounded border border-neutral-300 px-3 py-2 font-mono text-sm"
          />
        </label>
      </div>

      <label className="flex flex-col gap-1 text-sm text-neutral-700">
        Description (optional)
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="rounded border border-neutral-300 px-3 py-2 text-sm"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm text-neutral-700">
        Response body (JSON)
        <textarea
          value={staticResponse}
          onChange={(e) => setStaticResponse(e.target.value)}
          rows={8}
          className="rounded border border-neutral-300 px-3 py-2 font-mono text-sm"
        />
      </label>

      <div className="flex gap-3">
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Status code
          <input
            type="number"
            min={100}
            max={599}
            value={statusCode}
            onChange={(e) => setStatusCode(Number(e.target.value))}
            className="w-24 rounded border border-neutral-300 px-3 py-2 text-sm"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Simulated latency (ms)
          <input
            type="number"
            min={0}
            max={10000}
            value={latencyMs}
            onChange={(e) => setLatencyMs(Number(e.target.value))}
            className="w-32 rounded border border-neutral-300 px-3 py-2 text-sm"
          />
        </label>
      </div>

      <label className="flex items-center gap-2 text-sm text-neutral-700">
        <input type="checkbox" checked={authRequired} onChange={(e) => setAuthRequired(e.target.checked)} />
        Require an API key to call this endpoint
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="mt-1 flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="self-start rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {pending ? "Saving…" : isEdit ? "Save changes" : "Create endpoint"}
        </button>
        {isEdit && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={pending}
            className="text-sm text-red-600 hover:underline disabled:opacity-50"
          >
            Delete endpoint
          </button>
        )}
      </div>
    </form>
  );
}
