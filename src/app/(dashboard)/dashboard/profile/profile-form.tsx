"use client";

import { useActionState } from "react";
import { updateProfile, changePassword } from "./actions";
import type { Profile } from "@prisma/client";

export function ProfileForm({ profile }: { profile: Profile }) {
  const [profileState, profileAction, profilePending] = useActionState(updateProfile, undefined);
  const [passwordState, passwordAction, passwordPending] = useActionState(changePassword, undefined);

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h3 className="mb-3 text-sm font-semibold text-neutral-900">Profile</h3>
        <form action={profileAction} className="flex max-w-sm flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm text-neutral-700">
            Display name
            <input
              type="text"
              name="displayName"
              defaultValue={profile.displayName ?? ""}
              required
              className="rounded border border-neutral-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-neutral-700">
            Avatar URL
            <input
              type="url"
              name="avatarUrl"
              defaultValue={profile.avatarUrl ?? ""}
              placeholder="https://…"
              className="rounded border border-neutral-300 px-3 py-2 text-sm"
            />
          </label>
          {profileState?.error && <p className="text-sm text-red-600">{profileState.error}</p>}
          {profileState?.success && <p className="text-sm text-green-700">Saved.</p>}
          <button
            type="submit"
            disabled={profilePending}
            className="mt-1 self-start rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
          >
            {profilePending ? "Saving…" : "Save"}
          </button>
        </form>
      </section>

      <section>
        <h3 className="mb-3 text-sm font-semibold text-neutral-900">Change password</h3>
        <form action={passwordAction} className="flex max-w-sm flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm text-neutral-700">
            Current password
            <input
              type="password"
              name="currentPassword"
              required
              autoComplete="current-password"
              className="rounded border border-neutral-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-neutral-700">
            New password
            <input
              type="password"
              name="newPassword"
              required
              minLength={8}
              autoComplete="new-password"
              className="rounded border border-neutral-300 px-3 py-2 text-sm"
            />
          </label>
          {passwordState?.error && <p className="text-sm text-red-600">{passwordState.error}</p>}
          {passwordState?.success && <p className="text-sm text-green-700">Password updated.</p>}
          <button
            type="submit"
            disabled={passwordPending}
            className="mt-1 self-start rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
          >
            {passwordPending ? "Saving…" : "Update password"}
          </button>
        </form>
      </section>
    </div>
  );
}
