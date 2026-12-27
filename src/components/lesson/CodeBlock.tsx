import { Children, type ReactNode } from 'react';
import { type Language, LANGUAGES, toLanguage } from '@/lib/languages';
import { CopyButton } from './CopyButton';
import { ExpandCode } from './ExpandCode';
import { LanguagePicker } from './LanguagePicker';

const LABELS: Record<string, string> = {
  bash: 'Terminal',
  text: 'Văn bản',
  sql: 'SQL',
  http: 'HTTP',
  json: 'JSON',
  nginx: 'Nginx',
  javascript: 'JavaScript',
  js: 'mongosh',
  cql: 'CQL',
  cypher: 'Cypher',
};

export interface CodeVariant {
  /** Tên ghi sau dấu ``` trong Markdown. */
  lang: string;
  /** Mã nguồn đầy đủ để sao chép, kể cả dòng ghi tên file. */
  code: string;
  filename?: string;
  /** Số dòng của cả file, chỉ có khi khối hiện sẵn đoạn chính. */
  lines?: number;
  /** Kết quả in ra khi chạy, hiển thị ngay dưới code. */
  output?: string;
  /** Bản này hiện khi người đọc chọn một trong các ngôn ngữ đây. Bỏ trống thì luôn hiện. */
  shownFor?: Language[];
}

interface CodeBlockProps {
  variants: CodeVariant[];
  /** Các khối `pre` đã tô màu, cùng thứ tự với `variants`. */
  children: ReactNode;
}

function label(lang: string) {
  const language = toLanguage(lang);
  return language ? LANGUAGES[language].label : (LABELS[lang] ?? lang);
}

export function CodeBlock({ variants, children }: CodeBlockProps) {
  const blocks = Children.toArray(children);
  const languages = variants.map(({ lang }) => toLanguage(lang)).filter((language) => language !== undefined);
  const switchable = variants.length > 1;
  const excerpted = variants.some(({ lines }) => lines !== undefined);

  return (
    <figure className="code-block" data-excerpted={excerpted || undefined}>
      <figcaption>
        {switchable && <LanguagePicker languages={languages} />}
        {variants.map(({ lang, code, filename, shownFor }) => (
          <div key={lang} className="code-actions" data-show={shownFor?.join(' ')} data-switchable={switchable || undefined}>
            {filename ? <span className="code-filename">{filename}</span> : <span>{switchable ? '' : label(lang)}</span>}
            <CopyButton text={code} label={excerpted ? 'Sao chép cả file' : undefined} />
          </div>
        ))}
      </figcaption>
      {variants.map(({ lang, output, shownFor }, index) => (
        <div key={lang} data-show={shownFor?.join(' ')}>
          {blocks[index]}
          {output !== undefined && (
            <div className="code-output">
              <p>{excerpted ? 'Kết quả khi chạy cả file' : 'Kết quả'}</p>
              <pre tabIndex={0}>
                <samp>{output}</samp>
              </pre>
            </div>
          )}
        </div>
      ))}
      {excerpted && (
        <ExpandCode>
          {variants.map(({ lang, lines, shownFor }) => (
            <span key={lang} data-show={shownFor?.join(' ')}>
              Xem cả file, {lines} dòng
            </span>
          ))}
        </ExpandCode>
      )}
    </figure>
  );
}
