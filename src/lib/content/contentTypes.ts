// src/lib/content/contentTypes.ts

export type ContentTypeKey =
  | "place"
  | "note"
  | "territory"
  | "route"
  | "person"
  | "tribe";

export type ContentTableName =
  | "places"
  | "notes"
  | "territories"
  | "routes"
  | "people"
  | "tribes";

export interface ContentTypeConfig {
  key: ContentTypeKey;
  label: string;
  pluralLabel: string;
  table: ContentTableName;
  titleColumn: "name" | "title";
  bodyColumn: "description" | "body";
  createdByColumn: "created_by" | null;
  hasStatus: boolean;
  reviewSelect: string;
  detailHref: (id: string) => string;
  mapFocusParam?: string;
}

export const CONTENT_TYPES: Record<ContentTypeKey, ContentTypeConfig> = {
  place: {
    key: "place",
    label: "Place",
    pluralLabel: "Places",
    table: "places",
    titleColumn: "name",
    bodyColumn: "description",
    createdByColumn: "created_by",
    hasStatus: true,
    reviewSelect: "id, name, description, latitude, longitude, status, created_by, created_at",
    detailHref: (id) => `/places/${id}`,
    mapFocusParam: "focusPlace",
  },
  note: {
    key: "note",
    label: "Note",
    pluralLabel: "Notes",
    table: "notes",
    titleColumn: "title",
    bodyColumn: "body",
    createdByColumn: "created_by",
    hasStatus: true,
    reviewSelect: "id, title, body, date_display, status, created_by, created_at",
    detailHref: (id) => `/notes/${id}`,
  },
  territory: {
    key: "territory",
    label: "Territory",
    pluralLabel: "Territories",
    table: "territories",
    titleColumn: "name",
    bodyColumn: "description",
    createdByColumn: "created_by",
    hasStatus: true,
    reviewSelect: "id, name, description, date_sort_start, date_sort_end, status, created_by, created_at",
    detailHref: (id) => `/?focusTerritory=${id}`,
    mapFocusParam: "focusTerritory",
  },
  route: {
    key: "route",
    label: "Route",
    pluralLabel: "Routes",
    table: "routes",
    titleColumn: "name",
    bodyColumn: "description",
    createdByColumn: "created_by",
    hasStatus: true,
    reviewSelect: "id, name, description, date_sort_start, date_sort_end, status, created_by, created_at",
    detailHref: (id) => `/?focusRoute=${id}`,
    mapFocusParam: "focusRoute",
  },
  person: {
    key: "person",
    label: "Person",
    pluralLabel: "People",
    table: "people",
    titleColumn: "name",
    bodyColumn: "description",
    createdByColumn: "created_by",
    hasStatus: true,
    reviewSelect: "id, name, description, birth_date_sort, death_date_sort, status, created_by, created_at",
    detailHref: (id) => `/people/${id}`,
    mapFocusParam: "focusPerson",
  },
  tribe: {
    key: "tribe",
    label: "Tribe",
    pluralLabel: "Tribes",
    table: "tribes",
    titleColumn: "name",
    bodyColumn: "description",
    createdByColumn: "created_by",
    hasStatus: true,
    reviewSelect: "id, name, description, status, created_by, created_at",
    detailHref: (id) => `/tribes/${id}`,
    mapFocusParam: "focusTribe",
  },
};

export const CONTENT_TYPE_LIST: ContentTypeConfig[] = Object.values(CONTENT_TYPES);

export const CONTENT_TYPE_BY_TABLE: Record<ContentTableName, ContentTypeConfig> =
  CONTENT_TYPE_LIST.reduce(
    (acc, cfg) => {
      acc[cfg.table] = cfg;
      return acc;
    },
    {} as Record<ContentTableName, ContentTypeConfig>
  );

export function resolveContentType(input: string): ContentTypeConfig | undefined {
  if (input in CONTENT_TYPES) return CONTENT_TYPES[input as ContentTypeKey];
  if (input in CONTENT_TYPE_BY_TABLE) return CONTENT_TYPE_BY_TABLE[input as ContentTableName];
  return undefined;
}
