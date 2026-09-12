// src/app/dashboard/page.tsx
import { redirect } from "next/navigation";
import { getCurrentAppUser } from "@/lib/content/permissions";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import ClientDashboard from "./ClientDashboard";

export default async function DashboardPage() {
  const user = await getCurrentAppUser();
  if (!user) redirect("/login");

  const supabase = await createSupabaseServerClient();

  // Fetch initial section: My Places
  const { data: places } = await supabase
    .from("places")
    .select("id, name, description, status, visibility, confidence, latitude, longitude, source_reference, source_url, scripture_reference")
    .eq("created_by", user.id)
    .order("created_at", { ascending: false });

  return <ClientDashboard initialPlaces={places ?? []} userId={user.id} />;
}
