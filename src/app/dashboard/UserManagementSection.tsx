// src/app/dashboard/UserManagementSection.tsx
"use client";

import { changeUserRole } from "@/app/admin/users/actions";
import { useState } from "react";

type ContentItem = {
  id: string;
  email?: string;
  display_name?: string;
  role?: string;
  status?: string;
  [key: string]: any;
};

interface UserManagementSectionProps {
  items: ContentItem[];
}

export default function UserManagementSection({ items }: UserManagementSectionProps) {
  const [saving, setSaving] = useState<string | null>(null);
  const [roles, setRoles] = useState<Record<string, string>>(
    Object.fromEntries(items.map((user) => [user.id, user.role || "user"]))
  );

  const handleChangeRole = async (userId: string, newRole: string) => {
    setSaving(userId);
    try {
      await changeUserRole(userId, newRole as "user" | "contributor" | "admin");
      setRoles((prev) => ({ ...prev, [userId]: newRole }));
      setSaving(null);
    } catch (error) {
      console.error("Error changing role:", error);
      setSaving(null);
    }
  };

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6 border border-clay-100">
        <p className="text-clay-600">No users found.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-clay-100 overflow-hidden">
      <table className="w-full">
        <thead className="bg-clay-50 border-b border-clay-100">
          <tr>
            <th className="text-left px-6 py-4 font-semibold text-clay-900">Name</th>
            <th className="text-left px-6 py-4 font-semibold text-clay-900">Email</th>
            <th className="text-left px-6 py-4 font-semibold text-clay-900">Role</th>
            <th className="text-left px-6 py-4 font-semibold text-clay-900">Status</th>
            <th className="text-left px-6 py-4 font-semibold text-clay-900">Change Role</th>
          </tr>
        </thead>
        <tbody>
          {items.map((user, idx) => (
            <tr key={user.id} className={idx % 2 === 0 ? "bg-white" : "bg-clay-50"}>
              <td className="px-6 py-4 text-clay-900">{user.display_name || "-"}</td>
              <td className="px-6 py-4 text-clay-600 text-sm">{user.email}</td>
              <td className="px-6 py-4 text-clay-900 font-medium">{roles[user.id] || user.role || "user"}</td>
              <td className="px-6 py-4 text-clay-600 text-sm">{user.status || "active"}</td>
              <td className="px-6 py-4">
                <div className="flex gap-2">
                  <select
                    value={roles[user.id] || user.role || "user"}
                    onChange={(e) => handleChangeRole(user.id, e.target.value)}
                    disabled={saving === user.id}
                    className="px-3 py-2 rounded-lg border border-clay-200 bg-white text-clay-900 text-sm disabled:opacity-50"
                  >
                    <option value="user">user</option>
                    <option value="contributor">contributor</option>
                    <option value="admin">admin</option>
                  </select>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
