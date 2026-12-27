# Thêm chủ đề

Mỗi chủ đề là một thư mục trong `content/`, tên thư mục cũng là đường dẫn. Trang danh mục, trang bài, sidebar, tìm kiếm, sitemap, SEO và ảnh chia sẻ đều dùng chung.

## Chủ đề sắp mở

Thêm một dòng vào `src/lib/topics.ts`:

```ts
{ title: 'AI Agent', icon: 'ai-agent' },
```

`icon` là tên file trong `public/topics/`, ở đây là `ai-agent.svg`. Dùng biểu tượng có màu, nhìn rõ trên cả nền sáng lẫn nền tối. Nguồn các biểu tượng ghi ở [Giao diện](giao-dien.md#menu-chủ-đề).

Chủ đề không có `href` nằm ở phần "Sắp mở" của menu.

## Mở một chủ đề

1. **Viết bài** vào `content/<chủ-đề>/`. Phần đầu file như ở [Viết bài](viet-bai.md). Cần có ba trang: `lo-trinh`, `on-tap`, và một trang chứa bảng "vấn đề → bài".
2. **Khai báo tên** trong `TopicId` ở `src/lib/types.ts`. Có nhóm bài mới thì thêm vào `Group` ở cùng file.
3. **Cấu hình** trong `src/lib/topic-config.ts`: tên, mô tả, các giai đoạn (giai đoạn chưa có bài tự ẩn), các nhóm, bài cuối trong chuỗi, bảng vấn đề.
4. **Nhóm bài mới** cần tên trong `src/lib/groups.ts`, màu trong `src/app/globals.css` (theo `data-group`) và trong `COLORS` ở `src/lib/og.tsx`.
5. **Mô hình khối** cho từng bài: tạo file như `src/components/home/city/system-models.ts`, rồi thêm vào `MODELS` trong `models.ts`. Bài chưa có mô hình dùng mẫu chung.
6. **Ảnh chia sẻ:** thêm tối đa chín bài tiêu biểu vào `FEATURED` ở `src/lib/og.tsx`.
7. **Header:** thêm danh sách bài vào `MobileNav` trong `src/components/layout/SiteHeader.tsx`.
8. **Mở chủ đề:** thêm `href`, `summary` và `art` trong `src/lib/topics.ts`. `summary` nên dưới 30 ký tự để nằm gọn một dòng. `art` là ba bài lấy mô hình khối làm hình cho thẻ chủ đề, nền thẻ theo màu nhóm của bài đầu tiên.

`pnpm typecheck` báo lỗi nếu quên các bước 3, 5, 6 và 7.

Trang chủ tự thêm lộ trình rút gọn và đưa bảng vấn đề của chủ đề mới vào ô tìm. Khu đất trong mô hình khối (AI Engineer, Web và App) thì phải nối link bằng tay, làm như `SystemIsland` trong `src/components/home/city/Scenery.tsx`.

## Nguồn bài có sẵn

Các repo nằm cạnh `thuan-dev`:

| Chủ đề | Nguồn |
|---|---|
| Machine Learning | `ai-engineer-learning/docs/machine-learning` |
| Framework (Axum) và Rust | `axum-learning/docs` |
