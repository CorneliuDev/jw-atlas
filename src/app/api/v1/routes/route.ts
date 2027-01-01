// src/app/api/v1/routes/route.ts
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

// GET /api/v1/routes?year=<int> — returns approved routes with their waypoints,
// ordered by sequence_order, optionally filtered by year.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const yearParam = searchParams.get("year");
  const year = yearParam !== null ? parseInt(yearParam, 10) : null;

  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("routes")
    .select("id, name, description, scripture_reference, date_sort_start, date_sort_end")
    .eq("status", "approved");

  if (year !== null && !Number.isNaN(year)) {
    query = query
      .or(`date_sort_start.is.null,date_sort_start.lte.${year}`)
      .or(`date_sort_end.is.null,date_sort_end.gte.${year}`);
  }

  const { data: routes, error: routesError } = await query;

  if (routesError) {
    return NextResponse.json({ error: routesError.message }, { status: 500 });
  }

  const routeIds = (routes ?? []).map((r) => r.id);
  if (routeIds.length === 0) {
    return NextResponse.json({ routes: [] });
  }

  const { data: waypoints, error: waypointsError } = await supabase
    .from("route_waypoints")
    .select("id, route_id, latitude, longitude, sequence_order, date_display, date_sort_value")
    .in("route_id", routeIds)
    .order("sequence_order", { ascending: true });

  if (waypointsError) {
    return NextResponse.json({ error: waypointsError.message }, { status: 500 });
  }

  const result = (routes ?? []).map((route) => ({
    ...route,
    waypoints: (waypoints ?? []).filter((w) => w.route_id === route.id),
  }));

  return NextResponse.json({ routes: result });
}
