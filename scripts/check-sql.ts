/**
 * Chạy thật các khối `sql` trong chủ đề Cơ sở dữ liệu và so với khối `text` ghi kết quả ngay sau nó.
 *
 *   node scripts/check-sql.ts                  tất cả bài
 *   node scripts/check-sql.ts join gom-nhom    vài bài
 *   node scripts/check-sql.ts --write join     điền kết quả chạy thật vào các khối `text`
 *
 * Cần psql và một server PostgreSQL 14 trở lên, chọn bằng PGHOST, PGPORT, PGUSER.
 * Mỗi bài có một database tạm riêng, tạo từ public/co-so-du-lieu/cua-hang.sql và xóa khi xong.
 *
 * - ```sql skip: khối không chạy được một mình, ví dụ lệnh gõ ở hai cửa sổ.
 * - <!-- du-lieu-lon -->: bài cần thêm bảng 2 triệu dòng.
 * - Khối sinh ra lỗi thì phải ghi lỗi đó trong khối `text`.
 * - Kết quả của EXPLAIN không so sánh, vì thời gian và ước lượng đổi theo máy.
 */
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.join(import.meta.dirname, '..');
const CONTENT = path.join(ROOT, 'content/co-so-du-lieu');
const DATA = path.join(ROOT, 'public/co-so-du-lieu');

function psql(database: string, args: string[], input?: string): string {
  // Lỗi và kết quả cùng đi vào một luồng để giữ đúng thứ tự
  const { stdout, error } = spawnSync('sh', ['-c', 'exec psql "$@" 2>&1', 'psql', '-X', '-P', 'null=NULL', '-P', 'pager=off', '-d', database, ...args], {
    input,
    encoding: 'utf8',
    env: { ...process.env, PGTZ: 'Asia/Ho_Chi_Minh', PGOPTIONS: '-c lc_messages=C' },
    maxBuffer: 1 << 26,
  });
  if (error) throw error;
  return stdout.replace(/[ \t]+$/gm, '').trimEnd();
}

const isPlan = (text: string) => /QUERY PLAN/.test(text);
const hasError = (text: string) => /^(ERROR|FATAL|psql): /m.test(text);

function check(lesson: string, write: boolean): string[] {
  const file = path.join(CONTENT, `${lesson}.md`);
  const markdown = readFileSync(file, 'utf8');
  if (!/^```sql\n/m.test(markdown)) return [];

  const problems: string[] = [];
  const database = `bai_${lesson.replaceAll('-', '_')}`;
  psql('postgres', ['-c', `DROP DATABASE IF EXISTS ${database}`]);
  const created = psql('postgres', ['-c', `CREATE DATABASE ${database}`]);
  if (hasError(created)) throw new Error(created);

  try {
    psql(database, ['-q', '-f', path.join(DATA, 'cua-hang.sql')]);
    if (markdown.includes('<!-- du-lieu-lon -->')) psql(database, ['-q', '-f', path.join(DATA, 'du-lieu-lon.sql')]);

    const updated = markdown.replace(/^```sql\n([\s\S]*?)^```$(\n\s*^```text\n([\s\S]*?)^```$)?/gm, (whole, sql: string, output?: string, expected = '') => {
      const actual = psql(database, [], sql);
      const name = sql.trim().split('\n')[0];
      if (output === undefined) {
        if (hasError(actual)) problems.push(`"${name}" báo lỗi:\n${actual}`);
        return whole;
      }
      if (!write && !isPlan(expected) && expected.trimEnd() !== actual) problems.push(`"${name}" ra kết quả khác:\n${actual}`);
      if (isPlan(expected) && hasError(actual)) problems.push(`"${name}" báo lỗi:\n${actual}`);
      return `\`\`\`sql\n${sql}\`\`\`\n\n\`\`\`text\n${actual}\n\`\`\``;
    });
    if (write && updated !== markdown) writeFileSync(file, updated);
  } finally {
    psql('postgres', ['-c', `DROP DATABASE IF EXISTS ${database}`]);
  }
  return problems;
}

const args = process.argv.slice(2);
const write = args.includes('--write');
const requested = args.filter((arg) => !arg.startsWith('--'));
const lessons = requested.length > 0 ? requested : readdirSync(CONTENT).filter((file) => file.endsWith('.md')).map((file) => path.basename(file, '.md'));
let total = 0;
for (const lesson of lessons) {
  for (const problem of check(lesson, write)) {
    total += 1;
    console.error(`✗ ${lesson}: ${problem}\n`);
  }
}
console.log(`${lessons.length} bài, ${total} lỗi`);
process.exitCode = total > 0 ? 1 : 0;
