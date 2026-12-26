---
title: "Flyweight"
description: "Dùng chung phần dữ liệu giống nhau giữa rất nhiều object để tiết kiệm bộ nhớ."
hint: "dùng chung dữ liệu để tiết kiệm bộ nhớ"
group: "structural"
order: 21
stage: 3
---

## Vấn đề

Bản đồ game có một triệu cây. Mỗi cây có tọa độ riêng, nhưng tên loài, màu và ảnh texture chỉ có vài kiểu. Nếu mỗi object `Tree` giữ riêng một texture vài trăm KB thì không máy nào chứa nổi.

## Ý tưởng

Tách trạng thái thành hai phần:

- **Intrinsic (nội tại):** giống nhau giữa nhiều object và không đổi, như loài, màu, texture. Phần này được dùng chung.
- **Extrinsic (ngoại tại):** riêng của từng object, như tọa độ. Phần này để ở ngoài và truyền vào khi cần.

Một factory giữ bộ nhớ đệm, đảm bảo mỗi bộ dữ liệu nội tại chỉ được tạo một lần. Vì được dùng chung, flyweight **phải bất biến**.

## Các vai

- **Flyweight:** `TreeType`, chứa trạng thái nội tại.
- **Flyweight Factory:** `TreeTypeFactory`, tạo và dùng lại flyweight.
- **Context:** `Tree`, giữ trạng thái ngoại tại và tham chiếu tới flyweight.

## Ví dụ

```java
// FlyweightDemo.java
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class FlyweightDemo {
    public static void main(String[] args) {
        TreeTypeFactory factory = new TreeTypeFactory();
        List<Tree> forest = new ArrayList<>();

        for (int i = 0; i < 1000; i++) {
            TreeType type = i % 2 == 0 ? factory.get("Thông", "xanh đậm") : factory.get("Phong", "đỏ");
            forest.add(new Tree(i, i * 2, type));
        }

        forest.get(0).draw();
        forest.get(1).draw();
        System.out.println("Số cây: " + forest.size());
        System.out.println("Số TreeType: " + factory.size());
    }
}

// Flyweight: bất biến, dùng chung. Thực tế sẽ chứa cả texture nặng
record TreeType(String species, String color) {
    void draw(int x, int y) { // tọa độ được truyền vào từ ngoài
        System.out.println("Vẽ " + species + " màu " + color + " tại (" + x + ", " + y + ")");
    }
}

class TreeTypeFactory {
    private final Map<String, TreeType> cache = new HashMap<>();

    TreeType get(String species, String color) {
        return cache.computeIfAbsent(species + "|" + color, key -> new TreeType(species, color));
    }

    int size() { return cache.size(); }
}

record Tree(int x, int y, TreeType type) {
    void draw() { type.draw(x, y); }
}
```

```text
Vẽ Thông màu xanh đậm tại (0, 0)
Vẽ Phong màu đỏ tại (1, 2)
Số cây: 1000
Số TreeType: 2
```

## Khi nào dùng

Khi có đủ cả ba điều kiện:

- Số lượng object rất lớn.
- Đã đo và thấy bộ nhớ là vấn đề thật.
- Phần lớn dữ liệu trong mỗi object giống nhau và có thể bất biến.

## Khi nào không nên dùng

- Số object ít. Bạn chỉ làm code phức tạp thêm.
- Dữ liệu chung cần sửa theo từng object.
- Số tổ hợp dữ liệu nội tại không có giới hạn. Bộ đệm sẽ phình mãi và gây rò rỉ bộ nhớ.

## Trong thực tế

- **String pool:** các chuỗi literal giống nhau dùng chung một object.
- **`Integer.valueOf()`:** luôn dùng lại object cho giá trị từ -128 đến 127.

Bộ đệm của `Integer` gây ra một cái bẫy nổi tiếng:

```java
// IntegerCacheDemo.java
class IntegerCacheDemo {
    public static void main(String[] args) {
        Integer a = 127, b = 127;
        Integer c = 1000, d = 1000;
        System.out.println(a == b);      // cùng object trong bộ đệm
        System.out.println(c == d);      // hai object khác nhau
        System.out.println(c.equals(d)); // cách so sánh đúng
    }
}
```

```text
true
false
true
```

`==` trên object so sánh *tham chiếu*. Hãy luôn dùng `equals()` cho kiểu bao như `Integer`, `Long`. Kết quả của `c == d` là `false` với thiết lập mặc định của JVM.

## Bài tập

1. Viết trình soạn thảo lưu từng ký tự. Font, cỡ chữ, màu là nội tại, còn vị trí là ngoại tại. In số object `CharStyle` được tạo cho một văn bản dài.
2. Vì sao `TreeType` phải bất biến? Để thấy rõ, đổi `TreeType` từ `record` thành class có method `setColor()`. Sau đó đổi màu loại cây của `forest.get(0)` rồi vẽ `forest.get(2)`, một cây bạn không hề đụng tới.
