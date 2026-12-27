---
title: "Cache"
seoTitle: "Cache là gì? Cache-aside, TTL và cách xóa cache"
description: "Giữ sẵn bản sao của dữ liệu hay đọc ở nơi lấy nhanh hơn, để database không phải làm lại cùng một việc."
hint: "đọc nhanh bằng bản sao"
group: "scaling"
order: 14
stage: 2
---

## Vấn đề

Trang chi tiết sự kiện được xem hàng nghìn lần mỗi phút, nhưng nội dung cả ngày mới đổi một lần. Lần xem nào cũng chạy lại đúng những câu truy vấn đó. Database bận trả lời những câu hỏi đã trả lời rồi, còn việc quan trọng hơn như đặt vé phải xếp hàng.

Đánh index giúp mỗi truy vấn nhanh hơn, nhưng số truy vấn vẫn thế. Cái cần giảm ở đây là **số lần phải hỏi database**.

## Ý tưởng

Lần đầu đọc xong thì cất một bản sao vào bộ nhớ. Những lần sau lấy bản sao đó. Bộ nhớ nhanh hơn đĩa nhiều, và quan trọng hơn là kết quả đã tính sẵn.

```flow
client: Trình duyệt (client) @ 0,0.5
app: Ứng dụng (service) @ 1,0.5
cache*: Redis (cache) @ 2,0 | bản sao trong RAM
db: PostgreSQL (database) @ 2,1 | dữ liệu gốc
client -> app: xem sự kiện
app -> cache: 1. hỏi trước
app -> db: 2. nếu thiếu
caption: Phần lớn lượt đọc dừng ở cache, database chỉ nhận những lượt cache không trả lời được.
```

Tỉ lệ lượt đọc được cache trả lời gọi là **hit rate**. Hit rate 95% nghĩa là database chỉ còn nhận 5% lượt đọc. Tăng từ 95% lên 98% nghe ít, nhưng tải xuống database giảm hơn một nửa.

Bấm qua từng bước để xem cache đổi tình hình ra sao, và nó gây ra vấn đề mới gì:

```simulation
cache
```

## Cache-aside

Đây là cách dùng phổ biến nhất: ứng dụng tự quản lý cache.

```sequence
app: Ứng dụng
cache: Redis
db: Database
app -> cache: GET event:42
cache --> app: không có
app -> db: SELECT sự kiện 42
db --> app: dữ liệu
app -> cache: SET event:42, hạn 5 phút
note app,cache: Lượt đọc sau lấy thẳng từ Redis, không chạm tới database
caption: Cache-aside: hỏi cache, không có thì đọc database rồi cất lại.
```

Với Redis, hai lệnh chính là:

```bash
GET event:42
SET event:42 '{"name":"Đêm nhạc mùa đông"}' EX 300
```

`EX 300` đặt **TTL** (thời gian sống) 300 giây. Hết hạn, Redis tự xóa. Luôn đặt TTL, kể cả khi bạn đã chủ động xóa cache lúc dữ liệu đổi. Nếu một lần xóa bị sót, TTL bảo đảm bản sai không tồn tại mãi.

## Khi dữ liệu gốc thay đổi

Đây là phần khó nhất của cache. Admin sửa tên sự kiện, bản sao trong Redis vẫn là tên cũ.

| Cách | Làm gì | Hợp khi |
|---|---|---|
| Chờ hết TTL | Không làm gì thêm | Hiện dữ liệu cũ vài phút cũng không sao |
| Xóa khi ghi | Ghi database xong thì `DEL event:42` | Muốn thấy bản mới gần như ngay |
| Ghi cả hai | Ghi database rồi ghi luôn vào cache | Dữ liệu vừa ghi chắc chắn sắp được đọc |

Nên **xóa** thay vì ghi đè. Hai người cùng sửa một lúc có thể ghi database theo thứ tự này nhưng ghi cache theo thứ tự ngược lại, và cache giữ bản cũ hơn. Xóa thì không có chuyện đó, lần đọc sau tự lấy bản mới.

Thứ tự cũng quan trọng: ghi database trước, commit xong mới xóa cache. Xóa trước thì một lượt đọc chen vào giữa sẽ cất lại đúng bản cũ.

Kể cả làm đúng thứ tự, vẫn còn một khe hở rất hẹp: một lượt đọc lấy dữ liệu cũ trước khi bạn ghi, rồi cất nó vào cache sau khi bạn xóa. TTL là chốt chặn cuối cho trường hợp này.

## Ba sự cố hay gặp

### Cache stampede

Một key rất nóng hết hạn. Hàng trăm request cùng thấy cache trống và cùng chạy một câu truy vấn nặng.

```sequence
a: Request A
b: Request B
cache: Redis
db: Database
a -> cache: GET event:42
b -> cache: GET event:42
cache --> a: vừa hết hạn
cache --> b: vừa hết hạn
warn a,db: Mọi request đều thấy trống, cùng dồn xuống database
caption: Một key hết hạn có thể làm database quá tải trong tích tắc.
```

Cách xử lý:

- Chỉ cho một request đi tính lại, các request khác chờ hoặc dùng tạm bản cũ.
- Làm mới key nóng trước khi nó hết hạn.
- Cộng thêm một khoảng ngẫu nhiên vào TTL, để nhiều key không hết hạn cùng lúc.

### Hỏi mãi thứ không tồn tại

Ai đó gọi liên tục `event:999999`. Cache không có, database cũng không có, nên lần nào cũng xuống tới database. Cách đơn giản là cất luôn kết quả "không tồn tại" với TTL ngắn.

### Cache chết

Redis tắt thì toàn bộ lượt đọc dồn về database, đúng lúc nó không được chuẩn bị cho mức tải đó. Hãy đặt timeout ngắn khi gọi cache, coi lỗi cache như "không có", và biết trước database chịu được bao nhiêu khi không có cache.

## Đánh đổi

| Được | Mất |
|---|---|
| Đọc nhanh hơn, database nhẹ tải | Có thể đọc phải dữ liệu cũ |
| Chịu được nhiều lượt đọc mà chưa cần thêm database | Thêm một thành phần phải vận hành và theo dõi |
| | Lỗi khó tìm hơn, vì dữ liệu sai có thể nằm ở cache |

## Khi nào dùng

- Đọc nhiều hơn ghi rất nhiều.
- Cùng một dữ liệu được nhiều người đọc lại.
- Hiện dữ liệu cũ vài giây hoặc vài phút không gây hại.

## Khi nào chưa cần

- Truy vấn chậm vì thiếu index. Sửa index trước, rẻ và không có dữ liệu cũ.
- Mỗi người xem một dữ liệu khác nhau và hiếm khi xem lại. Hit rate sẽ thấp.
- Dữ liệu phải luôn đúng tại thời điểm quyết định. Trong hệ thống đặt vé, sơ đồ ghế có thể lấy từ cache, nhưng lúc bấm đặt thì phải kiểm tra ở database. Xem [Transaction và lock](/system-design/transaction-va-lock).

## Trong thực tế

- **Trình duyệt và CDN** cũng là cache, điều khiển bằng header `Cache-Control`. Xem [CDN và object storage](/system-design/cdn-va-object-storage).
- **PostgreSQL** tự giữ các trang dữ liệu hay đọc trong RAM (`shared_buffers`), nên lần đọc thứ hai thường nhanh hơn lần đầu.
- **Redis** đầy bộ nhớ thì làm theo `maxmemory-policy`. Mặc định là `noeviction`: từ chối ghi thêm. Khi dùng làm cache, thường đổi sang `allkeys-lru` để tự bỏ key lâu không dùng.

## Tự kiểm tra

<details>
<summary>1. Vì sao ghi xong database nên xóa cache thay vì ghi đè?</summary>

Hai lượt ghi đồng thời có thể tới cache ngược thứ tự so với database, làm cache giữ bản cũ hơn. Xóa thì lần đọc sau lấy lại từ database, nơi có thứ tự đúng.
</details>

<details>
<summary>2. Hit rate đang là 90%, tăng lên 95% thì tải xuống database thay đổi thế nào?</summary>

Tỉ lệ lượt đọc xuống database giảm từ 10% còn 5%, tức là giảm một nửa.
</details>

<details>
<summary>3. Số ghế còn trống của một sự kiện có nên cache không?</summary>

Để hiển thị thì được, với TTL vài giây. Để quyết định có bán hay không thì không: lúc đặt phải kiểm tra và ghi trong cùng một thao tác ở database.
</details>
