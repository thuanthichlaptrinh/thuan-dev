---
title: "Facade"
description: "Cung cấp một cửa vào đơn giản cho một nhóm class phức tạp bên trong."
hint: "một cửa vào đơn giản"
group: "structural"
order: 11
stage: 2
---

## Vấn đề

Để đặt một đơn hàng, controller phải kiểm tra kho, tính tiền, thanh toán, tạo vận đơn, đúng thứ tự. App mobile và trang quản trị cũng cần làm y như vậy. Mỗi nơi tự ghép các bước, và mọi nơi đều phụ thuộc vào cả bốn class.

## Ý tưởng

Tạo một class đứng trước, có method `placeOrder()` lo việc điều phối. Bên gọi chỉ biết class này. Các class bên trong vẫn dùng trực tiếp được khi thật sự cần.

## Các vai

- **Facade:** `CheckoutFacade`.
- **Subsystem:** `InventoryService`, `PaymentService`, `ShippingService`. Chúng không biết facade tồn tại.
- **Client:** `main`.

## Ví dụ

```java
// FacadeDemo.java
import java.util.HashMap;
import java.util.Map;

class FacadeDemo {
    public static void main(String[] args) {
        CheckoutFacade checkout = new CheckoutFacade(
                new InventoryService(), new PaymentService(), new ShippingService());

        System.out.println(checkout.placeOrder("Bàn phím", 500_000));
        System.out.println(checkout.placeOrder("Bàn phím", 500_000));
    }
}

class CheckoutFacade {
    private final InventoryService inventory;
    private final PaymentService payment;
    private final ShippingService shipping;

    CheckoutFacade(InventoryService inventory, PaymentService payment, ShippingService shipping) {
        this.inventory = inventory;
        this.payment = payment;
        this.shipping = shipping;
    }

    String placeOrder(String product, long price) {
        if (!inventory.reserve(product)) {
            return "Thất bại: hết hàng";
        }
        payment.charge(price);
        return "Thành công, mã vận đơn " + shipping.createShipment(product);
    }
}

class InventoryService {
    private final Map<String, Integer> stock = new HashMap<>(Map.of("Bàn phím", 1));

    boolean reserve(String product) {
        int quantity = stock.getOrDefault(product, 0);
        if (quantity == 0) return false;
        stock.put(product, quantity - 1);
        return true;
    }
}

class PaymentService {
    void charge(long amount) { System.out.println("Thu " + amount + " đồng"); }
}

class ShippingService {
    private int nextId = 1;

    String createShipment(String product) { return "VD-" + nextId++; }
}
```

```text
Thu 500000 đồng
Thành công, mã vận đơn VD-1
Thất bại: hết hàng
```

## Khi nào dùng

- Nhiều nơi phải lặp lại cùng một chuỗi lời gọi tới nhiều class.
- Muốn che một thư viện phức tạp, hoặc tạo ranh giới giữa các module.

## Khi nào không nên dùng

- Facade chỉ chuyển tiếp từng method một, không đơn giản hóa được gì.
- Facade phình ra thành class làm mọi việc. Hãy tách theo từng nghiệp vụ, và để logic chi tiết ở các class bên trong.

## Trong thực tế

- SLF4J: tên đầy đủ là *Simple Logging Facade for Java*, che các thư viện log phía sau.
- Trong ứng dụng Spring, một class `@Service` điều phối nhiều service và repository thường đóng vai trò facade.

## Bài tập

1. Viết `VideoConverterFacade` với một method `convert(file, format)`, bên trong gồm đọc file, giải mã, nén, ghi file (in ra console là được).
2. Sửa `charge()` để ném exception khi số tiền vượt 1.000.000. Lúc đó hàng đã giữ sẽ ra sao? Thêm method `release(product)` vào `InventoryService`, rồi sửa `placeOrder()` để trả hàng lại kho khi thanh toán lỗi.
