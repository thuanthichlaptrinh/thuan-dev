# Kiến trúc

Web tĩnh, không có backend và database. Bài viết là file Markdown; khi build, Next.js dựng sẵn HTML cho mọi trang.

**Công nghệ:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Shiki để tô màu code.

## Thư mục

```
content/design-pattern/    bài viết, mỗi file một trang
src/
├── app/                   các trang và route
├── components/
│   ├── layout/            header, menu chủ đề, danh sách bài, chân trang
│   ├── home/              ô tìm theo vấn đề, mô hình khối, phần người viết
│   ├── lesson/            khối code, mục lục, checkbox
│   ├── search/            hộp tìm kiếm
│   ├── tiles/             hoa văn gạch bông
│   └── diagram/           vẽ sơ đồ class
├── lib/                   đọc bài, xử lý Markdown, tìm kiếm, dữ liệu dùng chung
└── styles/                CSS cho bài viết, sơ đồ và mô hình khối
scripts/                   chuyển bài từ repo design-pattern, chỉ dùng một lần
```

## Các trang

| Đường dẫn | File | Nội dung |
|---|---|---|
| `/` | `src/app/page.tsx` | Tìm theo vấn đề, lộ trình, danh sách chủ đề |
| `/design-pattern` | `src/app/design-pattern/page.tsx` | 23 pattern theo ba nhóm |
| `/design-pattern/<slug>` | `src/app/design-pattern/[slug]/page.tsx` | Một bài học |
| `/search-index.json` | `src/app/search-index.json/route.ts` | Dữ liệu tìm kiếm |
| `/sitemap.xml`, `/robots.txt` | `src/app/sitemap.ts`, `src/app/robots.ts` | Danh sách trang và quyền đọc cho Google |
| `.../opengraph-image` | `opengraph-image.tsx` cạnh mỗi trang | Ảnh hiện khi chia sẻ link |

## Một bài được dựng thế nào

1. `src/lib/content.ts` đọc file trong `content/design-pattern/`. Tên file là phần cuối của đường dẫn.
2. Trang bài học cắt nội dung tại mục `## Ví dụ` để chèn sơ đồ vào trước mục đó.
3. `src/lib/markdown.tsx` đổi Markdown thành React: tô màu code, gắn `id` cho tiêu đề, gộp phần kết quả vào khối code.
4. Danh sách tiêu đề trả về cùng nội dung được dùng làm mục lục.

Khi chạy `pnpm dev`, bài được đọc lại mỗi lần tải trang nên sửa xong là thấy ngay.

## Tìm kiếm

Có hai chỗ tìm, dùng hai nguồn dữ liệu khác nhau:

- **Hộp tìm kiếm (⌘K, Ctrl+K hoặc `/`)** tìm trong toàn bộ bài. `/search-index.json` được tạo khi build và chỉ tải khi mở hộp lần đầu. Kết quả trỏ tới đúng mục trong bài.
- **Ô tìm ở trang chủ** tìm trong bảng "Chọn pattern theo vấn đề" của bài Tổng hợp, cùng với tên và mô tả của mỗi pattern.

Cả hai dùng `fold()` trong `src/lib/fold.ts` để bỏ dấu, nên gõ "khoi tao" vẫn ra "khởi tạo". Trong hộp tìm kiếm, từ dưới 4 ký tự chỉ khớp từ đầu chữ, để "ri" không ra "Bridge".

## SEO

- `src/lib/seo.ts` tạo tiêu đề, mô tả, canonical và dữ liệu có cấu trúc (schema.org) cho mọi trang. Trang mới nên dùng `pageMetadata()`.
- `src/lib/og.tsx` vẽ ảnh chia sẻ 1200 × 630 khi build. Mỗi bài dùng mô hình khối của chính nó, font lấy từ `src/assets/fonts`.
- Tên miền lấy từ biến `VERCEL_PROJECT_PRODUCTION_URL` của Vercel, nên đổi tên miền không phải sửa code.

## Dữ liệu lưu trên trình duyệt

| Khóa `localStorage` | Lưu gì |
|---|---|
| `theme` | `light` hoặc `dark`. Chưa có thì theo cài đặt của máy |
| `tasks` | Các mục đã đánh dấu trong lộ trình |

Trạng thái đánh dấu được nhận diện bằng chính câu chữ của mục đó. Sửa câu chữ trong lộ trình thì dấu cũ của mục đó mất.
