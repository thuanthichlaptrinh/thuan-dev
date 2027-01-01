import { fold } from './fold.ts';

/** Chữ hay có trong câu hỏi nhưng không giúp phân biệt bài nào. */
const COMMON = new Set('la gi bi thi ma va khi co cua cho cac mot qua rat nhieu lam sao cach the nao toi minh muon can khong nen vi hoac voi'.split(' '));

/** Chuẩn hóa để tìm: bỏ dấu, bỏ dấu câu, mỗi từ cách nhau một khoảng trắng. */
export const toKeywords = (...parts: string[]) => ` ${fold(parts.join(' ')).replace(/[^a-z0-9/+#]+/g, ' ').trim()} `;

/**
 * Xếp các mục theo số từ khớp. Gõ cả câu vẫn tìm được: chỉ cần khớp quá nửa số từ đáng kể, không có bài nào như vậy thì lấy bài khớp nhiều nhất.
 * `title` được tính điểm cao hơn vì tên bài là thứ người đọc hay gõ nhất.
 */
export function findMatches<T extends { keywords: string; title: string }>(entries: T[], query: string): T[] {
  const words = toKeywords(query).trim().split(' ').filter(Boolean);
  const main = words.filter((word) => !COMMON.has(word));
  const needed = main.length > 0 ? main : words;
  if (needed.length === 0) return [];
  const phrase = toKeywords(query).trimEnd();

  const scored = entries
    .map((entry, index) => {
      const title = toKeywords(entry.title);
      const hits = needed.filter((word) => entry.keywords.includes(` ${word}`)).length;
      const inTitle = needed.filter((word) => title.includes(` ${word}`)).length;
      const extra = words.filter((word) => entry.keywords.includes(` ${word}`)).length;
      const score = hits * 10 + inTitle * 4 + extra + (title.startsWith(phrase) ? 20 : 0) + (entry.keywords.includes(phrase) ? 8 : 0);
      return { entry, index, hits, score };
    })
    .filter(({ hits }) => hits > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index);
  const close = scored.filter(({ hits }) => hits > needed.length / 2);
  return (close.length > 0 ? close : scored).map(({ entry }) => entry);
}
