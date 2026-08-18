import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import type { Project, Role } from "@prisma/client";

const ROLE_RANK: Record<Role, number> = { VIEWER: 0, EDITOR: 1, OWNER: 2 };

export type ProjectAccess =
  | { ok: true; userId: string; project: Project; role: Role }
  | { ok: false; status: 401 | 403 | 404 };

// Shared authorization check for every /api/projects/[slug]* route: confirms
// the caller is signed in, the project exists, and their membership role
// meets `minRole`. There is no Postgres RLS behind this (see PLAN.md /
// dashboard/page.tsx notes) -- every project-scoped route must call this.
export async function requireProjectAccess(slug: string, minRole: Role = "VIEWER"): Promise<ProjectAccess> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, status: 401 };
  }

  const project = await prisma.project.findUnique({
    where: { slug },
    include: { members: { where: { userId: user.id } } },
  });
  if (!project) {
    return { ok: false, status: 404 };
  }

  const membership = project.members[0];
  if (!membership || ROLE_RANK[membership.role] < ROLE_RANK[minRole]) {
    return { ok: false, status: 403 };
  }

  return { ok: true, userId: user.id, project, role: membership.role };
}
