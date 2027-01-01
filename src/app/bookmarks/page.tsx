// src/app/bookmarks/page.tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAppUser } from "@/lib/content/permissions";
import { CONTENT_TYPES, type ContentTypeKey } from "@/lib/content/contentTypes";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import ShareButton from "@/components/ShareButton";
import {
  deleteCollection,
  moveBookmark,
  removeBookmark,
  renameCollection,
} from "./actions";

export default async function BookmarksPage() {
  const user = await getCurrentAppUser();
  if (!user) redirect("/login");

  const supabase = await createSupabaseServerClient();
  const { data: bookmarks } = await supabase
    .from("bookmarks")
    .select("id, content_type, content_id, collection_name, created_at")
    .eq("user_id", user.id)
    .order("collection_name")
    .order("created_at", { ascending: false });

  const resolved = await Promise.all(
    (bookmarks ?? []).map(async (bookmark) => {
      const cfg = CONTENT_TYPES[bookmark.content_type as ContentTypeKey];
      if (!cfg) {
        return {
          ...bookmark,
          title: "(unknown type)",
          label: bookmark.content_type,
          status: "unknown",
          href: null as string | null,
        };
      }

      const { data } = await supabase
        .from(cfg.table)
        .select(`${cfg.titleColumn}, status`)
        .eq("id", bookmark.content_id)
        .single();

      const row = data as unknown as Record<string, string | null> | null;
      return {
        ...bookmark,
        title: row?.[cfg.titleColumn] ?? "(deleted)",
        label: cfg.label,
        status: row?.status ?? "deleted",
        href: row ? cfg.detailHref(bookmark.content_id) : null,
      };
    })
  );

  const grouped = resolved.reduce<Record<string, typeof resolved>>(
    (groups, bookmark) => {
      (groups[bookmark.collection_name] ??= []).push(bookmark);
      return groups;
    },
    {}
  );

  const collectionNames = Object.keys(grouped);

  return (
    <main className="p-8 font-sans max-w-3xl mx-auto text-clay-900 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">My study trails</h1>
        <p className="text-sm text-clay-600 mt-1">
          <Link href="/dashboard" className="underline">Dashboard</Link>
          {" · "}
          <Link href="/" className="underline">Back to map</Link>
        </p>
      </div>

      {collectionNames.length === 0 && (
        <p className="text-sm text-clay-600">No bookmarks yet.</p>
      )}

      {collectionNames.map((collectionName) => {
        const items = grouped[collectionName];
        return (
          <section
            key={collectionName}
            className="rounded-xl border border-clay-200 bg-white p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">{collectionName}</h2>
              <div className="flex flex-wrap items-center gap-2">
                <ShareButton
                  kind="collection"
                  collectionName={collectionName}
                  label="Share trail"
                />
                <form
                  action={async (formData) => {
                    "use server";
                    const next = String(formData.get("newName") ?? "");
                    await renameCollection(collectionName, next);
                  }}
                  className="inline-flex items-center gap-1"
                >
                  <input
                    name="newName"
                    type="text"
                    placeholder="Rename trail"
                    className="px-2 py-1 text-xs rounded border border-clay-200 w-28"
                  />
                  <button
                    type="submit"
                    className="px-2 py-1 text-xs rounded border border-clay-300 hover:bg-clay-50"
                  >
                    Rename
                  </button>
                </form>
                <form
                  action={async () => {
                    "use server";
                    await deleteCollection(collectionName);
                  }}
                >
                  <button
                    type="submit"
                    className="px-2 py-1 text-xs rounded border border-red-200 text-red-700 hover:bg-red-50"
                  >
                    Delete trail
                  </button>
                </form>
              </div>
            </div>

            <ul className="divide-y divide-clay-100">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="py-2 flex flex-wrap items-center justify-between gap-2 text-sm"
                >
                  <div>
                    <span className="text-xs px-1.5 py-0.5 rounded bg-clay-100 text-clay-800 mr-2">
                      {item.label}
                    </span>
                    {item.href ? (
                      <Link href={item.href} className="underline">
                        {item.title}
                      </Link>
                    ) : (
                      <span className="text-clay-500">{item.title}</span>
                    )}
                    {item.status !== "approved" && (
                      <span className="ml-2 text-xs text-amber-700">
                        ({item.status})
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <form
                      action={async (formData) => {
                        "use server";
                        const target = String(formData.get("target") ?? "");
                        await moveBookmark(item.id, target);
                      }}
                      className="inline-flex items-center gap-1"
                    >
                      <input
                        name="target"
                        type="text"
                        placeholder="Move to..."
                        className="px-2 py-0.5 text-xs rounded border border-clay-200 w-24"
                      />
                      <button
                        type="submit"
                        className="px-2 py-0.5 text-xs rounded border border-clay-300 hover:bg-clay-50"
                      >
                        Move
                      </button>
                    </form>
                    <form
                      action={async () => {
                        "use server";
                        await removeBookmark(item.id);
                      }}
                    >
                      <button
                        type="submit"
                        className="text-xs text-red-700 hover:underline"
                      >
                        Remove
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
