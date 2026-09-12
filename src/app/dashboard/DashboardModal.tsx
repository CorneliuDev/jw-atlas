// src/app/dashboard/DashboardModal.tsx
"use client";

import MarkdownContent from "@/components/MarkdownContent";

type ContentItem = {
  id: string;
  name?: string;
  title?: string;
  description?: string;
  body?: string;
  status?: string;
  visibility?: string;
  confidence?: string;
  latitude?: number;
  longitude?: number;
  source_reference?: string;
  source_url?: string;
  scripture_reference?: string;
  date_display?: string;
  date_sort_start?: number;
  date_sort_end?: number | null;
  birth_date_sort?: number;
  death_date_sort?: number;
  content_type?: string;
  content_id?: string;
  collection_name?: string;
  [key: string]: any;
};

interface DashboardModalProps {
  item: ContentItem;
  contentType: string;
  onClose: () => void;
}

export default function DashboardModal({ item, contentType, onClose }: DashboardModalProps) {
  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 bg-black/50 z-40" onClick={onClose} />

      {/* Modal */}
      <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
          {/* Header */}
          <div className="sticky top-0 border-b border-clay-100 bg-white p-6 flex items-center justify-between rounded-t-2xl">
            <h2 className="text-2xl font-bold text-clay-900 flex-1">{item.name || item.title || "(Untitled)"}</h2>
            <button
              onClick={onClose}
              aria-label="Close modal"
              className="text-clay-600 hover:text-clay-900 text-2xl leading-none ml-4"
            >
              ×
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-4">
            {/* Status and Visibility Badges */}
            <div className="flex flex-wrap gap-2">
              {item.status && (
                <span className={`text-xs font-medium px-3 py-1.5 rounded-full ${getStatusColor(item.status)}`}>
                  {item.status}
                </span>
              )}
              {item.visibility && (
                <span className={`text-xs font-medium px-3 py-1.5 rounded-full ${getVisibilityColor(item.visibility)}`}>
                  {item.visibility}
                </span>
              )}
            </div>

            {/* Description */}
            {(item.description || item.body) && (
              <div>
                <h3 className="text-sm font-semibold text-clay-600 uppercase tracking-wide mb-2">Description</h3>
                <MarkdownContent content={(item.description || item.body) as string} />
              </div>
            )}

            {/* Place-specific fields */}
            {contentType === "place" && (
              <div className="space-y-3 border-t border-clay-100 pt-4">
                {item.confidence && (
                  <div>
                    <p className="text-xs font-semibold text-clay-600 uppercase">Confidence</p>
                    <p className="text-clay-900">{item.confidence}</p>
                  </div>
                )}
                {item.latitude !== undefined && item.longitude !== undefined && (
                  <div>
                    <p className="text-xs font-semibold text-clay-600 uppercase">Coordinates</p>
                    <p className="text-clay-900">{item.latitude.toFixed(4)}, {item.longitude.toFixed(4)}</p>
                  </div>
                )}
                {item.source_reference && (
                  <div>
                    <p className="text-xs font-semibold text-clay-600 uppercase">Source Reference</p>
                    <p className="text-clay-900">{item.source_reference}</p>
                  </div>
                )}
                {item.source_url && (
                  <div>
                    <p className="text-xs font-semibold text-clay-600 uppercase">Source URL</p>
                    <a href={item.source_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline break-all">
                      {item.source_url}
                    </a>
                  </div>
                )}
                {item.scripture_reference && (
                  <div>
                    <p className="text-xs font-semibold text-clay-600 uppercase">Scripture Reference</p>
                    <p className="text-clay-900">{item.scripture_reference}</p>
                  </div>
                )}
              </div>
            )}

            {/* Note-specific fields */}
            {contentType === "note" && (
              <div className="space-y-3 border-t border-clay-100 pt-4">
                {item.date_display && (
                  <div>
                    <p className="text-xs font-semibold text-clay-600 uppercase">Date</p>
                    <p className="text-clay-900">{item.date_display}</p>
                  </div>
                )}
              </div>
            )}

            {/* Territory-specific fields */}
            {contentType === "territory" && (
              <div className="space-y-3 border-t border-clay-100 pt-4">
                {(item.date_sort_start !== undefined || item.date_sort_end) && (
                  <div>
                    <p className="text-xs font-semibold text-clay-600 uppercase">Date Range</p>
                    <p className="text-clay-900">
                      {item.date_sort_start ?? "—"} to {item.date_sort_end ?? "present"}
                    </p>
                  </div>
                )}
                {item.scripture_reference && (
                  <div>
                    <p className="text-xs font-semibold text-clay-600 uppercase">Scripture Reference</p>
                    <p className="text-clay-900">{item.scripture_reference}</p>
                  </div>
                )}
              </div>
            )}

            {/* Route-specific fields */}
            {contentType === "route" && (
              <div className="space-y-3 border-t border-clay-100 pt-4">
                {(item.date_sort_start !== undefined || item.date_sort_end) && (
                  <div>
                    <p className="text-xs font-semibold text-clay-600 uppercase">Date Range</p>
                    <p className="text-clay-900">
                      {item.date_sort_start ?? "—"} to {item.date_sort_end ?? "—"}
                    </p>
                  </div>
                )}
                {item.scripture_reference && (
                  <div>
                    <p className="text-xs font-semibold text-clay-600 uppercase">Scripture Reference</p>
                    <p className="text-clay-900">{item.scripture_reference}</p>
                  </div>
                )}
              </div>
            )}

            {/* Person-specific fields */}
            {contentType === "person" && (
              <div className="space-y-3 border-t border-clay-100 pt-4">
                {item.birth_date_sort !== undefined && (
                  <div>
                    <p className="text-xs font-semibold text-clay-600 uppercase">Birth Year</p>
                    <p className="text-clay-900">{item.birth_date_sort || "Unknown"}</p>
                  </div>
                )}
                {item.death_date_sort !== undefined && (
                  <div>
                    <p className="text-xs font-semibold text-clay-600 uppercase">Death Year</p>
                    <p className="text-clay-900">{item.death_date_sort || "Unknown"}</p>
                  </div>
                )}
              </div>
            )}

            {/* Tribe-specific fields: just name and description (already shown above) */}
          </div>
        </div>
      </div>
    </>
  );
}

function getStatusColor(status: string): string {
  switch (status) {
    case "approved":
      return "bg-green-100 text-green-800";
    case "pending":
      return "bg-amber-100 text-amber-800";
    case "rejected":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}

function getVisibilityColor(visibility: string): string {
  switch (visibility) {
    case "public":
      return "bg-blue-100 text-blue-800";
    case "private":
      return "bg-slate-100 text-slate-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}
