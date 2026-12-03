import { getJson, type CachedResult } from './cache';
import { stripTags } from './ddragon';
import type {
  AugmentView,
  OpggAugmentMeta,
  OpggAugmentStat,
  OpggTier,
  Rarity,
} from './types';

const BASE = 'https://lol-api-champion.op.gg';
const TIER_TTL = 10 * 60 * 1000;
const META_TTL = 24 * 60 * 60 * 1000;

interface TierFallback {
  generatedAt: string;
  patch: string;
  source: string;
  data: OpggTier[];
}

let fallbackPromise: Promise<TierFallback | null> | null = null;

function loadTierFallback(): Promise<TierFallback | null> {
  if (!fallbackPromise) {
    fallbackPromise = (async () => {
      try {
        const res = await fetch(new URL('data/opgg-tiers-fallback.json', document.baseURI), {
          cache: 'no-cache',
        });
        if (!res.ok) return null;
        const data = (await res.json()) as TierFallback;
        return Array.isArray(data.data) && data.data.length > 100 ? data : null;
      } catch {
        return null;
      }
    })();
  }
  return fallbackPromise;
}

export async function fetchTiers(opts?: {
  force?: boolean;
  signal?: AbortSignal;
}): Promise<CachedResult<{ data: OpggTier[] }>> {
  try {
    return await getJson<{ data: OpggTier[] }>({
      key: 'opgg:tiers',
      url: `${BASE}/api/contents/tiers?type=aram_mayhem&hl=zh_CN`,
      ttl: TIER_TTL,
      retries: 2,
      ...opts,
    });
  } catch (err) {
    if (opts?.signal?.aborted) throw err;
    const fallback = await loadTierFallback();
    if (fallback) {
      return {
        data: { data: fallback.data },
        fetchedAt: Date.parse(fallback.generatedAt) || Date.now(),
        stale: true,
      };
    }
    throw err;
  }
}

export function fetchAugmentMeta(opts?: { force?: boolean; signal?: AbortSignal }) {
  return getJson<{ data: OpggAugmentMeta[] }>({
    key: 'opgg:augment-meta',
    url: `${BASE}/api/meta/aram-augments?hl=zh_CN`,
    ttl: META_TTL,
    ...opts,
  });
}

export function fetchChampionAugments(
  championId: number,
  opts?: { force?: boolean; signal?: AbortSignal },
) {
  return getJson<{ data: OpggAugmentStat[] }>({
    key: `opgg:augments:${championId}`,
    url: `${BASE}/api/contents/stats/champions/${championId}/aram-augments?hl=zh_CN`,
    ttl: TIER_TTL,
    ...opts,
  });
}

export function buildAugmentViews(
  meta: OpggAugmentMeta[],
  stats: OpggAugmentStat[],
): AugmentView[] {
  const metaById = new Map(meta.map((m) => [m.id, m]));
  const views: AugmentView[] = [];
  for (const stat of stats) {
    const m = metaById.get(stat.id);
    if (m) {
      views.push({
        ...m,
        desc: stripTags(m.desc || ''),
        tier: stat.tier,
        performance: stat.performance,
        popular: stat.popular,
      });
    } else {
      views.push({
        id: stat.id,
        name: `强化 ${stat.id}`,
        key: '',
        largeIcon: '',
        smallIcon: '',
        rarity: 4,
        desc: '',
        tier: stat.tier,
        performance: stat.performance,
        popular: stat.popular,
        unknown: true,
      });
    }
  }
  return views;
}

export function sortRecommended(a: AugmentView, b: AugmentView): number {
  return b.popular - a.popular || a.tier - b.tier || b.performance - a.performance;
}

export function sortStrength(a: AugmentView, b: AugmentView): number {
  return a.tier - b.tier || b.performance - a.performance || b.popular - a.popular;
}

export function isRarity(value: number): value is Rarity {
  return value === 1 || value === 4 || value === 8;
}
