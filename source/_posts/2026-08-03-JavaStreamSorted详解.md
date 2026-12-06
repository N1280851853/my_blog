---
title: Java Stream.sorted() 详解与常见排序场景
date: '2026-08-03 09:00:00'
updated: '2026-08-03 09:00:00'
description: >-
  Java Stream.sorted() 详解：自然排序与 Comparator 定制排序的用法，多字段排序、倒序、null
  处理等常见排序场景样例代码，Comparator 常用静态方法速查表，以及稳定性与性能等常见陷阱和注意事项。
keywords: 'Java,Stream,sorted,Comparator,排序'
categories:
  - 面试
tags:
  - Java
  - Stream
  - 排序
comments: true
abbrlink: e4a2777d
---


> 本文档系统介绍 Java 8+ 中 `Stream.sorted()` 方法的使用，并罗列开发中常见的排序场景及样例代码。

---

## 一、stream.sorted() 方法介绍

### 1.1 方法签名

`Stream.sorted()` 是 Java 8 引入的 Stream API 中的中间操作（intermediate operation），用于对流中的元素进行排序。它有两个重载版本：

```java
// 版本一：自然排序（要求元素实现 Comparable 接口）
Stream<T> sorted();

// 版本二：自定义排序（通过 Comparator 指定排序规则）
Stream<T> sorted(Comparator<? super T> comparator);
```

### 1.2 核心特性

| 特性 | 说明 |
|------|------|
| **操作类型** | 中间操作（Intermediate Operation），有状态的（stateful） |
| **是否终止流** | 否，返回一个新的 Stream |
| **是否懒执行** | 是，只有在终端操作触发时才真正执行 |
| **是否影响原流** | 不影响，返回新的有序流 |
| **稳定性** | 稳定排序（保持相等元素的原始相对顺序） |
| **时间复杂度** | 通常为 O(n log n) |
| **空间复杂度** | 需要额外的内存缓存元素 |
| **并行流** | 支持，`parallelStream().sorted()` 会使用更高效的并行归并排序 |

### 1.3 重要说明

1. **自然排序要求**：使用无参 `sorted()` 时，流中元素必须实现 `Comparable` 接口，否则会抛出 `ClassCastException`。
2. **空指针风险**：如果流中包含 `null` 元素，使用自然排序会抛出 `NullPointerException`，需要通过自定义 `Comparator` 处理。
3. **有序性保证**：`sorted()` 会产生一个**有序流**，后续操作（如 `limit`、`skip`）会基于该顺序执行。
4. **性能注意**：在无限流上使用 `sorted()` 会导致流无法终止，因为需要先收集所有元素才能排序。

### 1.4 底层原理

`sorted()` 是一个有状态的中间操作，其底层实现机制：

- **串行流**：将所有元素收集到数组中，然后使用 `Arrays.sort()`（基于 TimSort，一种归并排序的优化版本）进行排序。
- **并行流**：将元素分块，各分块并行排序后再归并，利用多核提升大集合的排序效率。

---

## 二、常见排序场景及样例代码

下面按照使用频率和场景复杂度，罗列开发中常见的排序场景。每个场景都包含可运行的样例代码。

### 场景 1：基本类型列表自然排序（升序）

最基础的场景，对 `List<Integer>`、`List<String>` 等基本类型包装类集合进行自然升序排序。

```java
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

public class NaturalSortDemo {
    public static void main(String[] args) {
        List<Integer> numbers = Arrays.asList(5, 3, 8, 1, 9, 2, 7);

        // 升序排序
        List<Integer> sortedAsc = numbers.stream()
                .sorted()
                .collect(Collectors.toList());

        System.out.println("升序: " + sortedAsc); // [1, 2, 3, 5, 7, 8, 9]
    }
}
```

### 场景 2：基本类型列表降序排序

使用 `Comparator.reverseOrder()` 或 `Comparator.naturalOrder().reversed()` 实现降序。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

public class DescendingSortDemo {
    public static void main(String[] args) {
        List<Integer> numbers = Arrays.asList(5, 3, 8, 1, 9, 2, 7);

        // 方式一：使用 Comparator.reverseOrder()
        List<Integer> desc1 = numbers.stream()
                .sorted(Comparator.reverseOrder())
                .collect(Collectors.toList());

        // 方式二：使用 Comparator.naturalOrder().reversed()
        List<Integer> desc2 = numbers.stream()
                .sorted(Comparator.naturalOrder().reversed())
                .collect(Collectors.toList());

        System.out.println("降序(方式一): " + desc1); // [9, 8, 7, 5, 3, 2, 1]
        System.out.println("降序(方式二): " + desc2); // [9, 8, 7, 5, 3, 2, 1]
    }
}
```

### 场景 3：字符串按字典序排序

对字符串集合按字典序（自然顺序）排序。

```java
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

public class StringSortDemo {
    public static void main(String[] args) {
        List<String> names = Arrays.asList("Charlie", "Alice", "Bob", "David");

        List<String> sorted = names.stream()
                .sorted()
                .collect(Collectors.toList());

        System.out.println("字典序: " + sorted); // [Alice, Bob, Charlie, David]
    }
}
```

### 场景 4：字符串忽略大小写排序

使用 `String.CASE_INSENSITIVE_ORDER` 比较器忽略大小写排序。

```java
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

public class CaseInsensitiveSortDemo {
    public static void main(String[] args) {
        List<String> words = Arrays.asList("banana", "Apple", "cherry", "Blueberry");

        // 忽略大小写排序
        List<String> sorted = words.stream()
                .sorted(String.CASE_INSENSITIVE_ORDER)
                .collect(Collectors.toList());

        System.out.println("忽略大小写: " + sorted); // [Apple, banana, Blueberry, cherry]
    }
}
```

### 场景 5：字符串按长度排序

使用 `Comparator.comparingInt()` 按字符串长度排序。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

public class StringLengthSortDemo {
    public static void main(String[] args) {
        List<String> words = Arrays.asList("apple", "hi", "banana", "ok", "strawberry");

        // 按长度升序
        List<String> byLengthAsc = words.stream()
                .sorted(Comparator.comparingInt(String::length))
                .collect(Collectors.toList());

        // 按长度降序
        List<String> byLengthDesc = words.stream()
                .sorted(Comparator.comparingInt(String::length).reversed())
                .collect(Collectors.toList());

        System.out.println("长度升序: " + byLengthAsc); // [hi, ok, apple, banana, strawberry]
        System.out.println("长度降序: " + byLengthDesc); // [strawberry, banana, apple, hi, ok]
    }
}
```

### 场景 6：按字符串长度排序，长度相同按字典序（多条件）

使用 `thenComparing()` 实现多级排序。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

public class MultiConditionSortDemo {
    public static void main(String[] args) {
        List<String> words = Arrays.asList("apple", "kiwi", "pear", "ok", "go", "banana");

        // 先按长度升序，长度相同再按字典序
        List<String> sorted = words.stream()
                .sorted(Comparator.comparingInt(String::length)
                        .thenComparing(Comparator.naturalOrder()))
                .collect(Collectors.toList());

        System.out.println(sorted); // [go, ok, kiwi, pear, apple, banana]
    }
}
```

### 场景 7：对象按单个字段排序

定义实体类，使用 `Comparator.comparing()` 按某一字段排序。这是日常开发最常见的场景。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

class Employee {
    private String name;
    private int age;
    private double salary;

    public Employee(String name, int age, double salary) {
        this.name = name;
        this.age = age;
        this.salary = salary;
    }

    public String getName() { return name; }
    public int getAge() { return age; }
    public double getSalary() { return salary; }

    @Override
    public String toString() {
        return String.format("Employee{name='%s', age=%d, salary=%.2f}", name, age, salary);
    }
}

public class ObjectSingleFieldSortDemo {
    public static void main(String[] args) {
        List<Employee> employees = Arrays.asList(
                new Employee("Alice", 30, 8000),
                new Employee("Bob", 25, 12000),
                new Employee("Charlie", 35, 9500)
        );

        // 按年龄升序
        List<Employee> byAgeAsc = employees.stream()
                .sorted(Comparator.comparing(Employee::getAge))
                .collect(Collectors.toList());

        // 按薪资降序
        List<Employee> bySalaryDesc = employees.stream()
                .sorted(Comparator.comparing(Employee::getSalary).reversed())
                .collect(Collectors.toList());

        System.out.println("按年龄升序: " + byAgeAsc);
        System.out.println("按薪资降序: " + bySalaryDesc);
    }
}
```

### 场景 8：对象按多个字段排序（多级排序）

实际开发中常需要"先按A字段升序，A相同时再按B字段降序"这样的复合排序。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

// 复用上面的 Employee 类

public class ObjectMultiFieldSortDemo {
    public static void main(String[] args) {
        List<Employee> employees = Arrays.asList(
                new Employee("Alice", 30, 8000),
                new Employee("Bob", 25, 12000),
                new Employee("David", 30, 12000),
                new Employee("Charlie", 30, 9500)
        );

        // 先按年龄升序，年龄相同再按薪资降序
        List<Employee> sorted = employees.stream()
                .sorted(Comparator.comparing(Employee::getAge)
                        .thenComparing(Comparator.comparing(Employee::getSalary).reversed()))
                .collect(Collectors.toList());

        sorted.forEach(System.out::println);
        // 输出:
        // Employee{name='Bob', age=25, salary=12000.00}
        // Employee{name='David', age=30, salary=12000.00}
        // Employee{name='Charlie', age=30, salary=9500.00}
        // Employee{name='Alice', age=30, salary=8000.00}
    }
}
```

### 场景 9：使用 Lambda 表达式自定义排序

不依赖 `Comparator.comparing()`，直接用 Lambda 编写比较逻辑，适合复杂比较逻辑。

```java
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

public class LambdaComparatorDemo {
    public static void main(String[] args) {
        List<Employee> employees = Arrays.asList(
                new Employee("Alice", 30, 8000),
                new Employee("Bob", 25, 12000),
                new Employee("Charlie", 35, 9500)
        );

        // 使用 Lambda 自定义排序：按薪资降序
        List<Employee> sorted = employees.stream()
                .sorted((e1, e2) -> Double.compare(e2.getSalary(), e1.getSalary()))
                .collect(Collectors.toList());

        sorted.forEach(System.out::println);
    }
}
```

### 场景 10：处理 null 元素（nullsFirst / nullsLast）

当集合中可能包含 `null` 时，需要用 `Comparator.nullsFirst()` 或 `Comparator.nullsLast()` 避免 NPE。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

public class NullHandlingSortDemo {
    public static void main(String[] args) {
        List<String> names = Arrays.asList("Charlie", null, "Alice", null, "Bob");

        // null 排在最前
        List<String> nullsFirst = names.stream()
                .sorted(Comparator.nullsFirst(Comparator.naturalOrder()))
                .collect(Collectors.toList());

        // null 排在最后
        List<String> nullsLast = names.stream()
                .sorted(Comparator.nullsLast(Comparator.naturalOrder()))
                .collect(Collectors.toList());

        System.out.println("null在前: " + nullsFirst); // [null, null, Alice, Bob, Charlie]
        System.out.println("null在后: " + nullsLast);  // [Alice, Bob, Charlie, null, null]
    }
}
```

### 场景 11：对象字段为 null 时的排序

对象的某个属性值可能为 `null`，排序时需要特别处理。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

class Product {
    private String name;
    private Double price; // 可能为 null

    public Product(String name, Double price) {
        this.name = name;
        this.price = price;
    }

    public String getName() { return name; }
    public Double getPrice() { return price; }

    @Override
    public String toString() {
        return "Product{name='" + name + "', price=" + price + "}";
    }
}

public class ObjectNullFieldSortDemo {
    public static void main(String[] args) {
        List<Product> products = Arrays.asList(
                new Product("Phone", 5999.0),
                new Product("Unknown", null),
                new Product("Case", 99.0),
                new Product("Mystery", null)
        );

        // 按价格升序，价格为 null 的排最后
        List<Product> sorted = products.stream()
                .sorted(Comparator.comparing(Product::getPrice,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .collect(Collectors.toList());

        sorted.forEach(System.out::println);
        // 输出:
        // Product{name='Case', price=99.0}
        // Product{name='Phone', price=5999.0}
        // Product{name='Unknown', price=null}
        // Product{name='Mystery', price=null}
    }
}
```

### 场景 12：按日期排序（LocalDate / LocalDateTime / Date）

日期类型在业务系统中很常见，下面演示对 `LocalDate` 排序。

```java
import java.time.LocalDate;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

class Order {
    private String id;
    private LocalDate createDate;

    public Order(String id, LocalDate createDate) {
        this.id = id;
        this.createDate = createDate;
    }

    public String getId() { return id; }
    public LocalDate getCreateDate() { return createDate; }

    @Override
    public String toString() {
        return "Order{id='" + id + "', date=" + createDate + "}";
    }
}

public class DateSortDemo {
    public static void main(String[] args) {
        List<Order> orders = Arrays.asList(
                new Order("O003", LocalDate.of(2024, 3, 15)),
                new Order("O001", LocalDate.of(2024, 1, 5)),
                new Order("O002", LocalDate.of(2024, 2, 20))
        );

        // 按创建日期升序（最早的在前）
        List<Order> asc = orders.stream()
                .sorted(Comparator.comparing(Order::getCreateDate))
                .collect(Collectors.toList());

        // 按创建日期降序（最新的在前）
        List<Order> desc = orders.stream()
                .sorted(Comparator.comparing(Order::getCreateDate).reversed())
                .collect(Collectors.toList());

        System.out.println("日期升序: " + asc);
        System.out.println("日期降序: " + desc);
    }
}
```

### 场景 13：BigDecimal 排序（金额、价格）

涉及金额时必须使用 `BigDecimal` 而非 `double`，注意使用 `Comparator.comparing` 时需要指定泛型为 `BigDecimal`。

```java
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

public class BigDecimalSortDemo {
    public static void main(String[] args) {
        List<BigDecimal> prices = Arrays.asList(
                new BigDecimal("99.99"),
                new BigDecimal("10.50"),
                new BigDecimal("1000.00"),
                new BigDecimal("199.95")
        );

        // 升序
        List<BigDecimal> asc = prices.stream()
                .sorted()
                .collect(Collectors.toList());

        // 降序
        List<BigDecimal> desc = prices.stream()
                .sorted(Comparator.reverseOrder())
                .collect(Collectors.toList());

        System.out.println("升序: " + asc); // [10.50, 99.99, 199.95, 1000.00]
        System.out.println("降序: " + desc); // [1000.00, 199.95, 99.99, 10.50]
    }
}
```

### 场景 14：Map 按 Key 排序并收集为 LinkedHashMap

`HashMap` 是无序的，若需要按 key 排序的结果，需收集到 `LinkedHashMap` 保持顺序。

```java
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

public class MapByKeySortDemo {
    public static void main(String[] args) {
        Map<String, Integer> map = new HashMap<>();
        map.put("Charlie", 30);
        map.put("Alice", 25);
        map.put("Bob", 28);

        // 按 key 升序
        Map<String, Integer> sortedByKey = map.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .collect(Collectors.toMap(
                        Map.Entry::getKey,
                        Map.Entry::getValue,
                        (oldVal, newVal) -> oldVal,
                        LinkedHashMap::new
                ));

        System.out.println("按key升序: " + sortedByKey); // {Alice=25, Bob=28, Charlie=30}
    }
}
```

### 场景 15：Map 按 Value 排序并收集为 LinkedHashMap

业务中常需要按 value（如频次、金额）对 Map 排序，例如统计词频后排序。

```java
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

public class MapByValueSortDemo {
    public static void main(String[] args) {
        Map<String, Integer> wordCount = new HashMap<>();
        wordCount.put("hello", 5);
        wordCount.put("world", 3);
        wordCount.put("java", 8);
        wordCount.put("stream", 1);

        // 按 value 降序（出现次数从多到少）
        Map<String, Integer> sortedByValueDesc = wordCount.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .collect(Collectors.toMap(
                        Map.Entry::getKey,
                        Map.Entry::getValue,
                        (oldVal, newVal) -> oldVal,
                        LinkedHashMap::new
                ));

        System.out.println("按value降序: " + sortedByValueDesc); // {java=8, hello=5, world=3, stream=1}
    }
}
```

### 场景 16：分组后对每组内部排序

`Collectors.groupingBy` 后，每个分组的值是无序的。若要组内有序，可用带 `downstream` collector 的重载版本。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

// 复用 Employee 类

public class GroupThenSortDemo {
    public static void main(String[] args) {
        List<Employee> employees = Arrays.asList(
                new Employee("Alice", 30, 8000),
                new Employee("Bob", 25, 12000),
                new Employee("David", 30, 11000),
                new Employee("Charlie", 25, 9500)
        );

        // 按年龄分组，组内按薪资降序
        Map<Integer, List<Employee>> grouped = employees.stream()
                .sorted(Comparator.comparing(Employee::getSalary).reversed()) // 先排序
                .collect(Collectors.groupingBy(
                        Employee::getAge,
                        Collectors.toList() // 保持插入顺序（即已排序顺序）
                ));

        // 更稳妥的写法：使用 groupingBy + collectingAndSort
        Map<Integer, List<Employee>> grouped2 = employees.stream()
                .collect(Collectors.groupingBy(
                        Employee::getAge,
                        Collectors.collectingAndThen(
                                Collectors.toList(),
                                list -> list.stream()
                                        .sorted(Comparator.comparing(Employee::getSalary).reversed())
                                        .collect(Collectors.toList())
                        )
                ));

        grouped.forEach((age, emps) -> {
            System.out.println("年龄 " + age + ":");
            emps.forEach(e -> System.out.println("  " + e));
        });
    }
}
```

### 场景 17：去重后排序（distinct + sorted）

先用 `distinct()` 去重，再 `sorted()` 排序。注意操作顺序：先去重再排序通常更高效。

```java
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

public class DistinctThenSortDemo {
    public static void main(String[] args) {
        List<Integer> numbers = Arrays.asList(5, 3, 8, 3, 1, 5, 9, 1, 2, 7);

        // 去重后升序
        List<Integer> result = numbers.stream()
                .distinct()
                .sorted()
                .collect(Collectors.toList());

        System.out.println("去重升序: " + result); // [1, 2, 3, 5, 7, 8, 9]
    }
}
```

### 场景 18：排序后分页（sorted + skip + limit）

模拟数据库的 `ORDER BY ... LIMIT offset, size`，常用于列表分页。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

// 复用 Employee 类

public class SortAndPaginateDemo {
    public static void main(String[] args) {
        List<Employee> employees = Arrays.asList(
                new Employee("E1", 30, 8000),
                new Employee("E2", 25, 12000),
                new Employee("E3", 35, 9500),
                new Employee("E4", 28, 10000),
                new Employee("E5", 32, 7000)
        );

        // 假设每页2条，取第2页（即 skip 2, limit 2）
        int pageSize = 2;
        int pageNum = 2;
        List<Employee> page2 = employees.stream()
                .sorted(Comparator.comparing(Employee::getSalary).reversed())
                .skip((long) (pageNum - 1) * pageSize)
                .limit(pageSize)
                .collect(Collectors.toList());

        System.out.println("第2页（按薪资降序）:");
        page2.forEach(System.out::println);
    }
}
```

### 场景 19：取 Top N（排序后 limit）

获取排序后的前 N 个元素，如"薪资最高的3名员工"。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

// 复用 Employee 类

public class TopNDemo {
    public static void main(String[] args) {
        List<Employee> employees = Arrays.asList(
                new Employee("Alice", 30, 8000),
                new Employee("Bob", 25, 12000),
                new Employee("Charlie", 35, 9500),
                new Employee("David", 28, 11000),
                new Employee("Eve", 40, 7000)
        );

        // 薪资最高的前3名
        List<Employee> top3 = employees.stream()
                .sorted(Comparator.comparing(Employee::getSalary).reversed())
                .limit(3)
                .collect(Collectors.toList());

        System.out.println("薪资前3名:");
        top3.forEach(e -> System.out.println("  " + e.getName() + ": " + e.getSalary()));
    }
}
```

### 场景 20：按计算/派生属性排序

排序依据不是对象的原始字段，而是基于字段计算得到的值，如按"薪资+奖金"排序。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

class SalesPerson {
    private String name;
    private double baseSalary;
    private double bonus;

    public SalesPerson(String name, double baseSalary, double bonus) {
        this.name = name;
        this.baseSalary = baseSalary;
        this.bonus = bonus;
    }

    public double getTotalIncome() {
        return baseSalary + bonus;
    }

    @Override
    public String toString() {
        return String.format("%s(总收入=%.2f)", name, getTotalIncome());
    }
}

public class DerivedFieldSortDemo {
    public static void main(String[] args) {
        List<SalesPerson> persons = Arrays.asList(
                new SalesPerson("Alice", 8000, 2000),
                new SalesPerson("Bob", 7000, 5000),
                new SalesPerson("Charlie", 9000, 1000)
        );

        // 按总收入（派生属性）降序
        List<SalesPerson> sorted = persons.stream()
                .sorted(Comparator.comparing(SalesPerson::getTotalIncome).reversed())
                .collect(Collectors.toList());

        sorted.forEach(System.out::println);
        // 输出:
        // Bob(总收入=12000.00)
        // Alice(总收入=10000.00)
        // Charlie(总收入=10000.00)
    }
}
```

### 场景 21：按集合属性大小排序

对象中包含集合字段，如按"订单中商品数量"排序。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

class OrderItem {
    private String name;
    public OrderItem(String name) { this.name = name; }
    public String getName() { return name; }
}

class OrderInfo {
    private String orderId;
    private List<OrderItem> items;

    public OrderInfo(String orderId, List<OrderItem> items) {
        this.orderId = orderId;
        this.items = items;
    }

    public List<OrderItem> getItems() { return items; }
    public String getOrderId() { return orderId; }

    @Override
    public String toString() {
        return "OrderInfo{" + orderId + ", 商品数=" + items.size() + "}";
    }
}

public class CollectionFieldSortDemo {
    public static void main(String[] args) {
        List<OrderInfo> orders = Arrays.asList(
                new OrderInfo("O1", Arrays.asList(new OrderItem("A"), new OrderItem("B"))),
                new OrderInfo("O2", Arrays.asList(new OrderItem("C"))),
                new OrderInfo("O3", Arrays.asList(new OrderItem("D"), new OrderItem("E"), new OrderItem("F")))
        );

        // 按订单中商品数量降序
        List<OrderInfo> sorted = orders.stream()
                .sorted(Comparator.comparing(o -> o.getItems().size(), Comparator.reverseOrder()))
                .collect(Collectors.toList());

        sorted.forEach(System.out::println);
        // 输出:
        // OrderInfo{O3, 商品数=3}
        // OrderInfo{O1, 商品数=2}
        // OrderInfo{O2, 商品数=1}
    }
}
```

### 场景 22：按布尔条件排序（条件优先排序）

将满足某条件的元素排在前面，例如"VIP用户排在前面"。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

class User {
    private String name;
    private boolean vip;

    public User(String name, boolean vip) {
        this.name = name;
        this.vip = vip;
    }

    public boolean isVip() { return vip; }
    public String getName() { return name; }

    @Override
    public String toString() {
        return name + (vip ? "(VIP)" : "");
    }
}

public class BooleanConditionSortDemo {
    public static void main(String[] args) {
        List<User> users = Arrays.asList(
                new User("Alice", false),
                new User("Bob", true),
                new User("Charlie", false),
                new User("David", true)
        );

        // VIP排前面，非VIP排后面，同组内按名字排序
        List<User> sorted = users.stream()
                .sorted(Comparator.comparing(User::isVip, Comparator.reverseOrder())
                        .thenComparing(User::getName))
                .collect(Collectors.toList());

        sorted.forEach(System.out::println);
        // 输出:
        // Bob(VIP)
        // David(VIP)
        // Alice
        // Charlie
    }
}
```

### 场景 23：使用自定义比较器类（实现 Comparator 接口）

当排序逻辑复杂且需复用时，可封装为独立的 `Comparator` 实现类。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

// 自定义比较器：按薪资降序，薪资相同按年龄升序
class EmployeeComparator implements Comparator<Employee> {
    @Override
    public int compare(Employee e1, Employee e2) {
        int salaryCompare = Double.compare(e2.getSalary(), e1.getSalary()); // 薪资降序
        if (salaryCompare != 0) return salaryCompare;
        return Integer.compare(e1.getAge(), e2.getAge()); // 年龄升序
    }
}

public class CustomComparatorClassDemo {
    public static void main(String[] args) {
        List<Employee> employees = Arrays.asList(
                new Employee("Alice", 30, 8000),
                new Employee("Bob", 25, 12000),
                new Employee("Charlie", 28, 12000),
                new Employee("David", 35, 9500)
        );

        List<Employee> sorted = employees.stream()
                .sorted(new EmployeeComparator())
                .collect(Collectors.toList());

        sorted.forEach(System.out::println);
    }
}
```

### 场景 24：动态排序（运行时决定排序字段和方向）

根据前端传来的参数动态决定按哪个字段、升序还是降序，这是后台管理系统的常见需求。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

public class DynamicSortDemo {
    public static void main(String[] args) {
        List<Employee> employees = Arrays.asList(
                new Employee("Alice", 30, 8000),
                new Employee("Bob", 25, 12000),
                new Employee("Charlie", 35, 9500)
        );

        // 模拟前端参数
        String sortField = "salary"; // 排序字段
        boolean ascending = false;    // 是否升序

        Comparator<Employee> comparator = getComparator(sortField);
        if (!ascending) {
            comparator = comparator.reversed();
        }

        List<Employee> sorted = employees.stream()
                .sorted(comparator)
                .collect(Collectors.toList());

        sorted.forEach(System.out::println);
    }

    private static Comparator<Employee> getComparator(String field) {
        switch (field) {
            case "name":   return Comparator.comparing(Employee::getName);
            case "age":    return Comparator.comparing(Employee::getAge);
            case "salary": return Comparator.comparing(Employee::getSalary);
            default:       return Comparator.comparing(Employee::getName);
        }
    }
}
```

### 场景 25：自定义对象实现 Comparable 接口后直接 sorted()

实体类实现 `Comparable` 接口后，可直接使用无参 `sorted()` 进行自然排序。

```java
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

class Student implements Comparable<Student> {
    private String name;
    private int score;

    public Student(String name, int score) {
        this.name = name;
        this.score = score;
    }

    public String getName() { return name; }
    public int getScore() { return score; }

    // 自然排序：按分数升序
    @Override
    public int compareTo(Student other) {
        return Integer.compare(this.score, other.score);
    }

    @Override
    public String toString() {
        return name + "(" + score + ")";
    }
}

public class ComparableDemo {
    public static void main(String[] args) {
        List<Student> students = Arrays.asList(
                new Student("Alice", 85),
                new Student("Bob", 92),
                new Student("Charlie", 78)
        );

        // 直接使用无参 sorted()，走 compareTo 逻辑
        List<Student> sorted = students.stream()
                .sorted()
                .collect(Collectors.toList());

        System.out.println("按分数升序: " + sorted); // [Charlie(78), Alice(85), Bob(92)]
    }
}
```

### 场景 26：嵌套对象属性排序

对象内部包含另一个对象，需要按内层对象的属性排序。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

class Department {
    private String name;
    public Department(String name) { this.name = name; }
    public String getName() { return name; }
}

class Staff {
    private String name;
    private Department department;

    public Staff(String name, Department department) {
        this.name = name;
        this.department = department;
    }

    public String getName() { return name; }
    public Department getDepartment() { return department; }

    @Override
    public String toString() {
        return name + " - " + department.getName();
    }
}

public class NestedFieldSortDemo {
    public static void main(String[] args) {
        List<Staff> staffList = Arrays.asList(
                new Staff("Alice", new Department("HR")),
                new Staff("Bob", new Department("Engineering")),
                new Staff("Charlie", new Department("Accounting"))
        );

        // 按部门名称排序
        List<Staff> sorted = staffList.stream()
                .sorted(Comparator.comparing(s -> s.getDepartment().getName()))
                .collect(Collectors.toList());

        sorted.forEach(System.out::println);
        // 输出:
        // Charlie - Accounting
        // Bob - Engineering
        // Alice - HR
    }
}
```

### 场景 27：反转已存在的比较器（reversed）

对任何 `Comparator` 都可以调用 `reversed()` 来反转排序方向。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

public class ReversedComparatorDemo {
    public static void main(String[] args) {
        List<String> names = Arrays.asList("Charlie", "Alice", "Bob");

        // 定义一个升序比较器并复用
        Comparator<String> ascending = Comparator.naturalOrder();
        Comparator<String> descending = ascending.reversed();

        List<String> ascList = names.stream().sorted(ascending).collect(Collectors.toList());
        List<String> descList = names.stream().sorted(descending).collect(Collectors.toList());

        System.out.println("升序: " + ascList); // [Alice, Bob, Charlie]
        System.out.println("降序: " + descList); // [Charlie, Bob, Alice]
    }
}
```

### 场景 28：并行流排序（parallelStream + sorted）

对大数据集使用并行流可以加速排序。注意：并行排序需要权衡数据规模和线程开销，小数据集反而更慢。

```java
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

public class ParallelSortDemo {
    public static void main(String[] args) {
        // 生成100万个随机数
        List<Integer> bigList = IntStream.range(0, 1_000_000)
                .map(i -> (int) (Math.random() * 1_000_000))
                .boxed()
                .collect(Collectors.toList());

        long start = System.currentTimeMillis();

        // 并行流排序（利用多核）
        List<Integer> sorted = bigList.parallelStream()
                .sorted()
                .collect(Collectors.toList());

        long cost = System.currentTimeMillis() - start;
        System.out.println("并行排序耗时: " + cost + " ms, 前10个: " + sorted.subList(0, 10));
    }
}
```

### 场景 29：使用方法引用简化排序

`Comparator.comparing(Employee::getName)` 使用方法引用，代码更简洁，可读性更好。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

// 复用 Employee 类

public class MethodReferenceSortDemo {
    public static void main(String[] args) {
        List<Employee> employees = Arrays.asList(
                new Employee("Charlie", 35, 9500),
                new Employee("Alice", 30, 8000),
                new Employee("Bob", 25, 12000)
        );

        // 方法引用方式
        List<Employee> sortedByName = employees.stream()
                .sorted(Comparator.comparing(Employee::getName))
                .collect(Collectors.toList());

        sortedByName.forEach(System.out::println);
        // Alice, Bob, Charlie
    }
}
```

### 场景 30：基本类型流（IntStream / LongStream）排序

`IntStream`、`LongStream`、`DoubleStream` 等基本类型流也有 `sorted()` 方法，且无需指定比较器。

```java
import java.util.stream.IntStream;

public class PrimitiveStreamSortDemo {
    public static void main(String[] args) {
        // IntStream 排序
        int[] sorted = IntStream.of(5, 3, 8, 1, 9, 2)
                .sorted()
                .toArray();

        System.out.print("IntStream排序: ");
        for (int n : sorted) System.out.print(n + " "); // 1 2 3 5 8 9

        // 倒序需要 boxed 后处理
        int[] desc = IntStream.of(5, 3, 8, 1, 9, 2)
                .boxed()
                .sorted(Comparator.reverseOrder())
                .mapToInt(Integer::intValue)
                .toArray();
    }
}
```

### 场景 31：反向获取排序结果（sorted 后用 collect 倒序收集）

不使用 `reversed()`，而是排序后反向收集，适合一些特殊场景。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

public class ReverseCollectDemo {
    public static void main(String[] args) {
        List<Integer> numbers = Arrays.asList(5, 3, 8, 1, 9);

        // 方式一：reversed（推荐）
        List<Integer> desc1 = numbers.stream()
                .sorted(Comparator.reverseOrder())
                .collect(Collectors.toList());

        // 方式二：升序排序后用 LinkedList 反向 addFirst
        java.util.LinkedList<Integer> desc2 = numbers.stream()
                .sorted()
                .collect(Collectors.toCollection(java.util.LinkedList::new));
        java.util.Collections.reverse(desc2);

        System.out.println("方式一: " + desc1); // [9, 8, 5, 3, 1]
        System.out.println("方式二: " + desc2); // [9, 8, 5, 3, 1]
    }
}
```

### 场景 32：Comparator 链式构建复杂排序

使用 `Comparator.comparing().thenComparing().thenComparing()` 链式调用构建多级排序，每一级可独立指定方向。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

// 复用 Employee 类

public class ComparatorChainDemo {
    public static void main(String[] args) {
        List<Employee> employees = Arrays.asList(
                new Employee("Alice", 30, 8000),
                new Employee("Bob", 30, 12000),
                new Employee("David", 25, 12000),
                new Employee("Charlie", 30, 12000),
                new Employee("Eve", 25, 8000)
        );

        // 多级排序链：
        // 1. 年龄升序
        // 2. 年龄相同，薪资降序
        // 3. 薪资也相同，姓名升序
        Comparator<Employee> chain = Comparator
                .comparing(Employee::getAge)                                        // 年龄升序
                .thenComparing(Comparator.comparing(Employee::getSalary).reversed()) // 薪资降序
                .thenComparing(Employee::getName);                                  // 姓名升序

        List<Employee> sorted = employees.stream()
                .sorted(chain)
                .collect(Collectors.toList());

        sorted.forEach(System.out::println);
    }
}
```

### 场景 33：根据外部集合顺序排序（自定义排序依据）

按一个预定义的顺序（如优先级列表）对元素排序，而不是按自然顺序。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

public class ExternalOrderSortDemo {
    public static void main(String[] args) {
        // 预定义的优先级顺序
        List<String> priorityOrder = Arrays.asList("High", "Medium", "Low");

        List<String> tasks = Arrays.asList("Low", "High", "Medium", "High", "Low");

        // 按预定义顺序排序
        List<String> sorted = tasks.stream()
                .sorted(Comparator.comparingInt(priorityOrder::indexOf))
                .collect(Collectors.toList());

        System.out.println("按优先级排序: " + sorted); // [High, High, Medium, Low, Low]
    }
}
```

### 场景 34：使用 collectingAndThen 在收集阶段排序

在 `Collectors.collectingAndThen` 中嵌入排序，适合需要返回不可变列表或对最终结果做后处理的场景。

```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

// 复用 Employee 类

public class CollectingAndThenSortDemo {
    public static void main(String[] args) {
        List<Employee> employees = Arrays.asList(
                new Employee("Alice", 30, 8000),
                new Employee("Bob", 25, 12000),
                new Employee("Charlie", 35, 9500)
        );

        // 分组并对每组内部排序
        var grouped = employees.stream()
                .collect(Collectors.groupingBy(
                        Employee::getAge,
                        Collectors.collectingAndThen(
                                Collectors.toList(),
                                list -> list.stream()
                                        .sorted(Comparator.comparing(Employee::getSalary).reversed())
                                        .collect(Collectors.toList())
                        )
                ));

        grouped.forEach((age, emps) -> {
            System.out.println("年龄 " + age + ": " + emps);
        });
    }
}
```

### 场景 35：二维数组/数组列表排序

对 `int[][]` 或 `List<int[]>` 这类数组元素排序，例如按区间起点排序。

```java
import java.util.Arrays;
import java.util.Comparator;

public class ArrayElementSortDemo {
    public static void main(String[] args) {
        int[][] intervals = {
                {5, 10},
                {1, 3},
                {8, 12},
                {2, 6}
        };

        // 按每个区间的起始值升序排序
        Arrays.sort(intervals, Comparator.comparingInt(a -> a[0]));

        System.out.println("按区间起点排序:");
        for (int[] interval : intervals) {
            System.out.println(Arrays.toString(interval));
        }
        // 输出:
        // [1, 3]
        // [2, 6]
        // [5, 10]
        // [8, 12]
    }
}
```

---

## 三、Comparator 常用静态方法速查表

为方便查阅，整理 `Comparator` 中常用的静态方法：

| 方法 | 说明 | 示例 |
|------|------|------|
| `naturalOrder()` | 自然顺序（升序） | `Comparator.naturalOrder()` |
| `reverseOrder()` | 自然顺序倒序（降序） | `Comparator.reverseOrder()` |
| `comparing(keyExtractor)` | 按提取的 key 排序 | `Comparator.comparing(Employee::getName)` |
| `comparingInt(keyExtractor)` | 按 int key 排序（避免装箱） | `Comparator.comparingInt(Employee::getAge)` |
| `comparingLong(keyExtractor)` | 按 long key 排序 | `Comparator.comparingLong(File::length)` |
| `comparingDouble(keyExtractor)` | 按 double key 排序 | `Comparator.comparingDouble(Employee::getSalary)` |
| `comparing(keyExtractor, comparator)` | 按自定义比较器对 key 排序 | `Comparator.comparing(Employee::getName, String.CASE_INSENSITIVE_ORDER)` |
| `nullsFirst(comparator)` | null 排最前 | `Comparator.nullsFirst(Comparator.naturalOrder())` |
| `nullsLast(comparator)` | null 排最后 | `Comparator.nullsLast(Comparator.naturalOrder())` |
| `reversed()` | 反转当前比较器 | `comparator.reversed()` |
| `thenComparing(...)` | 追加二级比较条件 | `comparator.thenComparing(Employee::getName)` |

---

## 四、常见陷阱与注意事项

### 4.1 无参 sorted() 要求元素实现 Comparable

```java
// ❌ 错误：自定义类未实现 Comparable
class Foo { }
List<Foo> list = ...;
list.stream().sorted().collect(...); // 抛出 ClassCastException

// ✅ 正确：使用自定义 Comparator
list.stream().sorted((a, b) -> ...).collect(...);
```

### 4.2 sorted() 是有状态操作，会破坏流的惰性

`sorted()` 需要缓冲所有元素后才能排序，因此：
- 在**无限流**上使用 `sorted()` 会导致流无法终止。
- 大数据集排序会占用较多内存。

### 4.3 并行流中 sorted 后接 limit 不一定高效

在并行流中，`sorted()` 是有状态的，会要求处理整个流，即使后面只 `limit(5)`。JDK 9+ 对 `limit` 做了优化，但 `sorted` + `limit` 在并行流中仍可能全量排序。

### 4.4 多级排序中 reversed() 的作用范围

```java
// ⚠️ 注意：reversed() 只反转它前面的那一级比较器
Comparator.comparing(Employee::getAge)               // 年龄升序
         .thenComparing(Employee::getSalary).reversed(); // 只反转薪资比较

// 若要全部降序，需对每一级分别 reversed
Comparator.comparing(Employee::getAge, Comparator.reverseOrder())
         .thenComparing(Employee::getSalary, Comparator.reverseOrder());
```

### 4.5 Map 排序必须收集到 LinkedHashMap

```java
// ❌ 错误：收集到 HashMap 会丢失排序结果
Map<String, Integer> result = map.entrySet().stream()
        .sorted(Map.Entry.comparingByKey())
        .collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue)); // 顺序丢失

// ✅ 正确：指定 LinkedHashMap
Map<String, Integer> result = map.entrySet().stream()
        .sorted(Map.Entry.comparingByKey())
        .collect(Collectors.toMap(
                Map.Entry::getKey,
                Map.Entry::getValue,
                (a, b) -> a,
                LinkedHashMap::new
        ));
```

### 4.6 基本类型避免使用 Comparator.comparing 导致装箱

```java
// ❌ 不推荐：getAge 返回 int，会装箱为 Integer
Comparator.comparing(Employee::getAge)

// ✅ 推荐：使用 comparingInt 避免装箱开销
Comparator.comparingInt(Employee::getAge)
```

---

## 五、总结

`Stream.sorted()` 是 Java Stream API 中非常强大的排序工具，配合 `Comparator` 的丰富静态方法，可以优雅地处理几乎所有的排序需求。使用时建议：

1. **优先使用 `Comparator.comparing()` + 方法引用**，代码简洁可读。
2. **基本类型字段使用 `comparingInt/Long/Double`**，避免装箱开销。
3. **多级排序使用 `thenComparing()` 链式调用**，避免手动写复杂比较逻辑。
4. **注意 null 处理**，使用 `nullsFirst`/`nullsLast` 防 NPE。
5. **Map 排序收集到 LinkedHashMap**，否则顺序会丢失。
6. **大数据集考虑并行流**，但需实测验证性能收益。
7. **注意 `reversed()` 的作用范围**，避免多级排序方向错误。

---

> 文档生成时间：2026-08-03
> 适用 Java 版本：Java 8 及以上
