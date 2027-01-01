// src/components/BookmarkButton.tsx
"use client";

import { useState } from "react";
import { addBookmark } from "@/app/bookmarks/actions";
import type { ContentTypeKey } from "@/lib/content/contentTypes";

interface BookmarkButtonProps {
  contentType: ContentTypeKey;
  contentId: string;
  collectionName?: string;
  label?: string;
}

export default function BookmarkButton({
  contentType,
  contentId,
  collectionName = "My study trail",
  label = "Bookmark",
}: BookmarkButtonProps) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const handleSave = async () => {
    setBusy(true);
    setStatus(null);
    const res = await addBookmark(contentType, contentId, collectionName);
    setBusy(false);
    if ("error" in res && res.error) {
      setStatus(res.error);
      return;
    }
    setStatus("Saved to study trail.");
  };

  return (
    <span className="inline-flex flex-wrap items-center gap-2 text-xs">
      <button
        type="button"
        onClick={handleSave}
        disabled={busy}
        className="px-2.5 py-1 rounded border border-clay-300 bg-white text-clay-800 hover:bg-clay-50 disabled:opacity-50"
      >
        {label}
      </button>
      {status && <span className="text-clay-600">{status}</span>}
    </span>
  );
}
