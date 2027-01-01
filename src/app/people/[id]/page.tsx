// src/app/people/[id]/page.tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import BookmarkButton from "@/components/BookmarkButton";
import ShareButton from "@/components/ShareButton";

export default async function PersonDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  const { data: person } = await supabase
    .from("people")
    .select("id, name, description, birth_date_sort, death_date_sort, scripture_reference, tribes(name)")
    .eq("id", id)
    .eq("status", "approved")
    .single();

  if (!person) notFound();

  const [{ data: placeLinks }, { data: routeLinks }, { data: territoryLinks }] =
    await Promise.all([
      supabase
        .from("person_places")
        .select("places(id, name, latitude, longitude)")
        .eq("person_id", id),
      supabase
        .from("person_routes")
        .select("routes(id, name)")
        .eq("person_id", id),
      supabase
        .from("person_territories")
        .select("territories(id, name)")
        .eq("person_id", id),
    ]);

  return (
    <main className="p-8 font-sans max-w-2xl mx-auto text-clay-900 space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">{person.name}</h1>
        {person.tribes && (
          <p className="text-sm text-clay-600">
            Tribe: {(person.tribes as unknown as { name: string }[])[0]?.name}
          </p>
        )}
        {person.scripture_reference && (
          <p className="text-sm text-clay-600">{person.scripture_reference}</p>
        )}
        {person.description && (
          <p className="text-sm text-clay-800 mt-2">{person.description}</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Link
          href={`/?focusPerson=${person.id}`}
          className="px-3 py-1.5 rounded bg-clay-600 text-white text-sm hover:bg-clay-700"
        >
          Show everywhere associated with {person.name}
        </Link>
        <BookmarkButton contentType="person" contentId={person.id} />
        <ShareButton kind="item" contentType="person" contentId={person.id} />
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
        <h2 className="text-lg font-semibold">Routes</h2>
        {!routeLinks || routeLinks.length === 0 ? (
          <p className="text-sm text-clay-500">No routes linked yet.</p>
        ) : (
          <ul className="list-disc list-inside text-sm space-y-1">
            {routeLinks.map((link, i) => {
              const route = link.routes as unknown as { id: string; name: string } | null;
              if (!route) return null;
              return (
                <li key={i}>
                  <Link href={`/?focusRoute=${route.id}`} className="underline">
                    {route.name}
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
        <Link href="/people" className="underline text-clay-700">All people</Link>
        {" · "}
        <Link href="/" className="underline text-clay-700">Back to map</Link>
      </p>
    </main>
  );
}
