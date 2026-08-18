import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { logout } from "../(auth)/actions";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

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
        </nav>
        <div className="flex items-center gap-3 text-sm text-neutral-500">
          <span>{user?.email}</span>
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
