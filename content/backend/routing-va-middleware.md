---
title: "Routing và middleware"
seoTitle: "Routing và middleware là gì? Thứ tự chạy và lỗi hay gặp"
description: "Routing chọn hàm xử lý cho mỗi request, middleware là các lớp bọc quanh hàm đó. Bài giải thích chúng chạy theo thứ tự nào."
hint: "chọn đúng hàm, các lớp bọc ngoài"
group: "application"
order: 30
stage: 2
---

## Khái niệm

**Routing** là việc chọn hàm nào sẽ xử lý một request, dựa vào method và đường dẫn. Request là yêu cầu mà trình duyệt hay ứng dụng gửi tới máy chủ. Hàm được chọn gọi là **handler**.

**Middleware** là hàm chạy trước và sau handler, dùng cho những việc mà nhiều API cùng cần: ghi log (nhật ký), kiểm tra đăng nhập, bắt lỗi. Nhờ có nó, việc chung chỉ viết một lần, và API mới thêm vào cũng tự có.

## Một request đi qua những đâu

```flow
c: Phía gọi (client) @ 0,0
l*: Ghi log (service) @ 1,0
a*: Đăng nhập (service) @ 2,0
h: Handler (service) @ 3,0
x: Trả lỗi 401 (service) @ 2,1 | chưa đăng nhập
c -> l
l -> a
a -> h
a -> x
caption: Request đi qua từng lớp middleware rồi mới tới handler. Lớp nào cũng có quyền dừng nó lại.
```

1. Request đi qua từng middleware, từ ngoài vào trong.
2. Handler xử lý và tạo ra phản hồi.
3. Phản hồi đi ngược qua các middleware đó, từ trong ra ngoài.

Bước chọn route nằm trước hay sau middleware là tùy framework.

## Route gồm những phần nào

Một **route** là một dòng khai báo gồm ba phần:

| Phần | Nghĩa là | Ví dụ |
|---|---|---|
| Method | Hành động: `GET` để xem, `POST` để tạo, `DELETE` để xóa | `GET` |
| Đường dẫn | Địa chỉ của thứ cần xử lý | `/posts/{id}` |
| Handler | Hàm sẽ chạy | hàm xem bài viết |

Phần `{id}` là **tham số đường dẫn**, tức là chỗ thay đổi theo từng request:

| Request | Route khớp | `id` |
|---|---|---|
| `GET /posts` | `GET /posts` | không có |
| `GET /posts/7` | `GET /posts/{id}` | 7 |
| `GET /posts/7/comments` | `GET /posts/{id}/comments` | 7 |
| `GET /post` | Không có, trả 404 | |

Tham số do người ngoài gõ vào, nên vẫn phải kiểm tra, xem [Kiểm tra đầu vào](/backend/kiem-tra-dau-vao).

## Thứ tự khai báo route

Đường dẫn `/posts/new` khớp với cả hai route `/posts/new` và `/posts/{id}`. Chọn cái nào tùy framework:

- **Khớp đầu tiên:** dò từ trên xuống, gặp dòng khớp là dừng. Nếu `/posts/{id}` đứng trên, nó nhận mất request, với `id` là chữ "new".
- **Cụ thể nhất:** `/posts/new` thắng, dù khai báo trước hay sau.

Cách an toàn cho cả hai loại là **viết đường dẫn cụ thể trước**, đường dẫn có tham số sau.

## Middleware hoạt động ra sao

Middleware là một hàm bọc quanh hàm kế tiếp. Nó làm được ba việc:

1. Làm gì đó **trước** khi cho request đi tiếp.
2. Cho đi tiếp, hoặc **dừng sớm** và trả lời luôn.
3. Làm gì đó **sau** khi phía trong đã trả lời, ví dụ ghi lại mất bao lâu.

Lớp này bọc lớp kia, nên thứ tự rất quan trọng. Đây là thứ tự hay dùng, từ ngoài vào trong:

| Lớp | Vì sao đứng ở đây |
|---|---|
| 1. Ghi log | Ở ngoài cùng nên thấy mọi request, kể cả request bị chặn |
| 2. Bắt lỗi | Lỗi bất ngờ ở bên trong thành phản hồi 500 gọn gàng, và log thấy được mã đó |
| 3. [Giới hạn tần suất](/system-design/rate-limiting) | Chặn người gửi quá nhiều trước khi tốn công làm gì khác |
| 4. Kiểm tra đăng nhập | Handler phía trong luôn biết người gọi là ai |

## Việc gì không nên đặt ở middleware

Tự hỏi: *việc này có giống nhau ở hầu hết API không?* Không thì để chỗ khác.

| Việc | Nên đặt ở |
|---|---|
| Quy tắc riêng, như "tiêu đề không được trùng" | Phần nghiệp vụ, xem [Tổ chức code](/backend/to-chuc-code) |
| Bài viết này có phải của người đang sửa không | Câu truy vấn, xem [Đăng nhập và phân quyền](/backend/dang-nhap-va-phan-quyen) |
| Trường `email` có đúng dạng không | Chỗ đọc đầu vào của API đó |

## Ví dụ

API xem trang cá nhân `/me` có hai lớp: ghi log ở ngoài, kiểm tra đăng nhập ở trong. Chương trình gọi nó hai lần, lần đầu là An đã đăng nhập, lần sau là người chưa đăng nhập.

Mỗi middleware nhận hàm kế tiếp và trả về một hàm mới bọc quanh nó. Hãy để ý phần in ra: dòng "ra" luôn nằm cuối, và ở lần thứ hai handler không chạy.

```java
// MiddlewareDemo.java
class MiddlewareDemo {
    record Request(String path, String user) {}
    interface Handler { String handle(Request request); }

    // [chính]
    static Handler withLog(Handler next) {
        return request -> {
            System.out.println("log: vào " + request.path());
            String reply = next.handle(request);
            System.out.println("log: ra " + reply);
            return reply;
        };
    }
    // [/chính]

    static Handler withAuth(Handler next) {
        return request -> {
            System.out.println("đăng nhập: kiểm tra");
            return request.user() == null ? "401" : next.handle(request);
        };
    }

    public static void main(String[] args) {
        Handler showProfile = request -> {
            System.out.println("handler: trang của " + request.user());
            return "200";
        };
        // [chính]
        Handler app = withLog(withAuth(showProfile));
        // [/chính]
        app.handle(new Request("/me", "An"));
        System.out.println("---");
        app.handle(new Request("/me", null));
    }
}
```

```text
log: vào /me
đăng nhập: kiểm tra
handler: trang của An
log: ra 200
---
log: vào /me
đăng nhập: kiểm tra
log: ra 401
```

```typescript
// middleware-demo.ts
type Request = { path: string; user?: string };
type Handler = (request: Request) => string;

// [chính]
const withLog = (next: Handler): Handler => (request) => {
  console.log(`log: vào ${request.path}`);
  const reply = next(request);
  console.log(`log: ra ${reply}`);
  return reply;
};
// [/chính]

const withAuth = (next: Handler): Handler => (request) => {
  console.log('đăng nhập: kiểm tra');
  return request.user === undefined ? '401' : next(request);
};

const showProfile: Handler = (request) => {
  console.log(`handler: trang của ${request.user}`);
  return '200';
};

// [chính]
const app = withLog(withAuth(showProfile));
// [/chính]

app({ path: '/me', user: 'An' });
console.log('---');
app({ path: '/me' });
```

```text
log: vào /me
đăng nhập: kiểm tra
handler: trang của An
log: ra 200
---
log: vào /me
đăng nhập: kiểm tra
log: ra 401
```

```python
# middleware_demo.py
# [chính]
def with_log(next_handler):
    def handle(request):
        print(f"log: vào {request['path']}")
        reply = next_handler(request)
        print(f"log: ra {reply}")
        return reply
    return handle
# [/chính]


def with_auth(next_handler):
    def handle(request):
        print("đăng nhập: kiểm tra")
        return next_handler(request) if request["user"] else "401"
    return handle


def show_profile(request):
    print(f"handler: trang của {request['user']}")
    return "200"


# [chính]
app = with_log(with_auth(show_profile))
# [/chính]

app({"path": "/me", "user": "An"})
print("---")
app({"path": "/me", "user": None})
```

```text
log: vào /me
đăng nhập: kiểm tra
handler: trang của An
log: ra 200
---
log: vào /me
đăng nhập: kiểm tra
log: ra 401
```

```php
<?php
// middleware-demo.php
declare(strict_types=1);

// [chính]
function withLog(callable $next): callable
{
    return function (array $request) use ($next): string {
        echo "log: vào {$request['path']}\n";
        $reply = $next($request);
        echo "log: ra $reply\n";
        return $reply;
    };
}
// [/chính]

function withAuth(callable $next): callable
{
    return function (array $request) use ($next): string {
        echo "đăng nhập: kiểm tra\n";
        return $request['user'] === null ? '401' : $next($request);
    };
}

function showProfile(array $request): string
{
    echo "handler: trang của {$request['user']}\n";
    return '200';
}

// [chính]
$app = withLog(withAuth(showProfile(...)));
// [/chính]

$app(['path' => '/me', 'user' => 'An']);
echo "---\n";
$app(['path' => '/me', 'user' => null]);
```

```text
log: vào /me
đăng nhập: kiểm tra
handler: trang của An
log: ra 200
---
log: vào /me
đăng nhập: kiểm tra
log: ra 401
```

## Khi nào dùng

- **Routing:** mọi backend đều có, framework làm sẵn.
- **Middleware:** ghi log, bắt lỗi, kiểm tra đăng nhập, giới hạn tần suất. Framework thường có sẵn, hãy tìm trước khi tự viết.

**Chưa cần middleware** khi chỉ một hai API dùng tới việc đó. Gọi một hàm bình thường ở đầu handler dễ đọc hơn.

## Khi đã quen

### Đánh đổi

| Được | Mất |
|---|---|
| Việc chung viết một lần | Đọc handler không thấy hết chuyện đã xảy ra |
| Chặn sớm, đỡ tốn tài nguyên | Mỗi lớp làm chậm **mọi** request thêm một chút |

### Tên gọi ở các framework

| Framework | Lớp bọc tên là | Thứ tự chạy | Chọn route |
|---|---|---|---|
| Spring MVC | Filter, interceptor | `@Order` của filter | Cụ thể nhất |
| Express | Middleware | Theo dòng code | Khớp đầu tiên |
| FastAPI | Middleware, dependency | Thêm **sau** thì nằm **ngoài** | Khớp đầu tiên |
| Django | Middleware | Danh sách `MIDDLEWARE`, từ trên xuống | Khớp đầu tiên |
| Laravel | Middleware | Lớp toàn cục trước, lớp của route sau | Khớp đầu tiên |
| ASP.NET Core | Middleware | Theo dòng code trong `Program.cs` | Cụ thể nhất |

### Những lỗi hay gặp

- **Quên gọi lớp kế tiếp.** Handler không bao giờ chạy. Ở Express, request sẽ treo nếu middleware cũng không trả lời.
- **Tự so chuỗi đường dẫn để chặn.** Express mặc định coi `/Admin` và `/admin` là một, còn phép so chuỗi thì không, nên người lạ lách qua được. Hãy gắn lớp kiểm tra vào cả nhóm route.
- **Lỗi CORS chỉ vì thứ tự.** CORS là cơ chế của trình duyệt khi trang gọi API ở địa chỉ khác. Lớp CORS phải đứng trước lớp đăng nhập, xem [Cookie và CORS](/backend/cookie-va-cors).

## Tự kiểm tra

<details>
<summary>1. Mở `/posts/new` thì báo lỗi "id phải là số". Nghi gì trước?</summary>

Route `/posts/{id}` được khai báo trước nên đã nhận mất request. Chuyển `/posts/new` lên trên.
</details>

<details>
<summary>2. Người dùng báo bị từ chối vì chưa đăng nhập, nhưng log không có dòng nào. Vì sao?</summary>

Lớp kiểm tra đăng nhập có thể đang nằm ngoài lớp ghi log. Nó dừng sớm nên request không tới được chỗ ghi. Đưa ghi log ra ngoài cùng.
</details>

<details>
<summary>3. Quy tắc "tiêu đề bài viết không được trùng" có nên viết thành middleware không?</summary>

Không. Chỉ API tạo và sửa bài cần nó. Hơn nữa, bài được thêm từ một việc chạy nền không đi qua middleware, nên sẽ thoát quy tắc.
</details>
