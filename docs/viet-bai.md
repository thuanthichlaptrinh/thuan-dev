# Viết bài

Sửa trực tiếp file trong `content/design-pattern/`, chạy `pnpm dev` và tải lại trang để xem.

## Phần đầu file

```yaml
---
title: "Strategy"
description: "Tách mỗi thuật toán thành một object riêng để thay đổi qua lại mà không sửa nơi sử dụng."
hint: "thay đổi thuật toán"
group: "behavioral"
order: 1
stage: 1
---
```

| Trường | Ý nghĩa |
|---|---|
| `title` | Tên bài. Không viết lại bằng `#` trong nội dung |
| `seoTitle` | Không bắt buộc. Tiêu đề hiện trên Google và tab trình duyệt. Bỏ trống thì bài pattern tự thành "<tên> pattern là gì? Ví dụ Java, TypeScript..." theo các ngôn ngữ bài có |
| `description` | Một câu, hiện dưới tên bài, trong danh mục và trên Google |
| `hint` | Vài chữ, hiện trong lộ trình ở trang chủ |
| `group` | `creational`, `structural`, `behavioral`, hoặc `guide` cho trang hướng dẫn. Quyết định màu của bài |
| `order` | Thứ tự học, quyết định bài trước và bài sau |
| `stage` | Giai đoạn trong lộ trình, từ 0 đến 4 |

## Khung một bài pattern

```
## Vấn đề
## Ý tưởng
## Các vai
## Ví dụ
## Khi nào dùng
## Khi nào không nên dùng
## Trong thực tế
## Bài tập
```

Thêm mục riêng cho bài thì được, nhưng phải giữ mục `## Ví dụ`: sơ đồ nằm ngay trước mục này, thiếu nó thì sơ đồ không hiện.

## Khối code

Dòng đầu dạng `// TenFile.java` trở thành tên file trên thanh tiêu đề. Khối `text` đứng ngay sau khối code trở thành phần "Kết quả":

````markdown
```java
// StrategyDemo.java
class StrategyDemo { }
```

```text
Thường: 221000
```
````

## Nhiều ngôn ngữ

Bài hỗ trợ Java, TypeScript, Python và PHP. Người đọc chọn một ngôn ngữ, mọi bài đổi theo.

**Code:** đặt các khối liền nhau, giữa chúng chỉ có dòng trống, theo thứ tự Java, TypeScript, Python, PHP. Chúng tự gộp thành một khối có ô chọn ngôn ngữ.

````markdown
```java
// StrategyDemo.java
```

```text
Kết quả của Java
```

```typescript
// strategy-demo.ts
```

```text
Kết quả của TypeScript
```
````

- Khối PHP luôn bắt đầu bằng `<?php`, dòng ghi tên file nằm ngay sau đó.
- Thiếu một ngôn ngữ thì người chọn ngôn ngữ đó thấy bản Java.

**Phần chữ chỉ dành cho một ngôn ngữ:** đặt giữa hai dòng đánh dấu, có dòng trống ở hai bên. Ghi được nhiều ngôn ngữ cùng lúc. Không đặt tiêu đề bên trong.

```markdown
:::java php

Đoạn này chỉ hiện với người chọn Java hoặc PHP.

:::
```

**Phần chữ dùng chung** phải đúng với cả bốn ngôn ngữ. Tên method viết như `placeOrder` tự hiện thành `place_order` với người chọn Python, nếu code Python của bài có tên đó.

**Chạy thử mọi ví dụ** và so với kết quả ghi trong bài:

```bash
pnpm check:examples                 # tất cả
pnpm check:examples strategy proxy  # vài bài
```

Cần có sẵn Java 17, Node 22.18, Python 3.9 và PHP 8.2 trở lên.

## Cú pháp khác

- **Link sang bài khác:** `[Observer](/design-pattern/observer)`. Link tới một mục: `/design-pattern/observer#ví-dụ`.
- **Phần ẩn hiện:** viết đúng dạng dưới đây, có dòng trống sau `</summary>`. Các thẻ HTML khác bị bỏ qua.

  ```html
  <details>
  <summary>Câu hỏi</summary>

  Câu trả lời
  </details>
  ```

- **Checkbox:** `- [ ] việc cần làm`. Người học bấm được và trình duyệt sẽ nhớ.

## Những chỗ dễ làm hỏng

- **Bảng "Chọn pattern theo vấn đề"** trong `tong-hop.md` là dữ liệu cho ô tìm ở trang chủ. Giữ nguyên tên mục và dạng `| vấn đề | [Tên](/design-pattern/slug) |`.
- **Đổi tên file** là đổi đường dẫn của bài. Phải sửa mọi link trỏ tới nó, cùng khóa tương ứng trong `src/lib/diagrams.ts`, `src/components/tiles/motifs.tsx` và `src/components/home/city/models.ts`.
- **Đổi tên class hoặc method trong ví dụ** thì sửa ở mọi ngôn ngữ, và cả sơ đồ của bài trong `src/lib/diagrams.ts`.

## Thêm một pattern ngoài 23 pattern GoF

1. Tạo file trong `content/design-pattern/` theo khung ở trên.
2. Thêm sơ đồ, hoa văn và mô hình khối, xem [Giao diện](giao-dien.md). Bỏ qua bước này thì bài không có sơ đồ, dùng hoa văn mặc định và không hiện trong mô hình ở trang chủ.
3. Thêm một dòng vào bảng trong `tong-hop.md` để tìm được từ trang chủ, và một dòng vào `lo-trinh.md`.
4. Con số 24 đang được ghi thẳng trong code. Nếu `order` của bài mới lớn hơn 24, sửa điều kiện `lesson.order <= 24` ở `src/app/page.tsx` và `LAST_IN_SEQUENCE` ở `src/lib/content.ts`.

## Kiểm tra trước khi commit

```bash
pnpm typecheck
pnpm check:examples
pnpm build
```
