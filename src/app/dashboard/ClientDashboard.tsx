// src/app/dashboard/ClientDashboard.tsx
"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import DashboardModal from "./DashboardModal";
import { fetchSection } from "./actions";

type ContentItem = {
  id: string;
  name?: string;
  title?: string;
  description?: string;
  body?: string;
  status?: string;
  visibility?: string;
  [key: string]: any;
};

interface ClientDashboardProps {
  initialPlaces: ContentItem[];
  userId: string;
}

type Section = "places" | "notes" | "territories" | "routes" | "people" | "tribes" | "bookmarks" | "settings";

const SECTIONS: { id: Section; label: string }[] = [
  { id: "places", label: "My Places" },
  { id: "notes", label: "My Notes" },
  { id: "territories", label: "My Territories" },
  { id: "routes", label: "My Routes" },
  { id: "people", label: "My People" },
  { id: "tribes", label: "My Tribes" },
  { id: "bookmarks", label: "My Bookmarks" },
  { id: "settings", label: "Account Settings" },
];

export default function ClientDashboard({ initialPlaces, userId }: ClientDashboardProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [items, setItems] = useState<ContentItem[]>(initialPlaces);
  const [loading, setLoading] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState<ContentItem | null>(null);
  const [detailType, setDetailType] = useState<string | null>(null);

  const currentSection = (searchParams.get("section") || "places") as Section;

  useEffect(() => {
    if (currentSection === "settings") {
      setItems([]);
      return;
    }

    setLoading(true);
    fetchSection(currentSection, userId).then((data: ContentItem[] | null) => {
      setItems(data || []);
      setLoading(false);
    });
  }, [currentSection, userId]);

  const handleSectionChange = (section: Section) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("section", section);
    router.push(`/dashboard?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-clay-50 flex">
      {/* Left Sidebar */}
      <aside className="w-56 bg-white border-r border-clay-100 fixed h-screen overflow-y-auto">
        <div className="p-6">
          <h1 className="text-xl font-bold text-clay-900 mb-6">Dashboard</h1>
          <nav className="space-y-2">
            {SECTIONS.map((section) => (
              <button
                key={section.id}
                onClick={() => handleSectionChange(section.id)}
                className={`w-full text-left px-4 py-2.5 rounded-lg transition-colors ${
                  currentSection === section.id
                    ? "bg-clay-100 text-clay-900 font-semibold"
                    : "text-clay-600 hover:bg-clay-50"
                }`}
              >
                {section.label}
              </button>
            ))}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-56 flex-1 p-8">
        <h2 className="text-2xl font-bold text-clay-900 mb-6">
          {SECTIONS.find((s) => s.id === currentSection)?.label}
        </h2>

        {currentSection === "settings" ? (
          <div className="bg-white rounded-2xl shadow-sm p-8 border border-clay-100">
            <p className="text-clay-600">Coming soon</p>
          </div>
        ) : loading ? (
          <div className="text-center text-clay-600">Loading...</div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm p-8 border border-clay-100">
            <p className="text-clay-600">No items yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((item) => (
              <DashboardCard
                key={item.id}
                item={item}
                onOpenDetail={() => {
                  setSelectedDetail(item);
                  setDetailType(currentSection === "bookmarks" ? item.content_type : currentSection.slice(0, -1));
                }}
              />
            ))}
          </div>
        )}
      </main>

      {/* Modal */}
      {selectedDetail && detailType && (
        <DashboardModal item={selectedDetail} contentType={detailType} onClose={() => setSelectedDetail(null)} />
      )}
    </div>
  );
}

interface DashboardCardProps {
  item: ContentItem;
  onOpenDetail: () => void;
}

function DashboardCard({ item, onOpenDetail }: DashboardCardProps) {
  const statusColors: Record<string, string> = {
    approved: "bg-green-100 text-green-800",
    pending: "bg-amber-100 text-amber-800",
    rejected: "bg-red-100 text-red-800",
  };

  const visibilityColors: Record<string, string> = {
    public: "bg-blue-100 text-blue-800",
    private: "bg-slate-100 text-slate-800",
  };

  const title = item.name || item.title || "(Untitled)";
  const description = item.description || item.body || "";

  return (
    <button
      onClick={onOpenDetail}
      className="bg-white rounded-xl shadow-sm border border-clay-100 p-5 text-left hover:shadow-md transition-shadow"
    >
      <h3 className="font-semibold text-clay-900 mb-3 truncate">{title}</h3>
      
      <div className="flex flex-wrap gap-2 mb-3">
        {item.status && (
          <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusColors[item.status] || "bg-gray-100"}`}>
            {item.status}
          </span>
        )}
        {item.visibility && (
          <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${visibilityColors[item.visibility] || "bg-gray-100"}`}>
            {item.visibility}
          </span>
        )}
      </div>

      {description && (
        <p className="text-sm text-clay-600 line-clamp-3">{description.substring(0, 200)}</p>
      )}
    </button>
  );
}
