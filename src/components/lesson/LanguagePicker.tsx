'use client';

import { Check, ChevronDown } from 'lucide-react';
import { type KeyboardEvent, useId, useRef, useState, useSyncExternalStore } from 'react';
import { DEFAULT_LANGUAGE, type Language, LANGUAGE_IDS, LANGUAGES } from '@/lib/languages';

const EVENT = 'code-language-changed';
const GAP = 6;

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

const current = () => (document.documentElement.dataset.code as Language | undefined) ?? DEFAULT_LANGUAGE;

function save(language: Language) {
  document.documentElement.dataset.code = language;
  try {
    localStorage.setItem('code', language);
  } catch {
    // Trình duyệt chặn lưu trữ: vẫn đổi được cho lần xem này
  }
  window.dispatchEvent(new Event(EVENT));
}

function LanguageName({ language }: { language: Language }) {
  return (
    <span className="language-name">
      <img src={`/languages/${language}.svg`} alt="" width={22} height={22} />
      {LANGUAGES[language].label}
    </span>
  );
}

/** Ô chọn ngôn ngữ. Chọn ở một chỗ thì mọi ví dụ trong trang đổi theo. */
export function LanguagePicker({ languages }: { languages: Language[] }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const [first = DEFAULT_LANGUAGE] = languages;
  const chosen = useSyncExternalStore(subscribe, current, () => DEFAULT_LANGUAGE);
  const selected = languages.includes(chosen) ? chosen : first;

  function show() {
    const button = trigger.current;
    const popover = list.current;
    if (!button || !popover) return;
    setActive(languages.indexOf(selected));
    popover.showPopover();

    const box = button.getBoundingClientRect();
    const above = box.bottom + GAP + popover.offsetHeight > window.innerHeight && box.top > popover.offsetHeight + GAP;
    const top = above ? box.top - GAP - popover.offsetHeight : box.bottom + GAP;
    const left = Math.min(box.left, document.documentElement.clientWidth - popover.offsetWidth - 8);
    popover.style.top = `${top + window.scrollY}px`;
    popover.style.left = `${left + window.scrollX}px`;
    popover.focus({ preventScroll: true });
  }

  function choose(language: Language | undefined) {
    const button = trigger.current;
    if (!button || !language) return;
    const before = button.getBoundingClientRect().top;
    save(language);
    list.current?.hidePopover();
    // Các khối code phía trên đổi chiều cao, nên cuộn bù để ô vừa chọn đứng yên
    window.scrollBy({ top: button.getBoundingClientRect().top - before, behavior: 'instant' });
    button.focus({ preventScroll: true });
  }

  function onKeyDown(event: KeyboardEvent) {
    const last = languages.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: Math.min(active + 1, last),
      ArrowUp: Math.max(active - 1, 0),
      Home: 0,
      End: last,
    };
    const next = moves[event.key];
    if (next !== undefined) {
      event.preventDefault();
      setActive(next);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      choose(languages[active]);
    } else if (event.key === 'Tab') {
      list.current?.hidePopover();
    } else if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      // Gõ vài chữ đầu để nhảy tới ngôn ngữ
      const now = Date.now();
      typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : '') + event.key.toLowerCase(), at: now };
      const match = languages.findIndex((language) => LANGUAGES[language].label.toLowerCase().startsWith(typed.current.text));
      if (match >= 0) setActive(match);
    }
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="language-trigger"
        aria-label={`Ngôn ngữ của ví dụ: ${LANGUAGES[selected].label}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        popoverTarget={id}
        onClick={(event) => {
          event.preventDefault();
          if (open) list.current?.hidePopover();
          else show();
        }}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
          event.preventDefault();
          show();
        }}
      >
        {/* Tên nhìn thấy được ẩn hiện bằng CSS nên đúng ngay từ đầu, không phải chờ JavaScript */}
        {languages.map((language) => {
          const missing = language === first ? LANGUAGE_IDS.filter((other) => !languages.includes(other)) : [];
          return (
            <span key={language} data-show={[language, ...missing].join(' ')}>
              <LanguageName language={language} />
            </span>
          );
        })}
        <ChevronDown aria-hidden size={14} />
      </button>
      <ul
        ref={list}
        id={id}
        popover="auto"
        role="listbox"
        tabIndex={-1}
        className="language-list"
        aria-label="Chọn ngôn ngữ"
        aria-activedescendant={open ? `${id}-${languages[active]}` : undefined}
        onToggle={(event) => setOpen(event.newState === 'open')}
        onKeyDown={onKeyDown}
      >
        {languages.map((language, index) => (
          <li
            key={language}
            id={`${id}-${language}`}
            role="option"
            aria-selected={language === selected}
            data-active={index === active || undefined}
            onPointerMove={() => setActive(index)}
            onClick={() => choose(language)}
          >
            <LanguageName language={language} />
            {language === selected && <Check aria-hidden size={16} />}
          </li>
        ))}
      </ul>
    </>
  );
}
