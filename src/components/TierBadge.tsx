import { TIER_LABEL } from '../data/types';

export function TierBadge({
  tier,
  rank,
  size = 'md',
}: {
  tier: number;
  rank?: number;
  size?: 'sm' | 'md' | 'lg';
}) {
  const label = TIER_LABEL[tier] ?? `T${tier}`;
  return (
    <span className={`tier-badge tier-${tier} tier-${size}`} title={`OP.GG 段位：${label}${rank ? `，全球 #${rank}` : ''}`}>
      <b>{label}</b>
      {rank != null && <small>#{rank}</small>}
    </span>
  );
}
