import { navigate } from '../hooks/useHashRoute';
import { IconBack, IconRefresh } from './Icons';

export function TopBar({
  patch,
  loading = false,
  onRefresh,
  back = false,
}: {
  patch: string;
  loading?: boolean;
  onRefresh?: () => void;
  back?: boolean;
}) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        {back && (
          <button type="button" className="icon-btn" aria-label="返回首页" onClick={() => navigate('/')}>
            <IconBack size={20} />
          </button>
        )}
        <a className="brand" href="#/" aria-label="海斗速查首页">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
              <path d="M12 2.5 21 7v10l-9 4.5L3 17V7z" stroke="currentColor" strokeWidth="1.6" />
              <path d="M8.5 12h7M12 8.5v7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </span>
          <span>海斗速查</span>
        </a>
      </div>
      <div className="topbar-right">
        <span className="patch-pill" title="数据版本">
          {patch}
        </span>
        {onRefresh && (
          <button
            type="button"
            className={`icon-btn ${loading ? 'is-spinning' : ''}`}
            aria-label="刷新数据"
            title="刷新数据"
            onClick={onRefresh}
            disabled={loading}
          >
            <IconRefresh size={17} />
          </button>
        )}
      </div>
    </header>
  );
}
