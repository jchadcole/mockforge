import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@prisma/client";

export type CurrentUser = { userId: string; email: string; profile: Profile };

// Returns null for: no Supabase session, or a session with no matching
// Profile row (e.g. an admin deleted the account -- the Supabase auth user
// can still hold a valid session, but they've lost all app access).
export async function getCurrentProfile(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const profile = await prisma.profile.findUnique({ where: { id: user.id } });
  if (!profile) return null;

  return { userId: user.id, email: user.email ?? profile.email, profile };
}

// Shared guard for every /api/admin/* route.
export async function requireAdmin(): Promise<CurrentUser | null> {
  const current = await getCurrentProfile();
  if (!current || current.profile.status !== "APPROVED" || current.profile.platformRole !== "ADMIN") {
    return null;
  }
  return current;
}

// Whether a brand-new signup should be auto-approved as admin: either
// they match ADMIN_BOOTSTRAP_EMAIL, or they are the very first account
// ever created (so the system can never lock itself out on a fresh DB).
export async function shouldBootstrapAsAdmin(email: string): Promise<boolean> {
  const bootstrapEmail = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
  if (bootstrapEmail && email.toLowerCase() === bootstrapEmail) return true;

  const existingCount = await prisma.profile.count();
  return existingCount === 0;
}
