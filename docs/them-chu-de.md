# Thêm chủ đề

## Danh sách chủ đề

`src/lib/topics.ts` là nguồn chung cho header, menu điện thoại và trang chủ. Chủ đề có `href` nằm ở phần đã mở, chưa có thì nằm ở phần "Sắp mở".

Thêm một chủ đề sắp mở chỉ cần một dòng:

```ts
{ title: 'AI Agent' },
```

Khi đã có bài, thêm đường dẫn và mô tả:

```ts
{ title: 'System Design', summary: 'Một câu mô tả ngắn', href: '/system-design' },
```

Chỉ thêm `href` khi trang đã chạy được, nếu không header sẽ dẫn tới trang 404.

## Phần còn viết riêng cho Design Pattern

Các chỗ sau phải tách ra khi có chủ đề thứ hai:

| File | Đang gắn với Design Pattern ở đâu |
|---|---|
| `src/lib/content.ts` | Chỉ đọc `content/design-pattern` |
| `src/lib/site.ts` | `STAGES` là các giai đoạn học pattern, `lessonHref` luôn trỏ tới `/design-pattern/` |
| `src/lib/types.ts`, `src/lib/groups.ts` | Nhóm bài là ba nhóm của GoF |
| `src/app/design-pattern/` | Trang danh mục và trang bài |
| `src/components/layout/LessonNav.tsx`, `MobileNav.tsx` | Luôn hiện danh sách bài của Design Pattern |
| `src/app/search-index.json/route.ts`, `src/components/search/SearchDialog.tsx` | Chỉ tìm trong Design Pattern |
| `src/app/sitemap.ts` | Chỉ liệt kê bài của Design Pattern |
| `src/app/page.tsx` | Phần đầu trang chủ là ô tìm pattern |

## Thứ tự nên làm

1. Đặt bài vào `content/<chủ-đề>/`.
2. Cho các hàm trong `content.ts` nhận thêm tên chủ đề.
3. Chuyển `STAGES`, nhóm bài và đường dẫn thành cấu hình riêng của từng chủ đề.
4. Đổi route thành `src/app/[topic]/[slug]/page.tsx`. Đường dẫn `/design-pattern/...` giữ nguyên nên link cũ không hỏng.
5. Cho danh sách bài, tìm kiếm và sitemap chạy theo chủ đề.
6. Thêm `href` vào `topics.ts`.

Nên làm khi đã có bài thật của chủ đề thứ hai. Bài Machine Learning không chia theo nhóm như pattern, nên cần nhìn nội dung thật rồi mới chọn cấu trúc chung.

## Nguồn bài có sẵn

Các repo nằm cạnh `thuan-dev`:

| Chủ đề | Nguồn |
|---|---|
| System Design | `system-design/docs`, mới xong giai đoạn 0 |
| Machine Learning | `ai-engineer-learning/docs/machine-learning` |
| Framework (Axum) và Rust | `axum-learning/docs` |
