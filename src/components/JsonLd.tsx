/** Dữ liệu có cấu trúc theo schema.org, để công cụ tìm kiếm hiểu nội dung trang. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // Tên trang có dấu "<" nên phải mã hóa, nếu không trình duyệt có thể hiểu nhầm là thẻ HTML
      dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c') }}
    />
  );
}
