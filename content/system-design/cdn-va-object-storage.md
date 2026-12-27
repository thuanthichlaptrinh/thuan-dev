---
title: "CDN và object storage"
seoTitle: "CDN là gì? Lưu ảnh, file với object storage"
description: "Cất ảnh và file ở kho riêng, phát chúng từ máy chủ gần người dùng, để ứng dụng chỉ lo phần xử lý nghiệp vụ."
hint: "file ở kho riêng, phát từ gần"
group: "scaling"
order: 15
stage: 2
---

## Vấn đề

Mỗi sự kiện có một poster 2 MB, lưu trên ổ đĩa của máy chủ ứng dụng. Ngày mở bán, 10.000 người mở trang trong một phút:

- 10.000 × 2 MB = 20 GB trong 60 giây, khoảng 333 MB/giây, tức gần 2,7 Gbit/giây chỉ để gửi ảnh.
- Các kết nối gửi ảnh chiếm chỗ của request đặt vé.
- Thêm instance thứ hai thì nó không có những ảnh đã tải lên instance thứ nhất.
- Máy chủ đặt ở Singapore thì người xem ở châu Âu phải chờ dữ liệu đi nửa vòng trái đất.

Ảnh giống hệt nhau với mọi người và gần như không đổi. Không có lý do gì để ứng dụng tự gửi từng byte.

## Ý tưởng

Tách làm hai việc:

- **Object storage** là nơi *cất* file: dung lượng rất lớn, bền, dùng chung cho mọi instance.
- **CDN** là nơi *phát* file: nhiều máy chủ (edge) đặt ở nhiều nước, giữ bản sao gần người xem.

```flow
client: Trình duyệt (client) @ 0,0.5
cdn*: CDN (cdn) @ 1,0 | gần người dùng
app: Ứng dụng (service) @ 1,1
store*: Object storage (storage) @ 2,0 | bản gốc
db: Database (database) @ 2,1 | chỉ lưu tên file
client -> cdn: ảnh, CSS
client -> app: API
cdn -> store: khi chưa có
app -> db: dữ liệu
caption: File đi đường riêng qua CDN, ứng dụng chỉ xử lý API.
```

Database chỉ lưu tên file, ví dụ `posters/42/a1b2c3.webp`. Đừng cất cả file vào database: bản sao lưu phình to, và mỗi lần đọc ảnh lại chiếm một kết nối.

Bấm qua từng bước để xem đường đi của tấm poster thay đổi ra sao:

```simulation
cdn-va-object-storage
```

## Object storage khác ổ đĩa ở đâu

- Mỗi file là một **object** có khóa (key), đọc ghi qua HTTP. Dấu `/` trong key chỉ là ký tự, không có thư mục thật.
- Ghi nguyên cả object. Muốn đổi vài byte ở giữa thì phải ghi lại object đó.
- Không gắn với máy nào, nên ứng dụng giữ được tính stateless. Xem [Mở rộng hệ thống](/system-design/mo-rong-he-thong).

Nó hợp với ảnh, video, file xuất ra, bản sao lưu. Nó không thay được database, vì không có truy vấn hay transaction.

## Tải file lên thẳng kho

Nếu file đi qua ứng dụng, mỗi lần tải lên chiếm bộ nhớ và kết nối trong suốt thời gian gửi. Cách tốt hơn là ứng dụng chỉ **cấp phép**, còn trình duyệt gửi thẳng lên kho.

```sequence
u: Trình duyệt
app: Ứng dụng
s3: Object storage
u -> app: xin tải poster cho sự kiện 42
app -> app: kiểm tra quyền, ký URL
app --> u: URL có chữ ký, hạn 5 phút
u -> s3: PUT file
s3 --> u: 200 OK
u -> app: báo đã tải xong
note app,s3: Ứng dụng kiểm tra file có thật, đúng loại và cỡ, rồi mới lưu key vào database
caption: Dung lượng file không đi qua ứng dụng, nhưng quyền vẫn do ứng dụng quyết định.
```

URL đó gọi là **pre-signed URL**: chỉ dùng được cho đúng một object, một thao tác, trong một khoảng thời gian. Cách này cũng dùng cho chiều tải xuống, ví dụ cho người mua tải vé PDF mà kho vẫn để riêng tư.

Ứng dụng nên tự đặt tên file. Dùng tên do người dùng gửi lên thì dễ bị ghi đè hoặc chứa ký tự gây rắc rối.

## Điều khiển CDN bằng header

CDN và trình duyệt quyết định giữ bao lâu dựa vào `Cache-Control`:

```http
HTTP/1.1 200 OK
Content-Type: image/webp
Cache-Control: public, max-age=31536000, immutable
ETag: "a1b2c3"
```

| Giá trị | Nghĩa |
|---|---|
| `max-age=N` | Dùng lại trong N giây mà không cần hỏi |
| `s-maxage=N` | Như trên, nhưng chỉ áp dụng cho cache dùng chung như CDN |
| `public` / `private` | Cache dùng chung được giữ / chỉ trình duyệt của người đó được giữ |
| `no-cache` | Được giữ, nhưng phải hỏi lại máy chủ trước mỗi lần dùng |
| `no-store` | Không được giữ |

`no-cache` hay bị hiểu nhầm là "không cache". Muốn không giữ gì thì dùng `no-store`.

Khi hết hạn, trình duyệt hỏi lại kèm `If-None-Match: "a1b2c3"`. File chưa đổi thì máy chủ trả `304 Not Modified` không kèm nội dung, chỉ tốn một lượt đi về.

## Cập nhật file đã nằm ở CDN

Bạn thay poster nhưng người xem vẫn thấy ảnh cũ, vì bản sao nằm ở nhiều edge và cả trong trình duyệt của họ. Bạn xóa được bản ở CDN, nhưng không xóa được bản trong trình duyệt.

Cách bền nhất là **không bao giờ sửa file, chỉ tạo file mới tên mới**. Đưa mã băm của nội dung vào tên:

```text
app.8f3a1c.css      nội dung đổi thì tên đổi
poster-a1b2c3.webp
```

File kiểu này cache cả năm được. Trang HTML trỏ tới chúng thì để `no-cache` hoặc TTL ngắn, để người dùng thấy tên mới ngay.

## Đánh đổi

| Được | Mất |
|---|---|
| Trang nhanh hơn với người ở xa | Thêm chi phí và cấu hình |
| Ứng dụng nhẹ, stateless | Có thể phát bản cũ nếu đặt tên file không đổi |
| CDN đỡ phần lớn lượt đọc lúc cao điểm | Header sai có thể làm lộ dữ liệu riêng |

Dòng cuối đáng sợ nhất. API trả thông tin cá nhân mà lỡ gắn `public` thì CDN có thể đưa trang của người này cho người khác. Dữ liệu riêng của từng người luôn để `private` hoặc `no-store`.

## Khi nào dùng

- **Object storage:** ngay khi có file do người dùng tải lên và ứng dụng chạy, hoặc sắp chạy, nhiều hơn một instance.
- **CDN:** có nhiều file tĩnh, người dùng ở nhiều nơi, hoặc có lúc lượt xem tăng vọt.

## Khi nào chưa cần

- Công cụ nội bộ, ít người dùng, cùng một khu vực. Nginx phát file tĩnh là đủ.
- Nội dung khác nhau với từng người và đổi liên tục. CDN giữ lại được rất ít.
- Trang chậm vì API chậm. CDN cho ảnh không giúp gì phần đó.

## Trong thực tế

- **Amazon S3** là object storage phổ biến nhất. Nhiều dịch vụ và phần mềm khác nói cùng giao thức, như Cloudflare R2 hay MinIO tự cài.
- **CloudFront**, **Cloudflare** và **Fastly** là các CDN hay gặp.
- **Vercel** và **Netlify** đặt sẵn CDN trước trang web, công cụ build của các framework phổ biến cũng tự thêm mã băm vào tên file.

## Tự kiểm tra

<details>
<summary>1. Đổi poster giữ nguyên tên file, đã xóa bản ở CDN mà vẫn có người thấy ảnh cũ. Vì sao?</summary>

Trình duyệt của họ còn giữ bản cũ chưa hết `max-age`, và bạn không xóa được bản đó từ xa. Hãy dùng tên file mới cho nội dung mới.
</details>

<details>
<summary>2. Vì sao không cho trình duyệt gửi file qua ứng dụng rồi ứng dụng đẩy lên kho?</summary>

Vẫn chạy được, nhưng mỗi file đi qua mạng của ứng dụng hai lần, và giữ kết nối suốt thời gian người dùng gửi, có khi vài phút nếu mạng chậm. Pre-signed URL bỏ được phần đó mà ứng dụng vẫn giữ quyền quyết định.
</details>

<details>
<summary>3. API "đơn của tôi" nên đặt `Cache-Control` thế nào?</summary>

`no-store`, hoặc ít nhất là `private`. Tuyệt đối không `public`, vì cache dùng chung có thể trả đơn của người này cho người khác.
</details>
