import type { MtgCard } from "@/types/mtg";
import {
  normalizeScryfallCard,
  type NormalizedMtgSet,
  type ScryfallRawCard,
  type ScryfallRawSet,
} from "@/lib/scryfall/normalizer";

export const SCRYFALL_API_BASE = "https://api.scryfall.com";
export const SCRYFALL_COLLECTION_BATCH_SIZE = 75;
export const DEFAULT_MIN_REQUEST_DELAY_MS = 80;

export const SCRYFALL_HEADERS: Readonly<Record<string, string>> = {
  "User-Agent": "MTG-Planer/0.1 (+https://github.com/DennisBica/MTGsPlan)",
  Accept: "application/json",
};

const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
const SETS_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const MAX_SEARCH_CACHE_ENTRIES = 200;
const EXCLUDED_SET_TYPES = new Set(["token", "memorabilia", "minigame"]);

export interface CardSearchResult {
  cards: MtgCard[];
  totalCards: number;
  hasMore: boolean;
  page: number;
}

export type CollectionIdentifierInput =
  | string
  | { id?: string; name?: string; set?: string; collectorNumber?: string };

type ScryfallIdentifier =
  | { id: string }
  | { set: string; collector_number: string }
  | { name: string; set?: string };

export interface CardCollectionResult {
  found: MtgCard[];
  notFound: string[];
}

export interface ScryfallClientOptions {
  fetchImpl?: typeof fetch;
  minDelayMs?: number;
  bypassCache?: boolean;
}

export class ScryfallApiError extends Error {
  readonly status: number;
  readonly details?: string;

  constructor(message: string, status: number, details?: string) {
    super(message);
    this.name = "ScryfallApiError";
    this.status = status;
    this.details = details;
  }
}

type CacheEntry<T> = { value: T; expiresAt: number };

const searchCache = new Map<string, CacheEntry<CardSearchResult>>();
let setsCache: CacheEntry<NormalizedMtgSet[]> | null = null;
let lastRequestAt = 0;
let throttleQueue: Promise<void> = Promise.resolve();

export function clearScryfallCache(): void {
  searchCache.clear();
  setsCache = null;
  lastRequestAt = 0;
}

function getCachedSearch(key: string): CardSearchResult | null {
  const entry = searchCache.get(key);
  if (!entry) return null;
  if (Date.now() >= entry.expiresAt) {
    searchCache.delete(key);
    return null;
  }
  return entry.value;
}

function setCachedSearch(key: string, value: CardSearchResult): void {
  if (searchCache.size >= MAX_SEARCH_CACHE_ENTRIES && !searchCache.has(key)) {
    const oldestKey = searchCache.keys().next().value;
    if (oldestKey !== undefined) searchCache.delete(oldestKey);
  }
  searchCache.set(key, { value, expiresAt: Date.now() + SEARCH_CACHE_TTL_MS });
}

function throttle(minDelayMs: number): Promise<void> {
  if (minDelayMs <= 0) return Promise.resolve();

  const next = throttleQueue.then(async () => {
    const waitMs = minDelayMs - (Date.now() - lastRequestAt);
    if (waitMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
    lastRequestAt = Date.now();
  });

  throttleQueue = next.catch(() => undefined);
  return next;
}

async function fetchScryfall(
  url: string,
  init: RequestInit,
  options: ScryfallClientOptions
): Promise<Response> {
  const fetchImpl = options.fetchImpl ?? fetch;
  await throttle(options.minDelayMs ?? DEFAULT_MIN_REQUEST_DELAY_MS);
  return fetchImpl(url, {
    ...init,
    headers: { ...SCRYFALL_HEADERS, ...(init.headers ?? {}) },
  });
}

async function throwScryfallError(
  response: Response,
  context: string
): Promise<never> {
  let details: string | undefined;
  try {
    const body = (await response.json()) as { details?: string };
    details = body.details;
  } catch {
    // Ingen JSON-kropp i felsvaret
  }
  throw new ScryfallApiError(
    details ?? `${context} (status ${response.status})`,
    response.status,
    details
  );
}

/**
 * Söker kort via Scryfall `/cards/search` med caching, rate-limit-skydd
 * och hantering av 404 (0 träffar -> tom lista).
 */
export async function searchScryfallCards(
  query: string,
  page = 1,
  options: ScryfallClientOptions = {}
): Promise<CardSearchResult> {
  const trimmed = query.trim();
  const safePage = Number.isInteger(page) && page >= 1 ? page : 1;
  if (!trimmed) {
    return { cards: [], totalCards: 0, hasMore: false, page: safePage };
  }

  const cacheKey = `${trimmed.toLowerCase()}::p${safePage}`;
  if (!options.bypassCache) {
    const cached = getCachedSearch(cacheKey);
    if (cached) return cached;
  }

  const url = new URL(`${SCRYFALL_API_BASE}/cards/search`);
  url.searchParams.set("q", trimmed);
  url.searchParams.set("page", String(safePage));

  const response = await fetchScryfall(
    url.toString(),
    { method: "GET", next: { revalidate: 300 } },
    options
  );

  if (response.status === 404) {
    const empty: CardSearchResult = {
      cards: [],
      totalCards: 0,
      hasMore: false,
      page: safePage,
    };
    setCachedSearch(cacheKey, empty);
    return empty;
  }

  if (!response.ok) {
    await throwScryfallError(response, "Scryfall search failed");
  }

  const data = (await response.json()) as {
    data?: ScryfallRawCard[];
    total_cards?: number;
    has_more?: boolean;
  };

  const result: CardSearchResult = {
    cards: Array.isArray(data.data)
      ? data.data.map(normalizeScryfallCard)
      : [],
    totalCards: typeof data.total_cards === "number" ? data.total_cards : 0,
    hasMore: Boolean(data.has_more),
    page: safePage,
  };

  setCachedSearch(cacheKey, result);
  return result;
}

function toScryfallIdentifier(
  input: CollectionIdentifierInput
): ScryfallIdentifier | null {
  if (typeof input === "string") {
    const name = input.trim();
    return name ? { name } : null;
  }
  if (input.id?.trim()) return { id: input.id.trim() };

  const set = input.set?.trim().toLowerCase();
  const collectorNumber = input.collectorNumber?.trim();
  if (set && collectorNumber) {
    return { set, collector_number: collectorNumber };
  }

  const name = input.name?.trim();
  if (name) return set ? { name, set } : { name };
  return null;
}

function formatNotFound(item: {
  id?: string;
  name?: string;
  set?: string;
  collector_number?: string;
}): string {
  if (item.name && item.set) return `${item.name} (${item.set.toUpperCase()})`;
  if (item.name) return item.name;
  if (item.set && item.collector_number) {
    return `${item.set.toUpperCase()} #${item.collector_number}`;
  }
  return item.id ?? "Okänt kort";
}

/**
 * Batch-hämtar kort via Scryfall `POST /cards/collection` i grupper om max 75 kort.
 */
export async function fetchCardCollection(
  identifiers: CollectionIdentifierInput[],
  options: ScryfallClientOptions = {}
): Promise<CardCollectionResult> {
  const valid = identifiers
    .map(toScryfallIdentifier)
    .filter((id): id is ScryfallIdentifier => id !== null);

  if (valid.length === 0) return { found: [], notFound: [] };

  const found: MtgCard[] = [];
  const notFound: string[] = [];

  for (let i = 0; i < valid.length; i += SCRYFALL_COLLECTION_BATCH_SIZE) {
    const batch = valid.slice(i, i + SCRYFALL_COLLECTION_BATCH_SIZE);
    const response = await fetchScryfall(
      `${SCRYFALL_API_BASE}/cards/collection`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifiers: batch }),
      },
      options
    );

    if (!response.ok) {
      await throwScryfallError(response, "Scryfall collection lookup failed");
    }

    const payload = (await response.json()) as {
      data?: ScryfallRawCard[];
      not_found?: Array<{
        id?: string;
        name?: string;
        set?: string;
        collector_number?: string;
      }>;
    };

    if (Array.isArray(payload.data)) {
      found.push(...payload.data.map(normalizeScryfallCard));
    }
    if (Array.isArray(payload.not_found)) {
      notFound.push(...payload.not_found.map(formatNotFound));
    }
  }

  return { found, notFound };
}

/**
 * Hämtar cachad lista över spelbara Magic-sets från Scryfall `/sets`, nyaste först.
 */
export async function fetchPlayableSets(
  options: ScryfallClientOptions = {}
): Promise<NormalizedMtgSet[]> {
  if (!options.bypassCache && setsCache && Date.now() < setsCache.expiresAt) {
    return setsCache.value;
  }

  const response = await fetchScryfall(
    `${SCRYFALL_API_BASE}/sets`,
    { method: "GET", next: { revalidate: 21600 } },
    options
  );

  if (!response.ok) {
    await throwScryfallError(response, "Scryfall sets lookup failed");
  }

  const payload = (await response.json()) as { data?: ScryfallRawSet[] };
  const sets: NormalizedMtgSet[] = (payload.data ?? [])
    .filter(
      (set) =>
        !EXCLUDED_SET_TYPES.has(set.set_type) &&
        (set.card_count === undefined || set.card_count > 0)
    )
    .map((set) => ({
      code: set.code.toLowerCase(),
      name: set.name,
      releasedAt: set.released_at ?? "",
      setType: set.set_type,
    }))
    .sort((a, b) => b.releasedAt.localeCompare(a.releasedAt));

  setsCache = { value: sets, expiresAt: Date.now() + SETS_CACHE_TTL_MS };
  return sets;
}
