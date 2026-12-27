---
title: "NoSQL là gì"
seoTitle: "NoSQL là gì? Key-value, document, wide-column và graph"
description: "NoSQL là tên chung của các database không lưu theo bảng có quan hệ. Bài này giải thích bốn loại chính, vì sao chúng ra đời và cái giá phải trả."
hint: "bốn loại, được gì, mất gì"
group: "nosql"
order: 35
stage: 6
---

## Khái niệm

**NoSQL** là tên chung của các database không lưu dữ liệu theo mô hình quan hệ, tức là không theo các bảng nối với nhau bằng khóa ngoại.

Tên này thường được hiểu là "Not Only SQL". NoSQL không phải một sản phẩm, cũng không phải một ngôn ngữ. Các database trong nhóm này khác nhau rất nhiều: cách lưu khác, lệnh khác, việc làm tốt cũng khác.

## Bốn loại chính

| Loại | Lưu dữ liệu thế nào | Hợp với | Ví dụ |
|---|---|---|---|
| **Key-value** | Mỗi khóa ứng với một giá trị | Lấy nhanh khi đã biết khóa | Redis |
| **Document** | Mỗi bản ghi là một tài liệu giống JSON | Dữ liệu lồng nhau, đọc cả cụm | MongoDB |
| **Wide-column** | Dòng gom theo khóa phân vùng, chia ra nhiều máy | Ghi rất nhiều | Cassandra |
| **Graph** | Các nút và đường nối giữa chúng | Đi qua nhiều bước quan hệ | Neo4j |

Cùng một cửa hàng online, mỗi loại nhìn dữ liệu theo một cách:

- **Key-value:** khóa `cart:1` giữ giỏ hàng của khách 1. Muốn đọc phải biết đúng khóa.
- **Document:** một đơn hàng là một tài liệu, bên trong có luôn danh sách sản phẩm.
- **Wide-column:** các đơn của khách 1 nằm cạnh nhau, xếp sẵn theo ngày.
- **Graph:** khách An là một nút, tai nghe là một nút, giữa hai nút có đường nối "đã mua".

Mỗi loại có một bài riêng ngay sau bài này. Không cần cài cả bốn, đọc để hiểu là đủ. Muốn gõ thử thì bắt đầu với Redis.

## Vì sao NoSQL ra đời

Mô hình quan hệ ra đời năm 1970. Database quan hệ thường chạy trên một máy chính. Khi cần mạnh hơn, người ta đổi sang máy lớn hơn.

Tới những năm 2000, các công ty web lớn như Google và Amazon có nhiều dữ liệu tới mức một máy không giữ nổi. Họ cần chia dữ liệu ra nhiều máy, và cần hệ thống vẫn chạy khi vài máy hỏng.

Nối bảng và giữ ràng buộc giữa nhiều máy thì chậm và khó. Vì vậy họ làm ra những database mới, bỏ bớt các khả năng đó để dễ chia ra nhiều máy.

Lý do thứ hai là hình dạng dữ liệu. Có dữ liệu vốn lồng nhau hoặc vốn là một mạng lưới, đưa vào bảng thì phải tách ra rồi ghép lại.

## Đổi lại mất gì

| Khả năng | Database quan hệ | NoSQL thường gặp |
|---|---|---|
| Nối các bảng (JOIN) | Có, nối tùy ý | Không có, hoặc hạn chế |
| Khóa ngoại | Database tự kiểm tra | Phần lớn không có, code phải tự kiểm tra |
| Transaction | Trên nhiều dòng, nhiều bảng | Nhiều loại chỉ chắc chắn trong một bản ghi |
| Câu hỏi mới | Viết thêm một câu truy vấn | Có khi phải lưu lại dữ liệu theo cách khác |

Đây là xu hướng chung, không đúng hết cho từng sản phẩm. MongoDB có transaction trên nhiều tài liệu, nhưng kèm giới hạn. Neo4j có transaction đầy đủ.

Dòng cuối của bảng hay bị bỏ qua nhất. Với database quan hệ, bạn thiết kế theo **dữ liệu là gì**, rồi hỏi gì cũng được. Với nhiều loại NoSQL, bạn phải biết trước **sẽ hỏi câu gì**, rồi sắp dữ liệu cho câu đó.

## Schema linh hoạt nghĩa là gì

**Schema** là bản mô tả cấu trúc dữ liệu: có những cột nào, kiểu gì, cột nào bắt buộc.

Database quan hệ kiểm tra schema **lúc ghi**. Bảng không có cột `color` thì câu ghi vào `color` bị từ chối.

Nhiều database NoSQL có **schema linh hoạt**: mặc định, database không bắt các bản ghi phải giống nhau. Điện thoại có trường "số SIM", tai nghe có trường "không dây", cả hai vẫn nằm chung một chỗ.

Linh hoạt không có nghĩa là không cần schema. Code đọc dữ liệu vẫn phải biết có những trường nào. Schema chuyển từ database sang code, và hai chuyện sau thành việc của bạn:

- Gõ nhầm tên trường thì database vẫn nhận, tới lúc đọc mới thấy thiếu.
- Bản ghi cũ và bản ghi mới có cấu trúc khác nhau, code phải đọc được cả hai.

PostgreSQL cũng có phần linh hoạt này nhờ kiểu [JSONB](/co-so-du-lieu/jsonb).

## Ghi nhớ

- NoSQL là tên chung của nhiều loại database, mỗi loại giỏi một kiểu đọc ghi.
- Cái giá thường là mất bớt JOIN, khóa ngoại và transaction.
- Schema linh hoạt nghĩa là code phải giữ cấu trúc thay cho database.

Muốn xem sâu hơn cách chọn giữa hai bên, đọc [SQL và NoSQL](/system-design/sql-va-nosql).

## Tự kiểm tra

<details>
<summary>1. Redis và Neo4j đều là NoSQL. Có thay thế cho nhau được không?</summary>

Không. Redis lấy giá trị theo khóa, Neo4j đi theo quan hệ giữa các nút. Chúng chỉ giống nhau ở chỗ không theo mô hình quan hệ.
</details>

<details>
<summary>2. Database không có khóa ngoại thì chuyện gì có thể xảy ra với đơn hàng?</summary>

Đơn hàng có thể trỏ tới một sản phẩm không tồn tại mà database không báo gì. Code phải tự kiểm tra trước khi ghi.
</details>

<details>
<summary>3. Dùng database có schema linh hoạt thì có cần thống nhất tên trường không?</summary>

Có. Chỗ ghi `price`, chỗ ghi `gia` thì database vẫn nhận cả hai, nhưng câu tìm theo `price` sẽ bỏ sót.
</details>
