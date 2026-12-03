import { getJson, pruneCacheKeys, readCachedValue, writeCachedValue } from './cache';
import type { CachedResult } from './cache';
import type { CnAugment, CnBuild, CnTier, CnTierPayload } from './types';

const BASE = 'https://mlol.qt.qq.com/go/battle_info/odp_proxy';
const TTL = 6 * 60 * 60 * 1000;

interface CnRaw {
  code?: number;
  data?: {
    _fieldValues?: Record<string, string>;
  };
  message?: string;
  msg?: string;
}

function firstField(json: CnRaw): string {
  const values = Object.values(json.data?._fieldValues ?? {});
  const raw = values[0];
  if (!raw) throw new Error('国服接口返回空数据');
  return raw;
}

function parseJsonField<T>(raw: string): T {
  return JSON.parse(raw) as T;
}

function beijingDate(offsetDays = 0): string {
  const ms = Date.now() + 8 * 60 * 60 * 1000 + offsetDays * 24 * 60 * 60 * 1000;
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

export function parseCnTierList(json: CnRaw): CnTier[] {
  const obj = parseJsonField<{ listcollect?: string }>(firstField(json));
  const parts = obj.listcollect?.split('#') ?? [];
  const out: CnTier[] = [];
  for (const part of parts) {
    const fields = part.split('_');
    if (fields.length < 5) continue;
    const championId = Number(fields[0]);
    const rank = Number(fields[1]);
    const trend = fields[2];
    const winRate = Number(fields[3]);
    const pickRate = Number(fields[4]);
    if (!championId || !Number.isFinite(rank) || !Number.isFinite(winRate)) continue;
    out.push({ championId, rank, trend, winRate, pickRate });
  }
  return out;
}

function parseItemList(raw: string | undefined, limit = 1): number[][] {
  if (!raw) return [];
  return raw
    .split('#')
    .slice(0, limit)
    .map((entry) => {
      const ids = entry.split('$')[0];
      return ids.split(',').map(Number).filter((n) => Number.isFinite(n) && n > 0);
    })
    .filter((ids) => ids.length > 0);
}

function parseFinalBuilds(raw: string | undefined, limit = 3): number[][] {
  if (!raw) return [];
  return raw
    .split(';')
    .slice(0, limit)
    .map((entry) => {
      const cells = entry.split('_');
      const ids = cells[1] ?? '';
      return ids.split(',').map(Number).filter((n) => Number.isFinite(n) && n > 0);
    })
    .filter((ids) => ids.length > 0);
}

const SKILL_MAP: Record<string, string> = { '1': 'Q', '2': 'W', '3': 'E', '4': 'R' };

function parseSkills(raw: string | undefined): { order: string[]; priority: string[] } {
  if (!raw) return { order: [], priority: [] };
  try {
    const obj = parseJsonField<Record<string, {
      qwe?: string;
      sks?: Record<string, { sk?: string; sk_s?: string; sk_w?: string }>;
    }>>(raw);
    const first = obj['1'] ?? obj[Object.keys(obj)[0] ?? '1'];
    if (!first) return { order: [], priority: [] };
    const priority = (first.qwe ?? '')
      .split('&')
      .map((n) => SKILL_MAP[n])
      .filter(Boolean);
    const orders = Object.values(first.sks ?? {});
    const best = orders
      .map((s) => ({ s, play: Number(s.sk_s) || 0 }))
      .sort((a, b) => b.play - a.play)[0]?.s;
    const order = (best?.sk ?? '')
      .split('&')
      .map((n) => SKILL_MAP[n])
      .filter(Boolean);
    return { order, priority };
  } catch {
    return { order: [], priority: [] };
  }
}

function parseAugments(raw: string | undefined): CnAugment[] {
  if (!raw) return [];
  const out: CnAugment[] = [];
  for (const part of raw.split('#')) {
    const cleaned = part.replace(/^[A-Za-z]+:/, '').replace(/^\d+:/, '');
    const cells = cleaned.split('|');
    if (cells.length < 6) continue;
    const augmentId = Number(cells[2]);
    const value = Number(cells[4]);
    const grade = cells[5];
    if (!augmentId || !Number.isFinite(value)) continue;
    if (!out.some((a) => a.id === augmentId)) out.push({ id: augmentId, grade, value });
  }
  return out;
}

export function parseCnBuild(json: CnRaw): CnBuild | null {
  const raw = parseJsonField<{
    itemshoes?: string;
    itemout?: string;
    itemover_rec?: string;
    skill_json?: string;
    augment_json_irank?: string;
    augment_json?: string;
  }>(firstField(json));

  const starting = parseItemList(raw.itemout, 1)[0] ?? [];
  const core = parseFinalBuilds(raw.itemover_rec, 1)[0] ?? [];
  const boots = parseItemList(raw.itemshoes, 1)[0] ?? [];
  const skills = parseSkills(raw.skill_json);
  const augments = parseAugments(raw.augment_json_irank || raw.augment_json);

  if (!starting.length && !core.length && !skills.order.length && !augments.length) return null;
  return {
    startingItems: starting,
    coreItems: core,
    boots,
    skillOrder: skills.order,
    skillPriority: skills.priority,
    augments,
  };
}

export async function fetchCnTiers(opts?: {
  force?: boolean;
  signal?: AbortSignal;
}): Promise<CachedResult<CnTierPayload>> {
  const compactKey = 'cn:tiers-compact';
  const compact = readCachedValue<CnTierPayload>(compactKey);
  if (!opts?.force && compact && Date.now() - compact.at < TTL) {
    return { data: compact.value, fetchedAt: compact.at, stale: false };
  }

  const candidates = [beijingDate(0), beijingDate(-1), beijingDate(-2), beijingDate(-3)];
  let lastErr: unknown;
  for (const date of candidates) {
    try {
      const res = await getJson<CnRaw>({
        key: `cn:tiers:${date}`,
        url: `${BASE}/fuwen_aram_hero_rank_v2?dtstatdate=${date}`,
        ttl: TTL,
        timeout: 20000,
        ...opts,
      });
      const entries = parseCnTierList(res.data);
      if (entries.length >= 100) {
        const payload: CnTierPayload = { date, entries };
        writeCachedValue(compactKey, payload);
        pruneCacheKeys('cn:tiers:', `cn:tiers:${date}`);
        return { ...res, data: payload };
      }
    } catch (err) {
      lastErr = err;
    }
  }
  if (compact) {
    return { data: compact.value, fetchedAt: compact.at, stale: true };
  }
  if (lastErr) throw lastErr;
  throw new Error('国服数据暂不可用');
}

export async function fetchCnChampion(
  championId: number,
  opts?: { force?: boolean; signal?: AbortSignal },
): Promise<CachedResult<CnBuild>> {
  const compactKey = `cn:build-compact:${championId}`;
  const compact = readCachedValue<CnBuild>(compactKey);
  if (!opts?.force && compact && Date.now() - compact.at < TTL) {
    return { data: compact.value, fetchedAt: compact.at, stale: false };
  }

  try {
    const res = await getJson<CnRaw>({
      key: `cn:champion:${championId}`,
      url: `${BASE}/fuwen_hero_rank?championid=${championId}`,
      ttl: TTL,
      timeout: 20000,
      ...opts,
    });
    const build = parseCnBuild(res.data);
    if (!build) throw new Error('国服英雄数据为空');
    writeCachedValue(compactKey, build);
    return { ...res, data: build };
  } catch (err) {
    if (compact) {
      return { data: compact.value, fetchedAt: compact.at, stale: true };
    }
    throw err;
  }
}
