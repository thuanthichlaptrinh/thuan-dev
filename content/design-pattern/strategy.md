---
title: "Strategy"
description: "Tách mỗi thuật toán thành một object riêng để thay đổi qua lại mà không sửa nơi sử dụng."
hint: "thay đổi thuật toán"
group: "behavioral"
order: 1
stage: 1
---

## Vấn đề

Cửa hàng có nhiều cách tính phí giao hàng. Cách viết đầu tiên thường là:

```java
class ShippingCalculator {
    long fee(String type, int weightKg) {
        if (type.equals("STANDARD")) {
            return 15_000 + 2_000L * weightKg;
        } else if (type.equals("EXPRESS")) {
            // trọn gói 2 kg đầu, sau đó tính từng kg vượt
            return 40_000 + 10_000L * Math.max(0, weightKg - 2);
        }
        throw new IllegalArgumentException("Không hỗ trợ: " + type);
    }
}
```

Mỗi cách giao mới lại phải sửa method này. Càng về sau, các nhánh càng dài, khó test riêng và dễ sửa nhầm lẫn nhau.

## Ý tưởng

Đưa mỗi nhánh thành một class cùng implement một interface. Nơi sử dụng giữ một tham chiếu tới interface đó và gọi nó, không cần biết đang dùng thuật toán nào.

## Các vai

- **Strategy** (interface chung): `ShippingStrategy`
- **Concrete Strategy** (từng thuật toán): `StandardShipping`, `ExpressShipping`
- **Context** (nơi sử dụng): `Checkout`

## Ví dụ

```java
// StrategyDemo.java
class StrategyDemo {
    public static void main(String[] args) {
        Checkout checkout = new Checkout(new StandardShipping());
        System.out.println("Thường: " + checkout.total(200_000, 3));

        checkout.setShipping(new ExpressShipping());
        System.out.println("Nhanh: " + checkout.total(200_000, 3));

        // Interface chỉ có một method nên dùng lambda được
        checkout.setShipping(weightKg -> 0);
        System.out.println("Miễn phí: " + checkout.total(200_000, 3));
    }
}

@FunctionalInterface
interface ShippingStrategy {
    long fee(int weightKg);
}

class StandardShipping implements ShippingStrategy {
    public long fee(int weightKg) { return 15_000 + 2_000L * weightKg; }
}

class ExpressShipping implements ShippingStrategy {
    // Trọn gói 2 kg đầu, sau đó tính từng kg vượt
    public long fee(int weightKg) { return 40_000 + 10_000L * Math.max(0, weightKg - 2); }
}

class Checkout {
    private ShippingStrategy shipping;

    Checkout(ShippingStrategy shipping) { this.shipping = shipping; }

    void setShipping(ShippingStrategy shipping) { this.shipping = shipping; }

    long total(long itemsPrice, int weightKg) {
        return itemsPrice + shipping.fee(weightKg);
    }
}
```

```text
Thường: 221000
Nhanh: 250000
Miễn phí: 200000
```

`Checkout` không đổi dòng nào khi có thêm cách giao mới. Thuật toán ngắn thì dùng lambda. Thuật toán dài hoặc có cấu hình riêng thì nên viết thành class có tên.

Ở đây hai cách giao có **cách tính khác nhau**, nên tách class là đáng. Nếu mọi cách giao đều là "phí cơ bản + giá mỗi kg" và chỉ khác con số, một `record ShippingRate(long base, long perKg)` là đủ.

## Khi nào dùng

- Có nhiều cách làm cùng một việc và cần chọn lúc chạy.
- Chuỗi `if/else` hoặc `switch` chọn thuật toán cứ dài ra theo thời gian.
- Muốn test từng thuật toán độc lập.

## Khi nào không nên dùng

- Chỉ có hai nhánh ngắn và gần như không bao giờ thêm. Một câu `if` dễ đọc hơn.
- Các "thuật toán" chỉ khác nhau một con số. Khi đó truyền tham số là đủ.

Strategy không làm việc chọn lựa biến mất. Vẫn phải có một nơi quyết định dùng strategy nào, thường là một `Map` hoặc một factory.

## Trong thực tế

- `java.util.Comparator`: cùng một `list.sort(...)`, truyền comparator khác thì thứ tự khác.
- `java.util.concurrent.RejectedExecutionHandler`: cách `ThreadPoolExecutor` xử lý khi không nhận thêm được việc.
- Spring Security có `PasswordEncoder`, với nhiều cách mã hóa mật khẩu khác nhau.

## Bài tập

1. Viết hệ thống giảm giá gồm: giảm theo phần trăm, giảm số tiền cố định, không giảm. Bảo đảm tổng tiền không bao giờ âm.
2. Dùng `Map<String, ShippingStrategy>` để chọn cách giao theo mã do người dùng nhập. Xử lý trường hợp mã không tồn tại.
