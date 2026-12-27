---
title: "Bảo mật cơ bản"
seoTitle: "Bảo mật API: đăng nhập, phân quyền, JWT, mật khẩu"
description: "Phân biệt đăng nhập với phân quyền, lưu mật khẩu đúng cách, chọn session hay JWT, và những lỗ hổng hay gặp nhất ở API."
hint: "bạn là ai, được làm gì"
group: "foundation"
order: 4
stage: 0
---

## Vấn đề

An đặt vé xong, thấy địa chỉ trang đơn hàng là `/bookings/55`. An tò mò đổi thành `/bookings/56` và thấy đơn của Bình, có cả email và số điện thoại. Rồi An bấm "Hủy đơn", và đơn của Bình bị hủy thật.

An đã đăng nhập đàng hoàng. Mật khẩu được mã hóa, trang có HTTPS. Nhưng máy chủ quên hỏi một câu: đơn này có phải của An không?

## Ý tưởng

Mỗi request phải qua hai câu hỏi, theo đúng thứ tự:

| Câu hỏi | Tên gọi | Không qua thì trả |
|---|---|---|
| Bạn là ai? | Authentication | 401 |
| Bạn có được làm việc này, với đúng dữ liệu này không? | Authorization | 403, hoặc 404 |

Nguyên tắc chung: **không tin bất cứ thứ gì gửi từ phía người dùng**. Ẩn nút "Hủy" trên giao diện không ngăn được ai gửi thẳng request bằng `curl`.

Bấm qua từng bước để xem máy chủ quên hỏi điều gì, và mỗi cách bảo vệ có giá thế nào:

```simulation
bao-mat
```

## Kiểm tra quyền trên từng dữ liệu

Vai trò (`USER`, `ADMIN`) là chưa đủ. An và Bình cùng vai trò, nhưng An không được đụng vào đơn của Bình.

```sequence
a: An
s: Máy chủ
db: Database
a -> s: DELETE /bookings/56
s -> s: token hợp lệ, là An
s -> db: hủy đơn 56
db --> s: đã hủy
warn s,db: Quên kiểm tra đơn 56 là của Bình
s --> a: 200 OK
caption: Đăng nhập đúng nhưng thiếu bước kiểm tra chủ sở hữu.
```

Cách chắc chắn nhất là đưa điều kiện sở hữu vào ngay câu truy vấn, để không có đường nào quên:

```sql
UPDATE bookings SET status = 'CANCELLED'
WHERE id = 56 AND user_id = 7 AND status = 'CONFIRMED';
-- 0 dòng: không có đơn này, không phải của bạn, hoặc đã hủy rồi
```

`user_id` lấy từ phiên đăng nhập, không lấy từ body hay đường dẫn. Khi không khớp, nhiều hệ thống trả 404 thay vì 403, để người lạ không dò được đơn nào có thật.

Lỗi kiểu này nằm trong nhóm Broken Access Control, đứng đầu danh sách OWASP Top 10 bản 2021. Đổi `id` tuần tự sang UUID làm việc dò khó hơn, nhưng không thay được bước kiểm tra quyền.

## Lưu mật khẩu

Đừng lưu mật khẩu gốc, cũng đừng mã hóa rồi giải mã được. Lưu **bản băm** bằng thuật toán làm riêng cho mật khẩu: Argon2id, scrypt hoặc bcrypt.

| Cách | Vấn đề |
|---|---|
| Lưu nguyên văn | Lộ database là lộ hết |
| SHA-256 | Quá nhanh, kẻ tấn công thử được hàng tỉ mật khẩu mỗi giây bằng card đồ họa |
| bcrypt, Argon2id | Cố ý chậm, và mỗi mật khẩu có salt riêng |

**Salt** là chuỗi ngẫu nhiên trộn vào trước khi băm. Nhờ nó, hai người cùng mật khẩu có hai bản băm khác nhau, và bảng tính sẵn trở nên vô dụng. Các thư viện bcrypt và Argon2 tự tạo salt và lưu luôn trong kết quả, bạn không phải tự làm.

Cái giá là CPU. Nếu mỗi lần băm mất 200 ms thì một nhân CPU chỉ xử lý được 5 lượt đăng nhập mỗi giây. Vì vậy API đăng nhập cần [giới hạn tần suất](/system-design/rate-limiting): vừa chống dò mật khẩu, vừa tránh bị làm nghẽn.

## Session và JWT

Đăng nhập xong, các request sau phải chứng minh vẫn là người đó. Có hai cách.

| | Session | JWT |
|---|---|---|
| Phía máy chủ lưu | Thông tin phiên, trong database hoặc Redis | Không cần lưu |
| Phía người dùng giữ | Mã phiên ngẫu nhiên | Token chứa thông tin và chữ ký |
| Chạy nhiều máy | Cần kho phiên dùng chung | Máy nào cũng tự kiểm tra được |
| Đăng xuất, khóa tài khoản | Xóa phiên là xong | Token vẫn dùng được tới khi hết hạn |

JWT gồm ba phần `header.payload.signature`. Payload chỉ được **ký**, không được mã hóa. Ai cầm token cũng đọc được nội dung, nên đừng để thông tin nhạy cảm trong đó. Chữ ký chỉ bảo đảm không ai sửa được.

Vì khó thu hồi, JWT thường có hạn ngắn, đi kèm một **refresh token** được lưu ở máy chủ:

```sequence
c: Trình duyệt
s: Máy chủ
db: Kho phiên
c -> s: đăng nhập
s -> db: lưu refresh token
s --> c: token 15 phút
c -> s: gọi API kèm token
s -> s: kiểm tra chữ ký, hạn
note c,s: Sau 15 phút, token hết hạn
c -> s: xin token mới
s -> db: refresh token còn dùng được?
caption: Phần lớn request không cần hỏi kho phiên, còn việc khóa tài khoản có hiệu lực chậm nhất sau 15 phút.
```

Web thông thường, một ứng dụng, một database: session đơn giản hơn và dễ thu hồi. JWT có lợi khi nhiều service cần tự xác minh người dùng mà không gọi về một chỗ.

### Để token ở đâu

Trên trình duyệt, cookie với ba thuộc tính sau là lựa chọn an toàn nhất cho đa số trường hợp:

```http
Set-Cookie: session=<mã ngẫu nhiên>; HttpOnly; Secure; SameSite=Lax; Path=/
```

- `HttpOnly`: JavaScript không đọc được, nên mã độc chèn vào trang (XSS) không lấy được phiên.
- `Secure`: chỉ gửi qua HTTPS.
- `SameSite=Lax`: không gửi kèm khi trang khác âm thầm gửi POST tới trang bạn (CSRF).

Để token trong `localStorage` thì tiện, nhưng mọi đoạn JavaScript trên trang đều đọc được nó.

## Dữ liệu gửi lên

**SQL injection** xảy ra khi bạn ghép chuỗi để tạo câu lệnh. Người dùng nhập `' OR '1'='1` vào ô email:

```sql
-- Ghép chuỗi: điều kiện luôn đúng, trả về mọi tài khoản
SELECT * FROM users WHERE email = '' OR '1'='1';

-- Dùng tham số: chuỗi nhập vào chỉ là dữ liệu, không thành câu lệnh
SELECT * FROM users WHERE email = $1;
```

Luôn dùng tham số. Mọi thư viện database đều hỗ trợ.

**Dữ liệu quan trọng phải tự tính.** Giá vé, tổng tiền, vai trò, người sở hữu đều lấy từ database hoặc phiên đăng nhập, không lấy từ request.

## Secret

Khóa ký, mật khẩu database, API key không được đưa vào git. Lỡ đưa vào thì xóa ở commit sau là chưa đủ, vì lịch sử vẫn còn. Phải coi như đã lộ và **đổi khóa mới**.

Trong log cũng vậy: đừng ghi mật khẩu, token hay header `Authorization`.

## Đánh đổi

| Lựa chọn | Được | Mất |
|---|---|---|
| Token hạn ngắn | Lộ thì ít hại | Phải làm mới thường xuyên |
| Băm mật khẩu chậm hơn | Khó dò hơn | Tốn CPU lúc đăng nhập |
| Trả 404 thay 403 | Không lộ dữ liệu nào có thật | Khó tìm lỗi hơn cho người dùng hợp lệ |

## Khi nào dùng

- Kiểm tra quyền sở hữu, dùng tham số cho SQL, băm mật khẩu, HTTPS: có ngay từ ngày đầu, ở mọi dự án.
- Đăng nhập qua Google hay nhà cung cấp khác: khi bạn không muốn tự giữ mật khẩu.

## Khi nào chưa cần

- JWT cho một ứng dụng chạy trên một database. Session là đủ.
- Tự viết thuật toán mã hóa hay tự xử lý token bằng tay. Dùng thư viện có sẵn, luôn luôn.

## Trong thực tế

- **bcrypt** chỉ dùng 72 byte đầu của mật khẩu ở hầu hết thư viện. Nếu cho phép mật khẩu rất dài, hãy cân nhắc Argon2id.
- **PostgreSQL** có Row Level Security: khai báo điều kiện "chỉ thấy dòng của mình" ngay trong database, làm chốt chặn cuối khi code quên kiểm tra.
- **GitHub** quét repo công khai để tìm secret bị lộ và báo cho nhà cung cấp tương ứng.

## Tự kiểm tra

<details>
<summary>1. Vì sao thuật toán băm mật khẩu lại cố ý chậm?</summary>

Người dùng thật chỉ băm một lần mỗi khi đăng nhập, chậm 200 ms không đáng kể. Kẻ lấy được database phải thử hàng tỉ mật khẩu, và mỗi lần thử đều chịu độ chậm đó.
</details>

<details>
<summary>2. Tài khoản vừa bị khóa nhưng JWT còn hạn 10 phút. Chuyện gì xảy ra?</summary>

Máy chủ chỉ kiểm tra chữ ký và hạn nên người đó vẫn gọi được API trong 10 phút. Muốn chặn ngay thì phải tra thêm một danh sách token bị thu hồi, hoặc kiểm tra trạng thái tài khoản ở những thao tác quan trọng.
</details>

<details>
<summary>3. Đổi mã đơn từ số tăng dần sang UUID có sửa được lỗi xem đơn của người khác không?</summary>

Không. Nó chỉ làm việc đoán mã khó hơn. Mã vẫn có thể lộ qua link chia sẻ, email hay log. Vẫn phải kiểm tra đơn có thuộc về người đang đăng nhập không.
</details>
