import type { Element, ElementContent, Root as HastRoot } from 'hast';
import { toJsxRuntime, type Components } from 'hast-util-to-jsx-runtime';
import { toString } from 'hast-util-to-string';
import type { Parent, Root as MdastRoot, RootContent } from 'mdast';
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { Fragment, jsx, jsxs } from 'react/jsx-runtime';
import rehypeSlug from 'rehype-slug';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { codeToHast, type ThemeRegistration } from 'shiki';
import karito from '@/assets/themes/karito-dracula-author.json';
import { unified } from 'unified';
import { SKIP, visit } from 'unist-util-visit';
import { FlowDiagram } from '@/components/diagram/FlowDiagram';
import { SequenceDiagram } from '@/components/diagram/SequenceDiagram';
import { CodeBlock, type CodeVariant } from '@/components/lesson/CodeBlock';
import { TaskCheckbox } from '@/components/lesson/TaskCheckbox';
import { type Language, languagesIn, splitExcerpts, splitFilename, toLanguage } from './languages';
import { SimulationBlock } from '@/components/simulation/SimulationBlock';
import type { Heading } from './types';

/**
 * Chuyển <details><summary>…</summary> thành node thật. Mọi HTML thô khác bị bỏ qua,
 * nên nội dung bài viết không chèn được thẻ tùy ý vào trang.
 */
function remarkDetails() {
  return (tree: MdastRoot) => {
    visit(tree, (node) => {
      if (!('children' in node)) return;
      const parent = node as Parent;
      const children = parent.children as RootContent[];

      for (let start = 0; start < children.length; start++) {
        const open = children[start];
        if (open?.type !== 'html') continue;
        const summary = open.value.match(/^<details>\s*<summary>([\s\S]*?)<\/summary>\s*$/)?.[1];
        if (summary === undefined) continue;
        const end = children.findIndex((child, i) => i > start && child.type === 'html' && child.value.trim() === '</details>');
        if (end < 0) throw new Error(`Thiếu </details> cho mục "${summary}"`);

        const details = {
          type: 'details',
          data: { hName: 'details' },
          children: [
            { type: 'summary', data: { hName: 'summary' }, children: [{ type: 'text', value: summary }] },
            ...children.slice(start + 1, end),
          ],
        };
        children.splice(start, end - start + 1, details as unknown as RootContent);
      }
    });
  };
}

const isElement = (node: unknown, tagName: string): node is Element =>
  (node as Element | undefined)?.type === 'element' && (node as Element).tagName === tagName;

function readCode(pre: Element) {
  const code = pre.children.find((child) => isElement(child, 'code'));
  if (!code) return undefined;
  const classes = (code.properties.className as string[] | undefined) ?? [];
  const lang = classes.find((name) => name.startsWith('language-'))?.slice('language-'.length) ?? 'text';
  return { lang, code: toString(code).replace(/\n$/, '') };
}

/** Gắn nội dung của mục việc vào checkbox, để có tên cho trình đọc màn hình và khóa lưu trạng thái. */
function rehypeTasks() {
  return (tree: HastRoot) => {
    visit(tree, 'element', (item) => {
      if (item.tagName !== 'li') return;
      const input = item.children.find((child) => isElement(child, 'input'));
      if (input) input.properties.dataTask = toString(item).trim();
    });
  };
}

/** Các khối được vẽ thành sơ đồ hoặc mô phỏng thay vì hiện code. */
const DRAWN = ['flow', 'sequence', 'simulation'];

function rehypeDiagrams() {
  return (tree: HastRoot) => {
    visit(tree, 'element', (node, index, parent) => {
      const block = isElement(node, 'pre') ? readCode(node) : undefined;
      if (!block || !parent || index === undefined || !DRAWN.includes(block.lang)) return;
      parent.children[index] = { type: 'element', tagName: `${block.lang}-diagram`, properties: { source: block.code }, children: [] };
    });
  };
}

/** Các khối `pre` đứng liền nhau từ vị trí `start`, bỏ qua khoảng trắng ở giữa. */
function adjacentBlocks(children: ElementContent[], start: number) {
  const blocks: { lang: string; code: string }[] = [];
  let end = start;
  for (let i = start; i < children.length; i++) {
    const child = children[i];
    if (child?.type === 'text' && child.value.trim() === '') continue;
    const block = isElement(child, 'pre') ? readCode(child) : undefined;
    if (!block) break;
    blocks.push(block);
    end = i + 1;
  }
  return { blocks, end };
}

/** Bỏ các dòng đánh dấu khỏi code để sao chép. `lines` chỉ có khi khối hiện đoạn chính. */
function toShown(variant: CodeVariant): CodeVariant {
  const { code, excerpts } = splitExcerpts(variant.code);
  return excerpts.length > 0 ? { ...variant, code, lines: code.split('\n').length } : variant;
}

/** Gắn class để CSS chỉ hiện các đoạn chính. Tô màu trên cả file nên màu của đoạn chính luôn đúng. */
function markExcerpts(root: HastRoot, excerpts: { start: number; end: number }[]) {
  visit(root, 'element', (code) => {
    if (code.tagName !== 'code') return;
    const lines = code.children.filter((child) => isElement(child, 'span'));
    for (const [index, line] of lines.entries()) {
      const position = excerpts.findIndex(({ start, end }) => index >= start && index < end);
      if (position < 0) {
        line.properties.class = 'line line-aux';
      } else {
        const { start, end } = excerpts[position]!;
        const indents = lines.slice(start, end).map(toString).filter((text) => text.trim() !== '').map((text) => text.search(/\S/));
        line.properties.class = position > 0 && index === start ? 'line line-gap' : 'line';
        line.properties.style = `--indent:${Math.min(...indents)}`;
      }
      // Dấu xuống dòng nằm trong từng dòng, để dòng bị ẩn không để lại khoảng trống
      if (index < lines.length - 1) line.children.push({ type: 'text', value: '\n' });
    }
    code.children = lines;
    return SKIP;
  });
}

/**
 * Tô màu khối code. Khối `text` đứng ngay sau một khối code thành phần kết quả của nó.
 * Các khối đứng liền nhau, mỗi khối một ngôn ngữ, gộp thành một khối có nút chọn ngôn ngữ.
 */
function rehypeCodeBlocks({ languages }: { languages: Language[] }) {
  return async (tree: HastRoot) => {
    const jobs: Promise<void>[] = [];

    const createFigure = (variants: CodeVariant[]): Element => {
      const figure: Element = { type: 'element', tagName: 'figure', properties: { dataVariants: JSON.stringify(variants.map(toShown)) }, children: [] };
      jobs.push(
        Promise.all(
          variants.map(async (variant) => {
            const { code, excerpts } = splitExcerpts(splitFilename(variant.code).shown);
            const highlighted = await codeToHast(code, { lang: variant.lang, theme: karito as ThemeRegistration });
            if (excerpts.length > 0) markExcerpts(highlighted, excerpts);
            return highlighted;
          }),
        ).then((highlighted) => {
          figure.children = highlighted.flatMap((root) => root.children as ElementContent[]);
        }),
      );
      return figure;
    };

    visit(tree, (node) => {
      if (!('children' in node)) return;
      const children = node.children as ElementContent[];

      for (let i = 0; i < children.length; i++) {
        if (!isElement(children[i], 'pre')) continue;
        const { blocks, end } = adjacentBlocks(children, i);
        if (blocks.length === 0) continue;

        const variants: CodeVariant[] = [];
        for (const { lang, code } of blocks) {
          const previous = variants.at(-1);
          if (lang === 'text' && previous && previous.lang !== 'text' && previous.output === undefined) previous.output = code;
          else variants.push({ lang, code, filename: splitFilename(code).filename });
        }

        const available = variants.map(({ lang }) => toLanguage(lang));
        const switchable = variants.length > 1 && available.every(Boolean) && new Set(available).size === variants.length;
        if (switchable) {
          variants.forEach((variant, index) => {
            const language = available[index] as Language;
            // Thiếu bản của một ngôn ngữ thì người chọn ngôn ngữ đó thấy bản đầu tiên
            const missing = index === 0 ? languages.filter((id) => !available.includes(id)) : [];
            variant.shownFor = [language, ...missing];
          });
        }

        const figures = switchable ? [createFigure(variants)] : variants.map((variant) => createFigure([variant]));
        children.splice(i, end - i, ...figures);
        i += figures.length - 1;
      }
    });

    await Promise.all(jobs);
  };
}

const LANGUAGE_BLOCK = /^:::((?: ?[a-z]+)+)$/;

function markerText(node: RootContent | undefined): string | undefined {
  if (node?.type !== 'paragraph' || node.children.length !== 1) return undefined;
  const [child] = node.children;
  return child?.type === 'text' ? child.value.trim() : undefined;
}

/** Phần nằm giữa `:::java` và `:::` chỉ hiện với người chọn ngôn ngữ đó. Ghi được nhiều ngôn ngữ: `:::java php`. */
function remarkLanguageBlocks() {
  return (tree: MdastRoot) => {
    const { children } = tree;
    for (let start = 0; start < children.length; start++) {
      const names = markerText(children[start])?.match(LANGUAGE_BLOCK)?.[1]?.trim().split(' ');
      if (!names) continue;
      const languages = names.map(toLanguage);
      if (languages.includes(undefined)) throw new Error(`Không có ngôn ngữ trong ":::${names.join(' ')}"`);
      const end = children.findIndex((child, i) => i > start && markerText(child) === ':::');
      if (end < 0) throw new Error(`Thiếu ::: đóng cho ":::${names.join(' ')}"`);

      const block = {
        type: 'languageBlock',
        data: { hName: 'div', hProperties: { dataShow: languages.join(' ') } },
        children: children.slice(start + 1, end),
      };
      children.splice(start, end - start + 1, block as unknown as RootContent);
    }
  };
}

const toSnakeCase = (name: string) => name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

/** Trong phần viết chung, tên như `placeOrder` hiện thành `place_order` với người chọn Python, nếu code Python của bài có tên đó. */
function rehypePythonNames({ languages, source }: { languages: Language[]; source: string }) {
  const python = [...source.matchAll(/^```(?:python|py)\n([\s\S]*?)^```/gm)].map(([, code]) => code).join('\n');
  const pythonNames = new Set(python.match(/\b[a-z]+(?:_[a-z0-9]+)+\b/g));
  const others = languages.filter((id) => id !== 'python').join(' ');

  return (tree: HastRoot) => {
    if (pythonNames.size === 0) return;
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName === 'pre' || (node.tagName === 'div' && node.properties.dataShow)) return SKIP;
      if (node.tagName !== 'code' || !parent || index === undefined) return;
      const [, name, rest = ''] = toString(node).match(/^([a-z]+(?:[A-Z][a-z0-9]*)+)(\(\))?$/) ?? [];
      if (!name || !pythonNames.has(toSnakeCase(name))) return;

      node.properties.dataShow = others;
      const snake: Element = { type: 'element', tagName: 'code', properties: { dataShow: 'python' }, children: [{ type: 'text', value: toSnakeCase(name) + rest }] };
      parent.children.splice(index + 1, 0, snake);
      return index + 2;
    });
  };
}

function createProcessor(source: string) {
  const languages = languagesIn(source);
  return unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkLanguageBlocks)
    .use(remarkDetails)
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(rehypeTasks)
    .use(rehypePythonNames, { languages, source })
    .use(rehypeDiagrams)
    .use(rehypeCodeBlocks, { languages });
}

function MarkdownLink({ href = '', children, ...props }: ComponentProps<'a'>) {
  if (href.startsWith('/')) return <Link href={href}>{children}</Link>;
  if (href.startsWith('#')) return <a href={href} {...props}>{children}</a>;
  return <a href={href} target="_blank" rel="noreferrer">{children}</a>;
}

function heading(Tag: 'h2' | 'h3') {
  return function MarkdownHeading({ id, children }: ComponentProps<'h2'>) {
    return (
      <Tag id={id}>
        {children}
        <a href={`#${id}`} className="heading-anchor" tabIndex={-1} aria-hidden="true">
          #
        </a>
      </Tag>
    );
  };
}

const components: Partial<Components> = {
  a: MarkdownLink,
  h2: heading('h2'),
  h3: heading('h3'),
  // tabIndex để cuộn ngang được bằng bàn phím khi bảng rộng hơn màn hình
  table: (props) => (
    <div className="table-scroll" tabIndex={0} role="region" aria-label="Bảng">
      <table>{props.children}</table>
    </div>
  ),
  input: (props) => <TaskCheckbox task={(props as Record<string, unknown>)['data-task'] as string} />,
  figure: (props) => {
    const { 'data-variants': variants = '[]' } = props as { 'data-variants'?: string };
    return <CodeBlock variants={JSON.parse(variants) as CodeVariant[]}>{props.children}</CodeBlock>;
  },
};

/** Các thẻ tự đặt do rehypeDiagrams tạo ra, không có trong kiểu của thư viện. */
const drawnComponents = {
  'flow-diagram': FlowDiagram,
  'sequence-diagram': SequenceDiagram,
  'simulation-diagram': SimulationBlock,
} as unknown as Partial<Components>;

/** `source` là toàn bộ bài, để biết bài có những ngôn ngữ nào khi chỉ dựng một phần. */
export async function renderMarkdown(body: string, source = body): Promise<{ content: ReactNode; headings: Heading[] }> {
  const processor = createProcessor(source);
  const tree = await processor.run(processor.parse(body));

  const headings: Heading[] = [];
  visit(tree, 'element', (node) => {
    if (node.tagName !== 'h2' && node.tagName !== 'h3') return;
    headings.push({ id: String(node.properties.id), text: toString(node), depth: node.tagName === 'h2' ? 2 : 3 });
  });

  return { content: toJsxRuntime(tree, { Fragment, jsx, jsxs, components: { ...components, ...drawnComponents } }), headings };
}
