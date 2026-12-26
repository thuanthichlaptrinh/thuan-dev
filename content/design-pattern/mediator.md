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

## Khi nào dùng

- Nhiều object tham chiếu chéo nhau, sửa một cái phải xem lại các cái khác.
- Muốn dùng lại một thành phần ở nơi khác nhưng nó kéo theo quá nhiều phụ thuộc.

## Khi nào không nên dùng

- Chỉ có hai object nói chuyện với nhau. Gọi trực tiếp dễ hiểu hơn.
- Mediator đang phình to và ôm cả logic nghiệp vụ. Khi đó nó trở thành **god object**: độ phức tạp không mất đi mà chỉ dồn về một chỗ. Hãy tách mediator theo từng nhóm chức năng và giữ nó ở vai trò *điều phối*.

**Khác Observer thế nào?** Observer phát tin *một chiều*, nơi phát không quan tâm ai nhận và nhận để làm gì. Mediator *biết* các thành phần và chứa quy tắc phối hợp giữa chúng. Hai pattern có thể kết hợp: thành phần báo tin cho mediator bằng Observer.

## Trong thực tế

- **`ExecutorService`:** nơi gửi task và các thread chạy task không biết nhau, mọi thứ đi qua executor. Đây là ví dụ hay được nêu, dù nó không giống hệt cấu trúc gốc.
- **`DispatcherServlet` của Spring MVC:** điều phối giữa handler mapping, controller và view resolver. Tên gọi chính xác của nó là Front Controller, nhưng vai trò điều phối tương tự Mediator.

## Bài tập

1. Viết phòng chat: `User` gửi tin qua `ChatRoom`, và `ChatRoom` chuyển tới mọi người trừ người gửi.
2. Thêm tin nhắn riêng vào phòng chat mà không sửa cách các `User` liên hệ với nhau.
