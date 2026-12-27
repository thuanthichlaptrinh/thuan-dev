# Kiến trúc

Web tĩnh, không có backend và database. Bài viết là file Markdown; khi build, Next.js dựng sẵn HTML cho mọi trang.

**Công nghệ:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Shiki để tô màu code.

## Thư mục

```
content/<chủ-đề>/          bài viết, mỗi file một trang
src/
├── app/                   các trang và route
├── components/
│   ├── layout/            header, menu chủ đề, danh sách bài, chân trang
│   ├── home/              ô tìm theo vấn đề, mô hình khối, phần người viết
│   ├── lesson/            khối code, mục lục, checkbox
│   ├── search/            hộp tìm kiếm
│   ├── tiles/             hoa văn gạch bông
│   ├── simulation/        mô phỏng từng bước, mỗi file một bài
│   └── diagram/           sơ đồ class, sơ đồ kiến trúc, sơ đồ trình tự
├── lib/                   đọc bài, xử lý Markdown, tìm kiếm, dữ liệu dùng chung
└── styles/                CSS cho bài viết, sơ đồ và mô hình khối
scripts/                   kiểm tra nội dung và chạy thử ví dụ
```

## Các trang

| Đường dẫn | File | Nội dung |
|---|---|---|
| `/` | `src/app/page.tsx` | Tìm theo vấn đề, lộ trình, danh sách chủ đề |
| `/<chủ-đề>` | `src/app/[topic]/page.tsx` | Danh mục bài theo nhóm |
| `/<chủ-đề>/<slug>` | `src/app/[topic]/[slug]/page.tsx` | Một bài học |
| `/search-index.json` | `src/app/search-index.json/route.ts` | Dữ liệu tìm kiếm |
| `/sitemap.xml`, `/robots.txt` | `src/app/sitemap.ts`, `src/app/robots.ts` | Danh sách trang và quyền đọc cho Google |
| `.../opengraph-image` | `opengraph-image.tsx` cạnh mỗi trang | Ảnh hiện khi chia sẻ link |

## Một bài được dựng thế nào

1. `src/lib/content.ts` đọc file trong `content/<chủ-đề>/`. Tên file là phần cuối của đường dẫn. Cấu hình của từng chủ đề nằm ở `src/lib/topic-config.ts`.
2. Với Design Pattern, trang bài cắt nội dung tại mục `## Ví dụ` để chèn sơ đồ class vào trước mục đó. Chủ đề khác viết sơ đồ ngay trong Markdown.
3. `src/lib/markdown.tsx` đổi Markdown thành React: tô màu code, gắn `id` cho tiêu đề, gộp phần kết quả vào khối code.
4. Danh sách tiêu đề trả về cùng nội dung được dùng làm mục lục.

Khi chạy `pnpm dev`, bài được đọc lại mỗi lần tải trang nên sửa xong là thấy ngay.

Danh sách bài bên trái nằm trong `src/app/[topic]/layout.tsx`, không nằm trong trang bài. Nhờ vậy nó giữ nguyên vị trí cuộn khi chuyển bài.

## Chọn ngôn ngữ của ví dụ

HTML của mỗi bài chứa sẵn cả bốn ngôn ngữ, nên một bài chỉ có một đường dẫn và Google đọc được hết. Phần tử có `data-show="java php"` chỉ hiện khi `<html data-code>` là một trong các ngôn ngữ đó. Ẩn hiện bằng CSS, và một đoạn script ngắn trong `layout.tsx` đặt `data-code` trước khi trang hiện ra nên không bị nháy.

Thêm ngôn ngữ mới:

1. Khai báo trong `src/lib/languages.ts` và thêm logo `public/languages/<tên>.svg`. Ô chọn, sơ đồ và phần ẩn hiện tự nhận.
2. Thêm lệnh chạy vào `COMMANDS` trong `scripts/check-examples.ts`.
3. Viết code cho từng bài. Bài chưa có thì hiện bản Java, nên có thể làm dần.

Logo hiện có lấy từ [Devicon](https://devicon.dev), giấy phép MIT.

Mỗi ngôn ngữ làm HTML của bài nặng thêm. Khi có khoảng 8 ngôn ngữ trở lên, nên đo lại và cân nhắc chỉ tải code của ngôn ngữ đang chọn.

## Tìm kiếm

Có hai chỗ tìm, dùng hai nguồn dữ liệu khác nhau:

- **Hộp tìm kiếm (⌘K, Ctrl+K hoặc `/`)** tìm trong toàn bộ bài. `/search-index.json` được tạo khi build và chỉ tải khi mở hộp lần đầu. Kết quả trỏ tới đúng mục trong bài.
- **Ô tìm ở trang chủ** tìm trong bảng "vấn đề → bài" của mọi chủ đề, cùng với tên và mô tả của mỗi bài.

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
| `code` | Ngôn ngữ của ví dụ. Chưa có thì là Java |
| `motion` | `off` nếu đã dừng chuyển động của sơ đồ |

Trạng thái đánh dấu được nhận diện bằng chính câu chữ của mục đó. Sửa câu chữ trong lộ trình thì dấu cũ của mục đó mất.
