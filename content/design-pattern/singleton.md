---
title: "Singleton"
description: "Bảo đảm một class chỉ có một instance và cung cấp một điểm truy cập tới nó."
hint: "chỉ một instance"
group: "creational"
order: 7
stage: 1
---

## Vấn đề

Một số thứ chỉ nên có một bản trong ứng dụng, chẳng hạn bộ cấu hình đã nạp hoặc một registry dùng chung. Nếu ai cũng `new` được, mỗi nơi có thể giữ một bản khác nhau.

Cách viết đầu tiên thường có lỗi khi chạy nhiều luồng:

```java
class UnsafeConfig {
    private static UnsafeConfig instance;

    private UnsafeConfig() {}

    static UnsafeConfig getInstance() {
        if (instance == null) {            // hai luồng có thể cùng thấy null
            instance = new UnsafeConfig(); // và tạo ra hai object
        }
        return instance;
    }
}
```

## Ý tưởng

Giấu constructor để bên ngoài không tạo được, class tự giữ instance duy nhất. Trong Java, hãy tận dụng việc JVM bảo đảm mỗi class chỉ được khởi tạo một lần và an toàn giữa các luồng, thay vì tự viết khóa.

## Các vai

- **Singleton** (tự quản lý instance duy nhất): `Counter` và `AppConfig`

## Ví dụ

```java
// SingletonDemo.java
class SingletonDemo {
    public static void main(String[] args) {
        Counter.INSTANCE.increment();
        Counter.INSTANCE.increment();
        System.out.println("Đếm: " + Counter.INSTANCE.value());

        System.out.println("Chưa ai dùng AppConfig");
        AppConfig first = AppConfig.getInstance();
        AppConfig second = AppConfig.getInstance();
        System.out.println("Cùng một object: " + (first == second));
    }
}

// Cách 1: enum. Ngắn gọn, an toàn cả với serialization và reflection
enum Counter {
    INSTANCE;

    private int value;

    synchronized void increment() { value++; }

    synchronized int value() { return value; }
}

// Cách 2: holder idiom. Chỉ tạo khi được gọi lần đầu
final class AppConfig {
    private AppConfig() { System.out.println("Nạp cấu hình"); }

    static AppConfig getInstance() { return Holder.INSTANCE; }

    private static class Holder {
        private static final AppConfig INSTANCE = new AppConfig();
    }
}
```

```text
Đếm: 2
Chưa ai dùng AppConfig
Nạp cấu hình
Cùng một object: true
```

Dòng "Nạp cấu hình" chỉ in ra một lần và in sau dòng "Chưa ai dùng", cho thấy object được tạo đúng lúc cần.

Bạn sẽ còn gặp hai cách khác trong code cũ:

- **Trường `static final`** khởi tạo sẵn: đơn giản và an toàn, hợp khi không cần trì hoãn việc tạo.
- **Double-checked locking:** kiểm tra null hai lần quanh khối `synchronized`. Bắt buộc trường phải là `volatile`, thiếu là sai. Holder idiom thường dễ viết đúng hơn.

**Lưu ý:** Singleton chỉ an toàn ở bước *tạo*. Nếu object có dữ liệu thay đổi được, bạn vẫn phải tự lo đồng bộ, như `synchronized` trong `Counter`.

## Khi nào dùng

- Thật sự chỉ được phép có một instance, không phải chỉ vì *hiện tại* cần một.
- Object không có trạng thái, hoặc trạng thái không đổi sau khi tạo.

## Khi nào không nên dùng

Singleton là pattern bị lạm dụng nhiều nhất, vì nó thực chất là biến toàn cục:

- **Giấu phụ thuộc:** nhìn constructor không biết class cần gì, phải đọc hết thân method mới thấy `AppConfig.getInstance()`.
- **Khó test:** khó thay bằng bản giả, và dữ liệu từ test này có thể dính sang test khác.
- **Coupling cao:** mọi nơi gắn với class cụ thể thay vì interface.

Cách thay thế thường tốt hơn: tạo **một** instance ở nơi khởi động ứng dụng, rồi truyền vào constructor của những class cần nó. Ứng dụng vẫn chỉ có một object, nhưng phụ thuộc hiện rõ và thay được.

## Trong thực tế

- `Runtime.getRuntime()` trả về object `Runtime` duy nhất của ứng dụng.
- Bean trong Spring mặc định có scope `singleton`, nghĩa là một instance cho **mỗi bean definition trong mỗi container**. Đây không phải Singleton của GoF: class vẫn có constructor bình thường, và bạn vẫn có thể tạo thêm object. Bean này được nhiều luồng dùng chung, nên tránh để trạng thái thay đổi trong trường của nó.

## Bài tập

1. Viết `IdGenerator` bằng enum, trả về số tăng dần. Cho 10 luồng cùng gọi, mỗi luồng 1000 lần, và kiểm tra không có số nào trùng.
2. Viết một class gọi thẳng `AppConfig.getInstance()`, rồi refactor để nhận cấu hình qua constructor bằng một interface. Viết thử một bản cấu hình giả để thấy việc test dễ hơn ra sao.
