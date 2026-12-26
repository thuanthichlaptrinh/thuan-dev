---
title: "Tổng hợp"
seoTitle: "Nên chọn design pattern nào? So sánh các cặp dễ nhầm"
description: "Chọn pattern theo vấn đề, phân biệt các cặp dễ nhầm, bài tập cuối khóa và câu hỏi phỏng vấn."
hint: "chọn pattern và phân biệt các cặp dễ nhầm"
group: "guide"
order: 24
stage: 4
---

## 1. Chọn pattern theo vấn đề

Bắt đầu từ vấn đề, đừng bắt đầu từ pattern.

| Bạn đang gặp | Xem xét |
|---|---|
| `if/else` chọn thuật toán hoặc công thức | [Strategy](/design-pattern/strategy) |
| `if/else` theo trạng thái lặp lại ở nhiều method | [State](/design-pattern/state) |
| Một sự kiện, nhiều nơi cần phản ứng | [Observer](/design-pattern/observer) |
| Constructor quá nhiều tham số, nhiều cái tùy chọn | [Builder](/design-pattern/builder) |
| Khung xử lý chung, nhưng loại object cần tạo do class con quyết định | [Factory Method](/design-pattern/factory-method) |
| Phải tạo nhiều object cùng một "bộ" khớp nhau | [Abstract Factory](/design-pattern/abstract-factory) |
| Tạo mới tốn kém, trong khi đã có object gần giống | [Prototype](/design-pattern/prototype) |
| Thêm tính năng theo nhiều tổ hợp mà không sửa class gốc | [Decorator](/design-pattern/decorator) |
| Thư viện ngoài có interface không khớp | [Adapter](/design-pattern/adapter) |
| Phải gọi nhiều class phức tạp để làm một việc | [Facade](/design-pattern/facade) |
| Cần cache, phân quyền hoặc tải chậm trước object thật | [Proxy](/design-pattern/proxy) |
| Dữ liệu dạng cây, muốn xử lý nhánh và lá như nhau | [Composite](/design-pattern/composite) |
| Hai chiều thay đổi độc lập làm số class nhân lên | [Bridge](/design-pattern/bridge) |
| Rất nhiều object giống nhau chiếm bộ nhớ | [Flyweight](/design-pattern/flyweight) |
| Các class con có cùng quy trình, khác vài bước | [Template Method](/design-pattern/template-method) |
| Cần undo, hàng đợi hoặc lịch sử thao tác | [Command](/design-pattern/command) |
| Cần lưu và khôi phục trạng thái object | [Memento](/design-pattern/memento) |
| Yêu cầu đi qua nhiều bước kiểm tra, bước nào cũng có thể dừng | [Chain of Responsibility](/design-pattern/chain-of-responsibility) |
| Nhiều object gọi chéo nhau rối rắm | [Mediator](/design-pattern/mediator) |
| Duyệt dữ liệu mà không lộ cấu trúc bên trong | [Iterator](/design-pattern/iterator) |
| Hay thêm thao tác mới trên một họ class ổn định | [Visitor](/design-pattern/visitor) |
| Cần đánh giá quy tắc hoặc biểu thức đơn giản | [Interpreter](/design-pattern/interpreter) |
| Thật sự chỉ được có một instance | [Singleton](/design-pattern/singleton), hoặc tốt hơn là tạo một lần rồi inject |

## 2. Các cặp dễ nhầm

Nhiều pattern có cấu trúc code gần như giống hệt. Điểm phân biệt là **mục đích**.

### Decorator, Proxy, Adapter, Facade

| | Mục đích | Interface nhìn từ bên ngoài |
|---|---|---|
| **Decorator** | Thêm hành vi, xếp chồng được nhiều lớp | Giữ nguyên |
| **Proxy** | Kiểm soát việc truy cập object thật | Giữ nguyên |
| **Adapter** | Làm cho hai bên khớp nhau | Đổi sang interface khác |
| **Facade** | Đơn giản hóa cả một hệ thống con | Tạo interface mới, gọn hơn |

Với Decorator, phía gọi thường tự chọn và xếp các lớp bọc. Với Proxy, phía gọi thường không biết mình đang dùng proxy. Code của hai pattern có thể giống hệt nhau, và có trường hợp như cache gọi tên nào cũng được.

### Strategy và State

- **Strategy:** bên ngoài chọn thuật toán. Các strategy không biết đến nhau.
- **State:** object tự chuyển trạng thái khi chạy. Các state thường biết trạng thái kế tiếp.

### Strategy và Template Method

- **Strategy** dùng composition, thay cả thuật toán, đổi được lúc chạy.
- **Template Method** dùng kế thừa, chỉ thay vài bước, cố định lúc biên dịch.

### Factory Method và Abstract Factory

- **Factory Method:** một *method* tạo một loại sản phẩm, class con ghi đè.
- **Abstract Factory:** một *object* tạo cả họ sản phẩm khớp nhau, thường gồm nhiều factory method.

### Observer và Mediator

- **Observer:** nơi phát chỉ thông báo, không quan tâm ai nghe và họ làm gì.
- **Mediator:** trung gian biết các bên và điều phối việc họ phối hợp.

### Command và Strategy

- **Command** gói *một việc cần làm*, có thể lưu lại, xếp hàng, hoàn tác.
- **Strategy** gói *một cách làm* cho cùng một việc.

### Command và Memento khi làm undo

- **Command** lưu thao tác ngược. Ít tốn bộ nhớ, nhưng thao tác nào cũng phải đảo ngược được.
- **Memento** lưu bản chụp trạng thái. Dễ viết, nhưng tốn bộ nhớ nếu trạng thái lớn.

### Bridge và Adapter

- **Bridge** được thiết kế từ đầu để hai phần phát triển độc lập.
- **Adapter** được thêm vào sau để nối những thứ đã có sẵn.

## 3. Java hiện đại làm pattern gọn hơn

| Pattern | Cách viết gọn hơn | Khi nào vẫn nên viết đủ class |
|---|---|---|
| Strategy | Lambda, `Function`, `Comparator` | Thuật toán dài hoặc có dữ liệu riêng |
| Command | `Runnable` | Cần undo hoặc cần lưu thông tin lệnh |
| Observer | Danh sách `Consumer<T>`, Spring event | Cần kiểm soát thứ tự, lỗi, hủy đăng ký |
| Template Method | Truyền các bước dưới dạng lambda | Các bước dùng chung nhiều dữ liệu |
| Singleton | `enum`, hoặc bean do container quản lý | |
| Visitor | `sealed` interface và `switch` theo kiểu (từ Java 21) | Phải hỗ trợ phiên bản Java cũ |
| Builder | `record` nếu ít trường | Nhiều trường tùy chọn, cần kiểm tra khi tạo |

Strategy viết bằng lambda:

```java
// LambdaStrategyDemo.java
import java.util.Map;
import java.util.function.LongUnaryOperator;

class LambdaStrategyDemo {
    public static void main(String[] args) {
        Map<String, LongUnaryOperator> discounts = Map.of(
                "VIP", amount -> amount * 20 / 100,
                "MEMBER", amount -> amount * 5 / 100);

        LongUnaryOperator none = amount -> 0;
        System.out.println(discounts.getOrDefault("VIP", none).applyAsLong(500_000));
        System.out.println(discounts.getOrDefault("GUEST", none).applyAsLong(500_000));
    }
}
```

```text
100000
0
```

## 4. Lạm dụng pattern

Dấu hiệu bạn đang dùng quá tay:

- Có interface nhưng chỉ có một class hiện thực, và không cần nó để test hay tách module.
- Có factory chỉ để gọi `new X()`.
- Phải mở nhiều file mới hiểu một việc đơn giản.
- Lý do dùng pattern là "sau này có thể cần".

Hai anti-pattern hay gặp:

- **God object:** một class biết và làm mọi thứ. Facade và Mediator rất dễ biến thành nó.
- **Singleton khắp nơi:** thực chất là biến toàn cục, làm phụ thuộc bị ẩn và khó test.

Quy tắc thực dụng là **rule of three**: lần đầu cứ viết thẳng, lần hai chấp nhận lặp, lần ba mới tách ra. Ngoại lệ là khi yêu cầu đã chắc chắn có nhiều biến thể ngay từ đầu.

## 5. Bài tập cuối khóa: hệ thống đặt hàng

Viết một ứng dụng console, dữ liệu để trong bộ nhớ. Làm theo từng bước, xong bước nào commit bước đó.

**Bước 1. Chạy được đã.** Viết thẳng, chưa dùng pattern: tạo đơn, tính tiền, thanh toán, in thông báo.

**Bước 2. Thêm từng yêu cầu.** Với mỗi yêu cầu, ghi lại chỗ nào phải sửa, rồi refactor nếu thấy đáng:

| Yêu cầu | Pattern có thể hợp |
|---|---|
| Đơn có địa chỉ, ghi chú, mã giảm giá, gói quà, phần lớn là tùy chọn | Builder |
| Phí ship: tiêu chuẩn, hỏa tốc, miễn phí từ một mức tiền | Strategy |
| Combo gồm nhiều sản phẩm hoặc combo con | Composite |
| Thanh toán qua hai cổng có API khác nhau | Adapter |
| Kiểm tra tồn kho, mã giảm giá, giới hạn số lượng trước khi đặt | Chain of Responsibility |
| Đơn đi qua các trạng thái: mới, đã trả tiền, đang giao, hoàn tất, đã hủy | State |
| Giữ hàng trong kho trước khi thu tiền, trả lại kho nếu thanh toán thất bại | Không cần pattern, gọi trực tiếp |
| Khi trả tiền xong thì gửi email, cộng điểm | Observer |
| Ghi log và thử lại khi cổng thanh toán lỗi, kèm mã chống trùng | Decorator |
| Một hàm `checkout()` duy nhất cho phía gọi | Facade |

Hai chỗ dễ làm sai:

- **Kho không phải là listener.** Hết hàng thì đơn phải dừng lại, nên `checkout()` cần gọi thẳng kho và kiểm tra kết quả. Observer hợp với những việc lỗi thì làm lại sau được, như gửi email.
- **Thử lại có thể trừ tiền hai lần.** Cổng thanh toán có thể đã thu tiền rồi mới mất mạng. Hãy tạo một mã cho mỗi lần thanh toán và gửi *cùng mã đó* ở mọi lần thử lại, để cổng nhận ra và không thu thêm. Trong bài này, cho cổng giả lưu các mã đã xử lý.

**Bước 3. Tự đánh giá.** Trả lời ba câu:

1. Pattern nào thật sự giúp thêm yêu cầu mà không sửa code cũ?
2. Pattern nào bỏ đi thì code dễ đọc hơn? Bỏ nó đi.
3. Muốn viết test cho `checkout()` thì cần thay những phụ thuộc nào bằng bản giả?

## 6. Câu hỏi phỏng vấn

Hãy tự trả lời trước khi mở gợi ý.

<details>
<summary>1. Decorator và Proxy khác nhau thế nào khi code gần như giống nhau?</summary>

Khác ở mục đích. Decorator thêm hành vi và thường xếp chồng nhiều lớp. Proxy kiểm soát truy cập (cache, phân quyền, tải chậm) và thường tự quản lý object thật.
</details>

<details>
<summary>2. Viết Singleton an toàn với đa luồng trong Java bằng cách nào?</summary>

Dùng `enum` một phần tử, hoặc holder idiom (class tĩnh lồng bên trong). Double-checked locking cũng đúng nhưng bắt buộc có `volatile`. Nên nói thêm nhược điểm: ẩn phụ thuộc, khó test.
</details>

<details>
<summary>3. Singleton của Spring có giống Singleton của GoF không?</summary>

Không. Spring giữ một instance cho mỗi định nghĩa bean trong mỗi container. Class đó vẫn tạo được bằng `new`, và một ứng dụng có thể có nhiều container.
</details>

<details>
<summary>4. Vì sao @Transactional bị bỏ qua khi gọi method trong cùng class?</summary>

Ở chế độ mặc định, Spring dùng proxy bọc bên ngoài bean. Lời gọi qua `this` đi thẳng vào object thật, không qua proxy, nên annotation của method được gọi bị bỏ qua. Nếu method gọi nó đang chạy trong transaction thì code vẫn nằm trong transaction đó. Nếu không thì không có transaction nào.
</details>

<details>
<summary>5. Khi nào chọn Strategy, khi nào chọn Template Method?</summary>

Chọn Strategy khi cần thay cả thuật toán, đổi lúc chạy hoặc test riêng. Chọn Template Method khi quy trình cố định và chỉ vài bước khác nhau.
</details>

<details>
<summary>6. Factory Method khác static factory method như List.of() ở đâu?</summary>

Factory Method của GoF dựa vào đa hình: class con ghi đè để quyết định loại object. Static factory method chỉ là method tĩnh trả về instance, không ghi đè được.
</details>

<details>
<summary>7. Kể một lần bạn quyết định không dùng pattern.</summary>

Câu này kiểm tra khả năng cân nhắc. Hãy nêu vấn đề, pattern đã nghĩ tới, chi phí của nó, và cách đơn giản hơn mà bạn chọn.
</details>
