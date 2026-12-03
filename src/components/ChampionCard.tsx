import { championIcon } from '../data/ddragon';
import { hideImage } from '../data/image';
import type { ChampionIndexEntry } from '../data/types';
import { TierBadge } from './TierBadge';

export function ChampionCard({
  champion,
  version,
  tier,
  rank,
}: {
  champion: ChampionIndexEntry;
  version: string;
  tier?: number;
  rank?: number;
}) {
  return (
    <a className="champ-card" href={`#/champion/${champion.slug}`} aria-label={`${champion.name} ${champion.title}`}>
      <span className="champ-card-img">
        <img
          src={championIcon(champion.key, version)}
          alt=""
          width={56}
          height={56}
          loading="lazy"
          decoding="async"
          onError={hideImage}
        />
      </span>
      <span className="champ-card-text">
        <strong>{champion.name}</strong>
        <small>{champion.title}</small>
      </span>
      {tier != null && <TierBadge tier={tier} rank={rank} size="sm" />}
    </a>
  );
}
