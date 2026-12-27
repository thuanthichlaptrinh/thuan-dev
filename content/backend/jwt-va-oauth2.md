---
title: "JWT, refresh token và OAuth2"
seoTitle: "JWT, refresh token và OAuth2 là gì? PKCE, state và OpenID Connect"
description: "Token là gì, JWT gồm những phần nào, vì sao cần thêm refresh token, và OAuth2 khác đăng nhập ở điểm nào."
hint: "token có chữ ký, cho phép qua bên khác"
group: "application"
order: 33
stage: 2
---

## Khái niệm

**Token** là một chuỗi ký tự mà ứng dụng gửi kèm mỗi request để chứng minh mình được phép. Máy chủ phát token sau khi người dùng đăng nhập, nhờ vậy không phải gửi lại mật khẩu ở những lần sau.

**JWT** (JSON Web Token) là một dạng token có chứa sẵn thông tin và chữ ký. Bên nhận tự kiểm tra được, không cần hỏi lại nơi phát.

**OAuth2** là quy trình để người dùng cho phép một ứng dụng làm vài việc thay mình ở dịch vụ khác, mà không đưa mật khẩu cho ứng dụng đó.

Một bên là **dạng dữ liệu**, một bên là **quy trình**. Chúng hay đi cùng nhau, nhưng dùng riêng vẫn được.

## JWT gồm những phần nào

JWT có ba phần, nối nhau bằng dấu chấm:

| Phần | Chứa gì |
|---|---|
| Header | Kiểu chữ ký đang dùng |
| Payload | Thông tin: của ai, ai phát, cho nơi nào, hết hạn lúc nào |
| Chữ ký | Tính từ hai phần trên cùng một khóa bí mật |

- **Đọc được:** payload không được mã hóa, nên đừng để thông tin riêng tư trong đó.
- **Không sửa được:** đổi một chữ trong payload là chữ ký không còn khớp. Muốn tạo chữ ký mới thì phải có khóa.

## Kiểm tra một JWT

```flow
b: Ứng dụng (client) @ 0,0
i: Nơi phát token (service) @ 1.6,0 | giữ khóa ký
api*: API (service) @ 1.6,1 | tự kiểm tra
b -> i: 1. đăng nhập
b -> api: 2. gửi token
caption: API tự kiểm tra được token, không phải hỏi lại nơi phát ở mỗi request.
```

Trước khi tin một token, API phải hỏi đủ bốn câu:

| Câu hỏi | Xem ở đâu | Nếu bỏ qua |
|---|---|---|
| Có bị làm giả hay sửa không? | Chữ ký | Ai cũng tự viết được token |
| Còn hạn không? | `exp` | Token lộ ra dùng được mãi |
| Ai phát? | `iss` | Nhận nhầm token của nơi khác |
| Phát cho nơi nào? | `aud` | Token cấp cho dịch vụ khác cũng vào được đây |

Hãy để thư viện có sẵn làm việc này. Chuẩn JWT không bắt token phải có ba trường trên, nên cần cấu hình để **thiếu là từ chối**.

## Access token và refresh token

API tự kiểm tra token nên không biết người dùng vừa đăng xuất. Vì vậy hạn của token phải ngắn. Nhưng không thể bắt họ đăng nhập lại mỗi 10 phút, nên cần hai loại:

| | Access token | Refresh token |
|---|---|---|
| Dùng để | Gọi API | Xin access token mới |
| Gửi tới | API | Chỉ nơi phát token |
| Hạn, ví dụ | 10 phút | 8 giờ |
| Hủy giữa chừng | Khó, thường chờ hết hạn | Được, vì nơi phát có ghi lại |

**Thu hồi** là hủy refresh token, khi người dùng đăng xuất hoặc đổi mật khẩu. Access token đang còn thì hết hạn sau đó vài phút.

**Xoay vòng** là mỗi lần dùng refresh token, nơi phát trả về một cái mới và bỏ cái cũ. Cái cũ có lộ ra cũng không dùng được nữa.

## OAuth2 hoạt động ra sao

Lấy một ứng dụng ghi chú muốn đọc lịch của bạn làm ví dụ. Bạn chỉ gõ mật khẩu ở trang của dịch vụ lịch. Ứng dụng nhận về một **code**, là mã dùng một lần, rồi đổi code lấy token. Cách này tên là **authorization code**.

```sequence
b: Trình duyệt
s: Ứng dụng ghi chú
l: Dịch vụ lịch
b -> s: bấm Nối với lịch
s -> s: tạo state và mã bí mật
s --> b: chuyển sang dịch vụ lịch
b -> l: đăng nhập, bấm Đồng ý
l --> b: quay về, kèm code và state
b -> s: code và state
s -> s: state có khớp không?
s -> l: code và mã bí mật
l --> s: access token
caption: Mật khẩu chỉ đi tới dịch vụ lịch. Token không đi qua trình duyệt.
```

- **state** là chuỗi ngẫu nhiên gắn với trình duyệt đang bấm nút. Lượt quay về phải mang lại đúng chuỗi đó. Nhờ vậy, kẻ xấu không lừa được ứng dụng nối tài khoản của bạn với lịch của hắn.
- **PKCE** là cách dùng mã bí mật. Lúc đi, ứng dụng chỉ gửi bản băm, tức là chuỗi tính ra từ mã mà không tính ngược lại được. Lúc đổi code mới gửi mã gốc. Ai nhặt được code cũng không đổi được, vì thiếu mã gốc.

## OAuth2 khác OpenID Connect

| | OAuth2 | OpenID Connect |
|---|---|---|
| Trả lời câu hỏi | Ứng dụng này **được làm gì**? | Người dùng này **là ai**? |
| Nhận về | Access token | Thêm **ID token**, là JWT ghi người vừa đăng nhập |
| Ví dụ | Cho ứng dụng đọc lịch | Nút "Đăng nhập bằng Google" |

OpenID Connect là phần thêm vào OAuth2, các bước gần như giống hệt.

## Ví dụ

Người dùng số 7 đăng nhập vào một trang blog và nhận một JWT. Lệnh dưới đây đọc payload của nó mà không cần khóa nào:

```bash
node -p 'JSON.parse(Buffer.from(process.argv[1].split(".")[1], "base64url"))' "$TOKEN"
```

```text
{
  iss: 'https://login.example.com',
  sub: '7',
  aud: 'https://api.example.com',
  exp: 1798362000
}
```

`sub` là mã người dùng. `exp` là số giây tính từ đầu năm 1970, ở đây là 9 giờ sáng ngày 27/12/2026 theo giờ UTC.

API của blog kiểm tra chữ ký, so `iss` và `aud` với giá trị đã cấu hình, rồi so `exp` với giờ hiện tại. Đúng hết mới coi đây là người dùng 7, sai một mục thì trả mã 401.

## Khi nào dùng

- **JWT:** nhiều dịch vụ cùng cần biết người gọi là ai.
- **OAuth2:** cần dữ liệu của người dùng ở nơi khác.
- **OpenID Connect:** đăng nhập bằng Google, hoặc nhiều ứng dụng chung một tài khoản.

**Chưa cần JWT** khi chỉ có một trang web và một database. Session, tức là phiên đăng nhập ghi ở máy chủ, đơn giản hơn và đăng xuất có hiệu lực ngay, xem [Đăng nhập và phân quyền](/backend/dang-nhap-va-phan-quyen).

## Khi đã quen

### Đánh đổi

| | Được | Mất |
|---|---|---|
| JWT | Nhiều dịch vụ tự kiểm tra được | Không hủy ngay được |
| Đăng nhập qua bên khác | Không phải giữ mật khẩu | Phụ thuộc bên đó |

### Phát hiện refresh token bị trộm

Kẻ trộm dùng refresh token R1 trước và nhận về R2. Sau đó ứng dụng thật cũng gửi R1. Nơi phát thấy R1 đã dùng rồi, không biết ai là thật, nên **hủy luôn R2** và bắt đăng nhập lại.

- Người dùng không quay lại thì vụ trộm không lộ ra. Vì vậy vẫn cần một hạn tổng mà xoay vòng không cộng thêm.
- Hai tab cùng xin token mới trông giống hệt một vụ trộm. Mỗi lúc chỉ để một request làm mới.

### Những lỗi hay gặp

- **Chỉ đọc payload mà không kiểm tra chữ ký**, như lệnh ở phần ví dụ.
- **Để token tự chọn kiểu chữ ký.** API phải cố định thuật toán được chấp nhận, và không nhận `none`.
- **Khóa ký là một từ dễ đoán.** Với HS256, dùng ít nhất 32 byte ngẫu nhiên.
- **Nhận ra người dùng bằng email.** Email có thể đổi chủ. Hãy lưu cặp `iss` và `sub`.
- **Làm theo hướng dẫn cũ.** [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700.html) (năm 2025) khuyên bỏ cách trả token ngay trên địa chỉ trang (implicit), cấm đưa mật khẩu cho ứng dụng, và khuyên dùng PKCE cả khi ứng dụng có máy chủ.
- **Để token trong trình duyệt.** Khi có dữ liệu cá nhân, [RFC 10017](https://www.rfc-editor.org/rfc/rfc10017.html) (năm 2026) khuyên giữ token ở máy chủ, trình duyệt chỉ cầm cookie phiên, xem [Bảo mật cơ bản](/system-design/bao-mat#để-token-ở-đâu).

## Tự kiểm tra

<details>
<summary>1. Để số điện thoại trong JWT có sao không, khi token đã có chữ ký?</summary>

Có. Chữ ký chỉ giúp phát hiện token bị sửa, còn ai cầm token cũng đọc được nội dung. Chỉ để mã người dùng trong đó.
</details>

<details>
<summary>2. Người dùng đã đăng xuất, nhưng access token cũ vẫn gọi được API. Có phải lỗi không?</summary>

Không, đó là cái giá của việc API tự kiểm tra. Không chấp nhận được độ trễ đó thì rút ngắn hạn, hoặc dùng session.
</details>

<details>
<summary>3. Dùng access token đọc lịch làm bằng chứng người dùng đã đăng nhập được không?</summary>

Không. Token đó chỉ nói ứng dụng được phép đọc lịch. Hãy dùng OpenID Connect và kiểm tra ID token.
</details>
