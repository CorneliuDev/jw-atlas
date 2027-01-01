// src/app/dashboard/actions.ts
"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CONTENT_TYPES, CONTENT_TYPE_LIST } from "@/lib/content/contentTypes";

type ContentItem = {
  id: string;
  [key: string]: any;
};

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

      const resolved = await Promise.all(
        bookmarks.map(async (bookmark) => {
          const cfg = CONTENT_TYPES[bookmark.content_type as keyof typeof CONTENT_TYPES];
          if (!cfg) {
            return { ...bookmark, name: "(unknown)", description: "", status: "approved", visibility: "public" };
          }

          const { data } = await supabase
            .from(cfg.table)
            .select(`${cfg.titleColumn}, ${cfg.bodyColumn}, status, visibility`)
            .eq("id", bookmark.content_id)
            .single();

          const row = data as unknown as Record<string, string | null> | null;
          return {
            ...bookmark,
            name: row?.[cfg.titleColumn] ?? "(deleted)",
            description: row?.[cfg.bodyColumn] ?? "",
            status: row?.status ?? "deleted",
            visibility: row?.visibility ?? "public",
          };
        }),
      );

      return resolved;

    case "public-library": {
      const allContent = await Promise.all(
        CONTENT_TYPE_LIST.map(async (cfg) => {
          const { data, error } = await supabase
            .from(cfg.table)
            .select(`id, ${cfg.titleColumn}, ${cfg.bodyColumn}, status, visibility`)
            .eq("status", "approved")
            .eq("visibility", "public")
            .order("created_at", { ascending: false });

          if (error) {
            console.error(`[Public Library] Error fetching ${cfg.key}:`, error);
            return [];
          }

          return ((data ?? []) as unknown as Record<string, unknown>[]).map((item) => ({
            ...item,
            content_type: cfg.key,
            type: cfg.key,
          }));
        })
      );

      return allContent.flat();
    }

    case "moderation": {
      const fetched = await Promise.all(
        CONTENT_TYPE_LIST.filter((cfg) => cfg.hasStatus).map(async (cfg) => {
          const { data } = await supabase
            .from(cfg.table)
            .select(cfg.reviewSelect)
            .eq("status", "pending")
            .order("created_at", { ascending: false });

          return ((data ?? []) as unknown as Record<string, unknown>[]).map((item) => ({
            ...item,
            content_type: cfg.key,
            type: cfg.key,
          })) as unknown as ContentItem[];
        })
      );

      return fetched.flat();
    }

    case "user-management": {
      const { data: users, error } = await supabase.rpc("admin_list_users");
      if (error) {
        console.error("[User Management] admin_list_users failed:", error.message);
        return [];
      }
      return users || [];
    }

    default:
      return [];
  }
}
