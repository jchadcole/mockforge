"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import type { PlatformRole, AccountStatus } from "@prisma/client";

type UserRow = {
  id: string;
  email: string;
  displayName: string | null;
  platformRole: PlatformRole;
  status: AccountStatus;
  createdAt: string;
};

export function AdminUsersTable({ users, currentUserId }: { users: UserRow[]; currentUserId: string }) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string>();
  const [notice, setNotice] = useState<{ id: string; text: string }>();
  const [error, setError] = useState<string>();

  async function updateUser(id: string, data: { status?: AccountStatus; platformRole?: PlatformRole }) {
    setError(undefined);
    setPendingId(id);
    try {
      await apiFetch(`/api/admin/users/${id}`, { method: "PATCH", body: JSON.stringify(data) });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setPendingId(undefined);
    }
  }

  async function handleDelete(id: string, email: string) {
    if (!confirm(`Delete ${email}? This removes their access to every project. This cannot be undone.`)) return;
    setError(undefined);
    setPendingId(id);
    try {
      await apiFetch(`/api/admin/users/${id}`, { method: "DELETE" });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setPendingId(undefined);
    }
  }

  async function handleResetPassword(id: string) {
    setError(undefined);
    setPendingId(id);
    try {
      await apiFetch(`/api/admin/users/${id}/reset-password`, { method: "POST" });
      setNotice({ id, text: "Reset email sent" });
      setTimeout(() => setNotice((current) => (current?.id === id ? undefined : current)), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send reset email");
    } finally {
      setPendingId(undefined);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {error && <p className="text-sm text-red-600">{error}</p>}
      <ul className="divide-y divide-neutral-200 rounded border border-neutral-200 bg-white">
        {users.map((u) => {
          const isSelf = u.id === currentUserId;
          const busy = pendingId === u.id;
          return (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="text-sm text-neutral-900">
                  {u.displayName || u.email}
                  {isSelf && <span className="ml-2 text-xs text-neutral-400">(you)</span>}
                </p>
                <p className="text-sm text-neutral-500">{u.email}</p>
                <p className="mt-1 text-xs text-neutral-400">
                  Joined {new Date(u.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {u.status === "PENDING" ? (
                  <>
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">Pending</span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => updateUser(u.id, { status: "APPROVED" })}
                      className="rounded bg-neutral-900 px-2.5 py-1 text-xs font-medium text-white disabled:opacity-50"
                    >
                      Approve
                    </button>
                  </>
                ) : (
                  <select
                    value={u.platformRole}
                    disabled={busy || isSelf}
                    onChange={(e) => updateUser(u.id, { platformRole: e.target.value as PlatformRole })}
                    className="rounded border border-neutral-300 px-2 py-1 text-xs"
                  >
                    <option value="USER">User</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleResetPassword(u.id)}
                  className="text-xs text-neutral-600 hover:underline disabled:opacity-50"
                >
                  {notice?.id === u.id ? notice.text : "Reset password"}
                </button>
                {!isSelf && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDelete(u.id, u.email)}
                    className="text-xs text-red-600 hover:underline disabled:opacity-50"
                  >
                    Delete
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
