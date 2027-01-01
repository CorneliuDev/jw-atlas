// src/app/dashboard/ModerationSection.tsx
"use client";

import { approveContent, rejectContent } from "@/app/admin/moderation/actions";
import { useState } from "react";

type ContentItem = {
  id: string;
  name?: string;
  title?: string;
  description?: string;
  body?: string;
  latitude?: number;
  longitude?: number;
  date_display?: string;
  status?: string;
  visibility?: string;
  type?: string;
  content_type?: string;
  [key: string]: any;
};

interface ModerationSectionProps {
  items: ContentItem[];
}

export default function ModerationSection({ items }: ModerationSectionProps) {
  const [processing, setProcessing] = useState<string | null>(null);

  const pendingPlaces = items.filter((item) => item.type === "place" || item.content_type === "place");
  const pendingNotes = items.filter((item) => item.type === "note" || item.content_type === "note");

  const handleApprove = async (type: string, id: string) => {
    setProcessing(id);
    try {
      // Convert type to plural form expected by actions
      const contentType = type === "place" ? "places" : type === "note" ? "notes" : type;
      await approveContent(contentType as "places" | "notes", id);
      // In a real app, would refresh the section
      setProcessing(null);
    } catch (error) {
      console.error("Error approving content:", error);
      setProcessing(null);
    }
  };

  const handleReject = async (type: string, id: string) => {
    setProcessing(id);
    try {
      // Convert type to plural form expected by actions
      const contentType = type === "place" ? "places" : type === "note" ? "notes" : type;
      await rejectContent(contentType as "places" | "notes", id, "Rejected via dashboard");
      // In a real app, would refresh the section
      setProcessing(null);
    } catch (error) {
      console.error("Error rejecting content:", error);
      setProcessing(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Pending Places */}
      <div>
        <h3 className="text-lg font-semibold text-clay-900 mb-4">Pending Places ({pendingPlaces.length})</h3>
        {pendingPlaces.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-6 border border-clay-100">
            <p className="text-clay-600">No pending places.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingPlaces.map((place) => (
              <div key={place.id} className="bg-white rounded-xl shadow-sm p-6 border border-clay-100">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    <h4 className="font-semibold text-clay-900">{place.name}</h4>
                    {place.latitude && place.longitude && (
                      <p className="text-sm text-clay-600">
                        {place.latitude.toFixed(4)}, {place.longitude.toFixed(4)}
                      </p>
                    )}
                    {place.description && <p className="text-sm text-clay-600 mt-2">{place.description}</p>}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleApprove("places", place.id)}
                      disabled={processing === place.id}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleReject("places", place.id)}
                      disabled={processing === place.id}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pending Notes */}
      <div>
        <h3 className="text-lg font-semibold text-clay-900 mb-4">Pending Notes ({pendingNotes.length})</h3>
        {pendingNotes.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-6 border border-clay-100">
            <p className="text-clay-600">No pending notes.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingNotes.map((note) => (
              <div key={note.id} className="bg-white rounded-xl shadow-sm p-6 border border-clay-100">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    <h4 className="font-semibold text-clay-900">{note.title}</h4>
                    {note.date_display && <p className="text-sm text-clay-600">{note.date_display}</p>}
                    {note.body && <p className="text-sm text-clay-600 mt-2">{note.body}</p>}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleApprove("notes", note.id)}
                      disabled={processing === note.id}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleReject("notes", note.id)}
                      disabled={processing === note.id}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
