---
title: "Proxy"
description: "Đặt một object đại diện có cùng interface trước object thật, để kiểm soát việc truy cập."
hint: "kiểm soát truy cập"
group: "structural"
order: 12
stage: 2
---

## Vấn đề

`ProductService` đọc dữ liệu chậm. Bạn muốn thêm cache nhưng không muốn trộn code cache vào logic nghiệp vụ, cũng không muốn sửa các nơi đang gọi.

## Ý tưởng

Viết một class cùng implement `ProductService`, giữ object thật bên trong. Nó quyết định có gọi object thật hay không. Vì cùng interface nên bên gọi không nhận ra sự khác biệt.

Các loại proxy hay gặp:

- **Caching proxy:** trả kết quả đã lưu.
- **Protection proxy:** kiểm tra quyền trước khi cho gọi.
- **Virtual proxy:** trì hoãn tạo object nặng đến khi cần.
- **Remote proxy:** đại diện cho object ở máy khác.

## Các vai

- **Subject:** interface `ProductService`.
- **Real Subject:** `DatabaseProductService`.
- **Proxy:** `CachingProductProxy`.

## Ví dụ

```java
// ProxyDemo.java
import java.util.HashMap;
import java.util.Map;

class ProxyDemo {
    public static void main(String[] args) {
        ProductService service = new CachingProductProxy(new DatabaseProductService());
        System.out.println(service.findName(1));
        System.out.println(service.findName(1)); // lần hai lấy từ cache
        System.out.println(service.findName(2));
    }
}

interface ProductService {
    String findName(int id);
}

class DatabaseProductService implements ProductService {
    public String findName(int id) {
        System.out.println("  Truy vấn database, id=" + id);
        return "Sản phẩm " + id;
    }
}

class CachingProductProxy implements ProductService {
    private final ProductService target;
    private final Map<Integer, String> cache = new HashMap<>();

    CachingProductProxy(ProductService target) { this.target = target; }

    public String findName(int id) { return cache.computeIfAbsent(id, target::findName); }
}
```

```text
  Truy vấn database, id=1
Sản phẩm 1
Sản phẩm 1
  Truy vấn database, id=2
Sản phẩm 2
```

**Dynamic proxy.** Nếu muốn ghi log cho 50 interface thì không cần viết 50 class. JDK tạo được proxy lúc chạy, mọi lời gọi đều đi qua một `InvocationHandler`:

```java
// DynamicProxyDemo.java
import java.lang.reflect.InvocationHandler;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Proxy;

class DynamicProxyDemo {
    public static void main(String[] args) {
        Greeter greeter = withLogging(Greeter.class, name -> "Chào " + name);
        System.out.println(greeter.greet("An"));
    }

    static <T> T withLogging(Class<T> type, T target) {
        InvocationHandler handler = (proxy, method, args) -> {
            System.out.println("Trước " + method.getName());
            try {
                Object result = method.invoke(target, args);
                System.out.println("Sau " + method.getName());
                return result;
            } catch (InvocationTargetException e) {
                throw e.getCause(); // trả lại đúng exception gốc
            }
        };
        return type.cast(Proxy.newProxyInstance(
                type.getClassLoader(), new Class<?>[] {type}, handler));
    }
}

interface Greeter {
    String greet(String name);
}
```

```text
Trước greet
Sau greet
Chào An
```

**So với Decorator và Adapter:** cả ba đều bọc một object khác.

| | Interface | Mục đích |
|---|---|---|
| Adapter | Đổi sang interface khác | Làm cho khớp |
| Decorator | Giữ nguyên | Thêm tính năng, thường xếp chồng nhiều lớp |
| Proxy | Giữ nguyên | Kiểm soát truy cập, có thể không gọi object thật |

Code của Decorator và Proxy có thể **giống hệt nhau**, nên đừng cố phân biệt bằng cấu trúc. Hãy hỏi mục đích: lớp bọc để *thêm tính năng* cho kết quả, hay để *quyết định có và khi nào chạm tới object thật*?

Cache nằm ngay ranh giới. Ở đây nó được gọi là Proxy vì quyết định có truy vấn database hay không. Nếu bạn xem nó là một lớp tính năng xếp chồng cùng log và retry, gọi là Decorator cũng không sai.

## Khi nào dùng

- Cần thêm cache, phân quyền, log, lazy loading mà không sửa class gốc.
- Cần đại diện cho một thứ ở xa hoặc tốn kém khi khởi tạo.

## Khi nào không nên dùng

- Class gốc là của bạn, và việc cần thêm chính là nghiệp vụ của nó. Viết thẳng vào đó.
- Độ trễ hoặc hành vi ẩn làm người đọc bối rối, ví dụ một getter đơn giản lại âm thầm gọi mạng.

## Trong thực tế

- Spring AOP dùng proxy cho `@Transactional`, `@Cacheable`, `@Async`.
- Hibernate dùng proxy cho quan hệ lazy: dữ liệu chỉ được nạp khi bạn truy cập.

**Bẫy tự gọi trong Spring.** Ở chế độ proxy mặc định, giao dịch chỉ được mở khi lời gọi đi *qua proxy*. Gọi method trong cùng class là gọi thẳng `this`, nên annotation của method được gọi bị bỏ qua:

```text
@Service
class OrderService {
    void importAll(List<Order> orders) {
        orders.forEach(this::saveOne);   // gọi qua this, bỏ qua proxy
    }

    @Transactional
    public void saveOne(Order order) { ... }   // annotation này bị bỏ qua
}
```

"Bị bỏ qua" không có nghĩa là chắc chắn không có transaction:

- `importAll` không chạy trong transaction nào: `saveOne` cũng không có transaction.
- `importAll` đang chạy trong một transaction: `saveOne` chạy chung transaction đó. Các thiết lập riêng của `saveOne`, như `REQUIRES_NEW`, không có hiệu lực.

Cách xử lý thường gặp: chuyển `saveOne` sang một bean khác, hoặc dùng `TransactionTemplate`.

## Bài tập

1. Viết `DocumentService` với `read()` và `delete()`. Tạo protection proxy chỉ cho `ADMIN` gọi `delete()`.
2. Dùng dynamic proxy để đo thời gian chạy của mọi method trong một interface.
