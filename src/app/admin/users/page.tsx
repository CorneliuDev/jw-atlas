// src/app/admin/users/page.tsx
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentAppUser, canModerateContent } from "@/lib/content/permissions";
import { redirect } from "next/navigation";
import Link from "next/link";
import UserRowControls from "./UserRowControls";

type AdminUserRow = {
  id: string;
  email: string | null;
  display_name: string | null;
  role: "user" | "contributor" | "admin";
  status: "active" | "silenced" | "banned";
  created_at: string;
};

export default async function UserManagementPage() {
  const admin = await getCurrentAppUser();
  if (!admin || !canModerateContent(admin)) redirect("/");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_list_users");
  const users = (data ?? []) as AdminUserRow[];

  return (
    <main className="p-8 font-sans max-w-5xl mx-auto text-clay-900">
      <h1 className="text-2xl font-semibold mb-2">User management</h1>
      <p className="text-sm text-clay-600 mb-6">
        <Link href="/admin/moderation" className="underline">Moderation queue</Link>
        {" · "}
        <Link href="/dashboard" className="underline">Dashboard</Link>
        {" · "}
        <Link href="/" className="underline">Back to map</Link>
      </p>

      {error && (
        <p className="mb-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          Could not load users: {error.message}. Ensure migration 008 has been run.
        </p>
      )}

      <div className="bg-white rounded-xl border border-clay-200 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-clay-50 border-b border-clay-200">
            <tr className="text-left">
              <th className="p-3 font-medium">Name</th>
              <th className="p-3 font-medium">Email</th>
              <th className="p-3 font-medium">Role</th>
              <th className="p-3 font-medium">Status</th>
              <th className="p-3 font-medium">Controls</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-clay-100">
                <td className="p-3">{u.display_name ?? "—"}</td>
                <td className="p-3 text-clay-600">{u.email ?? "—"}</td>
                <td className="p-3">{u.role}</td>
                <td className="p-3">{u.status}</td>
                <td className="p-3">
                  <UserRowControls
                    userId={u.id}
                    currentRole={u.role}
                    currentStatus={u.status}
                    isSelf={u.id === admin.id}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
