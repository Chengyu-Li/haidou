import { useState } from 'react';
import { Footer } from '../components/Footer';
import { SourceTag } from '../components/SourceTag';
import { TopBar } from '../components/TopBar';
import { clearAppCache } from '../data/cache';
import type { NamesPayload } from '../data/types';

export function AboutPage({ names }: { names: NamesPayload }) {
  const [cleared, setCleared] = useState(false);
  return (
    <div className="page">
      <TopBar patch={names.patch} back />
      <main className="about">
        <h1>数据与说明</h1>
        <p className="about-lead">
          海斗速查是一个非官方、零安装的中文网页。数据来自公开页面/接口，只做只读展示，不注入游戏、不读内存、不自动操作客户端。
        </p>

        <section className="panel">
          <h2>海克斯大乱斗是什么</h2>
          <p>
            海克斯大乱斗是 ARAM 变体：5v5 单线、随机英雄、没有普通符文页。每局开局（3 级）、7 级、11 级、15
            级各有一次海克斯强化选择，通常三选一、每张可刷新一次，品质为白银 / 黄金 / 棱彩。
            所以本工具做的是“强化排行”，不是传统符文推荐。
          </p>
        </section>

        <section className="panel">
          <h2>数据来源</h2>
          <ul className="source-list">
            <li>
              <SourceTag tone="opgg">OP.GG</SourceTag>
              全球 T 级、排名、强化评分与选择占比。接口未公开，页面不公开海斗原始胜率。
            </li>
            <li>
              <SourceTag tone="cn">国服 101</SourceTag>
              国服胜率、选取率、排名、出装、技能加点、强化评级。按日更新，日期在英雄页显示。
            </li>
            <li>
              <SourceTag>Data Dragon</SourceTag>
              英雄中文名、称号、图标、装备名。版本 {names.version}。
            </li>
          </ul>
          <p className="muted small">
            OP.GG 的“评分”是该英雄的强化综合分，不是胜率；“选择”是该英雄玩家选它的份额，不是全服选取率。
            国服数据与 OP.GG 全球数据可能不一致，页面并列展示，不合并、不平均。
          </p>
        </section>

        <section className="panel">
          <h2>新鲜度与缓存</h2>
          <p>
            打开英雄页会实时请求 OP.GG；成功结果在本机缓存 10 分钟。国服数据缓存 6 小时。
            网络失败时优先显示上次成功的数据，并在页面顶部提示；不会用 0 或假数据填充。
          </p>
          <div className="about-actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                clearAppCache();
                setCleared(true);
              }}
            >
              清除本机缓存
            </button>
            {cleared && <span className="muted">已清除，下次打开会重新拉取。</span>}
          </div>
        </section>

        <section className="panel">
          <h2>合规与边界</h2>
          <ul className="plain-list">
            <li>非官方工具，与 Riot Games / 腾讯 / OP.GG 无关。</li>
            <li>只读展示；不做注入、不读游戏内存、不改客户端文件、不自动应用出装/符文。</li>
            <li>不抓取或展示 OP.GG 的海斗原始胜率（它本身也不公开）。</li>
            <li>朋友小范围使用；公开分发前需要重新评估数据源授权和 Riot/腾讯政策。</li>
          </ul>
        </section>

        <section className="panel">
          <h2>反馈</h2>
          <p>
            外号没收录、数据不对、页面不好用：把英雄名、截图和期望结果发到朋友群即可。
            外号表是人工维护的，会持续补。
          </p>
        </section>

        <p className="muted small about-build">
          英雄索引生成于 {new Date(names.generatedAt).toLocaleString('zh-CN')} · 数据版本 {names.version}
        </p>
      </main>
      <Footer patch={names.patch} />
    </div>
  );
}
