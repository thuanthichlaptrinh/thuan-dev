---
title: "Neo4j: graph"
seoTitle: "Neo4j là gì? Graph database, node, relationship và Cypher"
description: "Neo4j lưu dữ liệu thành các nút và đường nối. Bài này giới thiệu Cypher cơ bản và so với CTE đệ quy khi quan hệ đi nhiều bước."
hint: "node, relationship, Cypher"
group: "nosql"
order: 39
stage: 6
---

## Khái niệm

**Neo4j** là database kiểu **graph** (đồ thị): dữ liệu là các điểm và những đường nối giữa chúng.

- **Node** (nút) là một thứ, ví dụ một khách hàng hay một sản phẩm.
- **Relationship** (quan hệ) là đường nối giữa hai nút. Nó luôn có tên và có hướng.
- **Label** (nhãn) cho biết nút thuộc loại nào, ví dụ `Customer`.
- **Property** (thuộc tính) là thông tin gắn vào nút hoặc quan hệ, ví dụ `name`.

Ví dụ trong bài: cửa hàng cho khách giới thiệu khách mới. An giới thiệu Bình và Chi, Bình giới thiệu Dũng, Dũng giới thiệu Giang.

```flow
an*: An (client) @ 0,0.5
binh: Bình (client) @ 1,0
chi: Chi (client) @ 1,1
dung: Dũng (client) @ 2,0
giang: Giang (client) @ 3,0
an -> binh
an -> chi
binh -> dung
dung -> giang
caption: Mỗi ô là một nút, mỗi mũi tên là một quan hệ giới thiệu. Giang cách An ba bước.
```

## Quan hệ được lưu sẵn

Trong PostgreSQL, quan hệ là một giá trị ở cột khóa ngoại. Muốn đi từ An sang Bình, database phải tìm dòng có giá trị khớp. Đó chính là JOIN.

Neo4j lưu đường nối thành dữ liệu riêng, gắn với hai nút ở hai đầu. Đứng ở nút An là đi được ngay sang các nút cạnh nó, không phải tra bảng hay index ở mỗi bước.

## Cypher: vẽ hình để hỏi

**Cypher** là ngôn ngữ truy vấn của Neo4j. Bạn viết ra hình dạng cần tìm bằng ký tự:

| Viết | Nghĩa là |
|---|---|
| `(c:Customer)` | Một nút nhãn `Customer`, gọi tắt là `c` |
| `-[:REFERRED]->` | Một quan hệ tên `REFERRED`, đi sang phải |
| `{name: 'An'}` | Có thuộc tính `name` là An |

### Tạo dữ liệu

```cypher
CREATE (an:Customer {id: 1, name: 'An'}),
       (binh:Customer {id: 2, name: 'Bình'}),
       (chi:Customer {id: 3, name: 'Chi'}),
       (dung:Customer {id: 4, name: 'Dũng'}),
       (giang:Customer {id: 5, name: 'Giang'}),
       (an)-[:REFERRED]->(binh),
       (an)-[:REFERRED]->(chi),
       (binh)-[:REFERRED]->(dung),
       (dung)-[:REFERRED]->(giang);
```

### Tìm một bước

`MATCH` nêu hình cần tìm, `RETURN` nêu thứ cần lấy ra. An đã trực tiếp giới thiệu những ai?

```cypher
MATCH (:Customer {name: 'An'})-[:REFERRED]->(c:Customer)
RETURN c.id, c.name
ORDER BY c.id;
```

```text
+---------------+
| c.id | c.name |
+---------------+
| 2    | "Bình" |
| 3    | "Chi"  |
+---------------+
```

### Tìm nhiều bước

Thêm `*1..3` nghĩa là đi từ một tới ba bước. Câu truy vấn gần như không dài thêm:

```cypher
MATCH path = (:Customer {name: 'An'})-[:REFERRED*1..3]->(c:Customer)
RETURN c.id, c.name, length(path) AS steps
ORDER BY c.id;
```

```text
+------------------------+
| c.id | c.name  | steps |
+------------------------+
| 2    | "Bình"  | 1     |
| 3    | "Chi"   | 1     |
| 4    | "Dũng"  | 2     |
| 5    | "Giang" | 3     |
+------------------------+
```

`path` là cả đoạn đường đi được, `length(path)` là số bước.

## So với CTE đệ quy

PostgreSQL cũng làm được việc này bằng [CTE đệ quy](/co-so-du-lieu/cte), tức là câu truy vấn tự lặp lại trên kết quả của chính nó. Trước hết cần một bảng ghi ai giới thiệu ai:

```sql
CREATE TABLE referrals (
  from_id integer NOT NULL REFERENCES customers (id),
  to_id   integer PRIMARY KEY REFERENCES customers (id)
);
INSERT INTO referrals (from_id, to_id) VALUES (1, 2), (1, 3), (2, 4), (4, 5);
```

```sql
WITH RECURSIVE chain AS (
  SELECT to_id, 1 AS steps
  FROM referrals
  WHERE from_id = 1
  UNION ALL
  SELECT r.to_id, chain.steps + 1
  FROM chain
  JOIN referrals r ON r.from_id = chain.to_id
  WHERE chain.steps < 3
)
SELECT c.id, c.name, chain.steps
FROM chain
JOIN customers c ON c.id = chain.to_id
ORDER BY c.id;
```

```text
 id | name  | steps
----+-------+-------
  2 | Bình  |     1
  3 | Chi   |     1
  4 | Dũng  |     2
  5 | Giang |     3
(4 rows)
```

Cùng một kết quả. Khác nhau ở chỗ này:

| | CTE đệ quy | Neo4j |
|---|---|---|
| Mỗi bước là | Một lần JOIN | Đi theo đường nối có sẵn |
| Nhiều loại quan hệ trong một câu | Câu dài và khó đọc | Vẫn viết như vẽ hình |
| Đường ngắn nhất giữa hai nút | Phải tự viết | Có sẵn |
| Thêm một hệ thống phải vận hành | Không | Có |

## Khi nào dùng

Hợp khi câu hỏi chính là về **đường đi**: gợi ý bạn bè, tìm nhóm tài khoản gian lận dùng chung thẻ và địa chỉ, xem một thiết bị hỏng ảnh hưởng tới đâu.

Chưa cần khi:

- Quan hệ chỉ đi một, hai bước. JOIN là đủ.
- Dữ liệu là cây nhỏ, như danh mục cha và con. CTE đệ quy là đủ.
- Việc chính là tính tổng, làm báo cáo trên toàn bộ dữ liệu.

Dù dùng loại nào cũng nên giới hạn số bước. Trong một mạng nhiều đường nối, mỗi bước thêm vào có thể làm số nút phải xét tăng gấp nhiều lần.

## Ghi nhớ

- Graph database lưu cả thứ lẫn đường nối giữa chúng.
- Cypher viết hình cần tìm: nút trong ngoặc tròn, quan hệ trong mũi tên.
- Đáng dùng khi phải đi nhiều bước qua nhiều loại quan hệ.

## Tự kiểm tra

<details>
<summary>1. "An đã mua Tai nghe" biểu diễn thế nào trong graph?</summary>

Một nút `Customer` tên An, một nút `Product` tên Tai nghe, và một quan hệ, ví dụ tên `BOUGHT`, đi từ An sang Tai nghe.
</details>

<details>
<summary>2. Cửa hàng chỉ cần biết ai trực tiếp giới thiệu ai. Có cần Neo4j không?</summary>

Không. Đó là quan hệ một bước, một bảng và một câu JOIN là đủ.
</details>

<details>
<summary>3. Trong Cypher, phần *1..3 làm gì?</summary>

Cho phép đi qua từ một tới ba quan hệ liên tiếp. Bỏ số 3 thì không còn giới hạn, câu truy vấn có thể chạy rất lâu trên dữ liệu lớn.
</details>
