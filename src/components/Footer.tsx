import { IconInfo } from './Icons';

export function Footer({ patch, cnDate }: { patch: string; cnDate?: string }) {
  return (
    <footer className="site-footer">
      <div className="footer-row">
        <span>版本 {patch}</span>
        {cnDate && <span>国服 {cnDate.slice(0, 4)}-{cnDate.slice(4, 6)}-{cnDate.slice(6, 8)}</span>}
        <a href="#/about" className="footer-link">
          <IconInfo size={13} /> 数据与说明
        </a>
      </div>
      <p>非官方工具，与 Riot Games / 腾讯 / OP.GG 无关。数据仅供参考。</p>
    </footer>
  );
}
