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

```typescript
// polymorphism-demo.ts
interface Shape {
  area(): number;
}

class Square implements Shape {
  readonly side: number;

  constructor(side: number) {
    this.side = side;
  }

  area(): number {
    return this.side * this.side;
  }
}

class Rectangle implements Shape {
  readonly width: number;
  readonly height: number;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  area(): number {
    return this.width * this.height;
  }
}

const shapes: Shape[] = [new Square(3), new Rectangle(2, 5)];
for (const shape of shapes) {
  console.log(shape.area()); // không cần biết đây là hình gì
}
```

```text
9
10
```

```python
# polymorphism_demo.py
from dataclasses import dataclass
from typing import Protocol


class Shape(Protocol):
    def area(self) -> int: ...


@dataclass(frozen=True)
class Square:
    side: int

    def area(self) -> int:
        return self.side * self.side


@dataclass(frozen=True)
class Rectangle:
    width: int
    height: int

    def area(self) -> int:
        return self.width * self.height


shapes: list[Shape] = [Square(3), Rectangle(2, 5)]
for shape in shapes:
    print(shape.area())  # không cần biết đây là hình gì
```

```text
9
10
```

```php
<?php
// polymorphism-demo.php
declare(strict_types=1);

interface Shape
{
    public function area(): int;
}

final readonly class Square implements Shape
{
    public function __construct(private int $side) {}

    public function area(): int
    {
        return $this->side * $this->side;
    }
}

final readonly class Rectangle implements Shape
{
    public function __construct(
        private int $width,
        private int $height,
    ) {}

    public function area(): int
    {
        return $this->width * $this->height;
    }
}

$shapes = [new Square(3), new Rectangle(2, 5)];
foreach ($shapes as $shape) {
    echo $shape->area(), "\n"; // không cần biết đây là hình gì
}
```

```text
9
10
```

### Interface và abstract class

:::java

| | Interface | Abstract class |
|---|---|---|
| Ý nghĩa | "Làm được việc gì" | "Là một loại gì", có sẵn phần chung |
| Kế thừa | Một class implement được nhiều interface | Chỉ extend được một class |
| Trường dữ liệu của instance | Không có | Có |
| Method có thân | Có, qua `default`, `static`, `private` | Có |

:::

:::typescript

| | Interface | Abstract class |
|---|---|---|
| Ý nghĩa | "Có hình dạng thế nào" | "Là một loại gì", có sẵn phần chung |
| Kế thừa | Một class implement được nhiều interface | Chỉ extend được một class |
| Trường dữ liệu | Chỉ khai báo, class phải tự có | Có thật, class con dùng luôn |
| Method có thân | Không có | Có |
| Lúc chạy | Biến mất sau khi biên dịch, không `instanceof` được | Là class thật |

TypeScript so khớp theo **hình dạng**: object nào có đủ method thì dùng được cho interface đó, không bắt buộc ghi `implements`. Ghi ra vẫn nên làm, vì trình biên dịch sẽ báo lỗi ngay tại class nếu thiếu method.

:::

:::python

Python không có từ khóa `interface`. Hai công cụ hay dùng là `Protocol` và `ABC`:

| | `Protocol` | Abstract class (`ABC`) |
|---|---|---|
| Ý nghĩa | "Làm được việc gì" | "Là một loại gì", có sẵn phần chung |
| Class con | Không cần kế thừa, có đủ method là khớp | Phải kế thừa |
| Ai kiểm tra | Công cụ như mypy, Pyright, trước khi chạy | Python, lúc tạo object: thiếu method thì ném `TypeError` |
| Dữ liệu và method chung | Thường không có | Có |

Tài liệu này dùng `Protocol` cho vai interface và `ABC` khi class cha có sẵn phần chung.

:::

:::php

| | Interface | Abstract class |
|---|---|---|
| Ý nghĩa | "Làm được việc gì" | "Là một loại gì", có sẵn phần chung |
| Kế thừa | Một class implement được nhiều interface | Chỉ extend được một class |
| Trường dữ liệu có sẵn | Không có | Có |
| Method có thân | Không có | Có |

PHP còn có `trait` để dùng lại code giữa các class không cùng cha. Trait không phải là một kiểu, nên không thay được interface.

:::

Mặc định nên chọn interface. Dùng abstract class khi các class con thật sự có chung dữ liệu hoặc chung các bước xử lý.

## 3. Composition và inheritance

- **Inheritance** là quan hệ *is-a*: `Dog` là một `Animal`.
- **Composition** là quan hệ *has-a*: `Car` có một `Engine`.

Nguyên tắc phổ biến là **ưu tiên composition hơn inheritance**, vì:

- Class con phụ thuộc vào chi tiết bên trong class cha. Cha sửa, con có thể hỏng.
- Quan hệ kế thừa cố định từ lúc viết class, còn thành phần thì thay được lúc chạy.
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

```typescript
// composition-demo.ts
interface Engine {
  start(): string;
}

class GasEngine implements Engine {
  start(): string {
    return 'Nổ máy xăng';
  }
}

class ElectricEngine implements Engine {
  start(): string {
    return 'Bật động cơ điện';
  }
}

class Car {
  engine: Engine;

  constructor(engine: Engine) {
    this.engine = engine;
  }

  drive(): void {
    console.log(this.engine.start());
  }
}

const car = new Car(new GasEngine());
car.drive();
car.engine = new ElectricEngine(); // đổi lúc chạy, kế thừa không làm được
car.drive();
```

```text
Nổ máy xăng
Bật động cơ điện
```

```python
# composition_demo.py
from typing import Protocol


class Engine(Protocol):
    def start(self) -> str: ...


class GasEngine:
    def start(self) -> str:
        return "Nổ máy xăng"


class ElectricEngine:
    def start(self) -> str:
        return "Bật động cơ điện"


class Car:
    def __init__(self, engine: Engine) -> None:
        self.engine = engine

    def drive(self) -> None:
        print(self.engine.start())


car = Car(GasEngine())
car.drive()
car.engine = ElectricEngine()  # đổi lúc chạy, kế thừa không làm được
car.drive()
```

```text
Nổ máy xăng
Bật động cơ điện
```

```php
<?php
// composition-demo.php
declare(strict_types=1);

interface Engine
{
    public function start(): string;
}

final class GasEngine implements Engine
{
    public function start(): string
    {
        return 'Nổ máy xăng';
    }
}

final class ElectricEngine implements Engine
{
    public function start(): string
    {
        return 'Bật động cơ điện';
    }
}

final class Car
{
    public function __construct(private Engine $engine) {}

    public function setEngine(Engine $engine): void
    {
        $this->engine = $engine;
    }

    public function drive(): void
    {
        echo $this->engine->start(), "\n";
    }
}

$car = new Car(new GasEngine());
$car->drive();
$car->setEngine(new ElectricEngine()); // đổi lúc chạy, kế thừa không làm được
$car->drive();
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

```typescript
class Invoice {
  readonly prices: readonly number[];

  constructor(prices: readonly number[]) {
    this.prices = prices;
  }

  total(): number {
    return this.prices.reduce((sum, price) => sum + price, 0);
  }
}

class InvoicePrinter {
  print(invoice: Invoice): void {
    console.log(`Tổng: ${invoice.total()}`);
  }
}

interface InvoiceRepository {
  save(invoice: Invoice): void;
}
```

```python
from dataclasses import dataclass
from typing import Protocol


@dataclass(frozen=True)
class Invoice:
    prices: tuple[int, ...]

    def total(self) -> int:
        return sum(self.prices)


class InvoicePrinter:
    def print(self, invoice: Invoice) -> None:
        print(f"Tổng: {invoice.total()}")


class InvoiceRepository(Protocol):
    def save(self, invoice: Invoice) -> None: ...
```

```php
<?php
final readonly class Invoice
{
    /** @param int[] $prices */
    public function __construct(private array $prices) {}

    public function total(): int
    {
        return array_sum($this->prices);
    }
}

final class InvoicePrinter
{
    public function print(Invoice $invoice): void
    {
        echo "Tổng: {$invoice->total()}\n";
    }
}

interface InvoiceRepository
{
    public function save(Invoice $invoice): void;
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

```typescript
class DiscountCalculator {
  discount(customerType: string, amount: number): number {
    if (customerType === 'VIP') return amount * 0.2;
    if (customerType === 'MEMBER') return amount * 0.05;
    return 0;
  }
}
```

```python
class DiscountCalculator:
    def discount(self, customer_type: str, amount: int) -> int:
        if customer_type == "VIP":
            return amount * 20 // 100
        if customer_type == "MEMBER":
            return amount * 5 // 100
        return 0
```

```php
<?php
final class DiscountCalculator
{
    public function discount(string $customerType, int $amount): int
    {
        if ($customerType === 'VIP') {
            return intdiv($amount * 20, 100);
        }
        if ($customerType === 'MEMBER') {
            return intdiv($amount * 5, 100);
        }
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

```typescript
interface DiscountPolicy {
  discount(amount: number): number;
}

class VipDiscount implements DiscountPolicy {
  discount(amount: number): number {
    return amount * 0.2;
  }
}

class MemberDiscount implements DiscountPolicy {
  discount(amount: number): number {
    return amount * 0.05;
  }
}
```

```python
from typing import Protocol


class DiscountPolicy(Protocol):
    def discount(self, amount: int) -> int: ...


class VipDiscount:
    def discount(self, amount: int) -> int:
        return amount * 20 // 100


class MemberDiscount:
    def discount(self, amount: int) -> int:
        return amount * 5 // 100
```

```php
<?php
interface DiscountPolicy
{
    public function discount(int $amount): int;
}

final class VipDiscount implements DiscountPolicy
{
    public function discount(int $amount): int
    {
        return intdiv($amount * 20, 100);
    }
}

final class MemberDiscount implements DiscountPolicy
{
    public function discount(int $amount): int
    {
        return intdiv($amount * 5, 100);
    }
}
```

Đây chính là Strategy. Nhiều pattern là cách hiện thực nguyên tắc này.

### L: Liskov Substitution

**Class con phải thay thế được class cha mà không làm sai chương trình.**

Ví dụ kinh điển là cho `Square` kế thừa `Rectangle` khi cả hai cho sửa kích thước. Code dùng `Rectangle` tin rằng đặt chiều rộng không làm đổi chiều cao, nhưng `Square` phá vỡ điều đó. Tương tự, `Penguin` kế thừa `Bird` mà gọi `fly()` lại báo lỗi cũng là vi phạm.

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

```typescript
interface Bird {
  eat(): void;
}

interface FlyingBird extends Bird {
  fly(): void;
}

class Sparrow implements FlyingBird {
  eat(): void {
    console.log('Ăn hạt');
  }

  fly(): void {
    console.log('Bay');
  }
}

class Penguin implements Bird {
  eat(): void {
    console.log('Ăn cá');
  }
}
```

```python
from typing import Protocol


class Bird(Protocol):
    def eat(self) -> None: ...


class FlyingBird(Bird, Protocol):
    def fly(self) -> None: ...


class Sparrow:  # khớp với FlyingBird
    def eat(self) -> None:
        print("Ăn hạt")

    def fly(self) -> None:
        print("Bay")


class Penguin:  # chỉ khớp với Bird
    def eat(self) -> None:
        print("Ăn cá")
```

```php
<?php
interface Bird
{
    public function eat(): void;
}

interface FlyingBird extends Bird
{
    public function fly(): void;
}

final class Sparrow implements FlyingBird
{
    public function eat(): void
    {
        echo "Ăn hạt\n";
    }

    public function fly(): void
    {
        echo "Bay\n";
    }
}

final class Penguin implements Bird
{
    public function eat(): void
    {
        echo "Ăn cá\n";
    }
}
```

:::java

Dấu hiệu nhận biết: class con ném `UnsupportedOperationException`, hoặc code phải `instanceof` để né một class con cụ thể.

:::

:::typescript php

Dấu hiệu nhận biết: class con ném lỗi "không hỗ trợ" ở một method của class cha, hoặc code phải `instanceof` để né một class con cụ thể.

:::

:::python

Dấu hiệu nhận biết: class con ném `NotImplementedError` ở một method mà class cha hứa là dùng được, hoặc code phải `isinstance` để né một class con cụ thể.

:::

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

```typescript
interface Printer {
  print(document: string): void;
}

interface Scanner {
  scan(): string;
}

class BasicPrinter implements Printer {
  print(document: string): void {
    console.log(`In: ${document}`);
  }
}

class OfficeMachine implements Printer, Scanner {
  print(document: string): void {
    console.log(`In: ${document}`);
  }

  scan(): string {
    return 'bản quét';
  }
}
```

```python
from typing import Protocol


class Printer(Protocol):
    def print(self, document: str) -> None: ...


class Scanner(Protocol):
    def scan(self) -> str: ...


class BasicPrinter:  # khớp với Printer
    def print(self, document: str) -> None:
        print(f"In: {document}")


class OfficeMachine:  # khớp với cả Printer và Scanner
    def print(self, document: str) -> None:
        print(f"In: {document}")

    def scan(self) -> str:
        return "bản quét"
```

```php
<?php
interface Printer
{
    public function print(string $document): void;
}

interface Scanner
{
    public function scan(): string;
}

final class BasicPrinter implements Printer
{
    public function print(string $document): void
    {
        echo "In: {$document}\n";
    }
}

final class OfficeMachine implements Printer, Scanner
{
    public function print(string $document): void
    {
        echo "In: {$document}\n";
    }

    public function scan(): string
    {
        return 'bản quét';
    }
}
```

Nếu gộp thành một interface `Machine` thì `BasicPrinter` phải viết một `scan()` vô nghĩa.

### D: Dependency Inversion

**Phụ thuộc vào abstraction, không phụ thuộc vào class cụ thể.** Logic nghiệp vụ không nên tự tạo kết nối database hay dịch vụ gửi mail.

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

```typescript
// dependency-inversion-demo.ts
interface UserRepository {
  save(name: string): void;
}

class UserService {
  readonly #repository: UserRepository;

  constructor(repository: UserRepository) {
    this.#repository = repository;
  }

  register(name: string): void {
    this.#repository.save(name);
  }
}

class InMemoryUserRepository implements UserRepository {
  readonly users: string[] = [];

  save(name: string): void {
    this.users.push(name);
  }
}

const repository = new InMemoryUserRepository();
const service = new UserService(repository); // tiêm phụ thuộc từ ngoài vào
service.register('An');
console.log(repository.users);
```

```text
[ 'An' ]
```

```python
# dependency_inversion_demo.py
from typing import Protocol


class UserRepository(Protocol):
    def save(self, name: str) -> None: ...


class UserService:
    def __init__(self, repository: UserRepository) -> None:
        self._repository = repository

    def register(self, name: str) -> None:
        self._repository.save(name)


class InMemoryUserRepository:
    def __init__(self) -> None:
        self.users: list[str] = []

    def save(self, name: str) -> None:
        self.users.append(name)


repository = InMemoryUserRepository()
service = UserService(repository)  # tiêm phụ thuộc từ ngoài vào
service.register("An")
print(repository.users)
```

```text
['An']
```

```php
<?php
// dependency-inversion-demo.php
declare(strict_types=1);

interface UserRepository
{
    public function save(string $name): void;
}

final class UserService
{
    public function __construct(private readonly UserRepository $repository) {}

    public function register(string $name): void
    {
        $this->repository->save($name);
    }
}

final class InMemoryUserRepository implements UserRepository
{
    /** @var string[] */
    public array $users = [];

    public function save(string $name): void
    {
        $this->users[] = $name;
    }
}

$repository = new InMemoryUserRepository();
$service = new UserService($repository); // tiêm phụ thuộc từ ngoài vào
$service->register('An');
echo implode(', ', $repository->users), "\n";
```

```text
An
```

Đổi sang MySQL chỉ cần viết thêm một `UserRepository` khác. Viết test cũng dễ vì có thể truyền bản giả vào.

Phân biệt ba khái niệm hay bị lẫn:

- **Dependency Inversion:** nguyên tắc thiết kế.
- **Dependency Injection:** kỹ thuật truyền phụ thuộc từ ngoài vào, thường qua constructor.
- **IoC container:** công cụ tự làm việc đó, ví dụ Spring (Java), NestJS (TypeScript), Laravel (PHP). Python thường truyền tay, hoặc dùng cơ chế có sẵn của framework như `Depends` của FastAPI.

## 6. Ba nguyên tắc giữ cân bằng

- **DRY:** đừng lặp lại cùng một *kiến thức*. Hai đoạn code giống nhau tình cờ thì chưa chắc nên gộp.
- **KISS:** chọn cách đơn giản nhất giải quyết được vấn đề.
- **YAGNI:** đừng viết cho nhu cầu chưa có. Đây là phanh hãm quan trọng nhất khi học pattern.

## 7. Đọc sơ đồ UML

Tài liệu về pattern thường dùng sơ đồ lớp. Bạn chỉ cần nhận ra vài quan hệ:

:::java typescript php

| Ký hiệu | Quan hệ | Trong code |
|---|---|---|
| Nét liền, đầu tam giác rỗng | Kế thừa | `class A extends B` |
| Nét đứt, đầu tam giác rỗng | Hiện thực interface | `class A implements B` |
| Nét liền, đầu mũi tên | Association: giữ tham chiếu | A có trường kiểu B |
| Hình thoi rỗng | Aggregation: B sống độc lập với A | B được truyền vào A |
| Hình thoi đặc | Composition: B thuộc về A | A tự tạo và quản lý B |
| Nét đứt, đầu mũi tên | Dependency: dùng tạm | B là tham số hoặc biến cục bộ |

:::

:::python

| Ký hiệu | Quan hệ | Trong Python |
|---|---|---|
| Nét liền, đầu tam giác rỗng | Kế thừa | `class A(B)` |
| Nét đứt, đầu tam giác rỗng | Hiện thực interface | A có đủ method của `Protocol` B |
| Nét liền, đầu mũi tên | Association: giữ tham chiếu | A giữ B trong một thuộc tính |
| Hình thoi rỗng | Aggregation: B sống độc lập với A | B được truyền vào A |
| Hình thoi đặc | Composition: B thuộc về A | A tự tạo và quản lý B |
| Nét đứt, đầu mũi tên | Dependency: dùng tạm | B là tham số hoặc biến cục bộ |

:::

## Tự kiểm tra

1. Vì sao đa hình giúp đạt Open/Closed?

:::java

2. `Stack` trong JDK extend `Vector`. Vì sao đây bị xem là thiết kế dở? *(Gợi ý: gọi được `add(0, x)` trên stack.)*

:::

:::typescript

2. Ai đó viết `class Stack<T> extends Array<T>`. Vì sao đây là thiết kế dở? *(Gợi ý: gọi được `unshift(x)` trên stack.)*

:::

:::python

2. Ai đó viết `class Stack(list)`. Vì sao đây là thiết kế dở? *(Gợi ý: gọi được `insert(0, x)` trên stack.)*

:::

:::php

2. `SplStack` của PHP kế thừa `SplDoublyLinkedList`. Vì sao đây bị xem là thiết kế dở? *(Gợi ý: gọi được `unshift($x)` trên stack.)*

:::

3. Dependency Inversion khác Dependency Injection ở đâu?
4. **Bài tập:** viết class `OrderProcessor` vừa kiểm tra đơn, vừa tính tiền, vừa in ra console như thể gửi mail. Sau đó tách theo SOLID và liệt kê mỗi class có lý do nào để thay đổi.
