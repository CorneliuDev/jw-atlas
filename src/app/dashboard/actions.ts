// src/app/dashboard/actions.ts
"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function fetchSection(section: string, userId: string) {
  const supabase = await createSupabaseServerClient();

  switch (section) {
    case "places":
      const { data: places } = await supabase
        .from("places")
        .select("id, name, description, status, visibility, confidence, latitude, longitude, source_reference, source_url, scripture_reference")
        .eq("created_by", userId)
        .order("created_at", { ascending: false });
      return places;

    case "notes":
      const { data: notes } = await supabase
        .from("notes")
        .select("id, title, body, status, visibility, date_display")
        .eq("created_by", userId)
        .order("created_at", { ascending: false });
      return notes;

    case "territories":
      const { data: territories } = await supabase
        .from("territories")
        .select("id, name, description, status, visibility, date_sort_start, date_sort_end, scripture_reference")
        .eq("created_by", userId)
        .order("created_at", { ascending: false });
      return territories;

    case "routes":
      const { data: routes } = await supabase
        .from("routes")
        .select("id, name, description, status, visibility, date_sort_start, date_sort_end, scripture_reference")
        .eq("created_by", userId)
        .order("created_at", { ascending: false });
      return routes;

    case "people":
      const { data: people } = await supabase
        .from("people")
        .select("id, name, description, status, visibility, birth_date_sort, death_date_sort")
        .eq("created_by", userId)
        .order("created_at", { ascending: false });
      return people;

    case "tribes":
      const { data: tribes } = await supabase
        .from("tribes")
        .select("id, name, description, status, visibility")
        .eq("created_by", userId)
        .order("created_at", { ascending: false });
      return tribes;

    case "bookmarks":
      const { data: bookmarks } = await supabase
        .from("bookmarks")
        .select("id, content_type, content_id, collection_name, created_at")
        .eq("user_id", userId)
        .order("collection_name")
        .order("created_at", { ascending: false });

      // Resolve bookmarked content names
      if (!bookmarks) return [];

      const TABLE_BY_TYPE: Record<string, string> = {
        place: "places",
        note: "notes",
        route: "routes",
        territory: "territories",
        person: "people",
        tribe: "tribes",
      };

      const resolved = await Promise.all(
        bookmarks.map(async (bookmark) => {
          const table = TABLE_BY_TYPE[bookmark.content_type];
          if (!table) return { ...bookmark, name: "(unknown)", description: "", status: "approved", visibility: "public" };

          const { data } = await supabase
            .from(table)
            .select("name, description, status, visibility")
            .eq("id", bookmark.content_id)
            .single();

          return {
            ...bookmark,
            name: data?.name ?? "(deleted)",
            description: data?.description || "",
            status: data?.status || "approved",
            visibility: data?.visibility || "public",
          };
        }),
      );

      return resolved;

    default:
      return [];
  }
}
