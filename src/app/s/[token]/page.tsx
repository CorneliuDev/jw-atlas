// src/app/s/[token]/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CONTENT_TYPES, type ContentTypeKey } from "@/lib/content/contentTypes";

export const metadata: Metadata = {
  title: "Shared JW Atlas item",
  robots: { index: false, follow: false },
};

interface SharedItem {
  content_type: string;
  id: string;
  title: string;
  description?: string | null;
  date_display?: string | null;
  scripture_reference?: string | null;
  source_reference?: string | null;
  source_url?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

type SharedPayload =
  | { kind: "item"; item: SharedItem }
  | {
      kind: "collection";
      collection_name: string;
      items: SharedItem[];
      unavailable_count: number;
    };

export default async function SharedContentPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const supabase = await createSupabaseServerClient();

  const { data } = await supabase.rpc("get_shared_content", { p_token: token });
  const payload = data as SharedPayload | null;

  if (!payload) {
    return (
      <main className="p-8 font-sans max-w-xl mx-auto text-clay-900">
        <h1 className="text-2xl font-semibold mb-2">Link unavailable</h1>
        <p className="text-sm text-clay-600 mb-4">
          This share link is invalid, has been revoked, or the item is not publicly available.
        </p>
        <Link href="/" className="text-sm underline text-clay-700">
          Open JW Atlas
        </Link>
      </main>
    );
  }

  const renderItem = (item: SharedItem) => {
    const cfg = CONTENT_TYPES[item.content_type as ContentTypeKey];
    const mapLink =
      cfg?.mapFocusParam ? `/?${cfg.mapFocusParam}=${item.id}` : null;

    return (
      <article
        key={`${item.content_type}:${item.id}`}
        className="rounded-xl border border-clay-200 bg-white p-5 space-y-2"
      >
        <span className="inline-block text-xs font-medium px-2 py-0.5 rounded-full bg-clay-100 text-clay-800">
          {cfg?.label ?? item.content_type}
        </span>
        <h2 className="text-lg font-semibold text-clay-900">{item.title}</h2>
        {item.date_display && (
          <p className="text-xs text-clay-600">{item.date_display}</p>
        )}
        {item.scripture_reference && (
          <p className="text-xs text-clay-600">{item.scripture_reference}</p>
        )}
        {item.description && (
          <p className="text-sm text-clay-700 whitespace-pre-wrap">{item.description}</p>
        )}
        {typeof item.latitude === "number" && typeof item.longitude === "number" && (
          <p className="text-xs text-clay-500">
            Coordinates: {item.latitude.toFixed(4)}, {item.longitude.toFixed(4)}
          </p>
        )}
        {item.source_reference && (
          <p className="text-xs text-clay-500">Source: {item.source_reference}</p>
        )}
        {item.source_url && (
          <p className="text-xs">
            <a
              href={item.source_url}
              target="_blank"
              rel="noreferrer"
              className="underline text-clay-700"
            >
              View source
            </a>
          </p>
        )}
        {mapLink && (
          <div className="pt-2">
            <Link href={mapLink} className="text-sm underline text-clay-700">
              Open on the map
            </Link>
          </div>
        )}
      </article>
    );
  };

  return (
    <main className="p-8 font-sans max-w-2xl mx-auto text-clay-900 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">
          {payload.kind === "collection"
            ? payload.collection_name
            : payload.item.title}
        </h1>
        <Link href="/" className="text-sm underline text-clay-700">
          Open JW Atlas
        </Link>
      </div>

      {payload.kind === "item" ? (
        renderItem(payload.item)
      ) : (
        <div className="space-y-4">
          {payload.items.map(renderItem)}
          {payload.unavailable_count > 0 && (
            <p className="text-xs text-clay-500">
              {payload.unavailable_count} item(s) in this study trail are pending or unavailable and are not shown publicly.
            </p>
          )}
        </div>
      )}
    </main>
  );
}
