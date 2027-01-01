// src/app/people/page.tsx
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function PeopleListPage() {
  const supabase = await createSupabaseServerClient();
  const { data: people, error } = await supabase
    .from("people")
    .select("id, name, description, scripture_reference")
    .eq("status", "approved")
    .order("name", { ascending: true });

  return (
    <main className="p-8 font-sans max-w-3xl mx-auto text-clay-900 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">People</h1>
        <div className="flex gap-3 text-sm">
          <Link href="/people/new" className="underline text-clay-700">Add person</Link>
          <Link href="/" className="underline text-clay-700">Back to map</Link>
        </div>
      </div>

      {error && <p className="text-sm text-red-700">{error.message}</p>}

      {(!people || people.length === 0) ? (
        <p className="text-sm text-clay-600">No approved people yet.</p>
      ) : (
        <ul className="divide-y divide-clay-200 rounded-xl border border-clay-200 bg-white">
          {people.map((person) => (
            <li key={person.id} className="p-4 space-y-1">
              <Link href={`/people/${person.id}`} className="font-semibold underline text-clay-900">
                {person.name}
              </Link>
              {person.scripture_reference && (
                <p className="text-xs text-clay-600">{person.scripture_reference}</p>
              )}
              {person.description && (
                <p className="text-sm text-clay-700 line-clamp-2">{person.description}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
