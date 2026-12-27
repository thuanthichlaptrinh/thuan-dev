---
title: "SQL và NoSQL"
seoTitle: "SQL và NoSQL khác nhau thế nào? Khi nào dùng loại nào"
description: "Chọn kho dữ liệu theo cách bạn đọc và ghi, không theo trào lưu, và hiểu mỗi loại đổi thứ gì để lấy thứ gì."
hint: "chọn kho theo cách đọc ghi"
group: "data"
order: 8
stage: 1
---

## Vấn đề

Hệ thống đặt vé sắp thêm vài tính năng: lưu phiên đăng nhập, tìm sự kiện theo từ khóa, ghi lại mỗi lượt xem trang để phân tích. Có người đề nghị chuyển hết sang NoSQL "cho dễ mở rộng". Có người muốn nhét tất cả vào PostgreSQL.

Cả hai đều trả lời trước khi hỏi. Câu cần hỏi là: **dữ liệu này được ghi và đọc như thế nào?**

## Ý tưởng

Database quan hệ (gọi tắt là SQL) lưu dữ liệu theo bảng, rồi cho bạn hỏi gần như bất cứ câu nào sau này. NoSQL là tên chung cho nhiều loại kho khác nhau. Điểm giống nhau là chúng bỏ bớt một phần khả năng hỏi tùy ý hoặc phần bảo đảm, để làm thật tốt một kiểu đọc ghi cụ thể.

Nói cách khác:

- Với SQL, bạn thiết kế theo **dữ liệu là gì**, rồi viết truy vấn sau.
- Với phần lớn NoSQL, bạn phải biết trước **sẽ hỏi câu gì**, rồi sắp dữ liệu sẵn cho câu đó.

Bấm qua từng bước để xem khi nào nên thêm một kho, và mỗi kho thêm vào phải trả giá gì:

```simulation
sql-va-nosql
```

## Bốn loại NoSQL hay gặp

| Loại | Dữ liệu trông thế nào | Giỏi việc gì | Ví dụ |
|---|---|---|---|
| Key-value | Một khóa, một giá trị | Lấy theo khóa cực nhanh: phiên, cache, bộ đếm | Redis |
| Document | Mỗi bản ghi là một JSON, cấu trúc có thể khác nhau | Dữ liệu lồng nhau, đọc và ghi cả cụm | MongoDB |
| Wide-column | Dòng gom theo khóa phân vùng, xếp sẵn trong mỗi vùng | Ghi rất nhiều, đọc theo khóa và khoảng thời gian | Cassandra |
| Graph | Nút và quan hệ | Đi nhiều bước qua quan hệ: bạn của bạn | Neo4j |

Công cụ tìm kiếm như Elasticsearch thường được xếp cạnh nhóm này. Nó giỏi tìm theo chữ, xếp hạng và gõ sai chính tả vẫn ra.

## Cùng một đơn hàng, hai cách lưu

Trong SQL, một đơn nằm ở hai bảng và được ghép lại khi đọc:

```sql
SELECT b.id, b.total_amount, s.label, bi.price
FROM bookings b
JOIN booking_items bi ON bi.booking_id = b.id
JOIN seats s ON s.id = bi.seat_id
WHERE b.id = 55;
```

Trong document database, cả đơn là một khối:

```json
{
  "_id": 55,
  "userId": 7,
  "event": { "id": 1, "name": "Đêm nhạc mùa đông" },
  "items": [
    { "seat": "A1", "price": 500000 },
    { "seat": "A2", "price": 500000 }
  ],
  "totalAmount": 1000000
}
```

Đọc một đơn chỉ cần một lượt và không phải ghép. Nhưng thử hai câu hỏi khác:

- **"Ghế A1 của sự kiện 1 đã bán chưa?"** Phải lục trong mọi đơn, trừ khi bạn chuẩn bị sẵn index hoặc một bản lưu khác.
- **"Đổi tên sự kiện 1."** Tên đã chép vào hàng trăm đơn, phải sửa từng cái hoặc chấp nhận tên cũ.

Không cách nào đúng hơn. Khối JSON hợp khi bạn luôn đọc và ghi cả cụm. Bảng hợp khi nhiều nơi cùng nhìn vào một dữ liệu từ nhiều phía.

## Những điều hay bị hiểu sai

- **"NoSQL không có transaction."** Nhiều loại có, nhưng thường kèm giới hạn. MongoDB hỗ trợ transaction trên nhiều document từ bản 4.0, và bảo đảm nguyên tử trên một document từ trước đó.
- **"SQL không lưu được JSON."** PostgreSQL có kiểu `JSONB` và đánh index được bên trong nó.
- **"NoSQL không cần schema."** Schema vẫn có, chỉ là nằm trong code. Đổi cấu trúc thì code phải đọc được cả bản cũ lẫn bản mới.
- **"SQL không mở rộng được."** Một máy PostgreSQL phục vụ tốt phần lớn ứng dụng. Tới giới hạn thì còn [Replication](/system-design/replication) và [Sharding](/system-design/sharding). Khác biệt là nhiều kho NoSQL chia dữ liệu ra nhiều máy sẵn cho bạn.

Khi chỉ có một phần dữ liệu là linh hoạt, một cột JSON thường đủ:

```sql
ALTER TABLE events ADD COLUMN attributes JSONB NOT NULL DEFAULT '{}';
CREATE INDEX idx_events_attributes ON events USING GIN (attributes);

SELECT id, name FROM events WHERE attributes @> '{"outdoor": true}';
```

## Dùng nhiều kho cùng lúc

Hệ thống lớn thường có vài kho, mỗi kho một việc. Điều quan trọng là phải biết **bản nào là bản gốc**.

```flow
app: Ứng dụng (service) @ 0,1
pg*: PostgreSQL (database) @ 1,1 | bản gốc
redis: Redis (cache) @ 1,0 | phiên, cache
sync: Bộ đồng bộ (worker) @ 2,1
es: Elasticsearch (database) @ 2,0 | tìm kiếm
app -> redis: đọc nhanh
app -> pg: đơn, ghế
pg --> sync: thay đổi
sync -> es
caption: Đơn và ghế chỉ được quyết định ở PostgreSQL. Các kho khác là bản sao phục vụ một kiểu đọc, hỏng thì dựng lại được.
```

Mỗi kho thêm vào là thêm một thứ phải sao lưu, theo dõi, nâng cấp, và thêm một chỗ dữ liệu có thể lệch. Cách đẩy thay đổi sang kho khác mà không mất tin nằm ở bài [Outbox và Saga](/system-design/outbox-va-saga).

## Đánh đổi

| | SQL | NoSQL |
|---|---|---|
| Câu hỏi mới chưa lường trước | Viết thêm truy vấn, thêm index | Có thể phải lưu lại dữ liệu theo cách khác |
| Ràng buộc giữa các bản ghi | Database giữ: khóa ngoại, unique | Phần lớn do code giữ |
| Thay đổi cấu trúc | Phải migration | Ghi luôn được, nhưng code phải hiểu nhiều phiên bản |
| Chia ra nhiều máy | Thường phải tự làm hoặc dùng extension | Nhiều loại có sẵn |

## Khi nào dùng

**Chọn SQL khi:**

- Dữ liệu có quan hệ và phải đúng: tiền, đơn hàng, tồn kho.
- Chưa biết hết các câu hỏi sẽ cần. Đây là tình trạng của hầu hết dự án mới.

**Chọn một loại NoSQL khi:**

- Đã biết rõ cách đọc ghi, và cách đó khớp đúng thế mạnh của loại kho đó.
- Lượng ghi hoặc dung lượng vượt khả năng một máy, và truy vấn luôn đi theo một khóa.

## Khi nào chưa cần

- Lý do duy nhất là "sau này lớn thì sao". Hãy ước lượng trước, xem [Ước lượng tải](/system-design/uoc-luong-tai).
- Truy vấn đang chậm. Kiểm tra index trước, đổi database không chữa được truy vấn viết sai.
- Cần tìm kiếm đơn giản. PostgreSQL có full-text search, đủ dùng cho nhiều trường hợp trước khi phải vận hành thêm Elasticsearch.

## Trong thực tế

Với hệ thống đặt vé, lựa chọn hợp lý lúc bắt đầu:

| Dữ liệu | Kho | Lý do |
|---|---|---|
| Sự kiện, ghế, đơn | PostgreSQL | Cần transaction và ràng buộc |
| Phiên đăng nhập, cache | Redis | Lấy theo khóa, có hạn dùng, mất thì đăng nhập lại |
| Ảnh poster | Object storage | File lớn, không cần truy vấn bên trong |
| Tìm sự kiện | PostgreSQL trước, Elasticsearch khi cần xếp hạng tốt hơn | Bớt một hệ thống phải nuôi |
| Lượt xem trang | Ghi log, phân tích sau | Mất vài dòng không sao, không nên tranh tài nguyên với đơn hàng |

## Tự kiểm tra

<details>
<summary>1. Vì sao dữ liệu ghế và đơn nên để ở SQL?</summary>

Bán một ghế phải thay đổi vài bảng cùng lúc và không được sai. Transaction, khóa dòng và ràng buộc unique giải quyết đúng việc đó.
</details>

<details>
<summary>2. Lưu cả đơn thành một JSON có lợi và hại gì?</summary>

Lợi: đọc một đơn chỉ cần một lượt, không phải ghép bảng. Hại: những câu hỏi đi từ phía khác, như "ghế này thuộc đơn nào", trở nên khó, và dữ liệu chép vào phải tự giữ cho khớp.
</details>

<details>
<summary>3. Elasticsearch và PostgreSQL lệch nhau thì tin bên nào?</summary>

Tin PostgreSQL, vì đó là bản gốc. Elasticsearch chỉ là bản sao để tìm kiếm, có thể dựng lại từ PostgreSQL.
</details>
