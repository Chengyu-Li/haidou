import { useEffect, useMemo, useState } from 'react';
import { Footer } from '../components/Footer';
import { RarityTag } from '../components/RarityTag';
import { SourceTag } from '../components/SourceTag';
import { ErrorBox, Loading } from '../components/States';
import { TierBadge } from '../components/TierBadge';
import { TopBar } from '../components/TopBar';
import type { TierInfo } from '../components/SearchBox';
import { championIcon, loadItems, loadSpells, itemIcon, spellIcon } from '../data/ddragon';
import { hideImage } from '../data/image';
import { buildAugmentViews, fetchAugmentMeta, fetchChampionAugments, sortRecommended, sortStrength } from '../data/opgg';
import { fetchCnChampion, fetchCnTiers } from '../data/tencent101';
import type {
  AugmentView,
  ChampionIndexEntry,
  CnAugment,
  CnBuild,
  CnTier,
  CnTierPayload,
  NamesPayload,
  OpggAugmentMeta,
  OpggAugmentStat,
  Rarity,
} from '../data/types';
import { SPELL_NAMES } from '../data/types';
import { useAsync } from '../hooks/useAsync';
import { useRecentChampions } from '../hooks/useRecent';
import type { CachedResult } from '../data/cache';

type SortMode = 'recommended' | 'strength' | 'cn';
type RarityFilter = 'all' | Rarity;

interface OpggData {
  meta: CachedResult<{ data: OpggAugmentMeta[] }>;
  stats: CachedResult<{ data: OpggAugmentStat[] }>;
}

interface CnData {
  tiers?: CachedResult<CnTierPayload>;
  build?: CachedResult<CnBuild>;
  failures: string[];
}

function unwrap<T>(result: PromiseSettledResult<CachedResult<T>>): CachedResult<T> | undefined {
  return result.status === 'fulfilled' ? result.value : undefined;
}

function pct(n: number | undefined): string {
  return n == null || !Number.isFinite(n) ? '—' : `${(n * 100).toFixed(1)}%`;
}

function cnDateText(date?: string): string {
  if (!date || date.length !== 8) return '';
  return `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`;
}

const GRADE_ORDER: Record<string, number> = { S: 0, A: 1, B: 2, C: 3, D: 4 };

function AugmentRow({
  augment,
  rank,
  cn,
}: {
  augment: AugmentView;
  rank: number;
  cn?: CnAugment;
}) {
  return (
    <li className={`aug-row ${augment.unknown ? 'is-unknown' : ''}`}>
      <span className="aug-rank">{rank}</span>
      <span className={`aug-icon rarity-border-${augment.rarity}`}>
        {augment.largeIcon ? (
          <img
            src={augment.largeIcon}
            alt=""
            width={44}
            height={44}
            loading={rank <= 12 ? 'eager' : 'lazy'}
            decoding="async"
            onError={hideImage}
          />
        ) : (
          <span className="aug-icon-fallback">?</span>
        )}
      </span>
      <div className="aug-main">
        <div className="aug-title">
          <strong>{augment.name}</strong>
          <RarityTag rarity={augment.rarity} />
          <span className={`mini-tier mini-tier-${augment.tier}`}>
            {augment.tier === 0 ? 'OP' : `T${augment.tier}`}
          </span>
        </div>
        <p className="aug-desc" title={augment.desc}>
          {augment.desc || '暂无描述'}
        </p>
        <div className="aug-stats">
          <span title="OP.GG 综合分，不是胜率">
            评分 <b>{augment.performance.toFixed(1)}</b>
          </span>
          <span title="该英雄玩家选择它的份额">
            选择 <b>{augment.popular.toFixed(2)}%</b>
          </span>
          {cn && (
            <span className={`grade grade-${cn.grade.toLowerCase()}`}>
              国服 {cn.grade}
            </span>
          )}
          {augment.tier === 5 && augment.performance === 170 && augment.popular === 0 && (
            <span className="muted">样本不足</span>
          )}
        </div>
      </div>
    </li>
  );
}

function ItemGroup({
  label,
  ids,
  itemNames,
  version,
}: {
  label: string;
  ids: number[];
  itemNames: Record<string, { name: string; total: number }>;
  version: string;
}) {
  if (!ids.length) return null;
  return (
    <div className="item-group">
      <span className="item-label">{label}</span>
      <div className="items">
        {ids.map((id) => (
          <span className="item" key={id} title={itemNames[String(id)]?.name ?? `装备 #${id}`}>
            <img
              src={itemIcon(id, version)}
              alt=""
              width={36}
              height={36}
              decoding="async"
              onError={hideImage}
            />
            <small>{itemNames[String(id)]?.name ?? `#${id}`}</small>
          </span>
        ))}
      </div>
    </div>
  );
}

function BuildPanel({
  build,
  itemNames,
  version,
  loading,
}: {
  build?: CnBuild;
  itemNames: Record<string, { name: string; total: number }>;
  version: string;
  loading?: boolean;
}) {
  if (loading) {
    return (
      <section className="panel">
        <div className="panel-head">
          <h2>出装</h2>
          <SourceTag tone="cn">国服 101</SourceTag>
        </div>
        <Loading label="正在拉国服出装…" />
      </section>
    );
  }
  if (!build) {
    return (
      <section className="panel">
        <div className="panel-head">
          <h2>出装</h2>
          <SourceTag tone="cn">国服 101</SourceTag>
        </div>
        <p className="muted">国服出装暂不可用。</p>
      </section>
    );
  }
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>出装</h2>
        <SourceTag tone="cn">国服 101</SourceTag>
      </div>
      <ItemGroup label="出门" ids={build.startingItems} itemNames={itemNames} version={version} />
      <ItemGroup label="核心" ids={build.coreItems} itemNames={itemNames} version={version} />
      <ItemGroup label="鞋子" ids={build.boots} itemNames={itemNames} version={version} />

      {build.skillPriority.length > 0 && (
        <div className="skill-block">
          <span className="item-label">加点</span>
          <div className="skill-priority">
            {build.skillPriority.map((s, i) => (
              <span key={`${s}-${i}`} className="skill-chip skill-main">
                {s}
              </span>
            ))}
          </div>
          {build.skillOrder.length > 0 && (
            <div className="skill-order" aria-label="15 级前加点顺序">
              {build.skillOrder.map((s, i) => (
                <span key={`${s}-${i}`} className="skill-chip">
                  {s}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function SpellsPanel({
  pairs,
  version,
  source,
}: {
  pairs: number[][];
  version: string;
  source: string;
}) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>召唤师技能</h2>
        <SourceTag tone="opgg">{source}</SourceTag>
      </div>
      <div className="spell-pairs">
        {pairs.map((pair, index) => (
          <div className="spell-pair" key={index}>
            {pair.map((id) => {
              const icon = spellIcon(id, version);
              return (
                <span className="spell" key={id} title={SPELL_NAMES[id] ?? `技能 ${id}`}>
                  {icon ? (
                    <img src={icon} alt="" width={32} height={32} loading="lazy" onError={hideImage} />
                  ) : null}
                  <small>{SPELL_NAMES[id] ?? `#${id}`}</small>
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}

export function ChampionPage({
  names,
  champion,
  tierInfo,
  tierLoading,
}: {
  names: NamesPayload;
  champion: ChampionIndexEntry;
  tierInfo?: TierInfo;
  tierLoading: boolean;
}) {
  const [rarity, setRarity] = useState<RarityFilter>('all');
  const [sort, setSort] = useState<SortMode>('recommended');
  const [limit, setLimit] = useState(12);
  const [nonce, setNonce] = useState(0);
  const { add } = useRecentChampions();
  const itemsState = useAsync(() => loadItems(), []);
  const spellsState = useAsync(() => loadSpells(), []);

  useEffect(() => {
    add(champion.id);
  }, [add, champion.id]);

  useEffect(() => {
    document.title = `${champion.name} ${champion.title} · 海斗速查`;
    return () => {
      document.title = '海斗速查 · 海克斯大乱斗';
    };
  }, [champion]);

  const opggState = useAsync<OpggData>(async (signal) => {
    const force = nonce > 0;
    const [meta, stats] = await Promise.all([
      fetchAugmentMeta({ signal, force }),
      fetchChampionAugments(champion.id, { signal, force }),
    ]);
    return { meta, stats };
  }, [champion.id, nonce]);

  const cnState = useAsync<CnData>(async (signal) => {
    const force = nonce > 0;
    const [tiersR, buildR] = await Promise.allSettled([
      fetchCnTiers({ signal, force }),
      fetchCnChampion(champion.id, { signal, force }),
    ]);
    const failures: string[] = [];
    if (tiersR.status === 'rejected') failures.push('国服梯队');
    if (buildR.status === 'rejected') failures.push('国服出装');
    return { tiers: unwrap(tiersR), build: unwrap(buildR), failures };
  }, [champion.id, nonce]);

  const meta = opggState.data?.meta.data.data;
  const stats = opggState.data?.stats.data.data;
  const cnTiers = cnState.data?.tiers?.data;
  const cnTier: CnTier | undefined = cnTiers?.entries.find(
    (entry) => entry.championId === champion.id,
  );
  const cnBuild = cnState.data?.build?.data;
  const cnDate = cnTiers?.date;

  const augments = useMemo(
    () => (meta && stats ? buildAugmentViews(meta, stats) : []),
    [meta, stats],
  );

  const cnMap = useMemo(
    () => new Map((cnBuild?.augments ?? []).map((a) => [a.id, a])),
    [cnBuild],
  );

  const counts = useMemo(() => {
    const c: Record<Rarity, number> = { 1: 0, 4: 0, 8: 0 };
    for (const a of augments) c[a.rarity]++;
    return c;
  }, [augments]);

  const sorted = useMemo(() => {
    const filtered = rarity === 'all' ? augments : augments.filter((a) => a.rarity === rarity);
    const copy = [...filtered];
    if (sort === 'strength') {
      copy.sort(sortStrength);
    } else if (sort === 'cn') {
      copy.sort((a, b) => {
        const ca = cnMap.get(a.id);
        const cb = cnMap.get(b.id);
        const ga = ca ? (GRADE_ORDER[ca.grade] ?? 9) : 99;
        const gb = cb ? (GRADE_ORDER[cb.grade] ?? 9) : 99;
        return ga - gb || (cb?.value ?? 0) - (ca?.value ?? 0) || sortRecommended(a, b);
      });
    } else {
      copy.sort(sortRecommended);
    }
    return copy;
  }, [augments, rarity, sort, cnMap]);

  useEffect(() => {
    setLimit(12);
  }, [rarity, sort]);

  const shown = sorted.slice(0, limit);
  const stale = Boolean(
    opggState.data?.meta.stale ||
      opggState.data?.stats.stale ||
      cnState.data?.tiers?.stale ||
      cnState.data?.build?.stale,
  );
  const opggUnavailable = Boolean(opggState.error);
  const spells = spellsState.data?.spells[String(champion.id)] ?? [[4, 32]];
  const spellSource = spellsState.data?.spells[String(champion.id)] ? 'OP.GG 常见' : '通用';
  const itemNames = itemsState.data?.items ?? {};

  return (
    <div className="page">
      <TopBar
        patch={names.patch}
        back
        loading={opggState.loading || cnState.loading}
        onRefresh={() => setNonce((n) => n + 1)}
      />
      <main className="champion">
        <section className="champ-hero">
          <img
            className="champ-hero-bg"
            src={championIcon(champion.key, names.version)}
            alt=""
            aria-hidden="true"
            onError={hideImage}
          />
          <div className="champ-hero-shade" />
          <div className="champ-hero-inner">
            <img
              className="champ-portrait"
              src={championIcon(champion.key, names.version)}
              alt={champion.name}
              width={88}
              height={88}
              onError={hideImage}
            />
            <div className="champ-head">
              <span className="champ-title">{champion.title}</span>
              <h1>{champion.name}</h1>
              <div className="champ-badges">
                {tierInfo ? (
                  <TierBadge tier={tierInfo.tier} rank={tierInfo.rank} size="lg" />
                ) : (
                  <span className="muted">{tierLoading ? 'T 级加载中…' : 'T 级暂不可用'}</span>
                )}
                <SourceTag tone="opgg">OP.GG 全球</SourceTag>
              </div>
            </div>
          </div>
        </section>

        <section className="cn-stats" aria-label="国服数据">
          {cnTier ? (
            <>
              <div className="cn-stat">
                <span>国服胜率</span>
                <b>{pct(cnTier.winRate)}</b>
              </div>
              <div className="cn-stat">
                <span>选取率</span>
                <b>{pct(cnTier.pickRate)}</b>
              </div>
              <div className="cn-stat">
                <span>国服排名</span>
                <b>#{cnTier.rank}</b>
              </div>
              <span className="cn-source">
                <SourceTag tone="cn">国服 101</SourceTag>
                {cnDateText(cnDate)}
              </span>
            </>
          ) : (
            <span className="muted">
              {cnState.loading ? '国服数据加载中…' : '国服数据暂不可用'}
            </span>
          )}
        </section>

        {stale && (
          <div className="banner banner-warn" role="status">
            部分数据来自本机缓存，可能不是最新。点右上角刷新重试。
          </div>
        )}

        {cnState.data && cnState.data.failures.length > 0 && (
          <div className="banner banner-warn" role="status">
            数据源部分不可用：{cnState.data.failures.join('、')}。其余模块正常。
          </div>
        )}

        <div className="champ-layout">
          <section className="panel augments">
            <div className="panel-head">
              <h2>海克斯强化</h2>
              <SourceTag tone="opgg">OP.GG</SourceTag>
            </div>

            <div className="aug-toolbar">
              <div className="seg" role="tablist" aria-label="稀有度">
                {(
                  [
                    { key: 'all', label: '全部', count: augments.length },
                    { key: 1, label: '白银', count: counts[1] },
                    { key: 4, label: '黄金', count: counts[4] },
                    { key: 8, label: '棱彩', count: counts[8] },
                  ] as const
                ).map((tab) => (
                  <button
                    key={String(tab.key)}
                    type="button"
                    role="tab"
                    aria-selected={rarity === tab.key}
                    className={`seg-btn ${rarity === tab.key ? 'is-active' : ''}`}
                    onClick={() => setRarity(tab.key)}
                  >
                    {tab.label}
                    <span className="seg-count">{tab.count}</span>
                  </button>
                ))}
              </div>
              <div className="seg seg-sort" role="group" aria-label="排序">
                {(
                  [
                    { key: 'recommended', label: '推荐', title: '按 OP.GG 推荐顺序（选择份额）' },
                    { key: 'strength', label: '强度', title: '按 OP.GG 段位与综合分' },
                    { key: 'cn', label: '国服', title: '按国服 101 强化评级' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={sort === item.key}
                    title={item.title}
                    className={`seg-btn ${sort === item.key ? 'is-active' : ''}`}
                    onClick={() => setSort(item.key)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {opggState.loading && augments.length === 0 ? (
              <Loading label="正在拉 OP.GG 强化数据…" />
            ) : opggUnavailable ? (
              <ErrorBox
                title="OP.GG 强化数据加载失败"
                error={opggState.error ?? new Error('OP.GG 强化数据暂时不可用，请稍后重试')}
                onRetry={opggState.reload}
              />
            ) : sorted.length === 0 ? (
              <p className="muted">这个稀有度下暂无数据。</p>
            ) : (
              <>
                <ol className="aug-list">
                  {shown.map((augment, index) => (
                    <AugmentRow
                      key={augment.id}
                      augment={augment}
                      rank={index + 1}
                      cn={cnMap.get(augment.id)}
                    />
                  ))}
                </ol>
                {sorted.length > 12 && (
                  <button
                    type="button"
                    className="btn btn-ghost show-more"
                    onClick={() => setLimit(limit >= sorted.length ? 12 : sorted.length)}
                  >
                    {limit >= sorted.length ? '收起' : `显示全部 ${sorted.length} 个`}
                  </button>
                )}
              </>
            )}
          </section>

          <aside className="champ-side">
            <BuildPanel
              build={cnBuild}
              itemNames={itemNames}
              version={names.version}
              loading={cnState.loading}
            />
            <SpellsPanel pairs={spells} version={names.version} source={spellSource} />
          </aside>
        </div>
      </main>
      <Footer patch={names.patch} cnDate={cnDate} />
    </div>
  );
}
