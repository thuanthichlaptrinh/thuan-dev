---
title: "Mediator"
description: "Cho các object giao tiếp qua một object trung gian, thay vì tham chiếu trực tiếp lẫn nhau."
hint: "giao tiếp qua trung gian"
group: "behavioral"
order: 18
stage: 3
---

## Vấn đề

Một form đăng ký có ô chọn "Là công ty", ô nhập mã số thuế và nút Gửi. Tick ô chọn thì ô mã số thuế phải hiện ra, và nút Gửi chỉ bật khi dữ liệu hợp lệ.

Nếu ô chọn giữ tham chiếu tới ô nhập, ô nhập giữ tham chiếu tới nút, thì mọi thành phần dính chặt vào nhau. Bạn không thể mang ô chọn sang form khác. Với n thành phần, số liên kết có thể lên tới n × (n − 1).

## Ý tưởng

Mỗi thành phần chỉ biết một object trung gian. Khi có thay đổi, nó báo cho trung gian, và trung gian quyết định ai phải làm gì. Tháp điều khiển sân bay hoạt động đúng như vậy: các máy bay không tự thương lượng với nhau.

## Các vai

- **Mediator:** `FormMediator`, khai báo cách các thành phần báo tin.
- **Concrete Mediator:** `RegisterForm`, chứa quy tắc phối hợp.
- **Colleague:** `CheckBox`, `TextField`, `Button`. Chúng không biết đến nhau.

## Ví dụ

```java
// MediatorDemo.java
class MediatorDemo {
    public static void main(String[] args) {
        RegisterForm form = new RegisterForm();
        form.show();

        form.company.setChecked(true);
        form.show();

        form.taxCode.setText("0123456789");
        form.show();
    }
}

interface FormMediator {
    void changed();
}

class CheckBox {
    private final FormMediator mediator;
    private boolean checked;

    CheckBox(FormMediator mediator) { this.mediator = mediator; }

    boolean isChecked() { return checked; }

    void setChecked(boolean checked) {
        this.checked = checked;
        mediator.changed(); // chỉ báo tin, không biết ai sẽ phản ứng
    }
}

class TextField {
    private final FormMediator mediator;
    private String text = "";
    boolean visible;

    TextField(FormMediator mediator) { this.mediator = mediator; }

    String getText() { return text; }

    void setText(String text) {
        this.text = text;
        mediator.changed();
    }
}

class Button {
    boolean enabled;
}

class RegisterForm implements FormMediator {
    final CheckBox company = new CheckBox(this);
    final TextField taxCode = new TextField(this);
    final Button submit = new Button();

    RegisterForm() { changed(); }

    // Toàn bộ quy tắc phối hợp nằm ở một chỗ
    public void changed() {
        taxCode.visible = company.isChecked();
        submit.enabled = !company.isChecked() || !taxCode.getText().isBlank();
    }

    void show() {
        System.out.println("Hiện mã số thuế: " + taxCode.visible + ", bật nút Gửi: " + submit.enabled);
    }
}
```

```text
Hiện mã số thuế: false, bật nút Gửi: true
Hiện mã số thuế: true, bật nút Gửi: false
Hiện mã số thuế: true, bật nút Gửi: true
```

```typescript
// mediator-demo.ts
interface FormMediator {
  changed(): void;
}

class CheckBox {
  readonly #mediator: FormMediator;
  #checked = false;

  constructor(mediator: FormMediator) {
    this.#mediator = mediator;
  }

  get checked(): boolean { return this.#checked; }

  setChecked(checked: boolean): void {
    this.#checked = checked;
    this.#mediator.changed(); // chỉ báo tin, không biết ai sẽ phản ứng
  }
}

class TextField {
  readonly #mediator: FormMediator;
  #text = '';
  visible = false;

  constructor(mediator: FormMediator) {
    this.#mediator = mediator;
  }

  get text(): string { return this.#text; }

  setText(text: string): void {
    this.#text = text;
    this.#mediator.changed();
  }
}

class Button {
  enabled = false;
}

class RegisterForm implements FormMediator {
  readonly company = new CheckBox(this);
  readonly taxCode = new TextField(this);
  readonly submit = new Button();

  constructor() {
    this.changed();
  }

  // Toàn bộ quy tắc phối hợp nằm ở một chỗ
  changed(): void {
    this.taxCode.visible = this.company.checked;
    this.submit.enabled = !this.company.checked || this.taxCode.text.trim() !== '';
  }

  show(): void {
    console.log(`Hiện mã số thuế: ${this.taxCode.visible}, bật nút Gửi: ${this.submit.enabled}`);
  }
}

const form = new RegisterForm();
form.show();

form.company.setChecked(true);
form.show();

form.taxCode.setText('0123456789');
form.show();
```

```text
Hiện mã số thuế: false, bật nút Gửi: true
Hiện mã số thuế: true, bật nút Gửi: false
Hiện mã số thuế: true, bật nút Gửi: true
```

```python
# mediator_demo.py
from typing import Protocol


class FormMediator(Protocol):
    def changed(self) -> None: ...


class CheckBox:
    def __init__(self, mediator: FormMediator) -> None:
        self._mediator = mediator
        self._checked = False

    @property
    def checked(self) -> bool:
        return self._checked

    def set_checked(self, checked: bool) -> None:
        self._checked = checked
        self._mediator.changed()  # chỉ báo tin, không biết ai sẽ phản ứng


class TextField:
    def __init__(self, mediator: FormMediator) -> None:
        self._mediator = mediator
        self._text = ""
        self.visible = False

    @property
    def text(self) -> str:
        return self._text

    def set_text(self, text: str) -> None:
        self._text = text
        self._mediator.changed()


class Button:
    def __init__(self) -> None:
        self.enabled = False


class RegisterForm:
    def __init__(self) -> None:
        self.company = CheckBox(self)
        self.tax_code = TextField(self)
        self.submit = Button()
        self.changed()

    # Toàn bộ quy tắc phối hợp nằm ở một chỗ
    def changed(self) -> None:
        self.tax_code.visible = self.company.checked
        self.submit.enabled = not self.company.checked or bool(self.tax_code.text.strip())

    def show(self) -> None:
        print(f"Hiện mã số thuế: {self.tax_code.visible}, bật nút Gửi: {self.submit.enabled}")


if __name__ == "__main__":
    form = RegisterForm()
    form.show()

    form.company.set_checked(True)
    form.show()

    form.tax_code.set_text("0123456789")
    form.show()
```

```text
Hiện mã số thuế: False, bật nút Gửi: True
Hiện mã số thuế: True, bật nút Gửi: False
Hiện mã số thuế: True, bật nút Gửi: True
```

```php
<?php
// mediator-demo.php
declare(strict_types=1);

interface FormMediator
{
    public function changed(): void;
}

final class CheckBox
{
    private bool $checked = false;

    public function __construct(private readonly FormMediator $mediator)
    {
    }

    public function isChecked(): bool
    {
        return $this->checked;
    }

    public function setChecked(bool $checked): void
    {
        $this->checked = $checked;
        $this->mediator->changed(); // chỉ báo tin, không biết ai sẽ phản ứng
    }
}

final class TextField
{
    public bool $visible = false;
    private string $text = '';

    public function __construct(private readonly FormMediator $mediator)
    {
    }

    public function getText(): string
    {
        return $this->text;
    }

    public function setText(string $text): void
    {
        $this->text = $text;
        $this->mediator->changed();
    }
}

final class Button
{
    public bool $enabled = false;
}

final class RegisterForm implements FormMediator
{
    public readonly CheckBox $company;
    public readonly TextField $taxCode;
    public readonly Button $submit;

    public function __construct()
    {
        $this->company = new CheckBox($this);
        $this->taxCode = new TextField($this);
        $this->submit = new Button();
        $this->changed();
    }

    // Toàn bộ quy tắc phối hợp nằm ở một chỗ
    public function changed(): void
    {
        $this->taxCode->visible = $this->company->isChecked();
        $this->submit->enabled = !$this->company->isChecked() || trim($this->taxCode->getText()) !== '';
    }

    public function show(): void
    {
        printf(
            "Hiện mã số thuế: %s, bật nút Gửi: %s\n",
            var_export($this->taxCode->visible, true),
            var_export($this->submit->enabled, true),
        );
    }
}

$form = new RegisterForm();
$form->show();

$form->company->setChecked(true);
$form->show();

$form->taxCode->setText('0123456789');
$form->show();
```

```text
Hiện mã số thuế: false, bật nút Gửi: true
Hiện mã số thuế: true, bật nút Gửi: false
Hiện mã số thuế: true, bật nút Gửi: true
```

:::typescript python

Vì hàm truyền đi được như mọi giá trị khác, mỗi thành phần thường chỉ nhận một callback báo "tôi vừa đổi" thay cho cả object trung gian. Các vai vẫn vậy: form là nơi duy nhất giữ quy tắc phối hợp.

:::

## Khi nào dùng

- Nhiều object tham chiếu chéo nhau, sửa một cái phải xem lại các cái khác.
- Muốn dùng lại một thành phần ở nơi khác nhưng nó kéo theo quá nhiều phụ thuộc.

## Khi nào không nên dùng

- Chỉ có hai object nói chuyện với nhau. Gọi trực tiếp dễ hiểu hơn.
- Mediator đang phình to và ôm cả logic nghiệp vụ. Khi đó nó trở thành **god object**: độ phức tạp không mất đi mà chỉ dồn về một chỗ. Hãy tách mediator theo từng nhóm chức năng và giữ nó ở vai trò *điều phối*.

**Khác Observer thế nào?** Observer phát tin *một chiều*, nơi phát không quan tâm ai nhận và nhận để làm gì. Mediator *biết* các thành phần và chứa quy tắc phối hợp giữa chúng. Hai pattern có thể kết hợp: thành phần báo tin cho mediator bằng Observer.

## Trong thực tế

:::java

- **`ExecutorService`:** nơi gửi task và các thread chạy task không biết nhau, mọi thứ đi qua executor. Đây là ví dụ hay được nêu, dù nó không giống hệt cấu trúc gốc.
- **`DispatcherServlet` của Spring MVC:** điều phối giữa handler mapping, controller và view resolver. Tên gọi chính xác của nó là Front Controller, nhưng vai trò điều phối tương tự Mediator.

:::

:::typescript

- **React:** hai component con cần phối hợp thì đưa state lên component cha. Cha giữ dữ liệu và truyền xuống, các con không biết nhau.
- **Socket.IO:** các client không kết nối với nhau. Chúng gửi tin cho server, và server chuyển tới những client trong cùng phòng.

:::

:::python

- **`concurrent.futures.Executor`:** nơi gửi việc và các luồng chạy việc không biết nhau, mọi thứ đi qua executor. Đây là ví dụ hay được nêu, dù nó không giống hệt cấu trúc gốc.
- **Django Channels:** các kết nối WebSocket không gọi thẳng nhau mà gửi tin cho một group, và channel layer chuyển tới mọi kết nối trong group đó.

:::

:::php

- **Symfony EventDispatcher:** các thành phần không gọi nhau mà gửi sự kiện qua dispatcher. Tài liệu của Symfony nói component này hiện thực cả Mediator lẫn Observer.
- **Symfony Messenger:** nơi gửi message và handler xử lý không biết nhau, message bus đứng giữa để chuyển.

:::

## Bài tập

1. Viết phòng chat: `User` gửi tin qua `ChatRoom`, và `ChatRoom` chuyển tới mọi người trừ người gửi.
2. Thêm tin nhắn riêng vào phòng chat mà không sửa cách các `User` liên hệ với nhau.
