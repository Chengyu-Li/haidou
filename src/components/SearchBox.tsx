import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { championIcon } from '../data/ddragon';
import { hideImage } from '../data/image';
import type { ChampionIndexEntry } from '../data/types';
import { navigate } from '../hooks/useHashRoute';
import { normalize, searchChampions } from '../search/match';
import { IconClose, IconSearch } from './Icons';
import { TierBadge } from './TierBadge';

export interface TierInfo {
  tier: number;
  rank: number;
}

export function SearchBox({
  champions,
  version,
  tierMap,
  autoFocus = false,
  placeholder = '搜英雄 / 外号 / 拼音，例如：亚索、快乐风男、ys',
}: {
  champions: ChampionIndexEntry[];
  version: string;
  tierMap: Map<number, TierInfo>;
  autoFocus?: boolean;
  placeholder?: string;
}) {
  const [inputValue, setInputValue] = useState('');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [isComposing, setIsComposing] = useState(false);
  const composing = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const hits = useMemo(() => {
    const found = searchChampions(champions, query, 20);
    return found
      .sort(
        (a, b) =>
          b.score - a.score ||
          (tierMap.get(a.champion.id)?.rank ?? 999) - (tierMap.get(b.champion.id)?.rank ?? 999),
      )
      .slice(0, 10);
  }, [champions, query, tierMap]);

  const show = open && !isComposing && normalize(query).length > 0;

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  useEffect(() => {
    setActive(0);
  }, [query]);

  function choose(slug: string) {
    setOpen(false);
    setInputValue('');
    setQuery('');
    inputRef.current?.blur();
    navigate(`/champion/${slug}`);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (composing.current) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, Math.max(hits.length - 1, 0)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (event.key === 'Enter') {
      if (hits[active]) {
        event.preventDefault();
        choose(hits[active].champion.slug);
      }
    } else if (event.key === 'Escape') {
      setQuery('');
      setOpen(false);
    }
  }

  return (
    <div className="search" ref={rootRef}>
      <div className={`search-field ${show ? 'is-open' : ''}`}>
        <IconSearch className="search-icon" size={20} />
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          autoFocus={autoFocus}
          role="combobox"
          aria-expanded={show}
          aria-controls="search-list"
          aria-autocomplete="list"
          aria-activedescendant={show && hits[active] ? `search-hit-${hits[active].champion.id}` : undefined}
          placeholder={placeholder}
          spellCheck={false}
          onFocus={() => setOpen(true)}
          onCompositionStart={() => {
            composing.current = true;
            setIsComposing(true);
          }}
          onCompositionEnd={(event) => {
            composing.current = false;
            setIsComposing(false);
            setInputValue(event.currentTarget.value);
            setQuery(event.currentTarget.value);
            setOpen(true);
          }}
          onChange={(event) => {
            const value = event.currentTarget.value;
            setInputValue(value);
            if (!composing.current) {
              setQuery(value);
              setOpen(true);
            }
          }}
          onKeyDown={onKeyDown}
        />
        {inputValue && (
          <button
            type="button"
            className="search-clear"
            aria-label="清空搜索"
            onClick={() => {
              setInputValue('');
              setQuery('');
              setOpen(false);
              inputRef.current?.focus();
            }}
          >
            <IconClose size={16} />
          </button>
        )}
      </div>

      {show && (
        <div className="search-results" id="search-list" role="listbox">
          {hits.length === 0 ? (
            <div className="search-empty">
              <p>没有找到“{query}”</p>
              <p className="muted">试试：亚索 / 疾风剑豪 / yasuo / ys</p>
            </div>
          ) : (
            hits.map((hit, index) => {
              const info = tierMap.get(hit.champion.id);
              return (
                <a
                  key={hit.champion.id}
                  id={`search-hit-${hit.champion.id}`}
                  href={`#/champion/${hit.champion.slug}`}
                  role="option"
                  aria-selected={index === active}
                  className={`search-hit ${index === active ? 'is-active' : ''}`}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(hit.champion.slug)}
                >
                  <img
                    src={championIcon(hit.champion.key, version)}
                    alt=""
                    width={40}
                    height={40}
                    decoding="async"
                    onError={hideImage}
                  />
                  <span className="search-hit-main">
                    <strong>{hit.champion.name}</strong>
                    <small>
                      {hit.champion.title} · <span className="search-reason">{hit.reason}</span>
                    </small>
                  </span>
                  {info && <TierBadge tier={info.tier} rank={info.rank} size="sm" />}
                </a>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
