import Typesense from "typesense";
import { Client } from "typesense";
import { config } from "../config";

let client: Client;

export function getTypesenseClient(): Client {
  if (!client) {
    client = new Typesense.Client({
      nodes: [
        {
          host: config.typesense.host,
          port: config.typesense.port,
          protocol: config.typesense.protocol,
        },
      ],
      apiKey: config.typesense.apiKey,
      connectionTimeoutSeconds: 10,
      retryIntervalSeconds: 0.1,
      numRetries: 3,
    });
  }
  return client;
}

export const EVENTS_COLLECTION = "events";

export const eventsSchema = {
  name: EVENTS_COLLECTION,
  fields: [
    { name: "id", type: "string" as const },
    { name: "name", type: "string" as const, facet: false },
    { name: "description", type: "string" as const, facet: false },
    { name: "category", type: "string" as const, facet: true },
    { name: "venue", type: "string" as const, facet: true },
    { name: "image", type: "string" as const, facet: false, index: false, optional: true },
    { name: "eventDate", type: "string" as const, facet: false, sort: true },
    { name: "location", type: "geopoint" as const, facet: false },
    { name: "createdAt", type: "int64" as const, facet: false, sort: true },
  ],
  default_sorting_field: "createdAt",
  enable_nested_fields: false,
};

export async function ensureCollection(): Promise<void> {
  const ts = getTypesenseClient();
  try {
    await ts.collections(EVENTS_COLLECTION).retrieve();
    console.log(`✅ Typesense collection "${EVENTS_COLLECTION}" exists`);
  } catch {
    await ts.collections().create(eventsSchema);
    console.log(`✅ Typesense collection "${EVENTS_COLLECTION}" created`);
  }
}

export interface EventDocument {
  id: string;
  name: string;
  description: string;
  category: string;
  venue: string;
  image: string;
  eventDate: string;
  location: [number, number]; // [lat, lon]
  createdAt: number;
}

export async function searchNearbyEvents(
  lat: number,
  lon: number,
  radiusKm: number,
  page: number = 1,
  perPage: number = 20
) {
  const ts = getTypesenseClient();
  const radiusStr = `${radiusKm} km`;

  const result = await ts
    .collections(EVENTS_COLLECTION)
    .documents()
    .search({
      q: "*",
      query_by: "name",
      filter_by: `location:(${lat}, ${lon}, ${radiusStr})`,
      sort_by: `location(${lat}, ${lon}):asc`,
      page,
      per_page: perPage,
    });

  return result;
}

export async function searchEvents(
  query: string,
  category?: string,
  page: number = 1,
  perPage: number = 20
) {
  const ts = getTypesenseClient();

  let filterBy = "";
  if (category && category !== "All") {
    filterBy = `category:=${category}`;
  }

  const result = await ts
    .collections(EVENTS_COLLECTION)
    .documents()
    .search({
      q: query,
      query_by: "name,description,venue,category",
      filter_by: filterBy || undefined,
      sort_by: "_text_match:desc,createdAt:desc",
      num_typos: 2,
      typo_tokens_threshold: 3,
      page,
      per_page: perPage,
    });

  return result;
}

export async function getEventById(id: string) {
  const ts = getTypesenseClient();
  try {
    const doc = await ts
      .collections(EVENTS_COLLECTION)
      .documents(id)
      .retrieve();
    return doc;
  } catch {
    return null;
  }
}

export async function searchEventsByIds(ids: string[], perPage: number = 50) {
  const ts = getTypesenseClient();

  if (ids.length === 0) return { hits: [], found: 0 };

  const filterBy = `id:[${ids.join(",")}]`;

  const result = await ts
    .collections(EVENTS_COLLECTION)
    .documents()
    .search({
      q: "*",
      query_by: "name",
      filter_by: filterBy,
      per_page: perPage,
    });

  return result;
}

export async function searchEventsByCategory(
  categories: string[],
  page: number = 1,
  perPage: number = 30
) {
  const ts = getTypesenseClient();

  if (categories.length === 0) {
    return ts.collections(EVENTS_COLLECTION).documents().search({
      q: "*",
      query_by: "name",
      sort_by: "createdAt:desc",
      page,
      per_page: perPage,
    });
  }

  const filterBy = `category:[${categories.join(",")}]`;

  const result = await ts
    .collections(EVENTS_COLLECTION)
    .documents()
    .search({
      q: "*",
      query_by: "name",
      filter_by: filterBy,
      sort_by: "createdAt:desc",
      page,
      per_page: perPage,
    });

  return result;
}
