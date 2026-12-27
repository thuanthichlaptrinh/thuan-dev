import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[1360px] px-4 py-24 sm:px-6">
      <h1 className="text-4xl font-bold">Không tìm thấy trang này</h1>
      <p className="mt-3 text-lg text-muted">Đường dẫn có thể đã đổi hoặc gõ sai.</p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-11 items-center rounded-md bg-brand-fill px-5 font-semibold text-white hover:bg-brand"
      >
        Về trang chủ
      </Link>
    </div>
  );
}
