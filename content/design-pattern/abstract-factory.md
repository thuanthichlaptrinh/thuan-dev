---
title: "Abstract Factory"
description: "Tạo ra cả một họ object đi cùng nhau, đảm bảo chúng khớp với nhau."
hint: "tạo cả họ object"
group: "creational"
order: 16
stage: 2
---

## Vấn đề

Ứng dụng có giao diện sáng và tối. Mỗi giao diện có nút và ô nhập riêng. Nếu mỗi nơi tự tạo `LightButton` hay `DarkInput`, sẽ có lúc một màn hình lẫn lộn cả hai.

## Ý tưởng

Tạo một interface factory có method tạo cho từng loại sản phẩm. Mỗi họ có một factory riêng. Ứng dụng chọn factory **một lần** lúc khởi động, sau đó mọi thứ tạo ra đều cùng họ.

## Các vai

- **Abstract Factory:** `UiFactory`.
- **Concrete Factory:** `LightFactory`, `DarkFactory`.
- **Abstract Product:** `Button`, `Input`.
- **Concrete Product:** `LightButton`, `DarkButton`, `LightInput`, `DarkInput`.
- **Client:** `LoginScreen`, chỉ biết các interface.

## Ví dụ

```java
// AbstractFactoryDemo.java
class AbstractFactoryDemo {
    public static void main(String[] args) {
        new LoginScreen(new LightFactory()).render();
        new LoginScreen(new DarkFactory()).render();
    }
}

interface Button {
    String draw();
}

interface Input {
    String draw();
}

interface UiFactory {
    Button createButton();

    Input createInput();
}

class LightButton implements Button {
    public String draw() { return "nút sáng"; }
}

class LightInput implements Input {
    public String draw() { return "ô nhập sáng"; }
}

class DarkButton implements Button {
    public String draw() { return "nút tối"; }
}

class DarkInput implements Input {
    public String draw() { return "ô nhập tối"; }
}

class LightFactory implements UiFactory {
    public Button createButton() { return new LightButton(); }

    public Input createInput() { return new LightInput(); }
}

class DarkFactory implements UiFactory {
    public Button createButton() { return new DarkButton(); }

    public Input createInput() { return new DarkInput(); }
}

class LoginScreen {
    private final Button button;
    private final Input input;

    LoginScreen(UiFactory factory) {
        this.button = factory.createButton();
        this.input = factory.createInput();
    }

    void render() { System.out.println(input.draw() + " + " + button.draw()); }
}
```

```text
ô nhập sáng + nút sáng
ô nhập tối + nút tối
```

```typescript
// abstract-factory-demo.ts
interface Button {
  draw(): string;
}

interface Input {
  draw(): string;
}

interface UiFactory {
  createButton(): Button;
  createInput(): Input;
}

class LightButton implements Button {
  draw(): string { return 'nút sáng'; }
}

class LightInput implements Input {
  draw(): string { return 'ô nhập sáng'; }
}

class DarkButton implements Button {
  draw(): string { return 'nút tối'; }
}

class DarkInput implements Input {
  draw(): string { return 'ô nhập tối'; }
}

class LightFactory implements UiFactory {
  createButton(): Button { return new LightButton(); }
  createInput(): Input { return new LightInput(); }
}

class DarkFactory implements UiFactory {
  createButton(): Button { return new DarkButton(); }
  createInput(): Input { return new DarkInput(); }
}

class LoginScreen {
  readonly #button: Button;
  readonly #input: Input;

  constructor(factory: UiFactory) {
    this.#button = factory.createButton();
    this.#input = factory.createInput();
  }

  render(): void {
    console.log(`${this.#input.draw()} + ${this.#button.draw()}`);
  }
}

new LoginScreen(new LightFactory()).render();
new LoginScreen(new DarkFactory()).render();
```

```text
ô nhập sáng + nút sáng
ô nhập tối + nút tối
```

```python
# abstract_factory_demo.py
from typing import Protocol


class Button(Protocol):
    def draw(self) -> str: ...


class Input(Protocol):
    def draw(self) -> str: ...


class UiFactory(Protocol):
    def create_button(self) -> Button: ...

    def create_input(self) -> Input: ...


class LightButton:
    def draw(self) -> str:
        return "nút sáng"


class LightInput:
    def draw(self) -> str:
        return "ô nhập sáng"


class DarkButton:
    def draw(self) -> str:
        return "nút tối"


class DarkInput:
    def draw(self) -> str:
        return "ô nhập tối"


# Có đủ method là khớp UiFactory, không cần khai báo kế thừa
class LightFactory:
    def create_button(self) -> Button:
        return LightButton()

    def create_input(self) -> Input:
        return LightInput()


class DarkFactory:
    def create_button(self) -> Button:
        return DarkButton()

    def create_input(self) -> Input:
        return DarkInput()


class LoginScreen:
    def __init__(self, factory: UiFactory) -> None:
        self._button = factory.create_button()
        self._input = factory.create_input()

    def render(self) -> None:
        print(f"{self._input.draw()} + {self._button.draw()}")


if __name__ == "__main__":
    LoginScreen(LightFactory()).render()
    LoginScreen(DarkFactory()).render()
```

```text
ô nhập sáng + nút sáng
ô nhập tối + nút tối
```

```php
<?php
// abstract-factory-demo.php
declare(strict_types=1);

interface Button
{
    public function draw(): string;
}

interface Input
{
    public function draw(): string;
}

interface UiFactory
{
    public function createButton(): Button;

    public function createInput(): Input;
}

final class LightButton implements Button
{
    public function draw(): string
    {
        return 'nút sáng';
    }
}

final class LightInput implements Input
{
    public function draw(): string
    {
        return 'ô nhập sáng';
    }
}

final class DarkButton implements Button
{
    public function draw(): string
    {
        return 'nút tối';
    }
}

final class DarkInput implements Input
{
    public function draw(): string
    {
        return 'ô nhập tối';
    }
}

final class LightFactory implements UiFactory
{
    public function createButton(): Button
    {
        return new LightButton();
    }

    public function createInput(): Input
    {
        return new LightInput();
    }
}

final class DarkFactory implements UiFactory
{
    public function createButton(): Button
    {
        return new DarkButton();
    }

    public function createInput(): Input
    {
        return new DarkInput();
    }
}

final class LoginScreen
{
    private readonly Button $button;
    private readonly Input $input;

    public function __construct(UiFactory $factory)
    {
        $this->button = $factory->createButton();
        $this->input = $factory->createInput();
    }

    public function render(): void
    {
        echo $this->input->draw(), ' + ', $this->button->draw(), PHP_EOL;
    }
}

(new LoginScreen(new LightFactory()))->render();
(new LoginScreen(new DarkFactory()))->render();
```

```text
ô nhập sáng + nút sáng
ô nhập tối + nút tối
```

:::typescript

Factory không giữ trạng thái thì không cần class. Một object là đủ, và TypeScript vẫn kiểm tra nó có đủ method:

```typescript
const lightFactory: UiFactory = {
  createButton: () => new LightButton(),
  createInput: () => new LightInput(),
};
```

:::

:::python

Class trong Python tự nó đã gọi được để tạo object, nên một factory chỉ cần gom các class cùng họ lại:

```python
from dataclasses import dataclass
from typing import Callable


@dataclass(frozen=True)
class UiFactory:
    create_button: Callable[[], Button]
    create_input: Callable[[], Input]


light = UiFactory(LightButton, LightInput)
dark = UiFactory(DarkButton, DarkInput)
```

:::

**So với Factory Method:**

| | Factory Method | Abstract Factory |
|---|---|---|
| Tạo | Một loại sản phẩm | Nhiều loại đi cùng nhau |
| Cách làm | Kế thừa: class con ghi đè một method | Composition: truyền object factory vào |
| Dễ thêm | Loại sản phẩm mới, qua class con mới | Họ mới, qua factory mới |
| Khó thêm | | Loại sản phẩm mới, vì phải sửa mọi factory |

## Khi nào dùng

- Các sản phẩm phải dùng cùng họ, trộn lẫn là sai.
- Cần đổi cả bộ một lúc: giao diện, nhà cung cấp cloud, loại database.

## Khi nào không nên dùng

- Chỉ có một loại sản phẩm, hoặc chỉ có một họ.
- Danh sách loại sản phẩm thay đổi thường xuyên.

## Trong thực tế

:::java

- `java.sql.Connection` tạo ra `Statement`, `PreparedStatement`, `CallableStatement` cùng thuộc một driver.
- `javax.xml.parsers.DocumentBuilderFactory` thường được nêu làm ví dụ, chủ yếu ở điểm chọn bản hiện thực mà bên gọi không cần biết.

:::

:::typescript

- Hai module `node:http` và `node:https` có cùng bộ `request()`, `createServer()`, `Agent`. Chọn module nào là chọn cả họ đó.
- `document` của trình duyệt tạo ra phần tử, đoạn chữ, chú thích qua các method `create...()`, và mọi node tạo ra đều thuộc về chính tài liệu đó.

:::

:::python

- `multiprocessing.get_context("spawn")` trả về một object tạo được `Process`, `Queue`, `Lock` dùng cùng một cách khởi động tiến trình. Trộn object từ hai context khác nhau có thể gây lỗi.
- Mỗi database backend của Django khai báo một bộ class đi cùng nhau, nên phần còn lại của framework không cần biết đang chạy PostgreSQL hay SQLite.

:::

:::php

- **PSR-17** định nghĩa các factory tạo request, response, stream, URI. Một thư viện HTTP thường hiện thực cả bộ, nên mọi object tạo ra đều cùng một thư viện.
- **Doctrine DBAL:** mỗi driver trả về kết nối, phần sinh SQL và phần chuyển đổi lỗi dành riêng cho một loại database.

:::

## Bài tập

1. Thêm `Checkbox` vào ví dụ. Đếm số class phải sửa để thấy điểm yếu của pattern.
2. Viết `CloudFactory` tạo `Storage` và `Queue`, với hai họ: `Local` (lưu trong bộ nhớ) và `Fake` (chỉ in log).
