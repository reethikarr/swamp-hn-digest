import { z } from "npm:zod@4";

// Digest of Hacker News top stories whose titles match any keyword.
// Public no-auth API: https://github.com/HackerNews/API

const API = "https://hacker-news.firebaseio.com/v0";

/** A raw item from the HN API; `null` when the item was deleted or missing. */
export type HnItem = {
  id: number;
  title?: string;
  url?: string;
  score?: number;
  by?: string;
} | null;

/** A matched story as stored in the digest resource. */
export type Story = {
  id: number;
  title: string;
  url: string;
  score: number;
  by: string;
};

/**
 * Pure filter: keep stories whose title contains any keyword
 * (case-insensitive), stopping once `limit` stories are collected.
 * Missing urls fall back to the HN item page; missing score/by default to 0/"".
 */
export function filterStories(
  items: HnItem[],
  keywords: string[],
  limit: number,
): Story[] {
  const needles = keywords.map((k) => k.trim().toLowerCase()).filter(Boolean);
  const out: Story[] = [];
  for (const item of items) {
    if (out.length >= limit) break;
    if (!item || !item.title) continue;
    const title = item.title.toLowerCase();
    if (!needles.some((n) => title.includes(n))) continue;
    out.push({
      id: item.id,
      title: item.title,
      url: item.url ?? `https://news.ycombinator.com/item?id=${item.id}`,
      score: item.score ?? 0,
      by: item.by ?? "",
    });
  }
  return out;
}

/** Fetch `path` from the HN API and parse JSON; throws on non-2xx. */
async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API}${path}`);
  if (!response.ok) {
    throw new Error(`HN API ${path} failed: ${response.status}`);
  }
  return await response.json() as T;
}

/** The subset of the swamp method context this model uses. */
type Context = {
  writeResource: (
    spec: string,
    name: string,
    data: Record<string, unknown>,
  ) => Promise<unknown>;
};

/** Swamp model definition for `@reethikarr/hn-digest`. */
export const model = {
  type: "@reethikarr/hn-digest",
  version: "2026.12.29.1",
  resources: {
    /** Resource spec: the latest keyword-matched digest, kept 7 days. */
    digest: {
      description: "Top HN stories whose titles match the keywords",
      schema: z.object({
        keywords: z.array(z.string()),
        scanned: z.number(),
        stories: z.array(z.object({
          id: z.number(),
          title: z.string(),
          url: z.string(),
          score: z.number(),
          by: z.string(),
        })),
        checkedAt: z.string(),
      }),
      lifetime: "7d",
      garbageCollection: 10,
    },
  },
  methods: {
    /** Method: scan the top 100 HN stories and write matches to `digest`. */
    digest: {
      description: "Scan HN top stories and keep titles matching any keyword",
      arguments: z.object({
        keywords: z.array(z.string()).min(1),
        limit: z.number().int().positive().default(10),
      }),
      execute: async (
        args: { keywords: string[]; limit: number },
        ctx: Context,
      ) => {
        const ids = (await getJson<number[]>("/topstories.json")).slice(0, 100);
        const items = await Promise.all(
          ids.map((id) => getJson<HnItem>(`/item/${id}.json`)),
        );
        const stories = filterStories(items, args.keywords, args.limit);
        const handle = await ctx.writeResource("digest", "top", {
          keywords: args.keywords,
          scanned: items.length,
          stories,
          checkedAt: new Date().toISOString(),
        });
        return { dataHandles: [handle] };
      },
    },
  },
};
