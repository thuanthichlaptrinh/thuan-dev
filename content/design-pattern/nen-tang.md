---
title: "Nền tảng"
seoTitle: "OOP, SOLID và UML cho người học design pattern"
description: "OOP, composition, SOLID và cách đọc sơ đồ UML: những thứ cần nắm trước khi học pattern đầu tiên."
hint: "OOP, SOLID và cách đọc sơ đồ"
group: "guide"
order: 0
stage: 0
---

## 1. Design pattern là gì

Design pattern là cách giải đã được kiểm chứng cho một vấn đề thiết kế hay lặp lại. Nó là ý tưởng tổ chức code, không phải thư viện hay đoạn code để chép vào.

Phần lớn pattern xoay quanh một câu hỏi: **phần nào hay thay đổi, và làm sao tách nó khỏi phần ổn định?**

23 pattern của GoF chia thành ba nhóm:

| Nhóm | Giải quyết việc | Pattern |
|---|---|---|
| **Creational** (khởi tạo) | Tạo object | Factory Method, Abstract Factory, Builder, Prototype, Singleton |
| **Structural** (cấu trúc) | Ghép object và class | Adapter, Bridge, Composite, Decorator, Facade, Flyweight, Proxy |
| **Behavioral** (hành vi) | Phân chia trách nhiệm, giao tiếp | Chain of Responsibility, Command, Interpreter, Iterator, Mediator, Memento, Observer, State, Strategy, Template Method, Visitor |

Pattern cũng có giá: thêm class, thêm tầng gián tiếp, khó lần theo code hơn. Chỉ dùng khi cái lợi lớn hơn cái giá đó.

## 2. Bốn tính chất của OOP

- **Encapsulation (đóng gói):** object tự bảo vệ dữ liệu của mình. Bên ngoài gọi `account.withdraw(100)`, không tự sửa `balance`.
- **Abstraction (trừu tượng):** chỉ lộ ra *làm được gì*, giấu đi *làm thế nào*.
- **Inheritance (kế thừa):** class con dùng lại và mở rộng class cha.
- **Polymorphism (đa hình):** cùng một lời gọi, mỗi object chạy theo cách của nó.

Đa hình là nền của hầu hết pattern. Nó cho phép thay chuỗi `if/else` theo loại bằng một lời gọi duy nhất:

```java
// PolymorphismDemo.java
import java.util.List;

class PolymorphismDemo {
    public static void main(String[] args) {
        List<Shape> shapes = List.of(new Square(3), new Rectangle(2, 5));
        for (Shape shape : shapes) {
            System.out.println(shape.area()); // không cần biết đây là hình gì
        }
    }
}

interface Shape {
    int area();
}

record Square(int side) implements Shape {
    public int area() { return side * side; }
}

record Rectangle(int width, int height) implements Shape {
    public int area() { return width * height; }
}
```

```text
9
10
```

### Interface và abstract class

| | Interface | Abstract class |
|---|---|---|
| Ý nghĩa | "Làm được việc gì" | "Là một loại gì", có sẵn phần chung |
| Kế thừa | Một class implement được nhiều interface | Chỉ extend được một class |
| Trường dữ liệu của instance | Không có | Có |
| Method có thân | Có, qua `default`, `static`, `private` | Có |

Mặc định nên chọn interface. Dùng abstract class khi các class con thật sự có chung dữ liệu hoặc chung các bước xử lý.

## 3. Composition và inheritance

- **Inheritance** là quan hệ *is-a*: `Dog extends Animal`.
- **Composition** là quan hệ *has-a*: `Car` có một `Engine`.

Nguyên tắc phổ biến là **ưu tiên composition hơn inheritance**, vì:

- Class con phụ thuộc vào chi tiết bên trong class cha. Cha sửa, con có thể hỏng.
- Quan hệ kế thừa cố định lúc biên dịch, còn thành phần thì thay được lúc chạy.
- Kết hợp nhiều đặc điểm bằng kế thừa làm số class bùng nổ, ví dụ `ElectricSelfDrivingCar`, `GasSelfDrivingCar`...

```java
// CompositionDemo.java
class CompositionDemo {
    public static void main(String[] args) {
        Car car = new Car(new GasEngine());
        car.drive();
        car.setEngine(new ElectricEngine()); // đổi lúc chạy, kế thừa không làm được
        car.drive();
    }
}

interface Engine {
    String start();
}

class GasEngine implements Engine {
    public String start() { return "Nổ máy xăng"; }
}

class ElectricEngine implements Engine {
    public String start() { return "Bật động cơ điện"; }
}

class Car {
    private Engine engine;

    Car(Engine engine) { this.engine = engine; }

    void setEngine(Engine engine) { this.engine = engine; }

    void drive() { System.out.println(engine.start()); }
}
```

```text
Nổ máy xăng
Bật động cơ điện
```

Kế thừa vẫn hợp lý khi class con đúng là một loại của class cha và thay thế được cho cha ở mọi nơi.

## 4. Coupling và cohesion

- **Coupling:** mức độ các class phụ thuộc nhau. Càng **thấp** càng tốt, vì sửa một chỗ ít lan sang chỗ khác.
- **Cohesion:** mức độ các thành phần trong một class cùng phục vụ một việc. Càng **cao** càng tốt.

Phần lớn nguyên tắc dưới đây là cách cụ thể để đạt hai điều này.

## 5. SOLID

### S: Single Responsibility

**Một class chỉ nên có một lý do để thay đổi.**

Nếu `Invoice` vừa tính tiền, vừa in PDF, vừa lưu database thì đổi mẫu in cũng phải sửa class chứa logic tính tiền. Tách ra:

```java
import java.util.List;

record Invoice(List<Long> prices) {
    long total() { return prices.stream().mapToLong(Long::longValue).sum(); }
}

class InvoicePrinter {
    void print(Invoice invoice) { System.out.println("Tổng: " + invoice.total()); }
}

interface InvoiceRepository {
    void save(Invoice invoice);
}
```

"Một trách nhiệm" không có nghĩa là một method. Nó nghĩa là các thay đổi đến từ cùng một nguồn yêu cầu.

### O: Open/Closed

**Mở để mở rộng, đóng để sửa đổi.** Thêm tính năng bằng cách thêm code mới, hạn chế sửa code đang chạy tốt.

Vi phạm: mỗi loại khách hàng mới lại phải sửa method này.

```java
class DiscountCalculator {
    long discount(String customerType, long amount) {
        if (customerType.equals("VIP")) return amount * 20 / 100;
        if (customerType.equals("MEMBER")) return amount * 5 / 100;
        return 0;
    }
}
```

Sửa lại: loại mới là một class mới.

```java
interface DiscountPolicy {
    long discount(long amount);
}

class VipDiscount implements DiscountPolicy {
    public long discount(long amount) { return amount * 20 / 100; }
}

class MemberDiscount implements DiscountPolicy {
    public long discount(long amount) { return amount * 5 / 100; }
}
```

Đây chính là Strategy. Nhiều pattern là cách hiện thực nguyên tắc này.

### L: Liskov Substitution

**Class con phải thay thế được class cha mà không làm sai chương trình.**

Ví dụ kinh điển là `Square extends Rectangle` khi cả hai cho sửa kích thước. Code dùng `Rectangle` tin rằng đặt chiều rộng không làm đổi chiều cao, nhưng `Square` phá vỡ điều đó. Tương tự, `Penguin extends Bird` mà `fly()` ném exception cũng là vi phạm.

Cách sửa là chỉ khai báo khả năng ở nơi thật sự có:

```java
interface Bird {
    void eat();
}

interface FlyingBird extends Bird {
    void fly();
}

class Sparrow implements FlyingBird {
    public void eat() { System.out.println("Ăn hạt"); }
    public void fly() { System.out.println("Bay"); }
}

class Penguin implements Bird {
    public void eat() { System.out.println("Ăn cá"); }
}
```

Dấu hiệu nhận biết: class con ném `UnsupportedOperationException`, hoặc code phải `instanceof` để né một class con cụ thể.

### I: Interface Segregation

**Không ép class phụ thuộc vào method mà nó không dùng.** Nhiều interface nhỏ tốt hơn một interface lớn.

```java
interface Printer {
    void print(String document);
}

interface Scanner {
    String scan();
}

class BasicPrinter implements Printer {
    public void print(String document) { System.out.println("In: " + document); }
}

class OfficeMachine implements Printer, Scanner {
    public void print(String document) { System.out.println("In: " + document); }
    public String scan() { return "bản quét"; }
}
```

Nếu gộp thành một interface `Machine` thì `BasicPrinter` phải viết một `scan()` vô nghĩa.

### D: Dependency Inversion

**Phụ thuộc vào abstraction, không phụ thuộc vào class cụ thể.** Logic nghiệp vụ không nên tự `new` ra database hay dịch vụ gửi mail.

```java
// DependencyInversionDemo.java
import java.util.ArrayList;
import java.util.List;

class DependencyInversionDemo {
    public static void main(String[] args) {
        InMemoryUserRepository repository = new InMemoryUserRepository();
        UserService service = new UserService(repository); // tiêm phụ thuộc từ ngoài vào
        service.register("An");
        System.out.println(repository.users);
    }
}

interface UserRepository {
    void save(String name);
}

class UserService {
    private final UserRepository repository;

    UserService(UserRepository repository) { this.repository = repository; }

    void register(String name) { repository.save(name); }
}

class InMemoryUserRepository implements UserRepository {
    final List<String> users = new ArrayList<>();

    public void save(String name) { users.add(name); }
}
```

```text
[An]
```

Đổi sang MySQL chỉ cần viết thêm một `UserRepository` khác. Viết test cũng dễ vì có thể truyền bản giả vào.

Phân biệt ba khái niệm hay bị lẫn:

- **Dependency Inversion:** nguyên tắc thiết kế.
- **Dependency Injection:** kỹ thuật truyền phụ thuộc từ ngoài vào, thường qua constructor.
- **IoC container:** công cụ tự làm việc đó, ví dụ Spring.

## 6. Ba nguyên tắc giữ cân bằng

- **DRY:** đừng lặp lại cùng một *kiến thức*. Hai đoạn code giống nhau tình cờ thì chưa chắc nên gộp.
- **KISS:** chọn cách đơn giản nhất giải quyết được vấn đề.
- **YAGNI:** đừng viết cho nhu cầu chưa có. Đây là phanh hãm quan trọng nhất khi học pattern.

## 7. Đọc sơ đồ UML

Tài liệu về pattern thường dùng sơ đồ lớp. Bạn chỉ cần nhận ra vài quan hệ:

| Ký hiệu | Quan hệ | Trong Java |
|---|---|---|
| Nét liền, đầu tam giác rỗng | Kế thừa | `class A extends B` |
| Nét đứt, đầu tam giác rỗng | Hiện thực interface | `class A implements B` |
| Nét liền, đầu mũi tên | Association: giữ tham chiếu | A có trường kiểu B |
| Hình thoi rỗng | Aggregation: B sống độc lập với A | B được truyền vào A |
| Hình thoi đặc | Composition: B thuộc về A | A tự tạo và quản lý B |
| Nét đứt, đầu mũi tên | Dependency: dùng tạm | B là tham số hoặc biến cục bộ |

## Tự kiểm tra

1. Vì sao đa hình giúp đạt Open/Closed?
2. `Stack` trong JDK extend `Vector`. Vì sao đây bị xem là thiết kế dở? *(Gợi ý: gọi được `add(0, x)` trên stack.)*
3. Dependency Inversion khác Dependency Injection ở đâu?
4. **Bài tập:** viết class `OrderProcessor` vừa kiểm tra đơn, vừa tính tiền, vừa in ra console như thể gửi mail. Sau đó tách theo SOLID và liệt kê mỗi class có lý do nào để thay đổi.
