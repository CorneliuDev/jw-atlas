// src/app/tribes/[id]/page.tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import BookmarkButton from "@/components/BookmarkButton";
import ShareButton from "@/components/ShareButton";

export default async function TribeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  const { data: tribe } = await supabase
    .from("tribes")
    .select("id, name, description")
    .eq("id", id)
    .eq("status", "approved")
    .single();

  if (!tribe) notFound();

  const [{ data: placeLinks }, { data: territoryLinks }] = await Promise.all([
    supabase
      .from("tribe_places")
      .select("places(id, name)")
      .eq("tribe_id", id),
    supabase
      .from("tribe_territories")
      .select("territories(id, name)")
      .eq("tribe_id", id),
  ]);

  return (
    <main className="p-8 font-sans max-w-2xl mx-auto text-clay-900 space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">{tribe.name}</h1>
        {tribe.description && (
          <p className="text-sm text-clay-800 mt-2">{tribe.description}</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Link
          href={`/?focusTribe=${tribe.id}`}
          className="px-3 py-1.5 rounded bg-clay-600 text-white text-sm hover:bg-clay-700"
        >
          Show everywhere associated with {tribe.name}
        </Link>
        <BookmarkButton contentType="tribe" contentId={tribe.id} />
        <ShareButton kind="item" contentType="tribe" contentId={tribe.id} />
      </div>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Places</h2>
        {!placeLinks || placeLinks.length === 0 ? (
          <p className="text-sm text-clay-500">No places linked yet.</p>
        ) : (
          <ul className="list-disc list-inside text-sm space-y-1">
            {placeLinks.map((link, i) => {
              const place = link.places as unknown as { id: string; name: string } | null;
              if (!place) return null;
              return (
                <li key={i}>
                  <Link href={`/?focusPlace=${place.id}`} className="underline">
                    {place.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Territories</h2>
        {!territoryLinks || territoryLinks.length === 0 ? (
          <p className="text-sm text-clay-500">No territories linked yet.</p>
        ) : (
          <ul className="list-disc list-inside text-sm space-y-1">
            {territoryLinks.map((link, i) => {
              const territory = link.territories as unknown as { id: string; name: string } | null;
              if (!territory) return null;
              return (
                <li key={i}>
                  <Link href={`/?focusTerritory=${territory.id}`} className="underline">
                    {territory.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="text-sm">
        <Link href="/tribes" className="underline text-clay-700">All tribes</Link>
        {" · "}
        <Link href="/" className="underline text-clay-700">Back to map</Link>
      </p>
    </main>
  );
}
