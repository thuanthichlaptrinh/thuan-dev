import Link from 'next/link';
import { DiagramMotion } from '@/components/diagram/DiagramMotion';
import { MovingDot } from '@/components/diagram/MovingDot';

const TIP = 'M-7 -4L0 0L-7 4';
const CYCLE = 5200;
const STEP = 900;

interface WireProps {
  /** Chữ trên mũi tên đi và mũi tên về. */
  go: string;
  back: string;
  /** Lượt đi và lượt về là bước thứ mấy trong một vòng. */
  steps: [go: number, back: number];
}

/** Hai mũi tên đi và về giữa hai phần. Nằm ngang trên màn hình rộng, dựng đứng trên điện thoại. */
function Wire({ go, back, steps }: WireProps) {
  const dots = (first: [number, number][], second: [number, number][]) => (
    <>
      <MovingDot points={first} start={steps[0] * STEP} travel={STEP} cycle={CYCLE} />
      <MovingDot points={second} start={steps[1] * STEP} travel={STEP} cycle={CYCLE} />
    </>
  );
  return (
    <div aria-hidden className="shrink-0 text-center text-xs leading-tight text-muted">
      <div className="hidden w-22 md:block">
        <p className="mb-1.5">{go}</p>
        <div className="relative h-7">
          <svg width="88" height="28" className="map-wire">
            <path d="M6 7H82M6 21H82" />
            <path d={TIP} transform="translate(82 7)" />
            <path d={TIP} transform="translate(6 21) rotate(180)" />
          </svg>
          {dots([[6, 7], [80, 7]], [[82, 21], [8, 21]])}
        </div>
        <p className="mt-1.5">{back}</p>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 md:hidden">
        <p className="text-right">{go}</p>
        <div className="relative w-9">
          <svg width="36" height="52" className="map-wire">
            <path d="M10 5V47M26 5V47" />
            <path d={TIP} transform="translate(10 47) rotate(90)" />
            <path d={TIP} transform="translate(26 5) rotate(-90)" />
          </svg>
          {dots([[10, 5], [10, 45]], [[26, 47], [26, 7]])}
        </div>
        <p className="text-left">{back}</p>
      </div>
    </div>
  );
}

const FRAME = 'relative rounded-xl border border-line transition-colors has-[>a:hover]:border-brand';
/** Lớp phủ để bấm chỗ nào trong khung cũng mở chủ đề. */
const COVER = 'after:absolute after:inset-0 after:rounded-xl';

interface LabelProps {
  icon: string;
  title: string;
  /** Phần này lo việc gì, nói bằng lời thường. */
  job: string;
}

/** Phần ở hai đầu: biểu tượng trên, chữ dưới, canh giữa. */
function EndLabel({ icon, title, job }: LabelProps) {
  return (
    <>
      <img src={`/topics/${icon}.svg`} alt="" width={36} height={36} className="mx-auto size-9" />
      <span className="mt-2 block font-display font-bold leading-tight whitespace-nowrap group-hover:text-accent">{title}</span>
      <span className="mt-1 block text-[13px] leading-snug text-balance text-muted">{job}</span>
    </>
  );
}

function InlineLabel({ icon, title, job }: LabelProps) {
  return (
    <>
      <span className="flex items-center gap-2.5">
        <img src={`/topics/${icon}.svg`} alt="" width={28} height={28} className="size-7 shrink-0" />
        <span className="font-display font-bold leading-tight whitespace-nowrap group-hover:text-accent">{title}</span>
      </span>
      <span className="mt-1.5 block text-[13px] leading-snug text-muted">{job}</span>
    </>
  );
}

/** Sơ đồ một ứng dụng web ở đầu trang chủ, cho thấy mỗi chủ đề dạy về phần nào. */
export function AppMap() {
  return (
    <figure className="rounded-2xl [--g-deep:var(--brand)] border border-line bg-surface">
      <div className="p-3">
        <div className="relative rounded-xl border-2 border-dashed border-muted/45 p-4 transition-colors has-[>a:hover]:border-brand">
          <Link href="/system-design" className="group flex items-center gap-3">
            <img src="/topics/system-design.svg" alt="" width={36} height={36} className="size-9 shrink-0" />
            <span>
              <span className="block font-display text-lg font-bold leading-tight group-hover:text-accent">System Design</span>
              <span className="block text-sm leading-snug text-muted">Ghép mọi thứ thành hệ thống chịu được nhiều người dùng</span>
            </span>
          </Link>

          <div className="mt-4 flex flex-col gap-2 md:flex-row md:items-center md:gap-1.5">
            <div className="rounded-xl border border-line px-2 py-4 text-center md:min-w-28 md:flex-1">
              <EndLabel icon="frontend" title="Trình duyệt" job="Nơi người dùng bấm" />
            </div>
            <Wire go="gửi yêu cầu" back="trả kết quả" steps={[0, 3]} />
            <div className={`${FRAME} bg-bg p-4 md:min-w-52 md:flex-[2]`}>
              <Link href="/backend" className={`group block ${COVER}`}>
                <InlineLabel icon="backend" title="Backend" job="Nhận yêu cầu, xử lý rồi trả lời" />
              </Link>
              <div className={`${FRAME} z-10 mt-3.5 bg-surface p-3`}>
                <Link href="/design-pattern" className={`group block ${COVER}`}>
                  <InlineLabel icon="design-pattern" title="Design Pattern" job="Viết code cho dễ sửa" />
                </Link>
              </div>
            </div>
            <Wire go="hỏi dữ liệu" back="trả dữ liệu" steps={[1, 2]} />
            <div className={`${FRAME} bg-bg px-2 py-4 text-center md:min-w-32 md:flex-1`}>
              <Link href="/co-so-du-lieu" className={`group block ${COVER}`}>
                <EndLabel icon="co-so-du-lieu" title="Cơ sở dữ liệu" job="Lưu dữ liệu, tìm lại nhanh" />
              </Link>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="flex items-center justify-between gap-4 border-t border-line px-5 py-2.5 text-sm text-muted">
        Một ứng dụng web chạy thế nào. Bấm vào phần bạn muốn học.
        <DiagramMotion />
      </figcaption>
    </figure>
  );
}
