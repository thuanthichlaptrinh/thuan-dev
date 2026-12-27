# Viết bài

Sửa trực tiếp file trong `content/<chủ-đề>/`, chạy `pnpm dev` và tải lại trang để xem.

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
| `group` | Nhóm của bài, quyết định màu. Design Pattern: `creational`, `structural`, `behavioral`. System Design: `foundation`, `data`, `scaling`, `reliability`, `case`. Backend: `foundation`, `data`, `application`, `operations`. Cơ sở dữ liệu: `query`, `modeling`, `performance`, `concurrency`, `administration`, `nosql`. Trang hướng dẫn: `guide` |
| `order` | Thứ tự học, quyết định bài trước và bài sau |
| `stage` | Giai đoạn trong lộ trình, theo `stages` ở `src/lib/topic-config.ts` |

Quy ước riêng của System Design: [Biên soạn System Design](system-design-bien-soan.md).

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

**Bài Backend: lý thuyết trước, thực tế sau.** Thứ tự các phần:

1. `## Khái niệm`: câu đầu là định nghĩa, "**X** là ...". Sau đó là các khái niệm liên quan. Không kể chuyện, không có code.
2. Gồm những phần nào, hoạt động ra sao. Dùng ví dụ chung như người dùng, bài viết, sản phẩm.
3. `## Ví dụ` hoặc `## Vấn đề thực tế`: lúc này mới dùng hệ thống đặt vé và code.
4. Phần nâng cao và `## Tự kiểm tra` ở cuối.

Giai đoạn 1 không có code. Giải thích mỗi thuật ngữ ngay lần đầu xuất hiện.

**Ví dụ dài chỉ hiện đoạn chính.** Đặt hai dòng đánh dấu quanh đoạn người đọc cần xem. Trang hiện sẵn đoạn đó, phần còn lại nằm sau nút "Xem cả file". Các dòng đánh dấu không hiện trên trang và không nằm trong code được sao chép.

```java
// [chính]
void book(List<String> seats) { ... }
// [/chính]
```

- Python dùng `# [chính]` và `# [/chính]`.
- Đánh dấu được nhiều đoạn trong một file, tổng cộng tối đa 30 dòng. Đã đánh dấu một ngôn ngữ thì phải đánh dấu đủ bốn.
- Nên dùng khi ví dụ dài hơn khoảng 40 dòng.

**Backend không gắn với framework.** Bài viết phải đúng với mọi framework, ví dụ có đủ bốn ngôn ngữ và chỉ dùng thư viện có sẵn. Bài riêng của một framework để ở thư mục của framework đó, như `content/spring-boot/`. Ngoại lệ là các trang lộ trình, như `lo-trinh-php`.

**Bài Spring Boot chỉ dùng Java.** Code Spring cần cả một dự án mới chạy được, nên `check:examples` bỏ qua khối không ghi kết quả ngay sau. Trước khi đăng, hãy chép code đó vào một dự án Spring Boot và chạy thử bằng tay.

**Bài Cơ sở dữ liệu** cũng theo thứ tự lý thuyết trước, và mọi câu SQL phải chạy thật trên PostgreSQL:

- Mọi bài dùng chung cửa hàng mẫu ở `public/co-so-du-lieu/cua-hang.sql`. Đổi dữ liệu ở đây là đổi kết quả của nhiều bài.
- Đừng gõ tay kết quả. Để khối `text` trống ngay sau khối `sql`, rồi chạy `pnpm check:sql --write <tên-bài>` để điền kết quả thật.
- Mỗi khối chạy riêng, theo thứ tự trong bài. Bảng tạo ở khối trước còn cho khối sau, `BEGIN` và `SET` thì không.
- ` ```sql skip ` dành cho lệnh không chạy được một mình, như ví dụ hai cửa sổ. Những khối này phải thử bằng tay.
- Dòng `<!-- du-lieu-lon -->` ở đầu bài nạp thêm bảng 2 triệu dòng để đo tốc độ.

```bash
PGHOST=localhost PGUSER=postgres pnpm check:sql               # tất cả
PGHOST=localhost PGUSER=postgres pnpm check:sql join gom-nhom # vài bài
```

## Sơ đồ viết trong bài

Hai loại khối dưới đây được vẽ thành sơ đồ. Dòng `caption` là bắt buộc: một câu nói người đọc cần để ý điều gì.

**`flow`: các thành phần nối với nhau**

````markdown
```flow
client: Trình duyệt (client) @ 0,0.5
app: Ứng dụng (service) @ 1,0.5
cache*: Redis (cache) @ 2,0 | bản sao trong RAM
db: PostgreSQL (database) @ 2,1
client -> app: xem sự kiện
app -> cache: 1. hỏi trước
app -> db: 2. nếu thiếu
caption: Phần lớn lượt đọc dừng ở cache.
```
````

- Ô: `mã: Tên (loại) @ cột,hàng | ghi chú`. Ghi chú không bắt buộc. Thêm `*` sau mã để tô màu thành phần chính của bài.
- Loại: `client`, `balancer`, `service`, `worker`, `database`, `cache`, `queue`, `storage`, `cdn`, `external`.
- Vị trí bắt đầu từ `0,0`, dùng được số lẻ như `0.5`. Tối đa 5 cột; từ 4 cột trở lên khe giữa các ô rất hẹp, nhãn trên mũi tên phải ngắn hoặc bỏ.
- Mũi tên: `->` gọi và chờ trả lời, `-->` gửi rồi đi tiếp, `<->` hai chiều. Muốn chọn cạnh nối: `app.bottom -> db.top: nhãn` (`top`, `right`, `bottom`, `left`).

**`sequence`: ai gọi ai, theo thời gian**

````markdown
```sequence
app: Ứng dụng
db: Database
app -> db: đọc ghế 10
db --> app: còn trống
app -> app: kiểm tra
note app,db: Ghi chú trải từ bên này sang bên kia
warn db: Ghi chú màu đỏ, dùng cho chỗ xảy ra lỗi
caption: Thứ tự các bước khi đặt một ghế.
```
````

- Khai báo 2 đến 5 bên trước, rồi tới các bước theo thứ tự từ trên xuống.
- `->` là lời gọi, `-->` là trả lời.

**`simulation`: mô phỏng đi theo từng bước**

Khối chỉ chứa tên file dữ liệu trong `src/components/simulation/data/`, ví dụ `cache`. Kiểu dữ liệu và ý nghĩa từng trường ghi ở `src/components/simulation/types.ts`, bài mẫu là `data/cache.ts`.

- Vị trí `at` tính bằng ô trên mặt đất nghiêng: `x` tăng thì đi xuống bên phải, `y` tăng thì đi xuống bên trái. Hai khối thẳng hàng theo `x` hoặc `y` nối bằng đường thẳng, còn lại nối bằng đường gấp một lần. Khoảng cách dễ nhìn giữa hai khối nối nhau là 3 đến 3.8 ô.
- Các con số ở `metrics` phải tính lại được từ giả định ghi ở `assumption`.
- Mỗi bước nên đổi đúng một thứ so với bước trước.

`pnpm check:content` báo khi chữ bị tràn, ô đè nhau, mũi tên đi xuyên qua ô, hoặc mô phỏng bị lỗi bố cục.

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

- **Bảng "Chọn pattern theo vấn đề"** trong `design-pattern/tong-hop.md`, bảng "Chọn giải pháp theo vấn đề" trong `system-design/chon-giai-phap.md` và bảng "Tìm bài theo lỗi" trong `backend/loi-hay-gap.md` và `co-so-du-lieu/loi-hay-gap.md` là dữ liệu cho ô tìm ở trang chủ. Giữ nguyên tên mục và dạng `| vấn đề | [Tên](/design-pattern/slug) |`.
- **Đổi tên file** là đổi đường dẫn của bài. Phải sửa mọi link trỏ tới nó, cùng khóa tương ứng trong `src/lib/diagrams.ts`, `src/components/tiles/motifs.tsx` và `src/components/home/city/models.ts`.
- **Đổi tên class hoặc method trong ví dụ** thì sửa ở mọi ngôn ngữ, và cả sơ đồ của bài trong `src/lib/diagrams.ts`.

## Thêm một pattern ngoài 23 pattern GoF

1. Tạo file trong `content/design-pattern/` theo khung ở trên.
2. Thêm sơ đồ, hoa văn và mô hình khối, xem [Giao diện](giao-dien.md). Bỏ qua bước này thì bài không có sơ đồ, dùng hoa văn mặc định và không hiện trong mô hình ở trang chủ.
3. Thêm một dòng vào bảng trong `tong-hop.md` để tìm được từ trang chủ, và một dòng vào `lo-trinh.md`.
4. Con số 24 đang được ghi thẳng trong code. Nếu `order` của bài mới lớn hơn 24, sửa `lastInSequence` ở `src/lib/topic-config.ts`.

## Kiểm tra trước khi commit

```bash
pnpm typecheck
pnpm check:content     # sơ đồ, link nội bộ, đủ ngôn ngữ
pnpm check:examples
pnpm check:sql         # chỉ khi sửa bài Cơ sở dữ liệu
pnpm build
```
