import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type RouteParams = { params: Promise<{ userId: string }> };

// POST /api/admin/users/[userId]/reset-password — sends the target user the
// normal "set a new password" email. Admins never see or set the password
// directly (would need the Supabase service-role key, not wired up).
export async function POST(_request: Request, { params }: RouteParams) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const { userId } = await params;

  const target = await prisma.profile.findUnique({ where: { id: userId } });
  if (!target) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(target.email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/reset-password/confirm`,
  });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
