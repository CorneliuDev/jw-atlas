// src/app/share/actions.ts
"use server";

import { randomBytes } from "crypto";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentAppUser } from "@/lib/content/permissions";
import { revalidatePath } from "next/cache";

export async function createShareLink(input: {
  kind: "item" | "collection";
  contentType?: string;
  contentId?: string;
  collectionName?: string;
}) {
  const user = await getCurrentAppUser();
  if (!user) return { error: "Not logged in." };
  if (user.status === "banned") return { error: "Your account is banned." };

  const token = randomBytes(16).toString("base64url");
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("share_links")
    .insert({
      token,
      kind: input.kind,
      content_type: input.kind === "item" ? input.contentType ?? null : null,
      content_id: input.kind === "item" ? input.contentId ?? null : null,
      collection_name:
        input.kind === "collection" ? input.collectionName ?? null : null,
      created_by: user.id,
    })
    .select("id, token")
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Failed to create share link." };
  }

  revalidatePath("/bookmarks");
  return { id: data.id, token: data.token, path: `/s/${data.token}` };
}

export async function revokeShareLink(id: string) {
  const user = await getCurrentAppUser();
  if (!user) return { error: "Not logged in." };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("share_links")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id)
    .select("id");

  if (error) return { error: error.message };
  if (!data || data.length === 0) {
    return { error: "Share link not found or not authorized." };
  }

  revalidatePath("/bookmarks");
  return { success: true };
}
