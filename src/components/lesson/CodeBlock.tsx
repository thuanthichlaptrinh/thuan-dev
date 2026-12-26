import type { ReactNode } from 'react';
import { CopyButton } from './CopyButton';

const LANGUAGES: Record<string, string> = { java: 'Java', bash: 'Terminal', text: 'Văn bản' };

interface CodeBlockProps {
  lang: string;
  /** Mã nguồn đầy đủ để sao chép, kể cả dòng ghi tên file. */
  code: string;
  filename?: string;
  /** Kết quả in ra khi chạy, hiển thị ngay dưới code. */
  output?: string;
  /** Khối `pre` đã tô màu. */
  children: ReactNode;
}

export function CodeBlock({ lang, code, filename, output, children }: CodeBlockProps) {
  const language = LANGUAGES[lang] ?? lang;
  return (
    <figure className="code-block">
      <figcaption>
        {filename ? <span className="code-filename">{filename}</span> : <span>{language}</span>}
        <CopyButton text={code} />
      </figcaption>
      {children}
      {output !== undefined && (
        <div className="code-output">
          <p>Kết quả</p>
          <pre tabIndex={0}>
            <samp>{output}</samp>
          </pre>
        </div>
      )}
    </figure>
  );
}
