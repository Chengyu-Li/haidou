import { useMemo } from 'react';
import { ChampionCard } from '../components/ChampionCard';
import { Footer } from '../components/Footer';
import { SearchBox, type TierInfo } from '../components/SearchBox';
import { TopBar } from '../components/TopBar';
import { useRecentChampions } from '../hooks/useRecent';
import type { NamesPayload, OpggTier } from '../data/types';

export function Home({
  names,
  tiers,
  tierMap,
  tierLoading,
  tierStale,
  tierError,
  onRefresh,
}: {
  names: NamesPayload;
  tiers?: OpggTier[];
  tierMap: Map<number, TierInfo>;
  tierLoading: boolean;
  tierStale?: boolean;
  tierError?: Error;
  onRefresh: () => void;
}) {
  const { ids: recentIds } = useRecentChampions();
  const byId = useMemo(() => new Map(names.champions.map((c) => [c.id, c])), [names.champions]);

  const t1 = useMemo(() => {
    const list: { tier: OpggTier; champion: (typeof names.champions)[number] }[] = [];
    for (const tier of tiers ?? []) {
      if (tier.tier !== 1) continue;
      const champion = byId.get(tier.champion_id);
      if (champion) list.push({ tier, champion });
    }
    return list.sort((a, b) => a.tier.rank - b.tier.rank);
  }, [tiers, byId, names.champions]);

  const recent = recentIds
    .map((id) => byId.get(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <div className="page">
      <TopBar patch={names.patch} loading={tierLoading} onRefresh={onRefresh} />
      <main className="home">
        <h1 className="sr-only">海斗速查 · 海克斯大乱斗英雄强度</h1>

        <div className="home-search">
          <SearchBox
            champions={names.champions}
            version={names.version}
            tierMap={tierMap}
            placeholder="搜英雄 / 外号 / 拼音，例如：亚索、快乐风男、ys"
          />
        </div>

        {tierError && (
          <div className="banner banner-warn" role="status">
            OP.GG 梯队暂时拉不到（{tierError.message}）。搜索和英雄页仍可用，稍后再试或点右上角刷新。
          </div>
        )}

        {tierStale && !tierError && (
          <div className="banner banner-warn" role="status">
            OP.GG 实时数据暂不可用，当前显示上次成功或构建时快照。点右上角刷新重试。
          </div>
        )}

        <section className="section">
          <div className="section-head">
            <h2>当前 T1</h2>
            <span className="section-note">
              {tierLoading ? '加载中…' : `${t1.length} 个 · OP.GG 全球`}
            </span>
          </div>
          {tierLoading && !tiers ? (
            <div className="champ-grid" aria-hidden="true">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="champ-card skeleton-card">
                  <span className="skeleton skeleton-img" />
                  <span className="skeleton skeleton-line" />
                </div>
              ))}
            </div>
          ) : t1.length === 0 ? (
            <p className="muted">T1 数据暂时拉不到，可以先用搜索查英雄。</p>
          ) : (
            <div className="champ-grid">
              {t1.map(({ tier, champion }) => (
                <ChampionCard
                  key={champion.id}
                  champion={champion}
                  version={names.version}
                  tier={tier.tier}
                  rank={tier.rank}
                />
              ))}
            </div>
          )}
        </section>

        {recent.length > 0 && (
          <section className="section">
            <div className="section-head">
              <h2>最近查看</h2>
            </div>
            <div className="champ-grid champ-grid-recent">
              {recent.map((champion) => {
                const info = tierMap.get(champion.id);
                return (
                  <ChampionCard
                    key={champion.id}
                    champion={champion}
                    version={names.version}
                    tier={info?.tier}
                    rank={info?.rank}
                  />
                );
              })}
            </div>
          </section>
        )}
      </main>
      <Footer patch={names.patch} />
    </div>
  );
}
