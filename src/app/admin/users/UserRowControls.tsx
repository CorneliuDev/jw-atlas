// src/app/admin/users/UserRowControls.tsx
"use client";

import { useState } from "react";
import { changeUserRole, changeUserStatus } from "./actions";

type Role = "user" | "contributor" | "admin";
type Status = "active" | "silenced" | "banned";

interface UserRowControlsProps {
  userId: string;
  currentRole: Role;
  currentStatus: Status;
  isSelf: boolean;
}

export default function UserRowControls({
  userId,
  currentRole,
  currentStatus,
  isSelf,
}: UserRowControlsProps) {
  const [role, setRole] = useState<Role>(currentRole);
  const [status, setStatus] = useState<Status>(currentStatus);
  const [pendingStatus, setPendingStatus] = useState<Status | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSaveRole = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await changeUserRole(userId, role);
      setMessage("Role updated.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed to update role.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmStatus = async () => {
    if (!pendingStatus) return;
    setSaving(true);
    setMessage(null);
    try {
      await changeUserStatus(userId, pendingStatus);
      setStatus(pendingStatus);
      setPendingStatus(null);
      setMessage("Status updated.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed to update status.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor={`role-${userId}`}>Role</label>
        <select
          id={`role-${userId}`}
          value={role}
          disabled={isSelf || saving}
          onChange={(e) => setRole(e.target.value as Role)}
          className="px-2 py-1 rounded border border-clay-200 bg-white text-sm text-clay-900 disabled:opacity-50"
        >
          <option value="user">user</option>
          <option value="contributor">contributor</option>
          <option value="admin">admin</option>
        </select>
        <button
          type="button"
          onClick={handleSaveRole}
          disabled={isSelf || saving || role === currentRole}
          className="px-2 py-1 rounded bg-clay-600 text-white text-xs hover:bg-clay-700 disabled:opacity-50"
        >
          Save role
        </button>

        <label className="sr-only" htmlFor={`status-${userId}`}>Status</label>
        <select
          id={`status-${userId}`}
          value={pendingStatus ?? status}
          disabled={isSelf || saving}
          onChange={(e) => {
            const next = e.target.value as Status;
            setPendingStatus(next === status ? null : next);
          }}
          className="px-2 py-1 rounded border border-clay-200 bg-white text-sm text-clay-900 disabled:opacity-50"
        >
          <option value="active">active</option>
          <option value="silenced">silenced</option>
          <option value="banned">banned</option>
        </select>
      </div>

      {pendingStatus && (
        <div className="flex items-center gap-2 rounded bg-amber-50 border border-amber-200 px-2 py-1 text-xs text-amber-900">
          <span>
            Change status to <strong>{pendingStatus}</strong>?
          </span>
          <button
            type="button"
            onClick={handleConfirmStatus}
            disabled={saving}
            className="px-2 py-0.5 rounded bg-amber-700 text-white hover:bg-amber-800 disabled:opacity-50"
          >
            Confirm
          </button>
          <button
            type="button"
            onClick={() => setPendingStatus(null)}
            disabled={saving}
            className="px-2 py-0.5 rounded border border-amber-300 hover:bg-amber-100"
          >
            Cancel
          </button>
        </div>
      )}

      {message && <p className="text-xs text-clay-700">{message}</p>}
    </div>
  );
}
