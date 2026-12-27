import Image from 'next/image';
import portrait from '@/assets/author.webp';
import { AUTHOR, SITE } from '@/lib/site';

/** Dòng ngắn ở đầu trang chủ, dẫn xuống phần giới thiệu. */
export function Byline() {
  return (
    <a href="#nguoi-viet" className="group mt-5 inline-flex min-h-11 items-center gap-3 text-[15px]">
      <Image src={portrait} alt="" width={40} height={40} className="size-10 rounded-full object-cover object-[50%_30%]" />
      <span className="text-muted">
        Viết bởi <span className="font-semibold text-ink group-hover:underline">{AUTHOR.name}</span>
      </span>
    </a>
  );
}

export function AuthorSection() {
  return (
    <section id="nguoi-viet" className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-[1360px] items-center gap-x-14 gap-y-8 px-4 py-16 sm:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] sm:px-6 lg:py-20">
        <Image
          src={portrait}
          alt={`Chân dung ${AUTHOR.name}`}
          placeholder="blur"
          sizes="(width < 40rem) 60vw, 272px"
          className="aspect-[4/5] w-3/5 rounded-lg object-cover sm:w-full"
        />
        <div>
          <h2 className="text-3xl font-bold tracking-[-0.01em]">{AUTHOR.name}</h2>
          <p className="mt-3 max-w-[52ch] text-lg text-muted">
            Mình là người viết {SITE.name}. Nếu thấy chỗ nào sai hoặc khó hiểu, bạn góp ý trên GitHub để mình sửa nhé.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={`${AUTHOR.repo}/issues`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center rounded-md bg-brand-fill px-5 font-semibold text-white hover:bg-brand"
            >
              Góp ý bài viết
            </a>
            <a
              href={AUTHOR.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center rounded-md border border-line px-5 font-semibold hover:border-ink"
            >
              Xem GitHub
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
