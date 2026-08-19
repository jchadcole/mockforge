import Link from "next/link";
import { getCurrentProfile } from "@/lib/auth";
import { logout } from "../(auth)/actions";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const current = await getCurrentProfile();

  // Middleware already redirects a fully unauthenticated visitor to
  // /login. Reaching here with no matching Profile means an admin
  // deleted this account while the Supabase session was still valid.
  if (!current) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-neutral-50 p-4">
        <div className="w-full max-w-sm rounded-lg border border-neutral-200 bg-white p-6 text-center shadow-sm">
          <h1 className="mb-2 text-lg font-semibold text-neutral-900">Account removed</h1>
          <p className="mb-4 text-sm text-neutral-500">
            Your account no longer exists. Contact an administrator if you think this is a mistake.
          </p>
          <form action={logout}>
            <button type="submit" className="text-sm text-neutral-700 underline">
              Log out
            </button>
          </form>
        </div>
      </main>
    );
  }

  const { profile } = current;

  if (profile.status !== "APPROVED") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-neutral-50 p-4">
        <div className="w-full max-w-sm rounded-lg border border-neutral-200 bg-white p-6 text-center shadow-sm">
          <h1 className="mb-2 text-lg font-semibold text-neutral-900">Pending approval</h1>
          <p className="mb-4 text-sm text-neutral-500">
            Your account ({profile.email}) is waiting on an administrator to approve it before you can use
            MockForge.
          </p>
          <form action={logout}>
            <button type="submit" className="text-sm text-neutral-700 underline">
              Log out
            </button>
          </form>
        </div>
      </main>
    );
  }

  const initial = (profile.displayName ?? profile.email).charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-6 py-3">
        <nav className="flex items-center gap-4 text-sm font-medium text-neutral-700">
          <Link href="/dashboard">MockForge</Link>
          <Link href="/dashboard" className="text-neutral-500 hover:text-neutral-900">
            Projects
          </Link>
          <Link href="/dashboard/profile" className="text-neutral-500 hover:text-neutral-900">
            Profile
          </Link>
          {profile.platformRole === "ADMIN" && (
            <Link href="/dashboard/admin" className="text-neutral-500 hover:text-neutral-900">
              Admin
            </Link>
          )}
        </nav>
        <div className="flex items-center gap-3 text-sm text-neutral-500">
          {profile.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- arbitrary user-provided URL, not a local/optimizable asset
            <img
              src={profile.avatarUrl}
              alt=""
              className="h-6 w-6 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-xs font-medium text-neutral-600">
              {initial}
            </span>
          )}
          <span>{profile.email}</span>
          <form action={logout}>
            <button type="submit" className="hover:text-neutral-900 hover:underline">
              Log out
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-4xl p-6">{children}</main>
    </div>
  );
}
