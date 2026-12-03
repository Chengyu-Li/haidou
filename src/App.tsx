import { useMemo, useState } from 'react';
import { ErrorBox } from './components/States';
import { TopBar } from './components/TopBar';
import type { TierInfo } from './components/SearchBox';
import { findChampion, loadNames } from './data/ddragon';
import { fetchTiers } from './data/opgg';
import type { NamesPayload } from './data/types';
import { useAsync } from './hooks/useAsync';
import { useHashRoute } from './hooks/useHashRoute';
import { AboutPage } from './pages/About';
import { ChampionPage } from './pages/Champion';
import { Home } from './pages/Home';

function BootScreen() {
  return (
    <div className="boot">
      <span className="boot-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="34" height="34" fill="none">
          <path d="M12 2.5 21 7v10l-9 4.5L3 17V7z" stroke="currentColor" strokeWidth="1.4" />
          <path d="M8.5 12h7M12 8.5v7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </span>
      <p>正在加载海斗速查…</p>
    </div>
  );
}

function NotFound({ names }: { names: NamesPayload }) {
  return (
    <div className="page">
      <TopBar patch={names.patch} back />
      <main className="notfound">
        <h1>没找到这个英雄</h1>
        <p className="muted">链接可能写错了，或者这个英雄还没收录。</p>
        <a className="btn btn-solid" href="#/">
          回首页搜索
        </a>
      </main>
    </div>
  );
}

export default function App() {
  const route = useHashRoute();
  const [refreshNonce, setRefreshNonce] = useState(0);
  const namesState = useAsync(() => loadNames(), []);
  const tiersState = useAsync(
    (signal) => fetchTiers({ signal, force: refreshNonce > 0 }),
    [refreshNonce],
  );

  const names = namesState.data;
  const tiers = tiersState.data?.data.data;
  const tierMap = useMemo(() => {
    const map = new Map<number, TierInfo>();
    for (const tier of tiers ?? []) {
      map.set(tier.champion_id, { tier: tier.tier, rank: tier.rank });
    }
    return map;
  }, [tiers]);

  if (namesState.loading) return <BootScreen />;
  if (!names) {
    return (
      <div className="boot">
        <ErrorBox title="初始化失败" error={namesState.error} onRetry={namesState.reload} />
      </div>
    );
  }

  if (route.name === 'champion') {
    const champion = findChampion(names, route.slug);
    if (!champion) return <NotFound names={names} />;
    return (
      <ChampionPage
        key={champion.id}
        names={names}
        champion={champion}
        tierInfo={tierMap.get(champion.id)}
        tierLoading={tiersState.loading}
      />
    );
  }

  if (route.name === 'about') return <AboutPage names={names} />;

  return (
    <Home
      names={names}
      tiers={tiers}
      tierMap={tierMap}
      tierLoading={tiersState.loading}
      tierStale={tiersState.data?.stale}
      tierError={tiersState.error}
      onRefresh={() => setRefreshNonce((n) => n + 1)}
    />
  );
}
