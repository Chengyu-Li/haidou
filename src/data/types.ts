export type Rarity = 1 | 4 | 8;

export interface Alias {
  text: string;
  kind: string;
  weight: number;
  /** 外号的全拼，例如 nq → nanqiang */
  full?: string;
  /** 外号的拼音首字母，例如 nq */
  initials?: string;
}

export interface ChampionIndexEntry {
  id: number;
  key: string;
  slug: string;
  /** 英雄名，例如 莉莉娅 */
  name: string;
  /** 称号，例如 含羞蓓蕾 */
  title: string;
  /** 全拼，例如 liliya */
  full: string;
  /** 拼音首字母，例如 lly */
  initials: string;
  aliases: Alias[];
}

export interface NamesPayload {
  version: string;
  patch: string;
  generatedAt: string;
  source: string;
  champions: ChampionIndexEntry[];
}

export interface OpggTier {
  champion_id: number;
  id: number;
  tier: number;
  rank: number;
}

export interface OpggAugmentStat {
  id: number;
  tier: number;
  performance: number;
  popular: number;
}

export interface OpggAugmentMeta {
  id: number;
  name: string;
  key: string;
  largeIcon: string;
  smallIcon: string;
  rarity: Rarity;
  desc: string;
}

export interface AugmentView extends OpggAugmentMeta {
  tier: number;
  performance: number;
  popular: number;
  unknown?: boolean;
}

export interface CnTier {
  championId: number;
  rank: number;
  trend: string;
  winRate: number;
  pickRate: number;
}

export interface CnTierPayload {
  date: string;
  entries: CnTier[];
}

export interface CnAugment {
  id: number;
  grade: string;
  value: number;
}

export interface CnBuild {
  startingItems: number[];
  coreItems: number[];
  boots: number[];
  skillOrder: string[];
  skillPriority: string[];
  augments: CnAugment[];
}

export interface ItemsPayload {
  version: string;
  items: Record<string, { name: string; total: number }>;
}

export interface SpellsPayload {
  version: string;
  spells: Record<string, number[][]>;
}

export const RARITY_LABEL: Record<Rarity, string> = {
  1: '白银',
  4: '黄金',
  8: '棱彩',
};

export const TIER_LABEL: Record<number, string> = {
  0: 'OP',
  1: 'T1',
  2: 'T2',
  3: 'T3',
  4: 'T4',
  5: 'T5',
};

export const SPELL_NAMES: Record<number, string> = {
  1: '净化',
  3: '疾跑',
  4: '闪现',
  6: '幽灵疾步',
  7: '治疗术',
  11: '惩戒',
  12: '传送',
  13: '净化',
  14: '点燃',
  21: '屏障',
  32: '标记',
};
