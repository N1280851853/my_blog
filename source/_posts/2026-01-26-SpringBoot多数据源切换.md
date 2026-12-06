---
title: Spring Boot+Mybatis实现多数据源切换
date: '2026-01-26 09:05:00'
updated: '2026-08-17 09:05:00'
description: >-
  Spring Boot 加 MyBatis 实现多数据源切换：从前置配置讲起，重点演示动态数据源的定义与 @Primary
  标记、数据源路由的关键配置，并给出拓展思路，帮助在单应用中按业务访问多个数据库。
keywords: 'SpringBoot,MyBatis,多数据源,动态数据源'
categories:
  - Java基础
tags:
  - SpringBoot
  - MyBatis
  - 多数据源
comments: true
abbrlink: fc4683e3
---


## 前置配置

建表语句

```mysql
CREATE TABLE `user` (
  `id` int NOT NULL COMMENT 'id',
  `name` varchar(32) DEFAULT NULL COMMENT '名字',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

create TABLE `order` ( 
id int COMMENT 'id', 
`orderCode` VARCHAR(32) COMMENT '订单编号', 
`productId` VARCHAR(32) COMMENT '产品ID', 
PRIMARY KEY(id) 
);

```



首先创建一个Spring Boot项目，然后引入依赖

```xml
 <dependencies>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter</artifactId>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>

        <dependency>
            <groupId>org.projectlombok</groupId>
            <artifactId>lombok</artifactId>
            <optional>true</optional>
        </dependency>

        <dependency>
            <groupId>com.mysql</groupId>
            <artifactId>mysql-connector-j</artifactId>
        </dependency>


        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-jdbc</artifactId>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-aop</artifactId>
        </dependency>

        <dependency>
            <groupId>org.mybatis.spring.boot</groupId>
            <artifactId>mybatis-spring-boot-starter</artifactId>
            <version>3.0.3</version>
        </dependency>
    </dependencies>
```

然后配置`yml文件`，格式不固定

```yaml
spring:
  datasource:
    #数据库1
    db1:
      driver-class-name: com.mysql.cj.jdbc.Driver
      jdbc-url: jdbc:mysql://127.0.0.1:3306/user?serverTimezone=Asia/Shanghai&useUnicode=true&characterEncoding=utf-8&useSSL=false&rewriteBatchedStatements=true
      username: root
      password: 123456
    #数据库2
    db2:
      driver-class-name: com.mysql.cj.jdbc.Driver
      jdbc-url: jdbc:mysql://8.130.161.123:33306/user?serverTimezone=Asia/Shanghai&useUnicode=true&characterEncoding=utf-8&useSSL=false&rewriteBatchedStatements=true
      username: root
      password: Whchmf820.

```

添加数据库映射的实体类`order`

```java
package com.example.dynamic_databases.entity;

import lombok.Data;
import lombok.experimental.Accessors;

/**
 * 
 * @TableName order
 */
@Data
@Accessors(chain = true)
public class Order {
    /**
     * id
     */
    private Integer id;

    /**
     * 订单编号
     */
    private String orderCode;

    /**
     * 产品ID
     */
    private String productId;

}
```

`user`

```java
package com.example.dynamic_databases.entity;

import lombok.Data;
import lombok.experimental.Accessors;

/**
 * 
 * @TableName user
 */
@Data
@Accessors(chain = true)
public class User {
    /**
     * id
     */
    private Integer id;

    /**
     * 名字
     */
    private String name;

}
```

配置`OrderMapper`

```java
package com.example.dynamic_databases.mapper;

import com.example.dynamic_databases.entity.Order;
import org.apache.ibatis.annotations.Insert;

/**
* @author admin
* @description 针对表【order】的数据库操作Mapper
* @createDate 2026-01-25 15:39:14
* @Entity com.example.dynamic_databases.entity.Order
*/
public interface OrderMapper {

    @Insert("INSERT INTO `order` (`id`,`orderCode`,`productId`) VALUES(#{id}, #{orderCode}, #{productId})")
    int insert(Order record);

}
```

`UserMapper`

```java
package com.example.dynamic_databases.mapper;

import com.example.dynamic_databases.entity.User;
import org.apache.ibatis.annotations.Insert;

/**
* @author admin
* @description 针对表【user】的数据库操作Mapper
* @createDate 2026-01-25 15:33:19
* @Entity com.example.dynamic_databases.entity.User
*/
public interface UserMapper {

    @Insert("INSERT INTO `user` (`id`,`name`) VALUES ( #{id}, #{name} )")
    int insert(User record);

}
```

配置`Controller`方便测试

```java
package com.example.dynamic_databases.controller;

import com.example.dynamic_databases.config.DataSourceUtil;
import com.example.dynamic_databases.entity.Order;
import com.example.dynamic_databases.entity.User;
import com.example.dynamic_databases.mapper.OrderMapper;
import com.example.dynamic_databases.mapper.UserMapper;
import jakarta.annotation.Resource;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/test")
public class TestController {

    @Resource
    OrderMapper orderMapper;

    @Resource
    UserMapper userMapper;


    @GetMapping("/addUser")
    public User addUser() {
        try {
            DataSourceUtil.setDB("db1");
            User user = new User();
            user.setId(4)
                    .setName("aaa");
            userMapper.insert(user);
            return user;
        } finally {
            DataSourceUtil.clearDBO();
        }
    }

    @GetMapping("/addOrder")
    public Order addOrder() {
        Order order = new Order();
        order.setId(1)
                .setOrderCode("8936719823")
                .setProductId("CPX31321");
        orderMapper.insert(order);
        return order;
    }

}

```

## 重点配置

### 一、首先在项目启动类上关闭默认数据源自动配置

```java
package com.example.dynamic_databases;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration;

@MapperScan("com.example.dynamic_databases.mapper")
@SpringBootApplication(exclude = {DataSourceAutoConfiguration.class})
public class DynamicDatabasesApplication {

    public static void main(String[] args) {
        SpringApplication.run(DynamicDatabasesApplication.class, args);
    }

}
```

> 关键点：
>
> - @MapperScan("com.example.dynamic_databases.mapper")
>    MyBatis 会扫描你写的 UserMapper 、 OrderMapper 等接口。
> - exclude = {DataSourceAutoConfiguration.class}
>    Spring Boot 默认会根据 spring.datasource.* 自动创建一个单一数据源。
>    这里把它关掉，是为了“自己手动配置多数据源 + 动态数据源”。

### 二、配置数据源

```java
package com.example.dynamic_databases.config;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.jdbc.DataSourceBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.transaction.PlatformTransactionManager;

import javax.sql.DataSource;
import java.util.HashMap;
import java.util.Map;

@Configuration
public class DataSourceConfig {

    @Bean(name = "db1")
    @ConfigurationProperties(prefix = "spring.datasource.db1")
    public DataSource dataSourceOne() {
        return DataSourceBuilder.create().build();
    }

    @Bean(name = "db2")
    @ConfigurationProperties(prefix = "spring.datasource.db2")
    public DataSource dataSourceTwo() {
        return DataSourceBuilder.create().build();
    }

    @Bean(name = "dynamicDataSource")
    @Primary
    public DataSource dynamicDataSource(@Qualifier("db1")  DataSource db1, @Qualifier("db2")  DataSource db2) {
        DynamicDataSource dynamicDataSource = new DynamicDataSource();
        // 默认数据源
        dynamicDataSource.setDefaultTargetDataSource(db1);
        // 配置多数据源
        Map<Object, Object> dsMap = new HashMap<>();
        dsMap.put("db1", db1);
        dsMap.put("db2", db2);

        dynamicDataSource.setTargetDataSources(dsMap);
        return dynamicDataSource;
    }

    /**
     * 事务注解
     * @param dynamicDataSource
     * @return
     */
    @Bean
    public PlatformTransactionManager transactionManager(@Qualifier("dynamicDataSource") DataSource dynamicDataSource) {
        return new DataSourceTransactionManager(dynamicDataSource);
    }
}
```

> 1）定义两个物理数据源 db1 、 db2 ：
>
> ```java
> @Bean(name = "db1")
> @ConfigurationProperties(prefix = "spring.datasource.db1")
> public DataSource dataSourceOne() {
>     return DataSourceBuilder.create().build();
> }
> 
> @Bean(name = "db2")
> @ConfigurationProperties(prefix = "spring.datasource.db2")
> public DataSource dataSourceTwo() {
>     return DataSourceBuilder.create().build();
> }
> ```
>
> 这两个 Bean 的配置来源是 application.yml 里对应的前缀。
>
> 2）定义动态数据源 dynamicDataSource 并标记为 [@Primary](/posts/92b11e0.html) ：
>
> ```java
> @Bean(name = "dynamicDataSource")
> @Primary
> public DataSource dynamicDataSource(@Qualifier("db1")  DataSource db1,
>                                     @Qualifier("db2")  DataSource db2) {
>     DynamicDataSource dynamicDataSource = new DynamicDataSource();
>     // 默认数据源
>     dynamicDataSource.setDefaultTargetDataSource(db1);
>     // 配置多数据源
>     Map<Object, Object> dsMap = new HashMap<>();
>     dsMap.put("db1", db1);
>     dsMap.put("db2", db2);
> 
>     dynamicDataSource.setTargetDataSources(dsMap);
>     return dynamicDataSource;
> }
> ```
>
> 要点：
>
> - setDefaultTargetDataSource(db1) ：
>    当没有指定当前数据源 key（返回 null ）时，就用 db1 。
> - setTargetDataSources(dsMap) ：
>    把 "db1" -> db1 、 "db2" -> db2 放到一个 map 里，
>    之后 determineCurrentLookupKey() 返回的 key 就在这里查。
>
> 3）事务管理器用的是dynamicDataSource()注入的数据源,这里使用[@Qualifier](/posts/c5b6efd9.html)进行明确注入：
>
> ```java
> @Bean
> public PlatformTransactionManager transactionManager(@Qualifier
> ("dynamicDataSource") DataSource dynamicDataSource) {
>     return new DataSourceTransactionManager(dynamicDataSource);
> }
> ```
> 所以，在事务里执行的 SQL 也会走动态路由。

### 三、application.yml 里是两个数据源的配置

- application.yml
```yaml
spring:
  datasource:
    #数据库1
    db1:
      driver-class-name: com.mysql.cj.jdbc.Driver
      jdbc-url: jdbc:mysql://127.0.0.1:3306/user?...
      username: root
      password: 123456
    #数据库2
    db2:
      driver-class-name: com.mysql.cj.jdbc.Driver
      jdbc-url: jdbc:mysql://8.130.161.123:33306/user?...
      username: root
      password: Whchmf820.
```
- 和 @ConfigurationProperties(prefix = "spring.datasource.db1") / db2 一一对应。
- 默认数据源是 db1 ，也就是 127.0.0.1:3306/user 。

### 四、动态路由核心：DynamicDataSource + DataSourceUtil

1）动态数据源实现类：

- DynamicDataSource.java
```java
@Slf4j
public class DynamicDataSource extends AbstractRoutingDataSource {

    @Override
    public Object determineCurrentLookupKey() {
        log.info("动态获取数据源--{}", DataSourceUtil.getDB());
        return DataSourceUtil.getDB();
    }
}
```
解释：

- 继承 AbstractRoutingDataSource 必须实现 determineCurrentLookupKey() 。
- 每次执行 SQL 时，Spring 会调用这个方法：
  - 返回的对象（这里是 String）就是你配置 map 中的 key（ "db1" 或 "db2" ）。
  - 如果返回 null ，就走 defaultTargetDataSource （即 db1）。
  2）保存当前数据源 key 的工具类（基于 ThreadLocal）：

- DataSourceUtil.java
```java
public class DataSourceUtil {

    private static final ThreadLocal<String> contextHolder = new 
    ThreadLocal();

    public static void setDB(String dbType) {
        contextHolder.set(dbType);
    }

    public static String getDB() {
        return contextHolder.get();
    }

    public static void clearDBO() {
        contextHolder.remove();
    }
}
```
要点：

- ThreadLocal<String> ：每个线程都有自己的“当前数据源”值，不会互相干扰。
- 一般使用流程：
  - 业务开始前： DataSourceUtil.setDB("db2");
  - 执行 SQL 时： determineCurrentLookupKey() 读取 getDB() ，返回 "db2" ；
  - 用完后： DataSourceUtil.clearDBO();
  当前代码里，还没有地方真正调用 setDB ，所以现在一直是 null ，又因为默认是 db1 ，所以都落在本地库。

### 五、MyBatis Mapper 与动态数据源是如何配合的？

以 UserMapper.java 为例：

```
public interface UserMapper {
    @Insert("INSERT INTO `user` (`id`,`name`) VALUES ( #{id}, #
    {name} )")
    int insert(User record);
}
```
- Mapper 本身完全不知道“用哪个库”，它只关心 SQL。
- MyBatis-Spring 启动时会从 Spring 容器拿一个 DataSource ，这里拿到的是我们的 dynamicDataSource 。
- 当执行 insert 时，内部获取连接 -> 调用 DynamicDataSource.determineCurrentLookupKey() -> 从 db1/db2 中选一个。
OrderMapper 同理。



### 六、业务代码里什么时候切换数据源？

TestController.java ：

```java
@RestController
@RequestMapping("/test")
public class TestController {

    @Resource
    OrderMapper orderMapper;

    @Resource
    UserMapper userMapper;

    @GetMapping("/addUser")
    public User addUser() {
        try {
            DataSourceUtil.setDB("db1");
            User user = new User();
            user.setId(4)
                    .setName("aaa");
            userMapper.insert(user);
            return user;
        } finally {
            DataSourceUtil.clearDBO();
        }
    }

    @GetMapping("/addOrder")
    public Order addOrder() {
        Order order = new Order();
        order.setId(1)
                .setOrderCode("8936719823")
                .setProductId("CPX31321");
        orderMapper.insert(order);
        return order;
    }
}
```
说明：

- /addUser ：
  - 先 DataSourceUtil.setDB("db1") ，再调用 userMapper.insert 。
  - finally 里 clearDBO() ，避免 ThreadLocal 污染后续请求。
- /addOrder ：
  - 没有设置 db 的 key，所以会走默认数据源（ db1 ）。
  这个 demo 里两个方法都实际用的是 db1 ；如果你想演示切到 db2 ，只要在 /addOrder 开头加上 DataSourceUtil.setDB("db2") 即可（并在 finally 里清理）。



### 七、把整个请求链路串起来（从浏览器到数据库）

1. 浏览器 / Postman 调用： GET /test/addUser
2. Spring MVC 将请求路由到 TestController.addUser()
3. 方法开始执行：
   
   ```
   DataSourceUtil.setDB("db1");
   ```
   - 当前线程的 ThreadLocal<String> 保存 "db1" 。
4. 接下来调用 userMapper.insert(user) ：
   
   - MyBatis 使用的 SqlSession 里封装了一个 DataSource ，实际上是 DynamicDataSource 。
   - 执行 SQL 时要拿连接，会调用 dynamicDataSource.getConnection() 。
5. AbstractRoutingDataSource 内部逻辑：
   
   - 调用 determineCurrentLookupKey() -> 返回 DataSourceUtil.getDB() -> 即 "db1" 。
   - 用 "db1" 从刚才在 DataSourceConfig 中配置的 dsMap 里找到真实的 DataSource 。
   - 把真正的 db1 的连接返回给 MyBatis。
6. SQL 在 db1 的 user 表上执行插入。
7. 方法执行结束，无论是否异常， finally 中：
   
   ```
   DataSourceUtil.clearDBO();
   ```
   - 清理当前线程上的数据源标记，避免影响后续请求。





### 八、快速理解/阅读建议（按这个顺序看代码）

如果你现在完全不看上面的文字，直接按下面步骤走一遍，基本上就能完全掌握这个项目：

1. 看配置文件
   
   - 打开 application.yml ，明确有几个数据源、各自连接哪个库。
2. 看启动类
   
   - 打开 DynamicDatabasesApplication.java ：
     - 记住：禁用 DataSourceAutoConfiguration ，MyBatis 扫描包。
3. 看数据源配置
   
   - 打开 DataSourceConfig.java ：
     - 找出 db1 、 db2 的 bean 是如何创建的。
     - 重点理解 dynamicDataSource 的 setDefaultTargetDataSource 和 setTargetDataSources 。
     - 注意 @Primary 和事务管理器用的是动态数据源。
4. 看动态路由实现
   
   - 打开 DynamicDataSource.java ：
     - 记住：继承 AbstractRoutingDataSource ，核心只有一个方法 determineCurrentLookupKey() 。
     - 返回值来自 DataSourceUtil.getDB() 。
5. 看 ThreadLocal 工具类
   
   - 打开 DataSourceUtil.java ：
     - setDB 、 getDB 、 clearDBO 三个方法。
6. 看业务入口怎么用
   
   - 打开 TestController.java ：
     - 看 addUser 里如何 setDB("db1") + finally clearDBO() 。
     - 如果你想练手，可以自己在 addOrder 里加上 setDB("db2") ，然后调用接口，观察日志中“动态获取数据源--db2”。
7. 看 Mapper 和实体
   
   - 打开 UserMapper.java 和 OrderMapper.java ，确认只是普通的 MyBatis 注解 Mapper。
   - 看 Order.java 和 User ，了解表结构。





### 九、如果你想自己从零写一遍，大致步骤

- 第 1 步：Spring Boot + MyBatis + MySQL 的基础项目搭起来（如当前 pom.xml ）。
- 第 2 步：在 application.yml 里配置多个数据源前缀（db1/db2/...）。
- 第 3 步：写一个继承 AbstractRoutingDataSource 的类，重写 determineCurrentLookupKey() 。
- 第 4 步：写一个 ThreadLocal 工具类管理当前数据源 key。
- 第 5 步：写一个配置类，实例化多个物理 DataSource ，再组装成一个 DynamicDataSource ，标记 @Primary 并配置事务管理器。
- 第 6 步：在业务层/切面里，在方法执行前调用 setDB("xxx") ，在 finally 里 clearDBO() 。
- 第 7 步：写 Mapper，像平时用 MyBatis 一样用就行。





## 拓展思路

再加一层 注解 + AOP 切换数据源 （比如 @DS("db2") ，自动在Controller方法调用前后帮你 setDB/clearDBO ），这样控制器/Service 里就不用手动写 try-finally 了
