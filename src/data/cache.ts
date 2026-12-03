const PREFIX = 'haidou:v1:';

interface CacheEntry<T> {
  t: number;
  v: T;
}

export interface CachedResult<T> {
  data: T;
  fetchedAt: number;
  stale: boolean;
}

function readEntry<T>(key: string): CacheEntry<T> | null {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry<T>;
    if (typeof parsed?.t !== 'number' || !('v' in parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeEntry<T>(key: string, value: T, at: number): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify({ t: at, v: value }));
  } catch {
    // 存储满了/隐私模式：忽略，页面仍可用
  }
}

export function readCachedValue<T>(key: string): { value: T; at: number } | null {
  const entry = readEntry<T>(key);
  return entry ? { value: entry.v, at: entry.t } : null;
}

export function writeCachedValue<T>(key: string, value: T): void {
  writeEntry(key, value, Date.now());
}

async function fetchJson<T>(url: string, signal: AbortSignal | undefined, timeoutMs: number): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(new DOMException('timeout', 'TimeoutError')), timeoutMs);
  const onAbort = () => ctrl.abort(signal?.reason);
  if (signal) {
    if (signal.aborted) ctrl.abort(signal.reason);
    else signal.addEventListener('abort', onAbort, { once: true });
  }
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { Accept: 'application/json' },
      cache: 'no-cache',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryable(err: unknown): boolean {
  if (err instanceof DOMException && err.name === 'AbortError') return false;
  const message = err instanceof Error ? err.message : String(err);
  const status = message.match(/HTTP (\d{3})/);
  if (status) {
    const code = Number(status[1]);
    return code >= 500 || code === 408 || code === 429;
  }
  return true;
}

export async function getJson<T>(opts: {
  key: string;
  url: string;
  ttl: number;
  force?: boolean;
  signal?: AbortSignal;
  timeout?: number;
  retries?: number;
}): Promise<CachedResult<T>> {
  const { key, url, ttl, force = false, signal, timeout = 12000, retries = 1 } = opts;
  const cached = readEntry<T>(key);
  const now = Date.now();
  if (!force && cached && now - cached.t < ttl) {
    return { data: cached.v, fetchedAt: cached.t, stale: false };
  }
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (signal?.aborted) throw signal.reason ?? new DOMException('aborted', 'AbortError');
    try {
      const data = await fetchJson<T>(url, signal, timeout);
      writeEntry(key, data, now);
      return { data, fetchedAt: now, stale: false };
    } catch (err) {
      lastErr = err;
      if (attempt < retries && isRetryable(err)) {
        await delay(600 * (attempt + 1));
        continue;
      }
      break;
    }
  }
  if (cached) return { data: cached.v, fetchedAt: cached.t, stale: true };
  throw lastErr;
}

export function clearAppCache(): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(PREFIX)) keys.push(key);
    }
    keys.forEach((key) => localStorage.removeItem(key));
  } catch {
    // ignore
  }
}

export function pruneCacheKeys(prefix: string, keepKey: string): void {
  try {
    const fullPrefix = PREFIX + prefix;
    const fullKeep = PREFIX + keepKey;
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(fullPrefix) && key !== fullKeep) keys.push(key);
    }
    keys.forEach((key) => localStorage.removeItem(key));
  } catch {
    // ignore
  }
}
