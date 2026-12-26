---
title: "Abstract Factory"
description: "Tạo ra cả một họ object đi cùng nhau, đảm bảo chúng khớp với nhau."
hint: "tạo cả họ object"
group: "creational"
order: 16
stage: 2
---

## Vấn đề

Ứng dụng có giao diện sáng và tối. Mỗi giao diện có nút và ô nhập riêng. Nếu mỗi nơi tự `new LightButton()` hay `new DarkInput()`, sẽ có lúc một màn hình lẫn lộn cả hai.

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

- `java.sql.Connection` tạo ra `Statement`, `PreparedStatement`, `CallableStatement` cùng thuộc một driver.
- `javax.xml.parsers.DocumentBuilderFactory` thường được nêu làm ví dụ, chủ yếu ở điểm chọn bản hiện thực mà bên gọi không cần biết.

## Bài tập

1. Thêm `Checkbox` vào ví dụ. Đếm số class phải sửa để thấy điểm yếu của pattern.
2. Viết `CloudFactory` tạo `Storage` và `Queue`, với hai họ: `Local` (lưu trong bộ nhớ) và `Fake` (chỉ in log).
