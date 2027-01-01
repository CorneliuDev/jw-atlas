// test-public-library.ts
// Quick test to check public library fetch
import { createSupabaseServerClient } from "./src/lib/supabase/server";

async function testPublicLibrary() {
  const supabase = await createSupabaseServerClient();

  const tables = ["places", "notes", "routes", "territories", "people", "tribes"];

  for (const table of tables) {
    console.log(`\n--- Testing ${table} ---`);
    
    // First, see all records
    const { data: allData, error: allError } = await supabase
      .from(table)
      .select("id, status, visibility")
      .limit(5);
    
    console.log(`All records (limit 5):`, allData);
    console.log(`Error:`, allError);
    
    // Now try filtering for approved+public
    const { data: filtered, error: filterError } = await supabase
      .from(table)
      .select("id, name, title, status, visibility")
      .eq("status", "approved")
      .eq("visibility", "public");
    
    console.log(`Filtered (approved+public):`, filtered);
    console.log(`Filter error:`, filterError);
  }
}

testPublicLibrary().catch(console.error);
