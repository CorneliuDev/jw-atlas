// src/app/dashboard/PublicLibrarySection.tsx
"use client";

import { useState } from "react";

type ContentItem = {
  id: string;
  name?: string;
  title?: string;
  description?: string;
  body?: string;
  status?: string;
  visibility?: string;
  content_type?: string;
  type?: string;
  [key: string]: any;
};

interface PublicLibrarySectionProps {
  items: ContentItem[];
  loading: boolean;
  setSelectedDetail: (item: ContentItem) => void;
  setDetailType: (type: string) => void;
}

const TYPE_LABELS: Record<string, string> = {
  place: "Place",
  note: "Note",
  route: "Route",
  territory: "Territory",
  person: "Person",
  tribe: "Tribe",
};

const TYPE_COLORS: Record<string, string> = {
  place: "bg-blue-100 text-blue-800",
  note: "bg-purple-100 text-purple-800",
  route: "bg-green-100 text-green-800",
  territory: "bg-orange-100 text-orange-800",
  person: "bg-pink-100 text-pink-800",
  tribe: "bg-indigo-100 text-indigo-800",
};

export default function PublicLibrarySection({ items, loading, setSelectedDetail, setDetailType }: PublicLibrarySectionProps) {
  const [filter, setFilter] = useState<string | null>(null);

  const filteredItems = filter ? items.filter((item) => item.type === filter) : items;

  if (loading) {
    return <div className="text-center text-clay-600">Loading...</div>;
  }

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-sm p-8 border border-clay-100">
        <p className="text-clay-600">No public content available yet.</p>
      </div>
    );
  }

  return (
    <div>
      {/* Filter Controls */}
      <div className="mb-6 flex flex-wrap gap-2">
        <button
          onClick={() => setFilter(null)}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            filter === null ? "bg-clay-600 text-white" : "bg-clay-100 text-clay-900 hover:bg-clay-200"
          }`}
        >
          All
        </button>
        {Object.keys(TYPE_LABELS).map((type) => (
          <button
            key={type}
            onClick={() => setFilter(type)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filter === type ? "bg-clay-600 text-white" : "bg-clay-100 text-clay-900 hover:bg-clay-200"
            }`}
          >
            {TYPE_LABELS[type]}
          </button>
        ))}
      </div>

      {/* Card Grid */}
      {filteredItems.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-sm p-8 border border-clay-100">
          <p className="text-clay-600">No {filter ? TYPE_LABELS[filter] : "items"} found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => (
            <PublicLibraryCard
              key={item.id}
              item={item}
              onOpenDetail={() => {
                setSelectedDetail(item);
                setDetailType(item.type || item.content_type || "place");
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface PublicLibraryCardProps {
  item: ContentItem;
  onOpenDetail: () => void;
}

function PublicLibraryCard({ item, onOpenDetail }: PublicLibraryCardProps) {
  const title = item.name || item.title || "(Untitled)";
  const description = item.description || item.body || "";
  const typeLabel = (item.type || item.content_type || "place") as string;
  const typeColor = TYPE_COLORS[typeLabel] || "bg-gray-100 text-gray-800";

  return (
    <button
      onClick={onOpenDetail}
      className="bg-white rounded-xl shadow-sm border border-clay-100 p-5 text-left hover:shadow-md transition-shadow relative"
    >
      {/* Type Badge */}
      <span className={`absolute top-3 right-3 text-xs font-semibold px-2.5 py-1 rounded-full ${typeColor}`}>
        {TYPE_LABELS[typeLabel] || typeLabel}
      </span>

      <h3 className="font-semibold text-clay-900 mb-3 truncate pr-16">{title}</h3>

      {description && <p className="text-sm text-clay-600 line-clamp-3">{description.substring(0, 200)}</p>}
    </button>
  );
}
