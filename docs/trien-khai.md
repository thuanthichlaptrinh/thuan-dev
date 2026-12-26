# Triển khai

Dự án dự kiến chạy trên Vercel, **chưa deploy lần nào**. Các bước dưới đây cần kiểm tra lại ở lần đầu.

## Lần đầu

1. Đưa code lên GitHub.
2. Trên [vercel.com](https://vercel.com), chọn **Add New → Project** rồi chọn repo `thuan-dev`.
3. Giữ nguyên cấu hình Vercel tự nhận ra cho Next.js. Dự án không cần biến môi trường nào.
4. Bấm **Deploy**.

Sau đó mỗi lần push lên `main`, web tự cập nhật. Mỗi nhánh khác có một link xem thử riêng.

## Kiểm tra sau khi deploy

- Mở trang chủ, một bài học, và thử tìm kiếm bằng ⌘K.
- Mở `/sitemap.xml`. Các đường dẫn phải mang tên miền thật. Nếu thấy `localhost`, vào **Settings → Environment Variables** của dự án trên Vercel và bật tùy chọn tự động cung cấp biến hệ thống, rồi deploy lại. Code lấy tên miền từ biến `VERCEL_PROJECT_PRODUCTION_URL`.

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
