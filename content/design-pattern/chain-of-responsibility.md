---
title: "Chain of Responsibility"
description: "Cho yêu cầu đi qua một chuỗi bộ xử lý, mỗi bộ quyết định xử lý, chặn lại hay chuyển tiếp."
hint: "chuỗi xử lý"
group: "behavioral"
order: 14
stage: 2
---

## Vấn đề

Trước khi xử lý một request, bạn phải kiểm tra đăng nhập, giới hạn số lần gọi, rồi mới chạy nghiệp vụ. Nhồi hết vào một method thì khó thêm, bớt, đổi thứ tự, và không dùng lại được cho API khác.

## Ý tưởng

Mỗi bước kiểm tra là một class, giữ tham chiếu tới bước kế tiếp. Làm xong phần mình, nó chuyển tiếp hoặc dừng lại.

Có hai biến thể:

- **Chỉ một bộ xử lý nhận việc:** ví dụ đơn xin nghỉ được chuyển lên đến người đủ quyền duyệt.
- **Đường ống:** mọi bộ xử lý đều chạy, trừ khi có một bộ chặn lại. Filter của web hoạt động theo kiểu này.

## Các vai

- **Handler:** abstract class `Handler`, giữ `next`.
- **Concrete Handler:** `AuthHandler`, `RateLimitHandler`, `BusinessHandler`.
- **Client:** nơi ghép chuỗi và gửi request.

## Ví dụ

```java
// ChainDemo.java
import java.util.HashMap;
import java.util.Map;

class ChainDemo {
    public static void main(String[] args) {
        Handler chain = new AuthHandler(new RateLimitHandler(2, new BusinessHandler()));

        System.out.println(chain.handle(new Request("", "/orders")));
        System.out.println(chain.handle(new Request("an", "/orders")));
        System.out.println(chain.handle(new Request("an", "/profile")));
        System.out.println(chain.handle(new Request("an", "/orders")));
    }
}

record Request(String user, String path) {}

abstract class Handler {
    private final Handler next;

    Handler(Handler next) { this.next = next; }

    abstract String handle(Request request);

    protected String passOn(Request request) {
        if (next == null) return "404 Không có bộ xử lý";
        return next.handle(request);
    }
}

class AuthHandler extends Handler {
    AuthHandler(Handler next) { super(next); }

    @Override
    String handle(Request request) {
        if (request.user().isBlank()) return "401 Chưa đăng nhập"; // chặn lại
        return passOn(request);
    }
}

class RateLimitHandler extends Handler {
    private final int limit;
    private final Map<String, Integer> counts = new HashMap<>();

    RateLimitHandler(int limit, Handler next) {
        super(next);
        this.limit = limit;
    }

    @Override
    String handle(Request request) {
        int count = counts.merge(request.user(), 1, Integer::sum);
        if (count > limit) return "429 Gọi quá nhiều";
        return passOn(request);
    }
}

class BusinessHandler extends Handler {
    BusinessHandler() { super(null); }

    @Override
    String handle(Request request) { return "200 " + request.user() + " xem " + request.path(); }
}
```

```text
401 Chưa đăng nhập
200 an xem /orders
200 an xem /profile
429 Gọi quá nhiều
```

Thứ tự rất quan trọng. Nếu đặt `RateLimitHandler` trước `AuthHandler`, mọi request chưa đăng nhập sẽ bị đếm chung dưới một tên rỗng.

## Khi nào dùng

- Nhiều bước kiểm tra độc lập, cần thêm bớt hoặc đổi thứ tự.
- Bên gửi không cần biết ai sẽ xử lý yêu cầu.

## Khi nào không nên dùng

- Các bước cố định và ít: gọi lần lượt vài method dễ đọc hơn.
- Cần chắc chắn yêu cầu được xử lý nhưng chuỗi có thể đi hết mà không ai nhận. Khi đó phải có bộ xử lý mặc định ở cuối.

## Trong thực tế

- `Filter` của Servlet: gọi `chain.doFilter()` để chuyển tiếp, không gọi thì chặn lại.
- Spring Security xử lý bảo mật bằng một chuỗi filter.
- `java.util.logging.Logger` chuyển log lên logger cha.

## Bài tập

1. Duyệt chi phí: trưởng nhóm duyệt đến 5 triệu, trưởng phòng đến 50 triệu, giám đốc duyệt phần còn lại.
2. Thêm `LoggingHandler` in cả request và kết quả trả về. Nên đặt nó ở đâu trong chuỗi?
