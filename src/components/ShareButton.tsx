// src/components/ShareButton.tsx
"use client";

import { useState } from "react";
import { createShareLink, revokeShareLink } from "@/app/share/actions";

interface ShareButtonProps {
  kind: "item" | "collection";
  contentType?: string;
  contentId?: string;
  collectionName?: string;
  label?: string;
}

export default function ShareButton({
  kind,
  contentType,
  contentId,
  collectionName,
  label = "Share",
}: ShareButtonProps) {
  const [link, setLink] = useState<{ id: string; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const handleShare = async () => {
    setBusy(true);
    setStatus(null);
    const res = await createShareLink({
      kind,
      contentType,
      contentId,
      collectionName,
    });
    setBusy(false);

    if ("error" in res && res.error) {
      setStatus(res.error);
      return;
    }

    if (res.path && res.id) {
      const fullUrl =
        typeof window !== "undefined"
          ? `${window.location.origin}${res.path}`
          : res.path;
      setLink({ id: res.id, url: fullUrl });
      try {
        await navigator.clipboard.writeText(fullUrl);
        setStatus("Link copied.");
      } catch {
        setStatus("Link created.");
      }
    }
  };

  const handleRevoke = async () => {
    if (!link) return;
    setBusy(true);
    const res = await revokeShareLink(link.id);
    setBusy(false);
    if ("error" in res && res.error) {
      setStatus(res.error);
      return;
    }
    setLink(null);
    setStatus("Link revoked.");
  };

  return (
    <div className="inline-flex flex-wrap items-center gap-2 text-xs">
      <button
        type="button"
        onClick={handleShare}
        disabled={busy}
        className="px-2.5 py-1 rounded border border-clay-300 bg-white text-clay-800 hover:bg-clay-50 disabled:opacity-50"
      >
        {label}
      </button>
      {link && (
        <>
          <input
            type="text"
            readOnly
            value={link.url}
            aria-label="Shareable link"
            className="px-2 py-1 rounded border border-clay-200 bg-clay-50 text-clay-800 w-56"
          />
          <button
            type="button"
            onClick={handleRevoke}
            disabled={busy}
            className="px-2 py-1 rounded border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            Revoke
          </button>
        </>
      )}
      {status && <span className="text-clay-600">{status}</span>}
    </div>
  );
}
