"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import type { Project, Role } from "@prisma/client";

export function ProjectSettingsForm({ slug, project, role }: { slug: string; project: Project; role: Role }) {
  const router = useRouter();
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description ?? "");
  const [error, setError] = useState<string>();
  const [success, setSuccess] = useState(false);
  const [pending, setPending] = useState(false);

  const canEdit = role === "OWNER" || role === "EDITOR";
  const canDelete = role === "OWNER";

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    setSuccess(false);
    setPending(true);
    try {
      await apiFetch(`/api/projects/${slug}`, {
        method: "PATCH",
        body: JSON.stringify({ name, description: description || undefined }),
      });
      setSuccess(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setPending(false);
    }
  }

  async function handleDelete() {
    if (!confirm(`Delete "${project.name}"? This deletes every endpoint, key, and log for this project.`)) return;
    setPending(true);
    try {
      await apiFetch(`/api/projects/${slug}`, { method: "DELETE" });
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete project");
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="flex max-w-md flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm text-neutral-700">
        Name
        <input
          type="text"
          required
          disabled={!canEdit}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded border border-neutral-300 px-3 py-2 text-sm disabled:bg-neutral-100"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm text-neutral-700">
        Description
        <textarea
          disabled={!canEdit}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="rounded border border-neutral-300 px-3 py-2 text-sm disabled:bg-neutral-100"
        />
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {success && <p className="text-sm text-green-700">Saved.</p>}
      {canEdit && (
        <div className="mt-1 flex items-center gap-3">
          <button
            type="submit"
            disabled={pending}
            className="self-start rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
          >
            {pending ? "Saving…" : "Save"}
          </button>
          {canDelete && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={pending}
              className="text-sm text-red-600 hover:underline disabled:opacity-50"
            >
              Delete project
            </button>
          )}
        </div>
      )}
    </form>
  );
}
