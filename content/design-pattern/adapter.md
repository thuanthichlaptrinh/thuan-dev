---
title: "Adapter"
description: "Chuyển interface của một class có sẵn thành interface mà code của bạn đang cần."
hint: "nối hai interface không khớp"
group: "structural"
order: 6
stage: 1
---

## Vấn đề

Ứng dụng thanh toán qua interface `PaymentGateway`, với số tiền tính bằng đồng và lỗi báo qua exception. Bạn phải tích hợp SDK của đối tác "FastPay" (tên hư cấu). SDK này đặt tên method khác, nhận số tiền dạng chuỗi và báo kết quả bằng mã số. Bạn không sửa được SDK, cũng không muốn chi tiết của nó rải khắp ứng dụng.

## Ý tưởng

Viết một class đứng giữa. Nó implement interface của bạn, bên trong giữ object của đối tác, và phiên dịch cả ba thứ: lời gọi, dữ liệu, lỗi.

## Các vai

- **Target** (interface ứng dụng cần): `PaymentGateway`
- **Adaptee** (class có sẵn, không khớp): `FastPaySdk`
- **Adapter** (phiên dịch): `FastPayAdapter`
- **Client:** `CheckoutService`

## Ví dụ

```java
// AdapterDemo.java
class AdapterDemo {
    public static void main(String[] args) {
        CheckoutService checkout = new CheckoutService(new FastPayAdapter(new FastPaySdk()));
        checkout.checkout("DH01", 150_000);
        checkout.checkout("DH02", 99_000_000);
    }
}

// Interface của ứng dụng
interface PaymentGateway {
    void pay(String orderId, long amountVnd);
}

class PaymentException extends RuntimeException {
    PaymentException(String message) { super(message); }
}

// Giả lập thư viện của đối tác, không được sửa
class FastPaySdk {
    int makeTransaction(String amount, String currency, String reference) {
        System.out.println("FastPay nhận " + amount + " " + currency + " cho " + reference);
        return Long.parseLong(amount) <= 50_000_000 ? 0 : 51;
    }
}

class FastPayAdapter implements PaymentGateway {
    private final FastPaySdk sdk;

    FastPayAdapter(FastPaySdk sdk) { this.sdk = sdk; }

    public void pay(String orderId, long amountVnd) {
        int code = sdk.makeTransaction(String.valueOf(amountVnd), "VND", orderId);
        if (code != 0) {
            throw new PaymentException("FastPay từ chối, mã " + code);
        }
    }
}

class CheckoutService {
    private final PaymentGateway gateway;

    CheckoutService(PaymentGateway gateway) { this.gateway = gateway; }

    void checkout(String orderId, long amount) {
        try {
            gateway.pay(orderId, amount);
            System.out.println(orderId + ": thành công");
        } catch (PaymentException e) {
            System.out.println(orderId + ": thất bại (" + e.getMessage() + ")");
        }
    }
}
```

```text
FastPay nhận 150000 VND cho DH01
DH01: thành công
FastPay nhận 99000000 VND cho DH02
DH02: thất bại (FastPay từ chối, mã 51)
```

Đổi sang đối tác khác chỉ cần viết adapter mới. `CheckoutService` giữ nguyên, và khi test bạn có thể truyền một `PaymentGateway` giả.

Ví dụ trên là **object adapter**, dùng composition. Còn có **class adapter**, tức là `extends` luôn class của đối tác. Cách này ít dùng hơn vì chiếm mất suất kế thừa duy nhất và làm lộ các method của class cha.

## Khi nào dùng

- Tích hợp thư viện ngoài hoặc code cũ có interface không khớp.
- Muốn cô lập phụ thuộc bên ngoài vào một chỗ để dễ thay và dễ test.

## Khi nào không nên dùng

- Bạn sở hữu cả hai phía và sửa được. Sửa cho khớp thường gọn hơn là thêm một lớp phiên dịch.
- Adapter bắt đầu chứa logic nghiệp vụ như tính giảm giá. Hãy đưa phần đó ra ngoài, adapter chỉ nên phiên dịch.

## Trong thực tế

- `InputStreamReader`: biến `InputStream` (byte) thành `Reader` (ký tự).
- `Arrays.asList(array)`: cho phép dùng mảng qua interface `List`. Kích thước cố định, và `set` sẽ sửa luôn mảng gốc.
- Spring MVC: `HandlerAdapter` giúp `DispatcherServlet` gọi nhiều kiểu handler khác nhau theo một cách chung.

## Bài tập

1. Có class cũ `FahrenheitSensor` với method `double readF()`. Viết adapter để dùng nó qua interface `TemperatureSensor` với method `double celsius()`.
2. Viết thêm một SDK thanh toán hư cấu báo lỗi bằng cách trả về `null`. Viết adapter cho nó và chạy với cùng `CheckoutService`.
