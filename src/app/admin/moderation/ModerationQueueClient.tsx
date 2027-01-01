// src/app/admin/moderation/ModerationQueueClient.tsx
"use client";

import { useState } from "react";
import { approveContent, rejectContent, bulkModerateContent } from "./actions";

export interface ModerationItem {
  id: string;
  contentType: string;
  label: string;
  title: string;
  summary: string;
  meta: string | null;
  createdAt: string;
}

interface ModerationQueueClientProps {
  items: ModerationItem[];
  typeFilters: { key: string; label: string }[];
}

export default function ModerationQueueClient({
  items,
  typeFilters,
}: ModerationQueueClientProps) {
  const [filter, setFilter] = useState<string>("all");
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [bulkReason, setBulkReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const visible =
    filter === "all" ? items : items.filter((item) => item.contentType === filter);

  const itemKey = (item: ModerationItem) => `${item.contentType}:${item.id}`;
  const selectedItems = visible.filter((item) => selected[itemKey(item)]);

  const toggleAll = (checked: boolean) => {
    const next = { ...selected };
    for (const item of visible) {
      next[itemKey(item)] = checked;
    }
    setSelected(next);
  };

  const handleSingle = async (item: ModerationItem, action: "approve" | "reject") => {
    setBusy(true);
    setMessage(null);
    try {
      if (action === "approve") {
        await approveContent(item.contentType, item.id);
        setMessage(`Approved "${item.title}".`);
      } else {
        await rejectContent(item.contentType, item.id, reasons[itemKey(item)] ?? "");
        setMessage(`Rejected "${item.title}".`);
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleBulk = async (action: "approve" | "reject") => {
    if (selectedItems.length === 0) return;
    setBusy(true);
    setMessage(null);
    try {
      await bulkModerateContent(
        selectedItems.map((i) => ({ contentType: i.contentType, id: i.id })),
        action,
        bulkReason
      );
      setSelected({});
      setMessage(
        `${action === "approve" ? "Approved" : "Rejected"} ${selectedItems.length} item(s).`
      );
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Bulk action failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`px-3 py-1.5 rounded-lg text-sm border ${
            filter === "all"
              ? "bg-clay-600 text-white border-clay-600"
              : "bg-white text-clay-800 border-clay-200 hover:bg-clay-50"
          }`}
        >
          All ({items.length})
        </button>
        {typeFilters.map((tf) => {
          const count = items.filter((i) => i.contentType === tf.key).length;
          return (
            <button
              key={tf.key}
              type="button"
              onClick={() => setFilter(tf.key)}
              className={`px-3 py-1.5 rounded-lg text-sm border ${
                filter === tf.key
                  ? "bg-clay-600 text-white border-clay-600"
                  : "bg-white text-clay-800 border-clay-200 hover:bg-clay-50"
              }`}
            >
              {tf.label} ({count})
            </button>
          );
        })}
      </div>

      {visible.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-clay-200 bg-clay-50 p-3 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={visible.length > 0 && selectedItems.length === visible.length}
              onChange={(e) => toggleAll(e.target.checked)}
            />
            Select all visible ({selectedItems.length} selected)
          </label>
          <input
            type="text"
            value={bulkReason}
            onChange={(e) => setBulkReason(e.target.value)}
            placeholder="Bulk rejection reason (optional)"
            className="flex-1 min-w-[180px] rounded border border-clay-200 bg-white px-2 py-1 text-sm"
          />
          <button
            type="button"
            disabled={busy || selectedItems.length === 0}
            onClick={() => handleBulk("approve")}
            className="px-3 py-1 rounded bg-green-700 text-white hover:bg-green-800 disabled:opacity-50"
          >
            Approve selected
          </button>
          <button
            type="button"
            disabled={busy || selectedItems.length === 0}
            onClick={() => handleBulk("reject")}
            className="px-3 py-1 rounded bg-red-700 text-white hover:bg-red-800 disabled:opacity-50"
          >
            Reject selected
          </button>
        </div>
      )}

      {message && (
        <p className="rounded border border-clay-200 bg-white px-3 py-2 text-sm text-clay-800">
          {message}
        </p>
      )}

      {visible.length === 0 ? (
        <p className="text-sm text-clay-600">Nothing pending.</p>
      ) : (
        <div className="space-y-3">
          {visible.map((item) => {
            const key = itemKey(item);
            return (
              <div
                key={key}
                className="rounded-xl border border-clay-200 bg-white p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      aria-label={`Select ${item.title}`}
                      checked={!!selected[key]}
                      onChange={(e) =>
                        setSelected((prev) => ({ ...prev, [key]: e.target.checked }))
                      }
                      className="mt-1"
                    />
                    <div>
                      <span className="inline-block text-xs font-medium px-2 py-0.5 rounded-full bg-clay-100 text-clay-800 mb-1">
                        {item.label}
                      </span>
                      <h3 className="font-semibold text-clay-900">{item.title}</h3>
                      {item.meta && (
                        <p className="text-xs text-clay-600">{item.meta}</p>
                      )}
                      {item.summary && (
                        <p className="text-sm text-clay-700 mt-1 whitespace-pre-wrap">
                          {item.summary}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-clay-100">
                  <textarea
                    rows={1}
                    value={reasons[key] ?? ""}
                    onChange={(e) =>
                      setReasons((prev) => ({ ...prev, [key]: e.target.value }))
                    }
                    placeholder="Rejection reason (sent to author)"
                    className="flex-1 min-w-[200px] rounded border border-clay-200 px-2 py-1 text-sm"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSingle(item, "approve")}
                    className="px-3 py-1 rounded bg-green-700 text-white text-sm hover:bg-green-800 disabled:opacity-50"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSingle(item, "reject")}
                    className="px-3 py-1 rounded bg-red-700 text-white text-sm hover:bg-red-800 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
