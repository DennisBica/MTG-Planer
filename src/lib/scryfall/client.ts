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

const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minuter
const SETS_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 timmar
const MAX_SEARCH_CACHE_ENTRIES = 200;

const EXCLUDED_SET_TYPES = new Set<string>([
  "token",
  "memorabilia",
  "minigame",
]);

export interface CardSearchResult {
  cards: MtgCard[];
  totalCards: number;
  hasMore: boolean;
  page: number;
}

export type CollectionIdentifierInput =
  | string
  | {
      id?: string;
      name?: string;
      set?: string;
      collectorNumber?: string;
    };

type ScryfallCollectionIdentifier =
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

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

class TtlCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();
  private readonly maxEntries: number;

  constructor(maxEntries: number) {
    this.maxEntries = maxEntries;
  }

  get(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) {
      return null;
    }
    if (Date.now() >= entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  set(key: string, value: T, ttlMs: number): void {
    if (this.store.size >= this.maxEntries && !this.store.has(key)) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  clear(): void {
    this.store.clear();
  }
}

const searchCache = new TtlCache<CardSearchResult>(MAX_SEARCH_CACHE_ENTRIES);
const setsCache = new TtlCache<NormalizedMtgSet[]>(2);

let lastRequestTimestamp = 0;
let throttleChain: Promise<void> = Promise.resolve();

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function scheduleThrottledRequest(minDelayMs: number): Promise<void> {
  if (minDelayMs <= 0) {
    return Promise.resolve();
  }

  const next = throttleChain.then(async () => {
    const elapsed = Date.now() - lastRequestTimestamp;
    if (elapsed < minDelayMs) {
      await delay(minDelayMs - elapsed);
    }
    lastRequestTimestamp = Date.now();
  });

  throttleChain = next.catch(() => undefined);
  return next;
}

export function clearScryfallCache(): void {
  searchCache.clear();
  setsCache.clear();
  lastRequestTimestamp = 0;
}

async function parseErrorDetails(response: Response): Promise<{
  code?: string;
  details?: string;
}> {
  try {
    const body = (await response.json()) as {
      object?: string;
      code?: string;
      details?: string;
    };
    return { code: body.code, details: body.details };
  } catch {
    return {};
  }
}

/**
 * Söker kort via Scryfall `/cards/search` med caching, rate-limit-skydd
 * och korrekt hantering av 404 (0 träffar -> tom lista).
 */
export async function searchScryfallCards(
  query: string,
  page: number = 1,
  options: ScryfallClientOptions = {}
): Promise<CardSearchResult> {
  const trimmedQuery = query.trim();
  const safePage = Number.isInteger(page) && page >= 1 ? page : 1;

  if (!trimmedQuery) {
    return { cards: [], totalCards: 0, hasMore: false, page: safePage };
  }

  const cacheKey = `${trimmedQuery.toLowerCase()}::p${safePage}`;
  if (!options.bypassCache) {
    const cached = searchCache.get(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const minDelayMs = options.minDelayMs ?? DEFAULT_MIN_REQUEST_DELAY_MS;
  await scheduleThrottledRequest(minDelayMs);

  const url = new URL(`${SCRYFALL_API_BASE}/cards/search`);
  url.searchParams.set("q", trimmedQuery);
  url.searchParams.set("page", String(safePage));

  const response = await fetchImpl(url.toString(), {
    method: "GET",
    headers: { ...SCRYFALL_HEADERS },
    next: { revalidate: 300 },
  });

  if (response.status === 404) {
    const emptyResult: CardSearchResult = {
      cards: [],
      totalCards: 0,
      hasMore: false,
      page: safePage,
    };
    searchCache.set(cacheKey, emptyResult, SEARCH_CACHE_TTL_MS);
    return emptyResult;
  }

  if (!response.ok) {
    const err = await parseErrorDetails(response);
    throw new ScryfallApiError(
      err.details ?? `Scryfall search failed with status ${response.status}`,
      response.status,
      err.details
    );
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

  searchCache.set(cacheKey, result, SEARCH_CACHE_TTL_MS);
  return result;
}

function toScryfallIdentifier(
  input: CollectionIdentifierInput
): ScryfallCollectionIdentifier | null {
  if (typeof input === "string") {
    const name = input.trim();
    return name ? { name } : null;
  }

  if (input.id?.trim()) {
    return { id: input.id.trim() };
  }

  const set = input.set?.trim().toLowerCase();
  const collectorNumber = input.collectorNumber?.trim();
  if (set && collectorNumber) {
    return { set, collector_number: collectorNumber };
  }

  const name = input.name?.trim();
  if (name) {
    return set ? { name, set } : { name };
  }

  return null;
}

function formatNotFoundIdentifier(
  identifier: Partial<ScryfallCollectionIdentifier> & {
    collector_number?: string;
    name?: string;
    set?: string;
    id?: string;
  }
): string {
  if (identifier.name && identifier.set) {
    return `${identifier.name} (${identifier.set.toUpperCase()})`;
  }
  if (identifier.name) {
    return identifier.name;
  }
  if (identifier.set && identifier.collector_number) {
    return `${identifier.set.toUpperCase()} #${identifier.collector_number}`;
  }
  if (identifier.id) {
    return identifier.id;
  }
  return "Okänt kort";
}

/**
 * Hämtar en batch av kort via Scryfall `POST /cards/collection`, automatiskt
 * uppdelat i batchar om max 75 kort per anrop enligt Scryfalls begränsning.
 */
export async function fetchCardCollection(
  identifiers: CollectionIdentifierInput[],
  options: ScryfallClientOptions = {}
): Promise<CardCollectionResult> {
  const validIdentifiers = identifiers
    .map(toScryfallIdentifier)
    .filter((id): id is ScryfallCollectionIdentifier => id !== null);

  if (validIdentifiers.length === 0) {
    return { found: [], notFound: [] };
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const minDelayMs = options.minDelayMs ?? DEFAULT_MIN_REQUEST_DELAY_MS;

  const found: MtgCard[] = [];
  const notFound: string[] = [];

  for (
    let i = 0;
    i < validIdentifiers.length;
    i += SCRYFALL_COLLECTION_BATCH_SIZE
  ) {
    const batch = validIdentifiers.slice(i, i + SCRYFALL_COLLECTION_BATCH_SIZE);
    await scheduleThrottledRequest(minDelayMs);

    const response = await fetchImpl(`${SCRYFALL_API_BASE}/cards/collection`, {
      method: "POST",
      headers: {
        ...SCRYFALL_HEADERS,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ identifiers: batch }),
    });

    if (!response.ok) {
      const err = await parseErrorDetails(response);
      throw new ScryfallApiError(
        err.details ??
          `Scryfall collection lookup failed with status ${response.status}`,
        response.status,
        err.details
      );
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
      notFound.push(...payload.not_found.map(formatNotFoundIdentifier));
    }
  }

  return { found, notFound };
}

/**
 * Hämtar cachad lista över Magic-sets från Scryfall `/sets` sorterad med
 * nyaste sets först.
 */
export async function fetchPlayableSets(
  options: ScryfallClientOptions = {}
): Promise<NormalizedMtgSet[]> {
  const cacheKey = "playable-sets";
  if (!options.bypassCache) {
    const cached = setsCache.get(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const minDelayMs = options.minDelayMs ?? DEFAULT_MIN_REQUEST_DELAY_MS;
  await scheduleThrottledRequest(minDelayMs);

  const response = await fetchImpl(`${SCRYFALL_API_BASE}/sets`, {
    method: "GET",
    headers: { ...SCRYFALL_HEADERS },
    next: { revalidate: 21600 },
  });

  if (!response.ok) {
    const err = await parseErrorDetails(response);
    throw new ScryfallApiError(
      err.details ?? `Scryfall sets lookup failed with status ${response.status}`,
      response.status,
      err.details
    );
  }

  const payload = (await response.json()) as {
    data?: ScryfallRawSet[];
  };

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

  setsCache.set(cacheKey, sets, SETS_CACHE_TTL_MS);
  return sets;
}
