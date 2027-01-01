// src/app/admin/users/actions.ts
"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  getCurrentAppUser,
  canModerateContent,
} from "@/lib/content/permissions";
import { revalidatePath } from "next/cache";

const ASSIGNABLE_ROLES = ["user", "contributor", "admin"] as const;
type Role = (typeof ASSIGNABLE_ROLES)[number];

export async function changeUserRole(targetUserId: string, newRole: Role) {
  const admin = await getCurrentAppUser();
  if (!admin || !canModerateContent(admin)) {
    throw new Error("Not authorized.");
  }

  if (!ASSIGNABLE_ROLES.includes(newRole)) {
    throw new Error("Invalid role.");
  }

  if (targetUserId === admin.id) {
    throw new Error("You can't change your own role.");
  }

  const supabase = await createSupabaseServerClient();

  const { data: target, error: fetchError } = await supabase
    .from("users")
    .select("role")
    .eq("id", targetUserId)
    .single();

  if (fetchError || !target) throw new Error("User not found.");

  if (target.role === newRole) return;

  // .select("id") lets us detect an update that RLS silently filtered to 0 rows.
  const { data: updated, error: updateError } = await supabase
    .from("users")
    .update({ role: newRole })
    .eq("id", targetUserId)
    .select("id");

  if (updateError) throw new Error(updateError.message);
  if (!updated || updated.length === 0) {
    throw new Error("Role was not changed (no permission, or user not found).");
  }

  // Per spec §6.3: log who changed whose role, and when.
  const { error: logError } = await supabase.from("role_change_log").insert({
    target_user_id: targetUserId,
    changed_by: admin.id,
    old_role: target.role,
    new_role: newRole,
  });

  if (logError) {
    throw new Error(
      `Role changed, but the audit log entry failed: ${logError.message}`
    );
  }

  revalidatePath("/admin/users");
  revalidatePath("/dashboard");
}
