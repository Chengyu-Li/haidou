import type { ReactNode } from 'react';

export function SourceTag({
  children,
  tone = 'default',
}: {
  children: ReactNode;
  tone?: 'default' | 'opgg' | 'cn';
}) {
  return <span className={`source-tag source-${tone}`}>{children}</span>;
}
