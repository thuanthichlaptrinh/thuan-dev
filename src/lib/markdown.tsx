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
import { codeToHast } from 'shiki';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import { CodeBlock } from '@/components/lesson/CodeBlock';
import { TaskCheckbox } from '@/components/lesson/TaskCheckbox';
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

/** Tô màu khối code, và gộp khối `text` đứng ngay sau thành phần kết quả. */
function rehypeCodeBlocks() {
  return async (tree: HastRoot) => {
    const jobs: Promise<void>[] = [];

    visit(tree, (node) => {
      if (!('children' in node)) return;
      const children = node.children as ElementContent[];

      for (let i = 0; i < children.length; i++) {
        const pre = children[i];
        if (!isElement(pre, 'pre')) continue;
        const block = readCode(pre);
        if (!block) continue;

        const figure: Element = { type: 'element', tagName: 'figure', properties: { dataLang: block.lang, dataCode: block.code }, children: [] };
        children[i] = figure;

        if (block.lang !== 'text') {
          let next = i + 1;
          while (children[next]?.type === 'text') next++;
          const following = children[next];
          const output = isElement(following, 'pre') ? readCode(following) : undefined;
          if (output?.lang === 'text') {
            figure.properties.dataOutput = output.code;
            children.splice(i + 1, next - i);
          }
        }

        const filename = block.code.match(/^\/\/ (\S+\.\w+)\n/);
        if (filename) figure.properties.dataFilename = filename[1];
        const shown = filename ? block.code.slice(filename[0].length) : block.code;

        jobs.push(
          codeToHast(shown, {
            lang: block.lang,
            themes: { light: 'github-light-default', dark: 'github-dark-default' },
            defaultColor: false,
          }).then((highlighted) => {
            figure.children = highlighted.children as ElementContent[];
          }),
        );
      }
    });

    await Promise.all(jobs);
  };
}

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkDetails)
  .use(remarkRehype)
  .use(rehypeSlug)
  .use(rehypeTasks)
  .use(rehypeCodeBlocks);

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
    const data = props as unknown as Record<`data-${string}`, string | undefined>;
    return (
      <CodeBlock lang={data['data-lang'] ?? 'text'} code={data['data-code'] ?? ''} filename={data['data-filename']} output={data['data-output']}>
        {props.children}
      </CodeBlock>
    );
  },
};

export async function renderMarkdown(body: string): Promise<{ content: ReactNode; headings: Heading[] }> {
  const tree = await processor.run(processor.parse(body));

  const headings: Heading[] = [];
  visit(tree, 'element', (node) => {
    if (node.tagName !== 'h2' && node.tagName !== 'h3') return;
    headings.push({ id: String(node.properties.id), text: toString(node), depth: node.tagName === 'h2' ? 2 : 3 });
  });

  return { content: toJsxRuntime(tree, { Fragment, jsx, jsxs, components }), headings };
}
