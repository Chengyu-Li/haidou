import type {
  ChampionIndexEntry,
  ItemsPayload,
  NamesPayload,
  SpellsPayload,
} from './types';

const dataUrl = (file: string) => new URL(`data/${file}`, document.baseURI).toString();

let namesPromise: Promise<NamesPayload> | null = null;
let itemsPromise: Promise<ItemsPayload> | null = null;
let spellsPromise: Promise<SpellsPayload> | null = null;

async function fetchData<T>(file: string): Promise<T> {
  const res = await fetch(dataUrl(file), { cache: 'no-cache' });
  if (!res.ok) throw new Error(`加载 ${file} 失败：HTTP ${res.status}`);
  return (await res.json()) as T;
}

export function loadNames(): Promise<NamesPayload> {
  if (!namesPromise) namesPromise = fetchData<NamesPayload>('names.json');
  return namesPromise;
}

export function loadItems(): Promise<ItemsPayload> {
  if (!itemsPromise) itemsPromise = fetchData<ItemsPayload>('items.json');
  return itemsPromise;
}

export function loadSpells(): Promise<SpellsPayload> {
  if (!spellsPromise) spellsPromise = fetchData<SpellsPayload>('spells.json');
  return spellsPromise;
}

export function findChampion(
  payload: NamesPayload,
  slug: string,
): ChampionIndexEntry | undefined {
  const normalized = slug.toLowerCase();
  return payload.champions.find(
    (c) => c.slug === normalized || String(c.id) === normalized,
  );
}

export function championIcon(key: string, version: string): string {
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${key}.png`;
}

export function championSplash(key: string): string {
  return `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${key}_0.jpg`;
}

export function itemIcon(id: number, version: string): string {
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/item/${id}.png`;
}

const SPELL_FILE: Record<number, string> = {
  1: 'SummonerBoost',
  3: 'SummonerExhaust',
  4: 'SummonerFlash',
  6: 'SummonerHaste',
  7: 'SummonerHeal',
  11: 'SummonerSmite',
  12: 'SummonerTeleport',
  13: 'SummonerMana',
  14: 'SummonerDot',
  21: 'SummonerBarrier',
  32: 'SummonerSnowball',
};

export function spellIcon(id: number, version: string): string | null {
  const file = SPELL_FILE[id];
  return file ? `https://ddragon.leagueoflegends.com/cdn/${version}/img/spell/${file}.png` : null;
}

export function stripTags(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\[\s*\.{2,}\s*\]/g, '…')
    .replace(/【\s*\.{2,}\s*】/g, '…')
    .replace(/\.{2,}/g, '…')
    .replace(/\?+/g, '…')
    .replace(/【…】/g, '…')
    .replace(/\[…\]/g, '…')
    .replace(/\s+/g, ' ')
    .trim();
}
