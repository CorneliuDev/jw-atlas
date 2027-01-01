// src/app/admin/moderation/page.tsx
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentAppUser, canModerateContent } from "@/lib/content/permissions";
import { CONTENT_TYPE_LIST } from "@/lib/content/contentTypes";
import { redirect } from "next/navigation";
import Link from "next/link";
import ModerationQueueClient, { type ModerationItem } from "./ModerationQueueClient";

export default async function ModerationQueuePage() {
  const user = await getCurrentAppUser();

  if (!canModerateContent(user)) {
    redirect("/");
  }

  const supabase = await createSupabaseServerClient();

  const moderationTypes = CONTENT_TYPE_LIST.filter((cfg) => cfg.hasStatus);

  const fetched = await Promise.all(
    moderationTypes.map(async (cfg) => {
      const { data } = await supabase
        .from(cfg.table)
        .select(cfg.reviewSelect)
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      return ((data ?? []) as unknown as Record<string, unknown>[]).map((row) => {
        const title = String(row[cfg.titleColumn] ?? "(Untitled)");
        const summary = String(row[cfg.bodyColumn] ?? "");
        let meta: string | null = null;
        if (
          typeof row.latitude === "number" &&
          typeof row.longitude === "number"
        ) {
          meta = `${row.latitude.toFixed(4)}, ${row.longitude.toFixed(4)}`;
        } else if (typeof row.date_display === "string" && row.date_display) {
          meta = row.date_display;
        }
        return {
          id: String(row.id),
          contentType: cfg.key,
          label: cfg.label,
          title,
          summary,
          meta,
          createdAt: String(row.created_at ?? ""),
        } satisfies ModerationItem;
      });
    })
  );

  const items = fetched.flat().sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const pendingPlaceIds = items
    .filter((i) => i.contentType === "place")
    .map((i) => i.id);

  const { data: editVersions } =
    pendingPlaceIds.length > 0
      ? await supabase
          .from("content_versions")
          .select("id, content_id, diff_snapshot, created_at, edited_by")
          .eq("content_type", "places")
          .in("content_id", pendingPlaceIds)
          .order("created_at", { ascending: false })
          .limit(20)
      : { data: [] };

  return (
    <main className="p-8 font-sans max-w-4xl mx-auto text-clay-900 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Moderation queue</h1>
        <p className="text-sm text-clay-600 mt-1">
          <Link href="/admin/users" className="underline">User management</Link>
          {" · "}
          <Link href="/dashboard" className="underline">Dashboard</Link>
          {" · "}
          <Link href="/" className="underline">Back to map</Link>
        </p>
      </div>

      <ModerationQueueClient
        items={items}
        typeFilters={moderationTypes.map((c) => ({ key: c.key, label: c.pluralLabel }))}
      />

      <section className="pt-4 border-t border-clay-200">
        <h2 className="text-lg font-semibold mb-3">Recent place edits (diff view)</h2>
        {(!editVersions || editVersions.length === 0) && (
          <p className="text-sm text-clay-600">No pending edits.</p>
        )}
        {editVersions?.map((version) => {
          const diff = version.diff_snapshot as {
            before: Record<string, unknown>;
            after: Record<string, unknown>;
          };
          return (
            <div
              key={version.id}
              className="rounded-xl border border-clay-200 bg-white p-4 mb-3 text-xs overflow-x-auto"
            >
              <strong>Edit to place {version.content_id}</strong>
              <table className="w-full mt-2 border-collapse">
                <thead>
                  <tr className="border-b border-clay-200 text-left">
                    <th className="py-1 pr-2">Field</th>
                    <th className="py-1 pr-2">Before</th>
                    <th className="py-1">After</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.keys(diff.before).map((key) => (
                    <tr
                      key={key}
                      className={
                        diff.before[key] !== diff.after[key] ? "bg-amber-50" : ""
                      }
                    >
                      <td className="py-1 pr-2">{key}</td>
                      <td className="py-1 pr-2">{String(diff.before[key])}</td>
                      <td className="py-1">{String(diff.after[key])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })}
      </section>
    </main>
  );
}
