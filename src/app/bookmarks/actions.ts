// src/app/bookmarks/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { getCurrentAppUser } from "@/lib/content/permissions";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type BookmarkableType =
  | "place"
  | "note"
  | "event"
  | "route"
  | "territory"
  | "person"
  | "tribe";

export async function addBookmark(
  contentType: BookmarkableType,
  contentId: string,
  collectionName = "My study trail"
) {
  const user = await getCurrentAppUser();
  if (!user) return { error: "Not logged in." };
  if (user.status === "banned") {
    return { error: "Account is banned." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("bookmarks").insert({
    user_id: user.id,
    content_type: contentType,
    content_id: contentId,
    collection_name: collectionName.trim() || "My study trail",
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "Already bookmarked in this collection." };
    }
    return { error: error.message };
  }

  revalidatePath("/bookmarks");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function addPlaceBookmark(
  contentId: string,
  _formData: FormData
): Promise<void> {
  void _formData;
  await addBookmark("place", contentId);
}

export async function removeBookmark(bookmarkId: string) {
  const user = await getCurrentAppUser();
  if (!user) return { error: "Not logged in." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("bookmarks")
    .delete()
    .eq("id", bookmarkId)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/bookmarks");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function moveBookmark(bookmarkId: string, targetCollection: string) {
  const user = await getCurrentAppUser();
  if (!user) return { error: "Not logged in." };
  const name = targetCollection.trim();
  if (!name) return { error: "Collection name is required." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("bookmarks")
    .update({ collection_name: name })
    .eq("id", bookmarkId)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/bookmarks");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function renameCollection(oldName: string, newName: string) {
  const user = await getCurrentAppUser();
  if (!user) return { error: "Not logged in." };
  const next = newName.trim();
  if (!next) return { error: "New name is required." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("bookmarks")
    .update({ collection_name: next })
    .eq("user_id", user.id)
    .eq("collection_name", oldName);

  if (error) return { error: error.message };

  revalidatePath("/bookmarks");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteCollection(collectionName: string) {
  const user = await getCurrentAppUser();
  if (!user) return { error: "Not logged in." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("bookmarks")
    .delete()
    .eq("user_id", user.id)
    .eq("collection_name", collectionName);

  if (error) return { error: error.message };

  revalidatePath("/bookmarks");
  revalidatePath("/dashboard");
  return { success: true };
}
