// src/app/tribes/page.tsx
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function TribesListPage() {
  const supabase = await createSupabaseServerClient();
  const { data: tribes, error } = await supabase
    .from("tribes")
    .select("id, name, description")
    .eq("status", "approved")
    .order("name", { ascending: true });

  return (
    <main className="p-8 font-sans max-w-3xl mx-auto text-clay-900 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Tribes</h1>
        <div className="flex gap-3 text-sm">
          <Link href="/tribes/new" className="underline text-clay-700">Add tribe</Link>
          <Link href="/" className="underline text-clay-700">Back to map</Link>
        </div>
      </div>

      {error && <p className="text-sm text-red-700">{error.message}</p>}

      {(!tribes || tribes.length === 0) ? (
        <p className="text-sm text-clay-600">No approved tribes yet.</p>
      ) : (
        <ul className="divide-y divide-clay-200 rounded-xl border border-clay-200 bg-white">
          {tribes.map((tribe) => (
            <li key={tribe.id} className="p-4 space-y-1">
              <Link href={`/tribes/${tribe.id}`} className="font-semibold underline text-clay-900">
                {tribe.name}
              </Link>
              {tribe.description && (
                <p className="text-sm text-clay-700 line-clamp-2">{tribe.description}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
