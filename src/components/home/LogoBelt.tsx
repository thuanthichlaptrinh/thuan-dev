import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { Tech } from '@/lib/topics';

/** Bề ngang khung trang và của một thẻ kể cả khe, để biết phải lặp mấy bộ cho kín. Khớp với belt.css. */
const FRAME = 1360;
const PITCH = 188;

/** Dải logo chạy ngang trong khung trang. Rê chuột vào thì dừng, thẻ nào cũng bấm được. */
export function LogoBelt({ techs }: { techs: Tech[] }) {
  const sets = 1 + Math.ceil(FRAME / (techs.length * PITCH));
  return (
    <div className="belt">
      <div className="belt-track" style={{ '--n': techs.length, '--k': sets } as CSSProperties}>
        {Array.from({ length: sets }, (_, set) => (
          // Bản lặp vẫn bấm được bằng chuột, nên dùng tabIndex chứ không dùng inert
          <ul key={set} className="belt-set" aria-hidden={set > 0 || undefined}>
            {techs.map(({ title, icon, href }) => (
              <li key={title}>
                <Link
                  href={href!}
                  prefetch={set > 0 ? false : undefined}
                  tabIndex={set > 0 ? -1 : undefined}
                  draggable={false}
                  className="flex h-full flex-col items-center gap-3 rounded-xl border border-line bg-bg px-3 py-5 text-center font-semibold transition-colors hover:border-brand hover:text-accent focus-visible:-outline-offset-2"
                >
                  <img src={`/tech/${icon}.svg`} alt="" width={44} height={44} draggable={false} className="size-11" />
                  {title}
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
