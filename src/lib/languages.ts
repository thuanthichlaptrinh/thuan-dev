export type Language = 'java' | 'typescript' | 'python' | 'php';

interface LanguageInfo {
  label: string;
  /** Các tên dùng được sau dấu ``` trong Markdown. */
  fences: string[];
  /** Cách gọi interface và kiểu dữ liệu bất biến, ghi trong sơ đồ class. */
  interfaceName: string;
  recordName: string;
}

/** Logo của mỗi ngôn ngữ là file `public/languages/<tên>.svg`. Thứ tự này cũng là thứ tự trong ô chọn. Ngôn ngữ đầu tiên là mặc định. */
export const LANGUAGES: Record<Language, LanguageInfo> = {
  java: { label: 'Java', fences: ['java'], interfaceName: 'interface', recordName: 'record' },
  typescript: { label: 'TypeScript', fences: ['typescript', 'ts'], interfaceName: 'interface', recordName: 'readonly' },
  python: { label: 'Python', fences: ['python', 'py'], interfaceName: 'protocol', recordName: 'dataclass' },
  php: { label: 'PHP', fences: ['php'], interfaceName: 'interface', recordName: 'readonly' },
};

export const LANGUAGE_IDS = Object.keys(LANGUAGES) as Language[];
export const DEFAULT_LANGUAGE: Language = 'java';

/** Đổi tên ghi sau dấu ``` thành ngôn ngữ, ví dụ `ts` thành `typescript`. */
export function toLanguage(fence: string): Language | undefined {
  return LANGUAGE_IDS.find((id) => LANGUAGES[id].fences.includes(fence));
}

/** Các ngôn ngữ có trong một bài, tính cả code lẫn phần chữ đặt giữa `:::java` và `:::`. */
export function languagesIn(markdown: string): Language[] {
  const names = [...markdown.matchAll(/^(?:```|:::)([a-z]+(?: [a-z]+)*)/gm)].flatMap(([, found = '']) => found.split(' '));
  const present = new Set(names.map(toLanguage));
  return LANGUAGE_IDS.filter((id) => present.has(id));
}

/** Dòng ghi tên file ở đầu ví dụ. Với PHP, dòng này đứng sau `<?php`. */
const FILENAME = /^(<\?php\n)?(?:\/\/|#) (\S+\.\w+)\n/;

/** Tách tên file khỏi code để đưa lên thanh tiêu đề. */
export function splitFilename(code: string): { filename?: string; shown: string } {
  const match = code.match(FILENAME);
  if (!match) return { shown: code };
  return { filename: match[2], shown: (match[1] ?? '') + code.slice(match[0].length) };
}

const MARKER = /^\s*(?:\/\/|#) \[(\/?)chính\]$/;

/**
 * Ví dụ dài đánh dấu đoạn chính bằng hai dòng ghi chú `// [chính]` và `// [/chính]`, dùng được nhiều lần trong một file.
 * Trả về code đã bỏ các dòng đánh dấu, và vị trí các đoạn chính tính theo dòng: từ `start` tới trước `end`.
 */
export function splitExcerpts(code: string): { code: string; excerpts: { start: number; end: number }[] } {
  const lines: string[] = [];
  const excerpts: { start: number; end: number }[] = [];
  let start: number | undefined;
  for (const line of code.split('\n')) {
    const marker = line.match(MARKER);
    if (!marker) {
      lines.push(line);
    } else if (marker[1] === '') {
      if (start !== undefined) throw new Error('Có hai dòng [chính] liền nhau, thiếu [/chính] ở giữa');
      start = lines.length;
    } else {
      if (start === undefined) throw new Error('Có [/chính] mà không có [chính] phía trước');
      excerpts.push({ start, end: lines.length });
      start = undefined;
    }
  }
  if (start !== undefined) throw new Error('Thiếu dòng [/chính]');
  return { code: lines.join('\n'), excerpts };
}

/**
 * Ngôn ngữ đang chọn nằm ở <html data-code>. Phần tử có `data-show` chỉ hiện khi danh sách của nó có ngôn ngữ đó.
 * CSS này đặt trong <head> nên trang hiện đúng ngôn ngữ ngay từ đầu.
 */
export const LANGUAGE_CSS = [
  `html:not([data-code]) [data-show]:not([data-show~=${DEFAULT_LANGUAGE}])`,
  ...LANGUAGE_IDS.map((id) => `html[data-code=${id}] [data-show]:not([data-show~=${id}])`),
].join(',') + '{display:none!important}';
