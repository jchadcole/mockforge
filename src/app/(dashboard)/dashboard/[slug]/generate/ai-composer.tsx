"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import type { ApiSpecDraft } from "@/lib/zod-schemas";

export function AIComposer({ slug }: { slug: string }) {
  const router = useRouter();
  const [description, setDescription] = useState("");
  const [draft, setDraft] = useState<ApiSpecDraft>();
  const [included, setIncluded] = useState<Set<number>>(new Set());
  const [refinement, setRefinement] = useState("");
  const [error, setError] = useState<string>();
  const [generating, setGenerating] = useState(false);
  const [creating, setCreating] = useState(false);

  async function generate(instruction: string, previousDraft?: ApiSpecDraft) {
    setError(undefined);
    setGenerating(true);
    try {
      const { draft: newDraft } = await apiFetch<{ draft: ApiSpecDraft }>("/api/ai/generate-spec", {
        method: "POST",
        body: JSON.stringify({ description: instruction, previousDraft }),
      });
      setDraft(newDraft);
      setIncluded(new Set(newDraft.endpoints.map((_, i) => i)));
      setRefinement("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate a spec");
    } finally {
      setGenerating(false);
    }
  }

  function toggle(index: number) {
    setIncluded((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  async function handleConfirm() {
    if (!draft) return;
    setError(undefined);
    setCreating(true);
    const indicesToCreate = [...included];
    const failedIndices = new Set<number>();
    const failures: string[] = [];

    for (const i of indicesToCreate) {
      const endpoint = draft.endpoints[i];
      if (!endpoint) continue;
      try {
        await apiFetch(`/api/projects/${slug}/endpoints`, {
          method: "POST",
          body: JSON.stringify({
            method: endpoint.method,
            // Defensive: the prompt asks Claude for :id-style params, but
            // normalize any {id}-style output too rather than trust it.
            path: endpoint.path.replace(/\{(\w+)\}/g, ":$1"),
            description: endpoint.description,
            responseMode: "STATIC",
            staticResponse: endpoint.sampleResponse,
            statusCode: 200,
            latencyMs: 0,
            authRequired: false,
          }),
        });
      } catch (err) {
        failedIndices.add(i);
        failures.push(`${endpoint.method} ${endpoint.path}: ${err instanceof Error ? err.message : "failed"}`);
      }
    }

    setCreating(false);

    if (failures.length === 0) {
      router.push(`/dashboard/${slug}`);
      router.refresh();
      return;
    }

    // Partial or total failure: stay put so the error is actually visible,
    // and narrow the checked set to just what still needs creating so
    // clicking "Create" again only retries the failures.
    setError(
      `${indicesToCreate.length - failures.length}/${indicesToCreate.length} endpoints created. Failures:\n${failures.join("\n")}`,
    );
    setIncluded(failedIndices);
    router.refresh();
  }

  if (!draft) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          generate(description);
        }}
        className="flex max-w-xl flex-col gap-3"
      >
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Describe the API you need
          <textarea
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            placeholder="A REST API for a todo list — id, title, done, dueDate. Support list, get, create, update, delete."
            className="rounded border border-neutral-300 px-3 py-2 text-sm"
          />
        </label>
        {error && <p className="whitespace-pre-wrap text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={generating}
          className="self-start rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {generating ? "Generating…" : "Generate"}
        </button>
      </form>
    );
  }

  return (
    <div className="flex max-w-xl flex-col gap-4">
      <p className="text-sm text-neutral-700">{draft.summary}</p>

      <ul className="flex flex-col gap-2">
        {draft.endpoints.map((endpoint, i) => (
          <li key={i} className="rounded border border-neutral-200 bg-white p-3">
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={included.has(i)}
                onChange={() => toggle(i)}
                className="mt-1"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-neutral-700">
                    {endpoint.method}
                  </span>
                  <code className="text-sm text-neutral-900">{endpoint.path}</code>
                </div>
                {endpoint.description && <p className="mt-1 text-sm text-neutral-500">{endpoint.description}</p>}
                <pre className="mt-2 max-h-40 overflow-auto rounded bg-neutral-50 p-2 text-xs text-neutral-700">
                  {JSON.stringify(endpoint.sampleResponse, null, 2)}
                </pre>
              </div>
            </label>
          </li>
        ))}
      </ul>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          generate(refinement, draft);
        }}
        className="flex items-end gap-2"
      >
        <label className="flex flex-1 flex-col gap-1 text-sm text-neutral-700">
          Ask for changes (optional)
          <input
            type="text"
            value={refinement}
            onChange={(e) => setRefinement(e.target.value)}
            placeholder="Add a PATCH endpoint for updating status"
            className="rounded border border-neutral-300 px-3 py-2 text-sm"
          />
        </label>
        <button
          type="submit"
          disabled={generating || !refinement}
          className="rounded border border-neutral-300 px-3 py-2 text-sm text-neutral-700 disabled:opacity-50"
        >
          {generating ? "Revising…" : "Revise"}
        </button>
      </form>

      {error && <p className="whitespace-pre-wrap text-sm text-red-600">{error}</p>}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleConfirm}
          disabled={creating || included.size === 0}
          className="self-start rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {creating ? "Creating…" : `Create ${included.size} endpoint${included.size === 1 ? "" : "s"}`}
        </button>
        <button
          type="button"
          onClick={() => setDraft(undefined)}
          className="text-sm text-neutral-500 hover:underline"
        >
          Start over
        </button>
      </div>
    </div>
  );
}
