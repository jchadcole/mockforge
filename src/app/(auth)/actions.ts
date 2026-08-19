"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { shouldBootstrapAsAdmin } from "@/lib/auth";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export type AuthActionState = { error?: string } | undefined;

export async function login(_prevState: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const parsed = credentialsSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return { error: error.message };
  }

  redirect("/dashboard");
}

export async function signup(_prevState: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const parsed = credentialsSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp(parsed.data);
  if (error) {
    return { error: error.message };
  }
  if (!data.user) {
    return { error: "Sign up failed — please try again." };
  }

  // Supabase Auth owns credentials; MockForge's control-plane tables
  // (Project, ProjectMember, etc.) reference Profile.id, so mirror the new
  // user into our own DB right away rather than via a separate DB trigger.
  // Checked before creating the row: whether this is the very first
  // account ever, or matches ADMIN_BOOTSTRAP_EMAIL.
  const isBootstrapAdmin = await shouldBootstrapAsAdmin(parsed.data.email);
  await prisma.profile.upsert({
    where: { id: data.user.id },
    create: {
      id: data.user.id,
      email: parsed.data.email,
      ...(isBootstrapAdmin ? { platformRole: "ADMIN" as const, status: "APPROVED" as const } : {}),
    },
    update: {},
  });

  if (!data.session) {
    return { error: "Check your email to confirm your account, then log in." };
  }

  if (!isBootstrapAdmin) {
    return { error: "Account created. An admin needs to approve you before you can log in." };
  }

  redirect("/dashboard");
}

export type ResetRequestState = { error?: string; success?: boolean };

export async function requestPasswordReset(
  _prevState: ResetRequestState | undefined,
  formData: FormData,
): Promise<ResetRequestState> {
  const email = formData.get("email");
  const parsed = z.string().email().safeParse(email);
  if (!parsed.success) {
    return { error: "Enter a valid email address" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/reset-password/confirm`,
  });
  if (error) {
    return { error: error.message };
  }

  return { success: true };
}

export type UpdatePasswordState = { error?: string };

export async function updatePassword(
  _prevState: UpdatePasswordState | undefined,
  formData: FormData,
): Promise<UpdatePasswordState> {
  const parsed = z.string().min(8, "Password must be at least 8 characters").safeParse(formData.get("password"));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid password" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data });
  if (error) {
    return { error: error.message };
  }

  redirect("/dashboard");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
