import { IconRefresh } from './Icons';

export function Loading({ label = '加载中…' }: { label?: string }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorBox({
  title = '加载失败',
  error,
  onRetry,
}: {
  title?: string;
  error?: Error;
  onRetry?: () => void;
}) {
  return (
    <div className="state-box state-error" role="alert">
      <strong>{title}</strong>
      <p>{error?.message ?? '网络或数据源暂时不可用'}</p>
      {onRetry && (
        <button type="button" className="btn btn-ghost" onClick={onRetry}>
          <IconRefresh /> 重试
        </button>
      )}
    </div>
  );
}
