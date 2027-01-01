import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { AppMap } from './AppMap';
import { Byline } from './Author';

/** Đầu trang chủ: web này là gì, và hai lối vào cho người mới và người đang gặp lỗi. */
export function Hero() {
  return (
    <section className="mx-auto grid max-w-[1360px] items-center gap-x-12 gap-y-10 px-4 pb-16 pt-10 sm:px-6 lg:pb-20 lg:pt-16 xl:grid-cols-[minmax(0,1fr)_46rem]">
      <div>
        <h1 className="text-[clamp(2.4rem,5vw,3.75rem)] font-bold leading-[1.15] tracking-[-0.02em]">Tài liệu tiếng&nbsp;Việt cho&nbsp;dev</h1>
        <p className="mt-5 max-w-[46ch] text-lg text-muted">
          Học backend, cơ sở dữ liệu, design pattern và system design. Giải thích bằng lời dễ hiểu, kèm sơ đồ và ví dụ.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            href="/backend/backend-lam-gi"
            className="inline-flex min-h-12 items-center gap-2 rounded-md bg-brand-fill px-5 font-semibold text-white hover:bg-brand"
          >
            Bắt đầu từ số 0
            <ArrowRight aria-hidden className="size-4.5" />
          </Link>
          <a href="#tim-bai" className="inline-flex min-h-12 items-center rounded-md border border-line px-5 font-semibold hover:border-ink">
            Tìm bài theo lỗi
          </a>
        </div>
        <p className="mt-3 text-sm text-muted">Bài đầu tiên không cần biết lập trình.</p>
        <Byline />
      </div>
      <AppMap />
    </section>
  );
}
