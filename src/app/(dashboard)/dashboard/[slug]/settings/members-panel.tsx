"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import type { ProjectMember, Profile, Role } from "@prisma/client";

type MemberWithProfile = ProjectMember & { member: Profile };

export function MembersPanel({
  slug,
  members,
  role,
  ownerId,
}: {
  slug: string;
  members: MemberWithProfile[];
  role: Role;
  ownerId: string;
}) {
  const router = useRouter();
  const isOwner = role === "OWNER";

  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"EDITOR" | "VIEWER">("EDITOR");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const [pendingUserId, setPendingUserId] = useState<string>();

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    setPending(true);
    try {
      await apiFetch(`/api/projects/${slug}/members`, {
        method: "POST",
        body: JSON.stringify({ email, role: inviteRole }),
      });
      setEmail("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add member");
    } finally {
      setPending(false);
    }
  }

  async function handleRoleChange(userId: string, newRole: "EDITOR" | "VIEWER") {
    setPendingUserId(userId);
    try {
      await apiFetch(`/api/projects/${slug}/members/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ role: newRole }),
      });
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to update role");
    } finally {
      setPendingUserId(undefined);
    }
  }

  async function handleRemove(userId: string) {
    if (!confirm("Remove this member from the project?")) return;
    setPendingUserId(userId);
    try {
      await apiFetch(`/api/projects/${slug}/members/${userId}`, { method: "DELETE" });
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to remove member");
    } finally {
      setPendingUserId(undefined);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="divide-y divide-neutral-200 rounded border border-neutral-200 bg-white">
        {members.map(({ member, role: memberRole, userId }) => (
          <li key={userId} className="flex items-center justify-between gap-3 p-3 text-sm">
            <div>
              <p className="text-neutral-900">{member.displayName || member.email}</p>
              <p className="text-neutral-500">{member.email}</p>
            </div>
            <div className="flex items-center gap-2">
              {isOwner && userId !== ownerId ? (
                <select
                  value={memberRole}
                  disabled={pendingUserId === userId}
                  onChange={(e) => handleRoleChange(userId, e.target.value as "EDITOR" | "VIEWER")}
                  className="rounded border border-neutral-300 px-2 py-1 text-sm"
                >
                  <option value="EDITOR">Editor</option>
                  <option value="VIEWER">Viewer</option>
                </select>
              ) : (
                <span className="text-neutral-500">{userId === ownerId ? "Owner" : memberRole}</span>
              )}
              {isOwner && userId !== ownerId && (
                <button
                  type="button"
                  onClick={() => handleRemove(userId)}
                  disabled={pendingUserId === userId}
                  className="text-red-600 hover:underline disabled:opacity-50"
                >
                  Remove
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      {isOwner && (
        <form onSubmit={handleInvite} className="flex max-w-md items-end gap-2">
          <label className="flex flex-1 flex-col gap-1 text-sm text-neutral-700">
            Add member by email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teammate@company.com"
              className="rounded border border-neutral-300 px-3 py-2 text-sm"
            />
          </label>
          <select
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as "EDITOR" | "VIEWER")}
            className="rounded border border-neutral-300 px-2 py-2 text-sm"
          >
            <option value="EDITOR">Editor</option>
            <option value="VIEWER">Viewer</option>
          </select>
          <button
            type="submit"
            disabled={pending}
            className="rounded bg-neutral-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {pending ? "Adding…" : "Add"}
          </button>
        </form>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {isOwner && (
        <p className="text-xs text-neutral-400">They need an existing MockForge account (i.e. have signed up already).</p>
      )}
    </div>
  );
}
