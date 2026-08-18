"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import type { Role } from "@prisma/client";

type KeySummary = {
  id: string;
  label: string;
  keyPrefix: string;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
};

export function ApiKeysPanel({ slug, keys, role }: { slug: string; keys: KeySummary[]; role: Role }) {
  const canManage = role === "OWNER";
  const router = useRouter();
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const [revealedKey, setRevealedKey] = useState<string>();

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    setPending(true);
    try {
      const { key } = await apiFetch<{ key: { raw: string } }>(`/api/projects/${slug}/keys`, {
        method: "POST",
        body: JSON.stringify({ label }),
      });
      setRevealedKey(key.raw);
      setLabel("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create key");
    } finally {
      setPending(false);
    }
  }

  async function handleRevoke(id: string) {
    if (!confirm("Revoke this key? Any caller using it will start getting 401s immediately.")) return;
    try {
      await apiFetch(`/api/projects/${slug}/keys/${id}`, { method: "DELETE" });
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to revoke key");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {revealedKey && (
        <div className="rounded border border-amber-300 bg-amber-50 p-3 text-sm">
          <p className="mb-1 font-medium text-amber-900">Copy this now — it will not be shown again.</p>
          <code className="break-all">{revealedKey}</code>
        </div>
      )}

      <ul className="divide-y divide-neutral-200 rounded border border-neutral-200 bg-white">
        {keys.length === 0 && <li className="p-3 text-sm text-neutral-500">No API keys yet.</li>}
        {keys.map((key) => (
          <li key={key.id} className="flex items-center justify-between gap-3 p-3 text-sm">
            <div>
              <p className="text-neutral-900">{key.label}</p>
              <p className="font-mono text-neutral-500">
                {key.keyPrefix}… {key.revokedAt && <span className="text-red-600">(revoked)</span>}
              </p>
            </div>
            {!key.revokedAt && canManage && (
              <button type="button" onClick={() => handleRevoke(key.id)} className="text-red-600 hover:underline">
                Revoke
              </button>
            )}
          </li>
        ))}
      </ul>

      {canManage && (
        <>
          <form onSubmit={handleCreate} className="flex max-w-md items-end gap-2">
            <label className="flex flex-1 flex-col gap-1 text-sm text-neutral-700">
              New key label
              <input
                type="text"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Postman testing"
                className="rounded border border-neutral-300 px-3 py-2 text-sm"
              />
            </label>
            <button
              type="submit"
              disabled={pending}
              className="rounded bg-neutral-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {pending ? "Creating…" : "Create key"}
            </button>
          </form>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </>
      )}
    </div>
  );
}
