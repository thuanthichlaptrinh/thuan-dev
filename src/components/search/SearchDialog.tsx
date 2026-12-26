'use client';

import { Search, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from 'react';
import { prepareIndex, search, type SearchEntry, type SearchIndexEntry, type SearchResult } from '@/lib/search';

const noSubscribe = () => () => {};
const useIsMac = () =>
  useSyncExternalStore(noSubscribe, () => /Mac|iPhone|iPad/.test(navigator.userAgent), () => true);

const hrefOf = ({ slug, anchor }: SearchEntry) => `/design-pattern/${slug}${anchor ? `#${anchor}` : ''}`;

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

function Snippet({ snippet, highlights }: SearchResult) {
  const parts: ReactNode[] = [];
  let at = 0;
  for (const [from, to] of highlights) {
    parts.push(snippet.slice(at, from), <mark key={from} className="rounded-sm bg-g-soft font-semibold text-g-deep">{snippet.slice(from, to)}</mark>);
    at = to;
  }
  return <>{parts}{snippet.slice(at)}</>;
}

export function SearchDialog() {
  const router = useRouter();
  const listId = useId();
  const isMac = useIsMac();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const activeRef = useRef<HTMLAnchorElement>(null);
  const loadingRef = useRef(false);

  const [index, setIndex] = useState<SearchIndexEntry[]>();
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const deferredQuery = useDeferredValue(query);
  const results = useMemo(() => (index ? search(index, deferredQuery) : []), [index, deferredQuery]);
  const activeIndex = Math.min(active, results.length - 1);

  async function load() {
    if (index || loadingRef.current) return;
    loadingRef.current = true;
    setFailed(false);
    try {
      const response = await fetch('/search-index.json');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setIndex(prepareIndex((await response.json()) as SearchEntry[]));
    } catch {
      setFailed(true);
    } finally {
      loadingRef.current = false;
    }
  }

  function open() {
    if (dialogRef.current?.open) return;
    dialogRef.current?.showModal();
    inputRef.current?.focus();
    inputRef.current?.select();
    void load();
  }
  const close = () => dialogRef.current?.close();

  // Giữ bản mới nhất của open() để chỉ gắn listener một lần
  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
  });
  useEffect(() => {
    function onKeyDown(event: globalThis.KeyboardEvent) {
      const isShortcut = (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k';
      const isSlash = event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey && !isTyping(event.target);
      if (!isShortcut && !isSlash) return;
      event.preventDefault();
      openRef.current();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, results]);

  function onInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // Bộ gõ tiếng Việt có thể dùng Enter và phím mũi tên khi đang ghép chữ
    if (event.nativeEvent.isComposing || results.length === 0) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((activeIndex + step + results.length) % results.length);
    } else if (event.key === 'Enter') {
      const result = results[activeIndex];
      if (!result) return;
      event.preventDefault();
      close();
      router.push(hrefOf(result.entry));
    }
  }

  const hasQuery = deferredQuery.trim() !== '';
  let message = '';
  if (failed) message = 'Không tải được dữ liệu tìm kiếm.';
  else if (!index) message = 'Đang tải…';
  else if (!hasQuery) message = 'Nhập tên pattern, tên class hoặc vấn đề bạn gặp. Gõ không dấu cũng tìm được.';
  else if (results.length === 0) message = `Không có kết quả cho “${deferredQuery.trim()}”. Thử từ ngắn hơn hoặc từ tiếng Anh.`;

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        aria-label="Tìm kiếm"
        className="inline-flex size-10 shrink-0 items-center justify-center gap-2 rounded-lg text-muted hover:text-ink md:h-9 md:w-60 md:justify-start md:border md:border-line md:bg-surface md:px-3 md:text-sm md:hover:border-muted"
      >
        <Search className="size-5 md:size-4" aria-hidden="true" />
        <span className="hidden md:inline">Tìm kiếm</span>
        <kbd className="ml-auto hidden font-mono text-xs md:inline">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Tìm kiếm"
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className="mx-auto mt-0 mb-auto w-full max-w-none overflow-hidden bg-surface p-0 text-ink backdrop:bg-black/50 max-sm:h-dvh max-sm:max-h-none sm:mt-[12vh] sm:max-w-2xl sm:rounded-xl sm:border sm:border-line sm:shadow-2xl"
      >
        <div className="flex max-h-dvh flex-col sm:max-h-[70vh]">
          <div className="flex items-center gap-3 border-b border-line px-4">
            <Search className="size-5 shrink-0 text-muted" aria-hidden="true" />
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-label="Từ khóa"
              aria-autocomplete="list"
              aria-expanded={results.length > 0}
              aria-controls={listId}
              aria-activedescendant={results.length > 0 ? `${listId}-${activeIndex}` : undefined}
              placeholder="Ví dụ: undo, khởi tạo, bộ nhớ"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="go"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={onInputKeyDown}
              className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
            />
            <button type="button" onClick={close} aria-label="Đóng tìm kiếm" className="-mr-2 inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-muted hover:text-ink">
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>

          <div className="overflow-y-auto overscroll-contain">
            <div role="status" className={message ? 'px-4 py-6 text-sm text-muted' : 'sr-only'}>
              {message || `${results.length} kết quả`}
              {failed && (
                <button type="button" onClick={() => void load()} className="ml-2 font-semibold text-accent underline underline-offset-4">
                  Thử lại
                </button>
              )}
            </div>
            <div id={listId} role="listbox" aria-label="Kết quả" className={results.length > 0 ? 'p-2' : 'hidden'}>
              {results.map((result, i) => {
                const { entry } = result;
                const isActive = i === activeIndex;
                return (
                  <Link
                    key={`${entry.slug}#${entry.anchor}`}
                    ref={isActive ? activeRef : undefined}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={isActive}
                    tabIndex={-1}
                    prefetch={false}
                    href={hrefOf(entry)}
                    data-group={entry.group}
                    onClick={close}
                    onMouseMove={() => setActive(i)}
                    className={`block rounded-lg px-3 py-2.5 ${isActive ? 'bg-sunken' : ''}`}
                  >
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-semibold text-g-deep">{entry.title}</span>
                      {entry.heading && <span className="text-sm text-ink">{entry.heading}</span>}
                    </span>
                    <span className="mt-0.5 line-clamp-2 text-sm text-muted">
                      <Snippet {...result} />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
