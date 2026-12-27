---
title: "MongoDB: document"
seoTitle: "MongoDB là gì? Document, collection, find, aggregation"
description: "MongoDB lưu mỗi bản ghi thành một tài liệu giống JSON. Bài này có các lệnh cơ bản, và cách chọn giữa nhúng với tham chiếu."
hint: "document, nhúng, tham chiếu"
group: "nosql"
order: 37
stage: 6
---

## Khái niệm

**MongoDB** là database kiểu **document**: mỗi bản ghi là một tài liệu giống JSON, bên trong chứa được danh sách và đối tượng con.

| PostgreSQL | MongoDB | Là gì |
|---|---|---|
| Bảng | **Collection** | Nơi chứa các bản ghi cùng loại |
| Dòng | **Document** | Một bản ghi |
| Cột | **Field** (trường) | Một thông tin trong bản ghi |
| Khóa chính | `_id` | Mã không trùng, document nào cũng có |

Các document trong một collection không bắt buộc có cùng các trường.

## Thêm document

Các lệnh trong bài gõ trong `mongosh`, chương trình dòng lệnh của MongoDB. Lệnh này thêm ba sản phẩm vào collection `products`:

```js
db.products.insertMany([
  { _id: 1, name: "Điện thoại Sao", price: 6000000, stock: 20, specs: { sim: 2 } },
  { _id: 8, name: "Tai nghe", price: 500000, stock: 100, specs: { wireless: true } },
  { _id: 9, name: "Chuột", price: 250000, stock: 80 }
])
```

Không cần tạo collection trước. `specs` là một đối tượng con, và mỗi sản phẩm có thông số khác nhau. Sản phẩm 9 không có `specs`, MongoDB vẫn nhận.

## Tìm document

`find` nhận điều kiện ở phần đầu và các trường muốn lấy ở phần sau. `$lt` nghĩa là nhỏ hơn.

```js
db.products.find({ price: { $lt: 400000 } }, { name: 1, price: 1 })
```

```text
[ { _id: 9, name: 'Chuột', price: 250000 } ]
```

Dùng dấu chấm để tìm theo trường nằm bên trong:

```js
db.products.find({ "specs.wireless": true }, { name: 1 })
```

```text
[ { _id: 8, name: 'Tai nghe' } ]
```

## Sửa document

`updateOne` sửa document đầu tiên khớp điều kiện. `$inc` cộng thêm vào một con số, `$set` thì gán giá trị mới.

```js
db.products.updateOne({ _id: 8 }, { $inc: { stock: -2 } })
db.products.findOne({ _id: 8 }, { stock: 1 })
```

```text
{
  acknowledged: true,
  insertedId: null,
  matchedCount: 1,
  modifiedCount: 1,
  upsertedCount: 0
}
{ _id: 8, stock: 98 }
```

Sửa một document là nguyên tử: hoặc xong hết, hoặc không đổi gì.

## Nhúng hay tham chiếu

Đây là quyết định thiết kế quan trọng nhất với MongoDB.

- **Nhúng** (embed) là đặt dữ liệu con ngay trong document cha.
- **Tham chiếu** (reference) là chỉ lưu mã, giống khóa ngoại, rồi đọc document kia khi cần.

Đơn hàng dưới đây dùng cả hai. `items` là phần nhúng, `customerId` và `productId` là tham chiếu.

```js
db.orders.insertMany([
  { _id: 1, customerId: 1, status: "paid", items: [
    { productId: 1, name: "Điện thoại Sao", quantity: 1, unitPrice: 6500000 },
    { productId: 8, name: "Tai nghe", quantity: 2, unitPrice: 500000 } ] },
  { _id: 6, customerId: 2, status: "paid", items: [
    { productId: 8, name: "Tai nghe", quantity: 1, unitPrice: 500000 },
    { productId: 10, name: "Bàn phím", quantity: 1, unitPrice: 900000 } ] }
])
```

Trong PostgreSQL, hai đơn này nằm ở `orders` và `order_items`, đọc ra phải JOIN. Ở đây, đọc một document là có cả đơn.

| Nhúng khi | Tham chiếu khi |
|---|---|
| Luôn đọc cùng với cha | Được dùng ở nhiều nơi |
| Số lượng ít và có giới hạn | Số lượng tăng mãi |
| Thuộc về một cha duy nhất | Hay thay đổi, sửa một chỗ là đủ |

Đừng nhúng mọi đơn hàng vào document khách. Danh sách đó dài mãi, mà một document tối đa 16 MB.

Cái giá của nhúng là dữ liệu lặp lại. Tên "Tai nghe" nằm trong cả hai đơn. Với đơn hàng thì chấp nhận được, vì đơn nên giữ tên và giá lúc mua.

## Aggregation: tính toán theo từng bước

**Aggregation** là một dãy bước xử lý, kết quả của bước trước đi vào bước sau. Câu này đếm số lượng đã bán của từng sản phẩm:

```js
db.orders.aggregate([
  { $match: { status: "paid" } },
  { $unwind: "$items" },
  { $group: { _id: "$items.name", sold: { $sum: "$items.quantity" } } },
  { $sort: { sold: -1, _id: 1 } }
])
```

```text
[
  { _id: 'Tai nghe', sold: 3 },
  { _id: 'Bàn phím', sold: 1 },
  { _id: 'Điện thoại Sao', sold: 1 }
]
```

`$match` giống `WHERE`, `$group` giống `GROUP BY`, `$sort` giống `ORDER BY`. `$unwind` tách danh sách `items` thành từng mục riêng để đếm được.

## Điều cần để ý

- MongoDB không có khóa ngoại. Đơn trỏ tới `productId` không có thật vẫn được ghi.
- Mặc định, gõ nhầm tên trường vẫn ghi được. Có thể bật luật kiểm tra (schema validation) cho từng collection.
- Nối hai collection có `$lookup`. Nếu câu nào cũng phải nối thì dữ liệu của bạn hợp với bảng hơn.
- Transaction trên nhiều document có từ bản 4.0, và cần chạy MongoDB dạng nhiều bản sao (replica set).

Chỉ cần vài trường linh hoạt thì cột [JSONB](/co-so-du-lieu/jsonb) trong PostgreSQL thường đủ.

## Ghi nhớ

- Một document chứa được cả danh sách con, đọc một lần là đủ.
- Nhúng khi ít và luôn đọc cùng nhau, tham chiếu khi nhiều hoặc dùng chung.
- Khóa ngoại và phần lớn việc kiểm tra dữ liệu do code lo.

## Tự kiểm tra

<details>
<summary>1. Đánh giá của khách nên nhúng vào sản phẩm hay để riêng?</summary>

Để riêng, mỗi đánh giá giữ một mã sản phẩm. Số đánh giá tăng mãi, nhúng vào thì document sản phẩm ngày càng nặng.
</details>

<details>
<summary>2. Vì sao đơn hàng nên chép cả tên và giá của sản phẩm?</summary>

Vì đơn phải giữ đúng thông tin lúc mua. Sản phẩm đổi tên hay đổi giá thì đơn cũ không được đổi theo.
</details>

<details>
<summary>3. Bước nào trong aggregation giống WHERE, và nên đặt ở đâu?</summary>

Bước `$match`. Nên đặt càng sớm càng tốt để các bước sau phải xử lý ít document hơn.
</details>
