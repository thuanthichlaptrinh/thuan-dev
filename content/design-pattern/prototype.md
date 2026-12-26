---
title: "Prototype"
description: "Tạo object mới bằng cách sao chép một object có sẵn, thay vì dựng lại từ đầu."
hint: "tạo object bằng cách sao chép"
group: "creational"
order: 20
stage: 3
---

## Vấn đề

Bạn có một báo cáo đã cấu hình xong với nhiều mục, và muốn tạo bản mới chỉ khác tiêu đề. Dựng lại từ đầu thì dài và dễ sót.

Tự chép từng trường ở bên ngoài cũng không ổn: có trường `private`, và nếu bạn chỉ có biến kiểu interface thì không biết class thật để `new`.

## Ý tưởng

Để object tự biết cách sao chép chính nó. Bên ngoài chỉ gọi `copy()`.

Điều quan trọng nhất là phân biệt hai kiểu sao chép:

- **Shallow copy (nông):** chép giá trị các trường. Trường là tham chiếu thì hai bản *dùng chung* object bên trong.
- **Deep copy (sâu):** chép cả các object bên trong. Hai bản độc lập hoàn toàn.

Trường bất biến như `String` thì dùng chung vẫn an toàn, không cần chép sâu.

## Các vai

- **Prototype:** `Copyable`, khai báo `copy()`.
- **Concrete Prototype:** `Report`, tự sao chép qua copy constructor.
- **Client:** `PrototypeDemo`, tạo bản mới từ bản mẫu.

## Ví dụ

```java
// PrototypeDemo.java
import java.util.ArrayList;
import java.util.List;

class PrototypeDemo {
    public static void main(String[] args) {
        Report template = new Report("Mẫu", new ArrayList<>(List.of("Doanh thu", "Chi phí")));

        Report shallow = template.shallowCopy();
        shallow.sections.add("Lỗi: lan sang bản mẫu");
        System.out.println("Mẫu sau khi sửa bản nông: " + template.sections);

        template.sections.remove(2);

        Report deep = template.copy();
        deep.title = "Tháng 1";
        deep.sections.add("Dự báo");
        System.out.println("Mẫu sau khi sửa bản sâu: " + template.sections);
        System.out.println(deep.title + ": " + deep.sections);
    }
}

interface Copyable<T> {
    T copy();
}

class Report implements Copyable<Report> {
    String title;
    final List<String> sections;

    Report(String title, List<String> sections) {
        this.title = title;
        this.sections = sections;
    }

    // Copy constructor: sao chép sâu danh sách
    Report(Report other) {
        this(other.title, new ArrayList<>(other.sections));
    }

    public Report copy() { return new Report(this); }

    // Chỉ để minh họa lỗi: hai báo cáo dùng chung một danh sách
    Report shallowCopy() { return new Report(title, sections); }
}
```

```text
Mẫu sau khi sửa bản nông: [Doanh thu, Chi phí, Lỗi: lan sang bản mẫu]
Mẫu sau khi sửa bản sâu: [Doanh thu, Chi phí]
Tháng 1: [Doanh thu, Chi phí, Dự báo]
```

## Vì sao nên tránh `clone()`

Java có sẵn `Object.clone()`, nhưng *Effective Java* khuyên nên hạn chế:

- `Cloneable` không khai báo method nào. Quên implement nó thì `super.clone()` ném `CloneNotSupportedException` lúc chạy.
- Mặc định chỉ sao chép nông.
- Tạo object mà không gọi constructor, nên bỏ qua bước kiểm tra trong đó.
- Khó dùng với trường `final` cần chép sâu.

Copy constructor hoặc method `copy()` rõ ràng hơn. Ngoại lệ hợp lý là mảng: `array.clone()` dùng tốt, nhưng cũng chỉ sao chép nông.

## Khi nào dùng

- Khởi tạo tốn kém, ví dụ phải đọc file hay tính toán lâu, còn sao chép thì rẻ.
- Có nhiều cấu hình mẫu và cần các biến thể khác nhau chút ít.
- Cần sao chép mà chỉ biết interface, không biết class cụ thể.

## Khi nào không nên dùng

- Object bất biến. Dùng chung luôn, không cần chép.
- Object đơn giản, `new` là đủ.
- Object có tham chiếu vòng hoặc giữ tài nguyên như file, kết nối. Sao chép đúng rất khó.

## Trong thực tế

- **Copy constructor của collection:** `new ArrayList<>(other)` chép danh sách, nhưng các phần tử vẫn dùng chung.
- **`Object.clone()`:** cách hỗ trợ Prototype có sẵn của Java, với các hạn chế ở trên.
- **Đừng nhầm với scope `prototype` của Spring.** Scope này nghĩa là mỗi lần xin bean, container *tạo mới* một instance. Nó không sao chép từ object mẫu nào.

## Bài tập

1. Đổi `sections` từ `List<String>` sang `List<Section>`, với `Section` có trường sửa được. Kiểm tra `copy()` còn sao chép sâu không, rồi sửa lại.
2. Viết `ReportRegistry` lưu các bản mẫu theo tên, và `create(name)` trả về một bản sao.
