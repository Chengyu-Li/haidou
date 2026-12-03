import { RARITY_LABEL, type Rarity } from '../data/types';

export function RarityTag({ rarity }: { rarity: Rarity }) {
  return <span className={`rarity-tag rarity-${rarity}`}>{RARITY_LABEL[rarity] ?? '未知'}</span>;
}
