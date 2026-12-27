---
title: "Cookie và CORS"
seoTitle: "Cookie và CORS là gì? SameSite, CSRF, preflight và cách sửa lỗi CORS"
description: "Trình duyệt tự gửi gì kèm theo request, chặn trang nào đọc phản hồi, và cách đọc một lỗi CORS thay vì thử mò từng header."
hint: "trình duyệt gửi gì, chặn gì"
group: "foundation"
order: 50
stage: 4
---

## Khái niệm

**Cookie** là một mẩu dữ liệu nhỏ mà server gửi cho trình duyệt giữ. Các lần sau, trình duyệt tự gửi kèm nó khi gọi tới server đó. Cookie hay dùng để nhớ ai đã đăng nhập.

**Origin** là nguồn gốc của một trang, gồm giao thức, tên miền và cổng. `https://a.com` và `https://b.com` là hai origin khác nhau.

**Same-origin policy** là quy tắc của trình duyệt: trang ở origin này không đọc được dữ liệu trả về từ origin khác.

**CORS** là cách server cho phép ngoại lệ, bằng cách ghi trong header những origin nào được đọc.

**CSRF** là kiểu tấn công lợi dụng việc trình duyệt tự gửi cookie: một trang xấu khiến trình duyệt của bạn gửi request tới trang mà bạn đang đăng nhập.

## Vấn đề thực tế

Trang bán vé chạy ở `https://ve.example`, API chạy ở `https://api.ve.example`. Bạn gọi API bằng `curl` thì được. Mở trang web lên thì console báo:

```text
Access to fetch at 'https://api.ve.example/bookings' from origin
'https://ve.example' has been blocked by CORS policy
```

Bạn tìm trên mạng, thêm `Access-Control-Allow-Origin: *`, lỗi biến mất. Hôm sau trang cần gửi cookie đăng nhập, và lỗi quay lại với một câu khác.

Máy chủ không hỏng. Trình duyệt đang áp dụng những quy tắc mà `curl` không có.

## Cách giải quyết

Trình duyệt mở nhiều trang cùng lúc, trong đó có trang xấu. Nó phải trả lời hai câu hỏi **tách rời nhau**:

| Câu hỏi | Do thứ gì quyết định |
|---|---|
| Request này có được gửi kèm cookie không? | Thuộc tính của cookie, nhất là `SameSite` |
| JavaScript của trang này có được đọc phản hồi không? | Same-origin policy, và CORS để nới ra |

Phần lớn nhầm lẫn đến từ việc trộn hai câu này làm một.

## Cookie đi qua header

HTTP không nhớ request trước là của ai. Cookie giải quyết việc đó bằng hai header:

```http
HTTP/1.1 200 OK
Set-Cookie: session=k3f9; Max-Age=3600; Path=/; HttpOnly; Secure; SameSite=Lax
```

Từ đó, trình duyệt **tự gắn** cookie vào các request phù hợp, bạn không phải viết dòng code nào:

```http
GET /bookings HTTP/1.1
Host: api.ve.example
Cookie: session=k3f9
```

Chiều đi lên chỉ có tên và giá trị, không có các thuộc tính. Người dùng cũng sửa được cookie của chính họ. Vì vậy đừng lưu `role=admin` trong đó, chỉ lưu một mã phiên ngẫu nhiên rồi tra ở máy chủ. Chọn session hay JWT thì xem [Bảo mật cơ bản](/system-design/bao-mat#session-và-jwt).

| Thuộc tính | Tác dụng | Điều hay hiểu nhầm |
|---|---|---|
| `HttpOnly` | JavaScript không đọc được cookie | Cookie vẫn được gửi theo `fetch`. Mã độc trong trang không lấy được phiên, nhưng vẫn gọi được API |
| `Secure` | Chỉ gửi qua HTTPS, trừ `localhost` | Không mã hóa nội dung cookie ở máy người dùng |
| `Domain` | Cho cả tên miền con nhận cookie | Bỏ trống mới là chặt nhất: chỉ đúng máy chủ đã đặt nhận lại |
| `Max-Age` | Số giây cookie còn sống | Bỏ trống thì cookie thường mất khi đóng trình duyệt |

`SameSite` quyết định cookie có đi theo request bắt đầu từ **site khác** hay không:

| Giá trị | Bấm link từ site khác sang | Site khác gửi form `POST` hoặc gọi `fetch` |
|---|---|---|
| `Strict` | Không gửi | Không gửi |
| `Lax` | Có gửi | Không gửi |
| `None` (phải có `Secure`) | Có gửi | Có gửi |

Luôn ghi rõ giá trị. Khi bỏ trống, có trình duyệt coi là `Lax`, có trình duyệt thì không. Với `None`, một số trình duyệt vẫn chặn cookie của bên thứ ba.

## Vì sao có CSRF

Cookie được gắn tự động, nên trang xấu có thể mượn nó. An đang đăng nhập trang bán vé, rồi mở một trang lạ. Nếu cookie phiên đặt `SameSite=None`:

```sequence
x: Trang lạ
b: Trình duyệt
s: api.ve.example
x -> b: tự gửi form hủy đơn 55
b -> s: POST kèm cookie của An
s -> s: là An
warn b,s: An không hề bấm nút nào
s --> b: đã hủy
caption: Trang lạ không đọc được cookie, nhưng trình duyệt vẫn gửi cookie hộ nó.
```

Đây là **CSRF**. Cách chống, dùng nhiều lớp cùng lúc:

- Đặt `SameSite=Lax` hoặc `Strict`.
- Không thay đổi dữ liệu bằng `GET`, vì `Lax` vẫn gửi cookie khi bấm link.
- Với thao tác quan trọng, kiểm tra thêm **CSRF token**: một giá trị khó đoán do máy chủ đặt vào trang và phải được gửi lại. Trang lạ không đọc được giá trị này. Nhiều framework có sẵn, đừng tắt nó cho hết lỗi.

`SameSite` không đủ khi đứng một mình. Nó tin mọi tên miền con cùng site, nên một tên miền con bị chiếm là qua được.

## Same-origin policy

**Origin** gồm ba phần: giao thức, tên máy chủ, cổng. Khác một phần là khác origin. So với `https://ve.example`:

| Địa chỉ | Cùng origin? |
|---|---|
| `https://ve.example/events` | Có, đường dẫn không tính |
| `https://api.ve.example` | Không, khác tên máy chủ |
| `http://ve.example` | Không, khác giao thức |
| `https://ve.example:8443` | Không, khác cổng |

Khi làm trên máy mình, `http://localhost:3000` và `http://localhost:8080` cũng là hai origin.

**Site** thì rộng hơn: `ve.example` và `api.ve.example` khác origin nhưng cùng site. Cookie `SameSite=Lax` vì vậy vẫn đi từ trang tới API được, còn CORS thì vẫn cần.

Mặc định, JavaScript **không đọc được** phản hồi từ origin khác. Nếu không có luật này, trang lạ chỉ cần gọi API là đọc được danh sách đơn của An. Nhưng việc **gửi** thì thường không bị cấm: link, form và ảnh vẫn chạy qua lại giữa các origin. Đó là lý do CSRF tồn tại dù đã có same-origin policy.

## CORS và preflight

**CORS** là cách máy chủ nói với trình duyệt: "origin này được đọc phản hồi của tôi". Trình duyệt gửi `Origin`, máy chủ trả lời bằng `Access-Control-Allow-Origin`.

Với những request mà form HTML vốn đã gửi được (`GET`, hoặc `POST` với dữ liệu kiểu form), trình duyệt gửi luôn rồi mới xét có cho đọc không. Các request khác phải **hỏi trước** bằng `OPTIONS`, gọi là **preflight**. Hay gặp nhất là khi có:

- Method `PUT`, `PATCH`, `DELETE`.
- `Content-Type: application/json`.
- Header `Authorization` hoặc header tự đặt.

```sequence
b: Trình duyệt
api: api.ve.example
b -> api: OPTIONS /bookings
note b,api: Hỏi: ve.example được POST kèm content-type không?
api --> b: 204, cho phép
b -> api: POST /bookings kèm cookie
api -> api: tạo đơn
api --> b: 201 và Allow-Origin
b -> b: cho JavaScript đọc
caption: Preflight không mang theo cookie. Cả hai phản hồi đều phải có header CORS.
```

Phần header của lượt hỏi và trả lời:

```http
OPTIONS /bookings HTTP/1.1
Host: api.ve.example
Origin: https://ve.example
Access-Control-Request-Method: POST
Access-Control-Request-Headers: content-type

HTTP/1.1 204 No Content
Access-Control-Allow-Origin: https://ve.example
Access-Control-Allow-Methods: GET, POST, DELETE
Access-Control-Allow-Headers: Content-Type
Access-Control-Allow-Credentials: true
Access-Control-Max-Age: 600
Vary: Origin
```

`Access-Control-Max-Age` cho trình duyệt nhớ câu trả lời, ở đây là 10 phút, để đỡ một vòng đi về cho mỗi request.

Muốn gửi cookie sang origin khác thì cần **cả hai phía** đồng ý: trang gọi `fetch(url, { credentials: 'include' })`, máy chủ trả `Access-Control-Allow-Credentials: true`.

## Đọc một lỗi CORS

JavaScript chỉ biết là request thất bại. Lý do nằm ở console, nên hãy đọc hết câu. Đây là phần quan trọng trong thông báo của Chrome, trình duyệt khác viết hơi khác:

| Console nói | Nguyên nhân thường gặp |
|---|---|
| `No 'Access-Control-Allow-Origin' header is present` | Chưa cấu hình, origin không có trong danh sách, hoặc máy chủ trả lỗi 500 mà trang lỗi không có header CORS |
| `that is not equal to the supplied origin` | Máy chủ luôn trả một origin cố định, khác với trang đang gọi |
| `preflight ... does not have HTTP ok status` | `OPTIONS` bị trả 401, 404 hoặc 405. Hay gặp khi bước kiểm tra đăng nhập chạy trước CORS |
| `Request header field ... is not allowed` | Thiếu tên header đó trong `Access-Control-Allow-Headers` |
| `Method ... is not allowed` | Thiếu method trong `Access-Control-Allow-Methods` |
| `must not be the wildcard '*'` | Dùng `*` cùng với cookie |
| `contains multiple values` | Cả ứng dụng và proxy cùng thêm header |

Sau đó hỏi thử bằng tay để tách lỗi máy chủ khỏi lỗi trang web:

```bash
curl -i -X OPTIONS https://api.ve.example/bookings \
  -H 'Origin: https://ve.example' \
  -H 'Access-Control-Request-Method: POST' \
  -H 'Access-Control-Request-Headers: content-type'
```

`curl` không chặn gì cả, nó chỉ cho bạn thấy các header mà trình duyệt sẽ xét.

## CORS không bảo vệ API

CORS **nới** một luật của trình duyệt. Nó không thêm lớp bảo vệ nào cho máy chủ:

- `curl`, app mobile và script không áp dụng luật này. Ai cũng gọi được API.
- Với request không cần preflight, máy chủ **đã xử lý xong** khi trình duyệt chặn. Thứ bị chặn là việc đọc phản hồi. Đơn có thể đã được tạo.

Bảo vệ API vẫn là việc của đăng nhập, phân quyền và [giới hạn tần suất](/system-design/rate-limiting).

## Bẫy `*` cùng credentials

`Access-Control-Allow-Origin: *` nghĩa là trang nào cũng đọc được. Nó hợp với dữ liệu công khai, như danh sách sự kiện. Khi request mang cookie, trình duyệt **từ chối** `*` và đòi một origin cụ thể.

Cách "sửa" nguy hiểm là chép nguyên `Origin` của request vào phản hồi, kèm `Allow-Credentials: true`. Lỗi biến mất, và mọi trang lạ được phép đọc dữ liệu bằng phiên của người dùng. Cách đúng:

1. Giữ một danh sách origin được phép.
2. So sánh **bằng nhau hoàn toàn**. Kiểm tra "kết thúc bằng `ve.example`" sẽ cho qua cả `https://xve.example`.
3. Có trong danh sách thì trả lại đúng origin đó, kèm `Vary: Origin` để cache không đưa nhầm phản hồi của origin này cho origin khác.

## Đánh đổi

| Cách đặt | Được | Mất |
|---|---|---|
| Trang và API cùng origin, qua một proxy | Không cần CORS, cookie đơn giản | Proxy phải chia đường dẫn, ví dụ `/api` |
| API ở tên miền con | Triển khai riêng từng phần | Phải cấu hình CORS, thêm preflight |

## Khi nào dùng

- Trang web và API nằm ở hai origin, và bạn biết rõ những origin nào cần gọi.
- API công khai, không dùng cookie: `*` là đủ.

## Khi nào chưa cần

- Trang và API đặt được sau cùng một tên miền.
- Chỉ có máy chủ gọi máy chủ. Không có trình duyệt thì không có CORS.

## Tự kiểm tra

<details>
<summary>1. API trả `Access-Control-Allow-Origin` đúng, nhưng vẫn không thấy cookie đi kèm `fetch`. Kiểm tra gì?</summary>

Trang đã đặt `credentials: 'include'` chưa, và máy chủ có trả `Access-Control-Allow-Credentials: true` không. Sau đó xem cookie: `SameSite` có cho gửi từ site này không, có `Secure` mà đang chạy HTTP không, `Domain` và `Path` có khớp không.
</details>

<details>
<summary>2. Đã giới hạn CORS chỉ cho `https://ve.example`. Có chống được CSRF chưa?</summary>

Chưa. Form từ trang lạ không cần preflight, nên request vẫn tới máy chủ kèm cookie nếu `SameSite` cho phép. CORS chỉ ngăn trang lạ đọc phản hồi. Cần `SameSite` và CSRF token.
</details>

<details>
<summary>3. API đang chạy tốt, bỗng một đường dẫn báo lỗi CORS, các đường dẫn khác thì không. Nghi gì trước?</summary>

Đường dẫn đó đang lỗi 500, và phản hồi lỗi không có header CORS. Mở tab Network xem mã trạng thái, rồi xem log máy chủ. Nên gắn header CORS cho mọi phản hồi, kể cả phản hồi lỗi.
</details>
