import { getSignalsByUserId, Signal } from "../database/signalRepository";
import { searchEventsByCategory } from "./typesenseService";

// ─── Time Decay Constants ───────────────────────────────────
// Half-life = 7 days → decayRate = ln(2) / (7 * 24) ≈ 0.0041
const DECAY_RATE = 0.0041;
const ACTION_WEIGHTS: Record<string, number> = {
  view: 1.0,
  save: 3.0,
  click: 2.0,
  unsave: -1.5,
};

// ─── Interfaces ─────────────────────────────────────────────
interface CategoryScore {
  category: string;
  score: number;
  signalCount: number;
}

interface ScoredEvent {
  document: any;
  finalScore: number;
  searchScore: number;
  preferenceBoost: number;
  timeDecayBoost: number;
}

// ─── Time Decay Function ────────────────────────────────────
// weight = exp(-decayRate * hoursSinceSignal)
function calculateTimeDecay(signalDate: string): number {
  const now = Date.now();
  const signalTime = new Date(signalDate).getTime();
  const hoursSince = (now - signalTime) / (1000 * 60 * 60);
  return Math.exp(-DECAY_RATE * hoursSince);
}

// ─── Build Category Preference Profile ──────────────────────
function buildCategoryProfile(signals: Signal[]): CategoryScore[] {
  const categoryMap = new Map<string, { score: number; count: number }>();

  for (const signal of signals) {
    if (!signal.category) continue;

    const timeDecay = calculateTimeDecay(signal.createdAt);
    const actionWeight = ACTION_WEIGHTS[signal.action] || 1.0;

    // Dwell time bonus: logarithmic scaling for view signals
    let dwellBonus = 1.0;
    if (signal.action === "view" && signal.dwellTimeSeconds > 0) {
      dwellBonus = 1.0 + Math.log1p(signal.dwellTimeSeconds / 10);
    }

    const weight = actionWeight * timeDecay * dwellBonus;

    const existing = categoryMap.get(signal.category) || { score: 0, count: 0 };
    existing.score += weight;
    existing.count += 1;
    categoryMap.set(signal.category, existing);
  }

  const scores: CategoryScore[] = [];
  for (const [category, data] of categoryMap) {
    scores.push({
      category,
      score: data.score,
      signalCount: data.count,
    });
  }

  // Sort by score descending
  scores.sort((a, b) => b.score - a.score);
  return scores;
}

// ─── Generate Personalized Feed ─────────────────────────────
export async function generatePersonalizedFeed(
  userId: string,
  page: number = 1,
  perPage: number = 20
): Promise<{ events: ScoredEvent[]; categoryScores: CategoryScore[]; found: number }> {
  // 1. Fetch user signals
  const signals = getSignalsByUserId(userId);

  // 2. Build category preference profile
  const categoryScores = buildCategoryProfile(signals);

  // 3. If no signals (cold start), return popular/recent events
  if (categoryScores.length === 0) {
    const fallback = await searchEventsByCategory([], page, perPage);
    const events: ScoredEvent[] = (fallback.hits || []).map((hit: any, index: number) => ({
      document: hit.document,
      finalScore: 100 - index,
      searchScore: hit.text_match_info?.score || 0,
      preferenceBoost: 0,
      timeDecayBoost: 0,
    }));

    return { events, categoryScores: [], found: fallback.found };
  }

  // 4. Fetch events matching top categories (up to 5)
  const topCategories = categoryScores.slice(0, 5).map((cs) => cs.category);
  const maxScore = categoryScores[0]?.score || 1;

  // Normalize category scores to [0, 1]
  const normalizedScores = new Map<string, number>();
  for (const cs of categoryScores) {
    normalizedScores.set(cs.category, cs.score / maxScore);
  }

  // Fetch more events to allow proper scoring and pagination
  const fetchPerPage = Math.min(perPage * 3, 100);
  const result = await searchEventsByCategory(topCategories, 1, fetchPerPage);

  // 5. Score and rank events
  const scoredEvents: ScoredEvent[] = (result.hits || []).map((hit: any) => {
    const doc = hit.document;
    const searchScore = hit.text_match_info?.score || 0;

    // Preference boost based on category match
    const preferenceBoost = (normalizedScores.get(doc.category) || 0) * 50;

    // Time decay boost: newer events get a small boost
    let timeDecayBoost = 0;
    if (doc.eventDate) {
      const eventTime = new Date(doc.eventDate).getTime();
      const now = Date.now();
      const hoursUntilEvent = (eventTime - now) / (1000 * 60 * 60);
      // Boost upcoming events (within next 7 days)
      if (hoursUntilEvent > 0 && hoursUntilEvent < 168) {
        timeDecayBoost = Math.exp(-0.005 * hoursUntilEvent) * 20;
      }
    }

    const finalScore = searchScore + preferenceBoost + timeDecayBoost;

    return {
      document: doc,
      finalScore,
      searchScore,
      preferenceBoost,
      timeDecayBoost,
    };
  });

  // Sort by final score
  scoredEvents.sort((a, b) => b.finalScore - a.finalScore);

  // Paginate
  const start = (page - 1) * perPage;
  const paginated = scoredEvents.slice(start, start + perPage);

  return {
    events: paginated,
    categoryScores,
    found: scoredEvents.length,
  };
}
