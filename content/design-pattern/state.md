---
title: "State"
description: "Object đổi hành vi khi trạng thái bên trong thay đổi, nhờ giao việc cho một object trạng thái."
hint: "hành vi đổi theo trạng thái"
group: "behavioral"
order: 9
stage: 2
---

## Vấn đề

Đơn hàng đi qua các trạng thái mới, đã thanh toán, đã giao. Mỗi thao tác hợp lệ hay không tùy vào trạng thái:

```java
class NaiveOrder {
    private String status = "NEW";

    void pay() {
        if (status.equals("NEW")) status = "PAID";
        else if (status.equals("PAID")) throw new IllegalStateException("Đã thanh toán");
        else throw new IllegalStateException("Không thể thanh toán");
    }

    void ship() {
        if (status.equals("PAID")) status = "SHIPPED";
        else throw new IllegalStateException("Không thể giao");
    }
}
```

Luật của một trạng thái nằm rải ở mọi method. Muốn biết đơn đã thanh toán làm được gì, bạn phải đọc hết class.

Thêm trạng thái cũng dễ sót. Ví dụ đơn "trả góp" vừa được trả tiền tiếp, vừa được giao, nên phải sửa cả `pay()` và `ship()`. Quên một chỗ thì trình biên dịch không báo, và nhánh `else` sẽ từ chối một thao tác đáng lẽ hợp lệ.

## Ý tưởng

Mỗi trạng thái là một class, biết mình cho phép thao tác nào và chuyển sang trạng thái nào. Đơn hàng chỉ giữ trạng thái hiện tại và chuyển lời gọi cho nó.

## Các vai

- **Context:** `Order`, giữ trạng thái hiện tại.
- **State:** `OrderState`, khai báo các thao tác. Mặc định là từ chối.
- **Concrete State:** `NewState`, `PaidState`, `ShippedState`.

## Ví dụ

```java
// StateDemo.java
class StateDemo {
    public static void main(String[] args) {
        Order order = new Order();
        tryRun(order::ship); // chưa thanh toán nên bị từ chối
        tryRun(order::pay);
        tryRun(order::ship);
        tryRun(order::pay);
    }

    static void tryRun(Runnable action) {
        try {
            action.run();
        } catch (IllegalStateException e) {
            System.out.println("Lỗi: " + e.getMessage());
        }
    }
}

class Order {
    private OrderState state = new NewState();

    void pay() { state.pay(this); }

    void ship() { state.ship(this); }

    void changeState(OrderState next) {
        System.out.println(state.name() + " -> " + next.name());
        state = next;
    }
}

interface OrderState {
    String name();

    default void pay(Order order) {
        throw new IllegalStateException("Không thể thanh toán khi đơn " + name());
    }

    default void ship(Order order) {
        throw new IllegalStateException("Không thể giao khi đơn " + name());
    }
}

class NewState implements OrderState {
    public String name() { return "MỚI"; }

    @Override
    public void pay(Order order) { order.changeState(new PaidState()); }
}

class PaidState implements OrderState {
    public String name() { return "ĐÃ THANH TOÁN"; }

    @Override
    public void ship(Order order) { order.changeState(new ShippedState()); }
}

class ShippedState implements OrderState {
    public String name() { return "ĐÃ GIAO"; }
}
```

```text
Lỗi: Không thể giao khi đơn MỚI
MỚI -> ĐÃ THANH TOÁN
ĐÃ THANH TOÁN -> ĐÃ GIAO
Lỗi: Không thể thanh toán khi đơn ĐÃ GIAO
```

**So với Strategy:** cấu trúc gần như giống hệt, khác ở mục đích.

| | Strategy | State |
|---|---|---|
| Ai chọn | Thường là bên gọi | Thường là chính các trạng thái, hoặc context |
| Các lựa chọn có biết nhau không | Không | Có thể, vì trạng thái này chuyển sang trạng thái kia |
| Trả lời câu hỏi | Làm việc này *bằng cách nào*? | *Đang ở đâu* thì được làm gì? |

## Khi nào dùng

- Hành vi phụ thuộc nhiều vào trạng thái, và cùng một chuỗi `if/else` lặp lại ở nhiều method.
- Mỗi trạng thái có logic riêng đáng kể.

## Khi nào không nên dùng

- Ít trạng thái, logic đơn giản. Một `enum` kèm bảng các bước chuyển hợp lệ thường là đủ.
- Trạng thái chỉ để hiển thị, không làm đổi hành vi.

## Trong thực tế

- Spring Statemachine là thư viện để mô tả trạng thái và các bước chuyển.
- `Thread.State` của JDK chỉ là một `enum` cho biết trạng thái, **không** phải State pattern.

## Bài tập

1. Thêm trạng thái `CancelledState`: hủy được khi đơn mới hoặc đã thanh toán, không hủy được khi đã giao. Bạn phải sửa những class nào?
2. Viết lại bằng `enum OrderStatus` có method `canMoveTo(OrderStatus next)`. Bản nào dễ đọc hơn trong trường hợp này?
