import type { Alias, ChampionIndexEntry } from '../data/types';

export interface SearchHit {
  champion: ChampionIndexEntry;
  score: number;
  reason: string;
}

interface Candidate {
  text: string;
  kind: 'name' | 'title' | 'alias' | 'english' | 'slug';
  weight: number;
  full?: string;
  initials?: string;
}

export function normalize(input: string): string {
  return input
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]/gu, '');
}

function candidates(c: ChampionIndexEntry): Candidate[] {
  const out: Candidate[] = [
    { text: c.name, kind: 'name', weight: 60, full: c.full, initials: c.initials },
    { text: c.title, kind: 'title', weight: 50 },
    { text: c.key, kind: 'english', weight: 40 },
    { text: c.slug, kind: 'slug', weight: 40 },
  ];
  for (const a of c.aliases as Alias[]) {
    out.push({
      text: a.text,
      kind: 'alias',
      weight: 10 + (a.weight || 0),
      full: a.full,
      initials: a.initials,
    });
  }
  return out;
}

function distance(a: string, b: string): number {
  const s = a.slice(0, 40);
  const t = b.slice(0, 40);
  const prev = new Array<number>(t.length + 1);
  const curr = new Array<number>(t.length + 1);
  for (let j = 0; j <= t.length; j++) prev[j] = j;
  for (let i = 1; i <= s.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= t.length; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= t.length; j++) prev[j] = curr[j];
  }
  return prev[t.length];
}

function scoreCandidate(cand: Candidate, q: string): { score: number; reason: string } | null {
  const text = normalize(cand.text);
  if (!text) return null;
  if (text === q) {
    return {
      score: 1000 + cand.weight,
      reason:
        cand.kind === 'alias'
          ? `外号：${cand.text}`
          : cand.kind === 'title'
            ? '称号'
            : cand.kind === 'english' || cand.kind === 'slug'
              ? `英文名：${cand.text}`
              : '英雄名',
    };
  }
  if (text.startsWith(q)) {
    return {
      score: 850 + cand.weight,
      reason:
        cand.kind === 'alias'
          ? `外号：${cand.text}`
          : cand.kind === 'title'
            ? '称号'
            : cand.kind === 'english' || cand.kind === 'slug'
              ? `英文名：${cand.text}`
              : '英雄名',
    };
  }
  if (text.includes(q)) {
    return { score: 600 + cand.weight, reason: cand.kind === 'alias' ? `外号：${cand.text}` : '名称包含' };
  }
  if (cand.full && cand.full === q) {
    return { score: 820 + cand.weight, reason: `拼音：${q}` };
  }
  if (cand.initials && cand.initials === q) {
    return { score: 780 + cand.weight, reason: `首字母：${q}` };
  }
  if (cand.full && cand.full.startsWith(q)) {
    return { score: 740 + cand.weight, reason: `拼音：${q}` };
  }
  if (cand.initials && cand.initials.startsWith(q)) {
    return { score: 700 + cand.weight, reason: `首字母：${q}` };
  }
  if (cand.full && cand.full.includes(q)) {
    return { score: 500 + cand.weight, reason: `拼音：${q}` };
  }
  if (q.length >= 2) {
    const d = distance(text, q);
    if (d <= 2) {
      return { score: 400 - 60 * d + cand.weight, reason: '模糊匹配' };
    }
  }
  return null;
}

export function searchChampions(
  champions: ChampionIndexEntry[],
  query: string,
  limit = 12,
): SearchHit[] {
  const q = normalize(query);
  if (!q) return [];
  const hits: SearchHit[] = [];
  for (const champion of champions) {
    let best: { score: number; reason: string } | null = null;
    for (const cand of candidates(champion)) {
      const result = scoreCandidate(cand, q);
      if (result && (!best || result.score > best.score)) best = result;
    }
    if (best) hits.push({ champion, ...best });
  }
  hits.sort((a, b) => b.score - a.score || a.champion.id - b.champion.id);
  const strong = hits.filter((hit) => hit.score >= 600);
  const weak = hits.filter((hit) => hit.score < 600);
  return (strong.length > 0 ? strong : weak).slice(0, limit);
}
