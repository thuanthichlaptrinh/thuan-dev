# Thuan Dev

Trang học lập trình bằng tiếng Việt. Hiện có chủ đề Design Pattern: 23 pattern của GoF, phần nền tảng, tổng hợp và câu hỏi ôn tập.

**Công nghệ:** Next.js, TypeScript, Tailwind CSS. Bài viết là file Markdown, mọi trang được dựng tĩnh khi build.

## Chạy dự án

Cần Node.js 22 trở lên và pnpm.

```bash
pnpm install
pnpm dev         # http://localhost:3000
pnpm typecheck
pnpm build
```

## Cấu trúc

```
content/design-pattern/    # bài viết
src/app/                   # các trang
src/components/tiles/      # hoa văn gạch bông của từng pattern
src/components/diagram/    # sơ đồ class, dữ liệu ở src/lib/diagrams.ts
src/lib/topics.ts          # danh sách chủ đề trên header, menu và trang chủ
src/lib/search.ts          # tìm kiếm, gõ không dấu vẫn ra
```

## Sửa bài viết

Sửa trực tiếp file trong `content/design-pattern/`. Phần đầu file:

```yaml
title: Strategy
description: Một câu mô tả, hiện dưới tiêu đề và trong danh mục.
hint: thay đổi thuật toán
group: behavioral   # creational, structural, behavioral, guide
order: 1            # thứ tự học
stage: 1            # giai đoạn trong lộ trình, 0 đến 4
```

- Dòng đầu khối code dạng `// TenFile.java` sẽ thành tên file trên thanh tiêu đề.
- Khối `text` đứng ngay sau khối code sẽ hiện thành phần "Kết quả".

`scripts/import-design-pattern.ts` dùng để chuyển bài từ repo `design-pattern` sang. Chạy lại script sẽ **ghi đè** các bài đã sửa ở đây.
