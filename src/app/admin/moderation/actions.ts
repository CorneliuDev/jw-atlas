// src/app/admin/moderation/actions.ts
"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentAppUser, canModerateContent } from "@/lib/content/permissions";
import { resolveContentType } from "@/lib/content/contentTypes";
import { revalidatePath } from "next/cache";

export async function approveContent(contentType: string, id: string) {
  const user = await getCurrentAppUser();
  if (!canModerateContent(user)) {
    throw new Error("Not authorized to moderate content.");
  }

  const config = resolveContentType(contentType);
  if (!config || !config.hasStatus) {
    throw new Error(`Unsupported content type for moderation: ${contentType}`);
  }

  const supabase = await createSupabaseServerClient();
  const { data: content } = await supabase
    .from(config.table)
    .select(`id, ${config.titleColumn}, created_by`)
    .eq("id", id)
    .single();

  const { data: updated, error } = await supabase
    .from(config.table)
    .update({ status: "approved" })
    .eq("id", id)
    .select("id");

  if (error) throw new Error(error.message);
  if (!updated || updated.length === 0) {
    throw new Error("Item was not approved (no permission or not found).");
  }

  if (content) {
    const row = content as unknown as Record<string, string | null>;
    const label = row[config.titleColumn] ?? "your submission";
    if (row.created_by) {
      await supabase.from("notifications").insert({
        user_id: row.created_by,
        type: "submission_approved",
        message: `"${label}" was approved and is now live.`,
      });
    }
  }

  revalidatePath("/admin/moderation");
  revalidatePath("/dashboard");
}

export async function rejectContent(
  contentType: string,
  id: string,
  reason: string
) {
  const user = await getCurrentAppUser();
  if (!canModerateContent(user)) {
    throw new Error("Not authorized to moderate content.");
  }

  const config = resolveContentType(contentType);
  if (!config || !config.hasStatus) {
    throw new Error(`Unsupported content type for moderation: ${contentType}`);
  }

  const supabase = await createSupabaseServerClient();
  const { data: content } = await supabase
    .from(config.table)
    .select(`id, ${config.titleColumn}, created_by`)
    .eq("id", id)
    .single();

  const { data: updated, error } = await supabase
    .from(config.table)
    .update({ status: "rejected" })
    .eq("id", id)
    .select("id");

  if (error) throw new Error(error.message);
  if (!updated || updated.length === 0) {
    throw new Error("Item was not rejected (no permission or not found).");
  }

  if (content) {
    const row = content as unknown as Record<string, string | null>;
    const label = row[config.titleColumn] ?? "your submission";
    if (row.created_by) {
      await supabase.from("notifications").insert({
        user_id: row.created_by,
        type: "submission_rejected",
        message: `"${label}" was rejected.`,
        reason: reason.trim() || null,
      });
    }
  }

  revalidatePath("/admin/moderation");
  revalidatePath("/dashboard");
}

export async function bulkModerateContent(
  items: { contentType: string; id: string }[],
  action: "approve" | "reject",
  reason = ""
) {
  for (const item of items) {
    if (action === "approve") {
      await approveContent(item.contentType, item.id);
    } else {
      await rejectContent(item.contentType, item.id, reason);
    }
  }
}
