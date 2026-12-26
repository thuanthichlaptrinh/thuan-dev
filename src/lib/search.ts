import { fold } from './fold';
import type { Group } from './types';

/** Một mục trong bài. Mục mở đầu của bài có `heading` và `anchor` rỗng. */
export interface SearchEntry {
  /** Đường dẫn của bài. */
  href: string;
  topic: string;
  title: string;
  group: Group;
  heading: string;
  anchor: string;
  text: string;
}

export interface SearchIndexEntry extends SearchEntry {
  folded: { title: string; heading: string; text: string };
}

export interface SearchResult {
  entry: SearchEntry;
  snippet: string;
  /** Các đoạn [bắt đầu, kết thúc) cần tô đậm trong `snippet`. */
  highlights: [number, number][];
}

const MAX_RESULTS = 12;
const MAX_PER_LESSON = 3;
const SNIPPET_LENGTH = 140;

export function prepareIndex(entries: SearchEntry[]): SearchIndexEntry[] {
  return entries.map((entry) => ({
    ...entry,
    folded: { title: fold(entry.title), heading: fold(entry.heading), text: fold(entry.text) },
  }));
}

/** Từ ngắn chỉ khớp từ đầu chữ, để "ri" không ra "Bridge". Từ dài khớp được giữa chữ, ví dụ "Sender" trong "RetrySender". */
const MIN_INFIX_LENGTH = 4;

const isWordChar = (char: string | undefined) => char !== undefined && /[\p{L}\p{N}]/u.test(char);

function occurrences(text: string, token: string): number[] {
  const found: number[] = [];
  for (let at = text.indexOf(token); at >= 0; at = text.indexOf(token, at + token.length)) {
    if (token.length >= MIN_INFIX_LENGTH || !isWordChar(text[at - 1])) found.push(at);
  }
  return found;
}

/** 0 nếu không có; khớp trọn từ được điểm cao hơn khớp đầu từ, rồi tới khớp giữa từ. */
function matchQuality(text: string, token: string): number {
  let best = 0;
  for (const at of occurrences(text, token)) {
    const starts = !isWordChar(text[at - 1]);
    const ends = !isWordChar(text[at + token.length]);
    if (starts && ends) return 1;
    best = Math.max(best, starts ? 0.7 : 0.3);
  }
  return best;
}

function buildSnippet(entry: SearchIndexEntry, query: string, tokens: string[]): Pick<SearchResult, 'snippet' | 'highlights'> {
  const { text, folded } = entry;
  const phraseAt = occurrences(folded.text, query)[0] ?? -1;
  const positions = tokens.flatMap((token) => occurrences(folded.text, token).slice(0, 1));
  const focus = phraseAt >= 0 ? phraseAt : Math.min(...positions, folded.text.length);

  let start = 0;
  if (positions.length > 0 && focus > 50) start = text.indexOf(' ', focus - 50) + 1;
  // Một từ rất dài (hiếm gặp, trong code) có thể đẩy điểm bắt đầu vượt qua chỗ khớp
  if (start > focus) start = focus;
  let end = Math.min(text.length, start + SNIPPET_LENGTH);
  if (end < text.length) end = Math.max(text.lastIndexOf(' ', end), start + 1);

  const prefix = start > 0 ? '…' : '';
  const window = folded.text.slice(start, end);
  const needles = phraseAt >= 0 ? [query] : tokens;
  const ranges = needles
    .flatMap((needle) =>
      occurrences(window, needle).map((at): [number, number] => [at + prefix.length, at + needle.length + prefix.length]),
    )
    .sort((a, b) => a[0] - b[0]);

  const highlights: [number, number][] = [];
  for (const [from, to] of ranges) {
    const last = highlights.at(-1);
    if (last && from <= last[1]) last[1] = Math.max(last[1], to);
    else highlights.push([from, to]);
  }
  return { snippet: prefix + text.slice(start, end) + (end < text.length ? '…' : ''), highlights };
}

export function search(index: SearchIndexEntry[], rawQuery: string): SearchResult[] {
  const typed = rawQuery.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
  const query = fold(typed);
  if (!query) return [];
  const tokens = [...new Set(query.split(' '))];
  const hasDiacritics = typed !== query;

  const scored: { entry: SearchIndexEntry; score: number }[] = [];
  for (const entry of index) {
    const { title, heading, text } = entry.folded;
    let score = 0;
    let matchedInSection = false;
    const isIntro = entry.anchor === '';
    // Mục mở đầu là câu mô tả cả bài, nên khớp ở đó đáng giá hơn khớp trong thân bài
    const textWeight = isIntro ? 5 : 2;

    const matchedAll = tokens.every((token) => {
      const inTitle = matchQuality(title, token);
      const inHeading = matchQuality(heading, token);
      const inText = matchQuality(text, token);
      if (inHeading || inText) matchedInSection = true;
      score += Math.max(inTitle * 10, inHeading * 6, inText * textWeight);
      return inTitle || inHeading || inText;
    });
    if (!matchedAll) continue;

    // Chỉ khớp tên bài thì đưa ra mục mở đầu, không liệt kê mọi mục của bài đó
    if (!isIntro && !matchedInSection) continue;
    if (isIntro && matchQuality(title, query)) score += title === query ? 30 : 15;
    if (tokens.length > 1) {
      score += Math.max(matchQuality(heading, query) * 8, matchQuality(text, query) * 5);
    }
    // Người dùng gõ có dấu thì ưu tiên chỗ khớp đúng dấu
    if (hasDiacritics && `${entry.title} ${entry.heading} ${entry.text}`.toLowerCase().includes(typed)) score += 6;

    scored.push({ entry, score });
  }

  scored.sort((a, b) => b.score - a.score);
  const perLesson = new Map<string, number>();
  const results: SearchResult[] = [];
  for (const { entry } of scored) {
    const count = perLesson.get(entry.href) ?? 0;
    if (count >= MAX_PER_LESSON) continue;
    perLesson.set(entry.href, count + 1);
    results.push({ entry, ...buildSnippet(entry, query, tokens) });
    if (results.length === MAX_RESULTS) break;
  }
  return results;
}
