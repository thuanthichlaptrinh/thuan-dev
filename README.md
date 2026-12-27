# Thuan Dev

Tài liệu tiếng Việt cho dev: https://thuan-dev-note.vercel.app

Hiện có chủ đề Design Pattern: 23 pattern của GoF với ví dụ Java, TypeScript, Python và PHP, chủ đề System Design với sơ đồ, bài thiết kế thực tế, chủ đề Backend từ nền tảng, không phụ thuộc framework, và chủ đề Cơ sở dữ liệu với PostgreSQL.

**Công nghệ:** Next.js, TypeScript, Tailwind CSS. Bài viết là file Markdown, mọi trang được dựng tĩnh khi build.

## Chạy dự án

Cần Node.js 22 trở lên và pnpm.

```bash
pnpm install
pnpm dev         # http://localhost:3000
pnpm typecheck
pnpm check:content    # sơ đồ, link nội bộ, đủ ngôn ngữ
pnpm check:examples   # chạy thử mọi ví dụ trong bài
pnpm check:sql        # chạy thử SQL trong bài, cần PostgreSQL
pnpm build
```

## Tài liệu

- [Kiến trúc](docs/kien-truc.md): cách tổ chức code, một bài được dựng thế nào
- [Viết bài](docs/viet-bai.md): sửa bài, thêm bài mới
- [Giao diện](docs/giao-dien.md): màu, font, gạch bông, sơ đồ
- [Thêm chủ đề](docs/them-chu-de.md): mở Machine Learning, Web...
- [Triển khai](docs/trien-khai.md): đưa web lên Vercel
