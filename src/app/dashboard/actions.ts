// src/app/dashboard/actions.ts
"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";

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

    case "public-library": {
      // Fetch all approved+public content across all types
      const TABLE_BY_TYPE: Record<string, string> = {
        place: "places",
        note: "notes",
        route: "routes",
        territory: "territories",
        person: "people",
        tribe: "tribes",
      };

      const allContent = await Promise.all(
        Object.entries(TABLE_BY_TYPE).map(async ([type, table]) => {
          console.log(`[Public Library] Fetching ${type} from table ${table}`);
          
          // First, try to get count of approved records
          const { data: approvedCount } = await supabase
            .from(table)
            .select("id", { count: "exact" })
            .eq("status", "approved");
          
          console.log(`[Public Library] ${type}: ${approvedCount?.length || 0} approved total`);
          
          // Now check approved + public
          const { data, error } = await supabase
            .from(table)
            .select("id, name, title, description, body, status, visibility")
            .eq("status", "approved")
            .eq("visibility", "public")
            .order("created_at", { ascending: false });

          console.log(`[Public Library] ${type} query result:`, {
            error: error ? error.message : null,
            dataCount: data ? data.length : 0,
            sampleRow: data && data.length > 0 ? { status: data[0].status, visibility: data[0].visibility, id: data[0].id, name: data[0].name || data[0].title } : null,
          });

          if (error) {
            console.error(`[Public Library] Error fetching ${type}:`, error);
            return [];
          }

          return (data || []).map((item) => ({
            ...item,
            content_type: type,
            type,
          }));
        })
      );

      const flatContent = allContent.flat();
      console.log(`[Public Library] Total items from all types:`, flatContent.length);
      return flatContent;
    }

    case "moderation": {
      // Fetch pending places and notes for moderation
      const { data: pendingPlaces } = await supabase
        .from("places")
        .select("id, name, description, latitude, longitude, status, visibility, created_by, created_at")
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      const { data: pendingNotes } = await supabase
        .from("notes")
        .select("id, title, body, date_display, status, visibility, created_by, created_at")
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      const combined: ContentItem[] = [];

      (pendingPlaces || []).forEach((place) => {
        combined.push({
          ...place,
          content_type: "place",
          type: "place",
        } as ContentItem);
      });

      (pendingNotes || []).forEach((note) => {
        combined.push({
          ...note,
          content_type: "note",
          type: "note",
        } as ContentItem);
      });

      return combined;
    }

    case "user-management": {
      // Fetch all users for admin management
      const { data: users } = await supabase
        .from("users")
        .select("id, email, display_name, role, status")
        .order("created_at", { ascending: false });
      return users || [];
    }

    default:
      return [];
  }
}
