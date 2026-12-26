# Thuan Dev

Tài liệu tiếng Việt cho dev: https://thuan-dev-note.vercel.app

Hiện có chủ đề Design Pattern: 23 pattern của GoF với ví dụ Java, TypeScript, Python và PHP, cùng phần nền tảng, tổng hợp và câu hỏi ôn tập.

**Công nghệ:** Next.js, TypeScript, Tailwind CSS. Bài viết là file Markdown, mọi trang được dựng tĩnh khi build.

## Chạy dự án

Cần Node.js 22 trở lên và pnpm.

```bash
pnpm install
pnpm dev         # http://localhost:3000
pnpm typecheck
pnpm check:examples   # chạy thử mọi ví dụ trong bài
pnpm build
```

## Tài liệu

- [Kiến trúc](docs/kien-truc.md): cách tổ chức code, một bài được dựng thế nào
- [Viết bài](docs/viet-bai.md): sửa bài, thêm bài mới
- [Giao diện](docs/giao-dien.md): màu, font, gạch bông, sơ đồ
- [Thêm chủ đề](docs/them-chu-de.md): mở System Design, Machine Learning...
- [Triển khai](docs/trien-khai.md): đưa web lên Vercel
