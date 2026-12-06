---
title: '@PreDestroy'
date: '2025-10-26 09:05:00'
updated: '2026-08-17 09:05:00'
description: >-
  @PreDestroy 注解详解：标注 Bean 销毁前执行的清理回调，讲解作用与使用示例、资源释放等典型场景、与 Spring
  生命周期的执行时机对比、注意事项，并给出完整生命周期示例与对比总结。
keywords: 'SpringBoot,PreDestroy,Bean生命周期,资源释放'
categories:
  - Java基础
tags:
  - SpringBoot
  - 注解
  - 生命周期
comments: true
abbrlink: 6c1e0b5e
---

`@PreDestroy` 和前面提到的 [@PostConstruct](/posts/652197ce.html)是一对「生命周期回调注解」，一个在 **初始化后调用**，一个在 **销毁前调用**。
 下面我详细讲讲它的作用、执行时机、注意事项等👇

------

## 💀 一、`@PreDestroy` 的作用

> **`@PreDestroy` 用于在 Bean 被销毁（从 Spring 容器中移除）之前执行清理逻辑。**

简单理解：

- 当 Spring 容器准备销毁某个 Bean 时（例如应用关闭、容器关闭、上下文刷新等），
- 它会自动调用该 Bean 中被 `@PreDestroy` 标注的方法，
- 用于释放资源、关闭连接、保存状态等。

------

## ⚙️ 二、使用示例

```java
import jakarta.annotation.PreDestroy;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Component;

@Component
public class ConnectionManager {

    @PostConstruct
    public void init() {
        System.out.println("✅ 初始化连接...");
        // 模拟建立连接
    }

    @PreDestroy
    public void cleanup() {
        System.out.println("💀 销毁前关闭连接...");
        // 模拟关闭连接
    }
}
```

### 👉 执行顺序

1. Bean 创建完成 → 执行 `@PostConstruct` 方法（初始化）
2. 容器销毁时 → 执行 `@PreDestroy` 方法（清理资源）

------

## 🧩 三、典型使用场景

`@PreDestroy` 常用于释放资源、停止服务：

| 场景     | 示例                       |
| -------- | -------------------------- |
| 关闭连接 | 数据库、Redis、MQ 连接关闭 |
| 停止线程 | 关闭线程池、定时任务       |
| 保存状态 | 将内存数据持久化到磁盘     |
| 清理缓存 | 删除临时文件、清空内存缓存 |

------

## 🔁 四、执行时机（与 Spring 生命周期对比）

| 阶段        | 说明                                           | 典型注解/接口 |
| ----------- | ---------------------------------------------- | ------------- |
| Bean 实例化 | 执行构造函数                                   | —             |
| 属性注入    | 完成依赖注入                                   | —             |
| 初始化      | 执行 `@PostConstruct`、`afterPropertiesSet()`  | 初始化逻辑    |
| **销毁前**  | 执行 `@PreDestroy`、`DisposableBean.destroy()` | 清理逻辑      |

> ✅ 所以 `@PreDestroy` 相当于 **「对象销毁前的钩子函数」**。

------

## ⚠️ 五、注意事项

1. **方法要求：**
   - 不能有参数；
   - 返回类型必须是 `void`；
   - 不能是 `static`；
   - 可以是 `private`、`protected`、`public`。
2. **容器必须受管**：
    只有被 Spring 容器管理的 Bean 才会执行 `@PreDestroy`。
    如果你是自己 `new` 出来的对象，不会触发这个回调。
3. **与接口 `DisposableBean` 的区别：**
   - `DisposableBean.destroy()` 也是销毁时执行；
   - 但它**耦合于 Spring**；
   - 而 `@PreDestroy` 是 **Jakarta 标准注解**，更通用，推荐使用。

------

## 🧠 六、对比总结

| 对比项       | `@PostConstruct`     | `@PreDestroy`        |
| ------------ | -------------------- | -------------------- |
| 执行时机     | Bean 初始化后        | Bean 销毁前          |
| 用途         | 初始化资源           | 释放资源             |
| 来源         | `jakarta.annotation` | `jakarta.annotation` |
| 是否有返回值 | 无                   | 无                   |
| 是否推荐使用 | ✅ 是                 | ✅ 是                 |

------

## 🌾 举个完整生命周期例子

```java
@Component
public class ExampleBean {

    public ExampleBean() {
        System.out.println("① 构造函数");
    }

    @PostConstruct
    public void init() {
        System.out.println("② 初始化完成");
    }

    @PreDestroy
    public void destroy() {
        System.out.println("③ Bean 销毁前清理资源");
    }
}
```

**应用启动日志：**

```
① 构造函数
② 初始化完成
```

**应用关闭日志：**

```
③ Bean 销毁前清理资源
```
