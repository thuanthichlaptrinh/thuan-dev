# Triển khai

Dự án chạy trên Vercel tại https://thuan-dev-note.vercel.app. Mỗi lần push lên `main` là web tự cập nhật.

## Tạo lại từ đầu

1. Đưa code lên GitHub.
2. Trên [vercel.com](https://vercel.com), chọn **Add New → Project** rồi chọn repo `thuan-dev`.
3. Giữ nguyên cấu hình Vercel tự nhận ra cho Next.js. Dự án không cần biến môi trường nào.
4. Bấm **Deploy**.

Sau đó mỗi lần push lên `main`, web tự cập nhật. Mỗi nhánh khác có một link xem thử riêng.

## Kiểm tra sau khi deploy

- Mở trang chủ, một bài học, và thử tìm kiếm bằng ⌘K.
- Mở `/sitemap.xml`. Các đường dẫn phải mang tên miền thật. Nếu thấy `localhost`, vào **Settings → Environment Variables** của dự án trên Vercel và bật tùy chọn tự động cung cấp biến hệ thống, rồi deploy lại. Code lấy tên miền từ biến `VERCEL_PROJECT_PRODUCTION_URL`.

## Google Search Console

1. Vào [search.google.com/search-console](https://search.google.com/search-console), thêm trang theo kiểu **URL prefix**.
2. Chọn cách xác minh **HTML tag**, chép mã trong `content="..."` vào `verification.google` ở `metadata` trong `src/app/layout.tsx`, push rồi bấm **Verify**.
3. Mở mục **Sitemaps** và gửi `sitemap.xml`.

Đổi tên miền thì phải thêm lại trang trong Search Console. Địa chỉ cũ cần chuyển hướng sang địa chỉ mới, nếu không sẽ mất kết quả đã có trên Google.

## Build lỗi

Chạy lại đúng các lệnh này trên máy để tìm lỗi:

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
```

Khi build, Next.js tải font từ Google Fonts nên máy phải có mạng.

## Chi phí

Gói Hobby miễn phí và chỉ dành cho mục đích cá nhân, phi thương mại. Bán khóa học hoặc đặt quảng cáo thì cần gói trả phí. Xem điều khoản hiện hành trên trang của Vercel trước khi quyết định.
