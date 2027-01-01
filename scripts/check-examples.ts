/**
 * Chạy thử mọi ví dụ có tên file trong bài và so với khối `text` ghi kết quả ngay sau nó.
 *
 *   node scripts/check-examples.ts                 tất cả bài
 *   node scripts/check-examples.ts strategy proxy  vài bài, ghi tên bài hoặc `chủ-đề/bài`
 *
 * Cần có sẵn: java 17, node 22.18 trở lên, python3 (3.9 trở lên), php 8.2 trở lên.
 */
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { splitFilename } from '../src/lib/languages.ts';

const run = promisify(execFile);
const ROOT = path.join(import.meta.dirname, '..');
const CONTENT = path.join(ROOT, 'content');

interface Example {
  lesson: string;
  file: string;
  dir: string;
  expected?: string;
}

const COMMANDS: Record<string, [string, ...string[]]> = {
  '.java': ['java', '-Dfile.encoding=UTF-8'],
  '.ts': ['node', '--no-warnings'],
  '.py': ['python3', '-X', 'utf8'],
  '.php': ['php', '-d', 'error_reporting=-1', '-d', 'display_errors=stderr'],
};

function readExamples(lesson: string, workDir: string): Example[] {
  const markdown = readFileSync(path.join(CONTENT, `${lesson}.md`), 'utf8');
  const blocks = [...markdown.matchAll(/^```(\w+)\n([\s\S]*?)^```$/gm)];
  return blocks.flatMap((block, index) => {
    const code = block[2] ?? '';
    const file = splitFilename(code).filename;
    if (!file || !COMMANDS[path.extname(file)]) return [];
    const dir = path.join(workDir, lesson, String(index));
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, file), code);

    const next = blocks[index + 1];
    const between = next ? markdown.slice((block.index ?? 0) + block[0].length, next.index).trim() : '-';
    const expected = next?.[1] === 'text' && between === '' ? next[2] : undefined;
    // Code Spring cần cả dự án mới chạy được, nên chỉ chạy ví dụ có ghi kết quả
    if (expected === undefined && lesson.startsWith('spring-boot/')) return [];
    return [{ lesson, file, dir, expected }];
  });
}

const clean = (output: string) => output.replace(/[ \t]+$/gm, '').trimEnd();

async function check({ lesson, file, dir, expected }: Example): Promise<string | undefined> {
  const [command, ...args] = COMMANDS[path.extname(file)] ?? ['false'];
  const name = `${lesson}: ${file}`;
  try {
    const { stdout } = await run(command, [...args, file], { cwd: dir, timeout: 60_000 });
    if (expected === undefined) return `${name}: thiếu khối \`text\` ghi kết quả`;
    if (clean(stdout) !== clean(expected)) return `${name}: kết quả khác bài viết\n--- chạy ra\n${stdout}--- trong bài\n${expected}`;
    return undefined;
  } catch (error) {
    return `${name}: không chạy được\n${(error as { stderr?: string }).stderr || String(error)}`;
  }
}

async function typecheck(files: string[]): Promise<string | undefined> {
  if (files.length === 0) return undefined;
  const flags = ['--noEmit', '--strict', '--erasableSyntaxOnly', '--moduleDetection', 'force', '--target', 'es2024', '--module', 'nodenext', '--lib', 'es2024,dom'];
  flags.push('--types', 'node', '--typeRoots', path.join(ROOT, 'node_modules/@types'));
  try {
    await run(path.join(ROOT, 'node_modules/.bin/tsc'), [...flags, ...files]);
    return undefined;
  } catch (error) {
    return `TypeScript báo lỗi kiểu:\n${(error as { stdout?: string }).stdout}`;
  }
}

const requested = process.argv.slice(2);
const all = readdirSync(CONTENT, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.md')).map((file) => file.slice(0, -'.md'.length));
const lessons = requested.length > 0 ? all.filter((lesson) => requested.some((name) => lesson === name || lesson.endsWith(`/${name}`))) : all;
const workDir = mkdtempSync(path.join(tmpdir(), 'check-examples-'));

try {
  const examples = lessons.flatMap((lesson) => readExamples(lesson, workDir));
  const queue = [...examples];
  const problems: (string | undefined)[] = [];
  const workers = Array.from({ length: Math.max(2, Math.floor(availableParallelism() / 2)) }, async () => {
    for (let example = queue.shift(); example; example = queue.shift()) problems.push(await check(example));
  });
  const types = typecheck(examples.filter(({ file }) => file.endsWith('.ts')).map(({ dir, file }) => path.join(dir, file)));
  await Promise.all([...workers, types.then((problem) => problems.push(problem))]);

  const failed = problems.filter((problem) => problem !== undefined);
  for (const problem of failed) console.error(`✗ ${problem}\n`);
  console.log(`${examples.length} ví dụ, ${failed.length} lỗi`);
  process.exitCode = failed.length > 0 ? 1 : 0;
} finally {
  rmSync(workDir, { recursive: true, force: true });
}
