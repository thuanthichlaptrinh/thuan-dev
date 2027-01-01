/**
 * Kiểm tra bài viết: phần đầu file, sơ đồ, khối nhiều ngôn ngữ, link nội bộ.
 *
 *   node scripts/check-content.ts                        tất cả
 *   node scripts/check-content.ts system-design/cache    vài bài
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import GithubSlugger from 'github-slugger';
import matter from 'gray-matter';
import { layoutFlow } from '../src/components/diagram/flow.ts';
import { layoutSequence } from '../src/components/diagram/sequence.ts';
import { checkSimulation } from '../src/components/simulation/geometry.ts';
import type { Simulation } from '../src/components/simulation/types.ts';
import { LANGUAGE_IDS, splitExcerpts, toLanguage } from '../src/lib/languages.ts';

const CONTENT = path.join(import.meta.dirname, '../content');
const SIMULATIONS = path.join(import.meta.dirname, '../src/components/simulation/data');
/** Số dòng tối đa của các đoạn chính trong một ví dụ. */
const MAX_EXCERPT = 30;
const REQUIRED = ['title', 'description', 'hint', 'group', 'order', 'stage'];

function anchorsOf(file: string): Set<string> {
  const slugger = new GithubSlugger();
  const text = readFileSync(file, 'utf8').replace(/^```[\s\S]*?^```/gm, '');
  return new Set([...text.matchAll(/^#{2,6} (.+)$/gm)].map(([, heading = '']) => slugger.slug(heading.replace(/[`*]/g, ''))));
}

async function check(lesson: string): Promise<string[]> {
  const problems: string[] = [];
  const { data, content } = matter(readFileSync(path.join(CONTENT, `${lesson}.md`), 'utf8'));
  for (const field of REQUIRED) if (data[field] === undefined) problems.push(`thiếu ${field} ở đầu file`);
  if (/^# /m.test(content.replace(/^```[\s\S]*?^```/gm, ''))) problems.push('không viết tiêu đề # trong bài');

  for (const [, kind, source = ''] of content.matchAll(/^```(flow|sequence)\n([\s\S]*?)^```$/gm)) {
    try {
      const { caption, warnings } = kind === 'flow' ? layoutFlow(source) : layoutSequence(source);
      problems.push(...warnings.map((warning) => `sơ đồ "${caption.slice(0, 40)}...": ${warning}`));
    } catch (error) {
      problems.push((error as Error).message);
    }
  }

  for (const [, source = ''] of content.matchAll(/^```simulation\n([\s\S]*?)^```$/gm)) {
    const name = source.trim();
    const file = path.join(SIMULATIONS, `${name}.ts`);
    if (!existsSync(file)) {
      problems.push(`không có mô phỏng "${name}"`);
      continue;
    }
    const { default: simulation } = (await import(file)) as { default: Simulation };
    problems.push(...checkSimulation(simulation).map((problem) => `mô phỏng ${name}: ${problem}`));
  }

  // Các khối code đứng liền nhau phải đủ ngôn ngữ. Bài Spring Boot chỉ dùng Java
  for (const [group] of content.matchAll(/(?:^```\w+\n[\s\S]*?^```\n\s*)+/gm)) {
    const languages = [...group.matchAll(/^```(\w+)/gm)].map(([, fence = '']) => toLanguage(fence)).filter(Boolean);
    const missing = LANGUAGE_IDS.filter((id) => !languages.includes(id));
    if (languages.length > 0 && missing.length > 0 && !/^(design-pattern|spring-boot)\//.test(lesson)) problems.push(`khối ${languages.join(', ')} thiếu ${missing.join(', ')}`);
  }

  // Đoạn chính của ví dụ dài: đủ cặp đánh dấu, đủ ngắn, và có ở mọi ngôn ngữ của khối
  for (const [group] of content.matchAll(/(?:^```\w+\n[\s\S]*?^```\n\s*)+/gm)) {
    const sizes = [...group.matchAll(/^```(\w+)\n([\s\S]*?)^```$/gm)].flatMap(([, fence = '', code = '']) => {
      if (!toLanguage(fence)) return [];
      try {
        return [splitExcerpts(code).excerpts.reduce((sum, { start, end }) => sum + end - start, 0)];
      } catch (error) {
        problems.push((error as Error).message);
        return [];
      }
    });
    if (sizes.some((size) => size > 0) && sizes.includes(0)) problems.push('có ngôn ngữ chưa đánh dấu đoạn chính');
    if (sizes.some((size) => size > MAX_EXCERPT)) problems.push(`đoạn chính dài ${Math.max(...sizes)} dòng, tối đa ${MAX_EXCERPT}`);
  }

  const outside = content.replace(/^```[\s\S]*?^```/gm, '');
  let open = false;
  for (const [marker] of outside.matchAll(/^:::.*$/gm)) {
    if ((marker === ':::') !== open) problems.push(`dấu ${marker} không khớp cặp`);
    open = marker !== ':::';
  }

  for (const [, target = ''] of outside.matchAll(/\]\((\/[^)\s]*|#[^)\s]*)\)/g)) {
    const [page = '', anchor] = target.split('#');
    const file = path.join(CONTENT, `${page || `/${lesson}`}.md`);
    if (!existsSync(file)) {
      if (!existsSync(path.join(CONTENT, page))) problems.push(`chưa có bài: ${target}`);
    } else if (anchor && !anchorsOf(file).has(decodeURIComponent(anchor))) problems.push(`không có mục: ${target}`);
  }
  return problems;
}

const requested = process.argv.slice(2);
const lessons = requested.length > 0 ? requested : readdirSync(CONTENT, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.md')).map((file) => file.slice(0, -'.md'.length));
let total = 0;
for (const lesson of lessons) {
  for (const problem of await check(lesson)) {
    total += 1;
    console.error(`✗ ${lesson}: ${problem}`);
  }
}
console.log(`${lessons.length} bài, ${total} lỗi`);
process.exitCode = total > 0 ? 1 : 0;
