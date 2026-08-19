import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminUsersTable } from "./admin-users-table";

export default async function AdminPage() {
  const admin = await requireAdmin();
  if (!admin) {
    notFound();
  }

  const users = await prisma.profile.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "asc" }],
  });

  const pendingCount = users.filter((u) => u.status === "PENDING").length;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold text-neutral-900">Admin</h2>
        <p className="text-sm text-neutral-500">
          {users.length} user{users.length === 1 ? "" : "s"}
          {pendingCount > 0 && ` — ${pendingCount} pending approval`}
        </p>
      </div>

      <AdminUsersTable
        currentUserId={admin.userId}
        users={users.map((u) => ({
          id: u.id,
          email: u.email,
          displayName: u.displayName,
          platformRole: u.platformRole,
          status: u.status,
          createdAt: u.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
