import { useEffect, useState } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'champion'; slug: string }
  | { name: 'about' };

function parseHash(): Route {
  const hash = window.location.hash.replace(/^#\/?/, '');
  const [seg, value] = hash.split('/');
  if (seg === 'champion' && value) {
    return { name: 'champion', slug: decodeURIComponent(value) };
  }
  if (seg === 'about') return { name: 'about' };
  return { name: 'home' };
}

export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(parseHash);
  useEffect(() => {
    const onChange = () => setRoute(parseHash());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export function navigate(path: string): void {
  const target = `#${path.startsWith('/') ? path : `/${path}`}`;
  if (window.location.hash === target) return;
  window.location.hash = target;
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
}
