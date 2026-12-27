---
title: "Rút gọn link"
seoTitle: "Thiết kế URL shortener: sinh mã ngắn, chuyển hướng"
description: "Biến link dài thành mã 6 ký tự không trùng nhau, và chuyển hướng hàng trăm lượt mỗi giây với độ trễ thấp."
hint: "sinh mã, đọc rất nhiều"
group: "case"
order: 27
stage: 4
---

## Yêu cầu

**Chức năng**

- Gửi link dài, nhận link ngắn, ví dụ `https://sho.example/15FTGg`.
- Mở link ngắn thì được chuyển tới link gốc.
- Được tự đặt mã, ví dụ `sho.example/dem-nhac`.
- Xem số lượt bấm theo ngày.

**Phi chức năng**

- Hai link khác nhau không bao giờ chung một mã.
- Chuyển hướng nhanh, vì người dùng phải chờ thêm bước này trước khi thấy trang thật.
- Link đã phát ra thì phải chạy lâu dài. Phần chuyển hướng quan trọng hơn phần tạo link.
- Số lượt bấm được phép trễ vài phút.

**Bỏ qua:** tài khoản, thanh toán, thống kê theo quốc gia hay thiết bị.

## Ước lượng tải

Giả định 10 triệu link mới mỗi tháng, mỗi link được bấm trung bình 100 lần. Một tháng 30 ngày có 30 × 86.400 = 2.592.000 giây.

| Việc | Cách tính | Kết quả |
|---|---|---|
| Tạo link | 10 triệu / 2.592.000 | khoảng 4 request/giây |
| Chuyển hướng | gấp 100 lần | khoảng 390 request/giây |
| Cao điểm, giả định gấp 5 | 390 × 5 | khoảng 2.000 request/giây |
| Số link sau 5 năm | 10 triệu × 60 tháng | 600 triệu |
| Dung lượng, giả định 500 byte mỗi link | 600 triệu × 500 | 300 GB |

Ghi rất ít, đọc rất nhiều, và link hầu như không đổi sau khi tạo. Đây là điều kiện lý tưởng cho [cache](/system-design/cache). 300 GB vẫn vừa trong một máy database.

### Mã dài bao nhiêu là đủ

Dùng chữ số, chữ thường và chữ hoa, ta có 10 + 26 + 26 = 62 ký tự.

| Độ dài | Số mã |
|---|---|
| 5 | 62⁵, khoảng 916 triệu |
| 6 | 62⁶, khoảng 56,8 tỉ |
| 7 | 62⁷, khoảng 3.500 tỉ |

600 triệu link vẫn vừa trong 5 ký tự nhưng đã dùng gần hai phần ba. 6 ký tự thì còn dư rất nhiều.

## API

```http
POST /api/links
Content-Type: application/json

{ "url": "https://ticket.example/events/42", "alias": null }
```

```http
201 Created

{ "code": "15FTGg", "shortUrl": "https://sho.example/15FTGg" }
```

```http
GET /15FTGg

302 Found
Location: https://ticket.example/events/42
```

Mã tự đặt đã có người dùng thì trả `409`. Mã không tồn tại thì trả `404`.

### 301 hay 302

- **301 (chuyển vĩnh viễn):** trình duyệt được phép nhớ luôn, lần sau đi thẳng tới link gốc. Nhẹ tải cho bạn, nhưng không đếm được lượt bấm và không sửa được đích nữa.
- **302 (chuyển tạm thời):** mặc định không được lưu lại, nên lần nào cũng đi qua bạn.

Đề yêu cầu đếm lượt bấm nên chọn 302.

## Mô hình dữ liệu

```sql
CREATE SEQUENCE link_number START 916132832;  -- 62^5, để mọi mã đều dài 6 ký tự

CREATE TABLE links (
    code       VARCHAR(32) PRIMARY KEY,
    url        TEXT        NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE link_clicks_daily (
    code   VARCHAR(32) NOT NULL,
    day    DATE        NOT NULL,
    clicks BIGINT      NOT NULL,
    PRIMARY KEY (code, day)
);
```

Mã tự sinh và mã tự đặt nằm chung một cột, nên chuyển hướng luôn là một lần tìm theo khóa chính. Việc đọc chỉ là "đưa mã, lấy link", nên database dạng key-value cũng hợp. Ở cỡ này PostgreSQL vẫn đủ.

## Sơ đồ tổng thể

```flow
user: Người bấm link (client) @ 0,0.5
app: Ứng dụng (service) @ 1,0.5 | nhiều instance
cache*: Redis (cache) @ 2,0 | link đang nóng
db: PostgreSQL (database) @ 2,1 | mọi link
queue: Hàng đợi (queue) @ 1,1.8 | lượt bấm
count: Gộp số liệu (worker) @ 2,2.2
user -> app: GET /15FTGg
app -> cache: 1. tìm mã
app -> db: 2. nếu thiếu
app --> queue
queue --> count
count --> db
caption: Đường chuyển hướng chỉ có một lần đọc. Đếm lượt bấm đi đường riêng nên chậm hay lỗi cũng không ảnh hưởng người dùng.
```

Bấm qua từng bước để xem vì sao cần tới từng thành phần này:

```simulation
url-shortener
```

## Sinh mã không trùng

| Cách | Được | Mất |
|---|---|---|
| Băm link rồi lấy vài ký tự đầu | Cùng link ra cùng mã | Cắt ngắn nên có thể trùng, phải kiểm tra và xử lý |
| Sinh ngẫu nhiên | Khó đoán mã của người khác | Có thể trùng, phải thử lại |
| Bộ đếm, đổi sang hệ 62 | Chắc chắn không trùng, không cần thử lại | Mã liền nhau, đoán được |

Bài này chọn bộ đếm: database phát ra một số tăng dần, ứng dụng viết số đó bằng 62 ký tự cho ngắn. Giống như đổi sang hệ 16, chỉ khác là có 62 chữ số.

```java
// Base62Demo.java
class Base62Demo {
    private static final String ALPHABET =
        "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

    static String encode(long number) {
        StringBuilder code = new StringBuilder();
        do {
            code.append(ALPHABET.charAt((int) (number % 62)));
            number /= 62;
        } while (number > 0);
        return code.reverse().toString();
    }

    public static void main(String[] args) {
        System.out.println(encode(61));
        System.out.println(encode(62));
        System.out.println(encode(916_132_832L));
        System.out.println(encode(1_000_000_000L));
    }
}
```

```text
Z
10
100000
15FTGg
```

```typescript
// base62-demo.ts
const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

function encode(value: number): string {
  let code = '';
  let rest = value;
  do {
    code = ALPHABET.charAt(rest % 62) + code;
    rest = Math.floor(rest / 62);
  } while (rest > 0);
  return code;
}

console.log(encode(61));
console.log(encode(62));
console.log(encode(916_132_832));
console.log(encode(1_000_000_000));
```

```text
Z
10
100000
15FTGg
```

```python
# base62_demo.py
from string import ascii_lowercase, ascii_uppercase, digits

ALPHABET = digits + ascii_lowercase + ascii_uppercase


def encode(number: int) -> str:
    code = ""
    while True:
        number, remainder = divmod(number, 62)
        code = ALPHABET[remainder] + code
        if number == 0:
            return code


if __name__ == "__main__":
    print(encode(61))
    print(encode(62))
    print(encode(916_132_832))
    print(encode(1_000_000_000))
```

```text
Z
10
100000
15FTGg
```

```php
<?php
// base62-demo.php
declare(strict_types=1);

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

function encode(int $number): string
{
    $code = '';
    do {
        $code = ALPHABET[$number % 62] . $code;
        $number = intdiv($number, 62);
    } while ($number > 0);

    return $code;
}

echo encode(61), "\n";
echo encode(62), "\n";
echo encode(916_132_832), "\n";
echo encode(1_000_000_000), "\n";
```

```text
Z
10
100000
15FTGg
```

Bắt đầu đếm từ 62⁵ thì mã đầu tiên đã có 6 ký tự, và còn khoảng 55,9 tỉ số trước khi phải dài thêm.

**Cái giá của bộ đếm:** ai cũng thử được mã kế tiếp để xem link của người khác. Nếu link có thể riêng tư, hãy sinh ngẫu nhiên, để khóa chính của database chặn trùng rồi thử lại khi đụng. Dù chọn cách nào, đừng coi mã ngắn là mật khẩu: trang đích vẫn phải tự kiểm tra quyền.

Mã tự đặt có thể vô tình giống một mã mà bộ đếm sắp phát. Cách đơn giản là bắt mã tự đặt phải khác 6 ký tự, hoặc chứa dấu gạch nối.

## Chuyển hướng nhanh

```sequence
user: Trình duyệt
app: Ứng dụng
redis: Redis
db: PostgreSQL
user -> app: GET /15FTGg
app -> redis: GET link:15FTGg
redis --> app: không có
app -> db: tìm theo khóa chính
db --> app: link gốc
app -> redis: SET, hạn 24 giờ
app --> user: 302 tới link gốc
note app,redis: Lượt sau dừng ở Redis
caption: Chỉ lượt bấm đầu tiên của mỗi link phải xuống database.
```

Vì link hầu như không đổi, TTL có thể dài mà không lo dữ liệu cũ. Giữ 1 triệu link nóng nhất chỉ tốn khoảng 1 triệu × 500 byte = 500 MB dữ liệu, cộng thêm phần quản lý của Redis.

Nhớ cất cả kết quả "không tồn tại" với TTL ngắn. Người dò mã sẽ gọi rất nhiều mã không có thật, và mỗi lần như vậy đều lọt xuống database.

## Đếm lượt bấm

Tăng một cột đếm ngay trong lúc chuyển hướng là cách tệ: mỗi lượt đọc biến thành một lượt ghi, và link nổi tiếng làm mọi request tranh nhau đúng một dòng.

Thay vào đó, đẩy lượt bấm vào [hàng đợi](/system-design/message-queue) rồi trả lời ngay. Worker gom lại, ví dụ mỗi 10 giây, và ghi một lần cho mỗi link:

```sql
INSERT INTO link_clicks_daily (code, day, clicks)
VALUES ('15FTGg', '2027-01-10', 137)
ON CONFLICT (code, day)
DO UPDATE SET clicks = link_clicks_daily.clicks + EXCLUDED.clicks;
```

Lưu từng lượt bấm thì rất tốn: 1 tỉ lượt mỗi tháng, giả định 100 byte mỗi lượt, là 100 GB một tháng. Chỉ giữ số đã gộp thì nhỏ hơn nhiều lần.

## Điểm nghẽn

- **Database chết thì link nóng vẫn chạy** nhờ cache, còn link ít người bấm sẽ lỗi. Cần bản sao để đọc và để chuyển sang khi hỏng, xem [Replication](/system-design/replication).
- **Bộ đếm là điểm chung của mọi lượt tạo.** Với 4 lượt mỗi giây thì không sao. Lớn hơn nhiều thì mỗi instance xin trước một dải, ví dụ 1.000 số, rồi tự phát dần. Instance chết thì mất phần chưa dùng, không gây trùng.
- **Lạm dụng:** link ngắn hay bị dùng để che trang lừa đảo. Giới hạn số link mỗi người tạo bằng [rate limiting](/system-design/rate-limiting), chỉ nhận `http` và `https`, và có cách khóa một mã khi bị báo cáo.

## Đánh đổi

| Chọn | Được | Mất |
|---|---|---|
| Bộ đếm và hệ 62 | Không bao giờ trùng, code đơn giản | Mã đoán được |
| 302 | Đếm được, sửa được đích | Lượt nào cũng đi qua hệ thống |
| Đếm qua hàng đợi | Chuyển hướng không bị chậm | Số liệu trễ, có thể lệch chút ít khi worker lỗi |
| Cache TTL dài | Gần như không đụng tới database | Khóa hoặc sửa link phải chủ động xóa cache |

## Câu hỏi mở rộng

<details>
<summary>1. Hai người cùng rút gọn một link, có nên trả về cùng một mã không?</summary>

Thường là không. Mỗi người cần số liệu riêng và có thể muốn xóa hoặc sửa riêng. Trả cùng mã thì phải đánh index thêm trên link gốc, đổi lại chỉ tiết kiệm được ít dung lượng.
</details>

<details>
<summary>2. Muốn link hết hạn sau 30 ngày thì thay đổi gì?</summary>

Thêm cột `expires_at` và kiểm tra khi đọc, trả `410 Gone` nếu quá hạn. TTL trong cache không được dài hơn thời gian còn lại của link. Một worker xóa dần các dòng cũ, không cần xóa đúng giờ.
</details>

<details>
<summary>3. Khi nào phải chia nhỏ bảng `links`?</summary>

Khi dung lượng hoặc lượng ghi vượt sức một máy. Chia theo `code` rất gọn vì mọi lượt đọc đều có sẵn mã. Xem [Sharding](/system-design/sharding).
</details>
