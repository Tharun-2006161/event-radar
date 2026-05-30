import dotenv from "dotenv";
import path from "path";
import Typesense from "typesense";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

// ─── Configuration ──────────────────────────────────────────
const TYPESENSE_HOST = process.env.TYPESENSE_HOST || "localhost";
const TYPESENSE_PORT = parseInt(process.env.TYPESENSE_PORT || "8108", 10);
const TYPESENSE_PROTOCOL = process.env.TYPESENSE_PROTOCOL || "http";
const TYPESENSE_API_KEY = process.env.TYPESENSE_API_KEY || "evently_typesense_key";
const TICKETMASTER_API_KEY = process.env.TICKETMASTER_API_KEY || "";

const TM_BASE_URL = "https://app.ticketmaster.com/discovery/v2";
const EVENTS_COLLECTION = "events";
const TARGET_EVENT_COUNT = 200;
const PAGE_SIZE = 50;
const RATE_LIMIT_DELAY_MS = 250; // ms between requests

// ─── Typesense Client ───────────────────────────────────────
const typesense = new Typesense.Client({
  nodes: [
    {
      host: TYPESENSE_HOST,
      port: TYPESENSE_PORT,
      protocol: TYPESENSE_PROTOCOL,
    },
  ],
  apiKey: TYPESENSE_API_KEY,
  connectionTimeoutSeconds: 10,
});

// ─── Collection Schema ──────────────────────────────────────
const eventsSchema: Typesense.CollectionCreateSchema = {
  name: EVENTS_COLLECTION,
  fields: [
    { name: "id", type: "string" },
    { name: "name", type: "string", facet: false },
    { name: "description", type: "string", facet: false },
    { name: "category", type: "string", facet: true },
    { name: "venue", type: "string", facet: true },
    { name: "image", type: "string", facet: false, index: false, optional: true },
    { name: "eventDate", type: "string", facet: false, sort: true },
    { name: "location", type: "geopoint", facet: false },
    { name: "createdAt", type: "int64", facet: false, sort: true },
  ],
  default_sorting_field: "createdAt",
};

// ─── Interfaces ─────────────────────────────────────────────
interface TicketmasterEvent {
  id: string;
  name: string;
  info?: string;
  description?: string;
  classifications?: Array<{
    segment?: { name: string };
    genre?: { name: string };
  }>;
  _embedded?: {
    venues?: Array<{
      name: string;
      location?: {
        latitude: string;
        longitude: string;
      };
    }>;
  };
  images?: Array<{
    url: string;
    ratio?: string;
    width?: number;
    height?: number;
  }>;
  dates?: {
    start?: {
      dateTime?: string;
      localDate?: string;
    };
  };
}

interface EventDocument {
  id: string;
  name: string;
  description: string;
  category: string;
  venue: string;
  image: string;
  eventDate: string;
  location: [number, number];
  createdAt: number;
}

// ─── Helpers ────────────────────────────────────────────────
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractCategory(event: TicketmasterEvent): string {
  const classification = event.classifications?.[0];
  return classification?.segment?.name || classification?.genre?.name || "Other";
}

function extractVenue(event: TicketmasterEvent): string {
  return event._embedded?.venues?.[0]?.name || "Unknown Venue";
}

function extractImage(event: TicketmasterEvent): string {
  if (!event.images?.length) return "";
  // Prefer 16:9 ratio images, fallback to largest
  const preferred = event.images.find((img) => img.ratio === "16_9" && (img.width || 0) >= 640);
  return preferred?.url || event.images[0].url;
}

function extractLocation(event: TicketmasterEvent): [number, number] | null {
  const venue = event._embedded?.venues?.[0];
  if (!venue?.location?.latitude || !venue?.location?.longitude) return null;
  const lat = parseFloat(venue.location.latitude);
  const lon = parseFloat(venue.location.longitude);
  if (isNaN(lat) || isNaN(lon)) return null;
  return [lat, lon];
}

function extractEventDate(event: TicketmasterEvent): string {
  return event.dates?.start?.dateTime || event.dates?.start?.localDate || new Date().toISOString();
}

function transformEvent(event: TicketmasterEvent): EventDocument | null {
  const location = extractLocation(event);
  if (!location) return null; // Skip events without geo data

  return {
    id: event.id,
    name: event.name,
    description: event.info || event.description || `${event.name} — live event experience`,
    category: extractCategory(event),
    venue: extractVenue(event),
    image: extractImage(event),
    eventDate: extractEventDate(event),
    location,
    createdAt: Math.floor(Date.now() / 1000),
  };
}

// ─── Fetch from Ticketmaster ────────────────────────────────
async function fetchTicketmasterEvents(page: number = 0): Promise<{
  events: TicketmasterEvent[];
  totalPages: number;
  totalElements: number;
}> {
  const url = new URL(`${TM_BASE_URL}/events.json`);
  url.searchParams.set("apikey", TICKETMASTER_API_KEY);
  url.searchParams.set("size", PAGE_SIZE.toString());
  url.searchParams.set("page", page.toString());
  url.searchParams.set("sort", "date,asc");
  url.searchParams.set("countryCode", "US");
  url.searchParams.set("locale", "*");

  const response = await fetch(url.toString());

  if (response.status === 429) {
    console.warn("⏳ Rate limited — waiting 2s...");
    await sleep(2000);
    return fetchTicketmasterEvents(page);
  }

  if (!response.ok) {
    throw new Error(`Ticketmaster API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  const events = data._embedded?.events || [];
  const totalPages = data.page?.totalPages || 0;
  const totalElements = data.page?.totalElements || 0;

  return { events, totalPages, totalElements };
}

// ─── Ensure Collection ──────────────────────────────────────
async function ensureCollection(): Promise<void> {
  try {
    await typesense.collections(EVENTS_COLLECTION).retrieve();
    console.log(`🔄 Dropping existing "${EVENTS_COLLECTION}" collection...`);
    await typesense.collections(EVENTS_COLLECTION).delete();
  } catch {
    // Collection doesn't exist — that's fine
  }
  await typesense.collections().create(eventsSchema);
  console.log(`✅ Created "${EVENTS_COLLECTION}" collection`);
}

// ─── Bulk Index ─────────────────────────────────────────────
async function bulkIndex(documents: EventDocument[]): Promise<void> {
  if (documents.length === 0) return;

  const BATCH_SIZE = 40;
  for (let i = 0; i < documents.length; i += BATCH_SIZE) {
    const batch = documents.slice(i, i + BATCH_SIZE);
    try {
      const result = await typesense
        .collections(EVENTS_COLLECTION)
        .documents()
        .import(batch, { action: "upsert" });

      const errors = result.filter((r: any) => !r.success);
      if (errors.length > 0) {
        console.warn(`  ⚠️ ${errors.length} documents failed in batch ${i / BATCH_SIZE + 1}`);
        errors.slice(0, 3).forEach((e: any) => console.warn(`    → ${e.error}`));
      }
    } catch (err) {
      console.error(`  ❌ Batch ${i / BATCH_SIZE + 1} failed:`, err);
    }
  }
}

// ─── Mock Data Generation ──────────────────────────────────────
function generateMockEvents(count: number): EventDocument[] {
  const events: EventDocument[] = [];
  const categories = ["Music", "Sports", "Arts & Theatre", "Film", "Comedy", "Family", "Other"];
  const venues = ["Madison Square Garden", "Staples Center", "O2 Arena", "Wembley Stadium", "Sydney Opera House"];
  const cities = [[40.7128, -74.0060], [34.0522, -118.2437], [51.5074, -0.1278], [-33.8688, 151.2093]];

  for (let i = 0; i < count; i++) {
    const category = categories[Math.floor(Math.random() * categories.length)];
    const venue = venues[Math.floor(Math.random() * venues.length)];
    const city = cities[Math.floor(Math.random() * cities.length)];
    const lat = city[0] + (Math.random() - 0.5) * 0.5;
    const lon = city[1] + (Math.random() - 0.5) * 0.5;
    
    // Future date within next 30 days
    const eventDate = new Date(Date.now() + Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString();

    events.push({
      id: `mock_ev_${i}`,
      name: `Awesome ${category} Event ${i+1}`,
      description: `Experience the best ${category} event in town at ${venue}. Get ready for an unforgettable night!`,
      category,
      venue,
      image: `https://picsum.photos/seed/${i}/800/450`,
      eventDate,
      location: [lat, lon],
      createdAt: Math.floor(Date.now() / 1000),
    });
  }
  return events;
}

// ─── Main Seed Function ─────────────────────────────────────
async function seed(): Promise<void> {
  console.log("\n🌱 Evently Data Seeder");
  console.log("━".repeat(50));

  // 1. Ensure Typesense collection
  await ensureCollection();

  const allEvents: EventDocument[] = [];

  if (!TICKETMASTER_API_KEY || TICKETMASTER_API_KEY === "your_ticketmaster_api_key_here") {
    console.log("⚠️ TICKETMASTER_API_KEY is not set! Generating mock data instead...");
    const mockEvents = generateMockEvents(TARGET_EVENT_COUNT);
    allEvents.push(...mockEvents);
  } else {
    // 2. Fetch events with pagination
    let currentPage = 0;
    let totalPages = 1;

    console.log(`\n📡 Fetching events from Ticketmaster (target: ${TARGET_EVENT_COUNT})...`);

    while (allEvents.length < TARGET_EVENT_COUNT && currentPage < totalPages && currentPage < 10) {
      try {
        const { events, totalPages: tp } = await fetchTicketmasterEvents(currentPage);
        totalPages = Math.min(tp, 10); // Cap at 10 pages

        let transformedCount = 0;
        for (const event of events) {
          const transformed = transformEvent(event);
          if (transformed) {
            // Deduplicate by ID
            if (!allEvents.find((e) => e.id === transformed.id)) {
              allEvents.push(transformed);
              transformedCount++;
            }
          }
        }

        console.log(
          `  📄 Page ${currentPage + 1}/${totalPages}: ${events.length} fetched → ${transformedCount} valid (total: ${allEvents.length})`
        );

        currentPage++;
        await sleep(RATE_LIMIT_DELAY_MS);
      } catch (err) {
        console.error(`  ❌ Error on page ${currentPage}:`, err);
        currentPage++;
        await sleep(1000);
      }
    }
  }

  console.log(`\n📊 Total valid events: ${allEvents.length}`);

  // 3. Print category distribution
  const categoriesMap = new Map<string, number>();
  for (const event of allEvents) {
    categoriesMap.set(event.category, (categoriesMap.get(event.category) || 0) + 1);
  }
  console.log("\n📂 Category Distribution:");
  for (const [cat, count] of [...categoriesMap.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  ├── ${cat}: ${count}`);
  }

  // 4. Bulk index into Typesense
  console.log(`\n📤 Indexing ${allEvents.length} events into Typesense...`);
  await bulkIndex(allEvents);

  // 5. Verify
  const collection = await typesense.collections(EVENTS_COLLECTION).retrieve();
  console.log(`\n✅ Indexing complete! Collection now has ${collection.num_documents} documents`);
  console.log("━".repeat(50));
  console.log("🎉 Seeding finished!\n");
}

seed().catch((err) => {
  console.error("Fatal error during seeding:", err);
  process.exit(1);
});
