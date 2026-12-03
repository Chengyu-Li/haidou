import type { SyntheticEvent } from 'react';

/** 图片加载失败（离线/被拦截）时隐藏，保留布局和文字。 */
export function hideImage(event: SyntheticEvent<HTMLImageElement>): void {
  event.currentTarget.style.visibility = 'hidden';
}
