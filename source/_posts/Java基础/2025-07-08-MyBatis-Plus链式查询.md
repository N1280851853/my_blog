---
title: Mybatis-Plus中链式查询and()、or()、like()同时使用
date: '2025-07-08 10:20:00'
updated: '2025-07-08 10:20:00'
description: >-
  MyBatis-Plus 链式查询实战：搭建数据库测试环境与 Spring Boot 工程，重点讲解 like、likeLeft、likeRight
  模糊查询的用法与区别，以及 and()、or() 等条件构造器的组合技巧，解决多条件链式拼接的困惑。
keywords: 'MyBatis-Plus,链式查询,like,条件构造器'
categories:
  - Java基础
tags:
  - MyBatis-Plus
  - 条件构造器
  - Java
comments: true
abbrlink: ceeb9118
---

## 什么是Mybatis-Plus

[MyBatis-Plus (opens new window)](https://github.com/baomidou/mybatis-plus)（简称 MP）是一个 [MyBatis (opens new window)](https://www.mybatis.org/mybatis-3/)的增强工具，在 MyBatis 的基础上只做增强不做改变，为简化开发、提高效率而生。

> 愿景
>
> 我们的愿景是成为 MyBatis 最好的搭档，就像 [魂斗罗](https://baomidou.com/img/contra.jpg) 中的 1P、2P，基友搭配，效率翻倍。

![](/img/posts/work/hdl.png)

**特性**

- **无侵入**：只做增强不做改变，引入它不会对现有工程产生影响，如丝般顺滑
- **损耗小**：启动即会自动注入基本 CURD，性能基本无损耗，直接面向对象操作
- **强大的 CRUD 操作**：内置通用 Mapper、通用 Service，仅仅通过少量配置即可实现单表大部分 CRUD 操作，更有强大的条件构造器，满足各类使用需求
- **支持 Lambda 形式调用**：通过 Lambda 表达式，方便的编写各类查询条件，无需再担心字段写错
- **支持主键自动生成**：支持多达 4 种主键策略（内含分布式唯一 ID 生成器 - Sequence），可自由配置，完美解决主键问题
- **支持 ActiveRecord 模式**：支持 ActiveRecord 形式调用，实体类只需继承 Model 类即可进行强大的 CRUD 操作
- **支持自定义全局通用操作**：支持全局通用方法注入（ Write once, use anywhere ）
- **内置代码生成器**：采用代码或者 Maven 插件可快速生成 Mapper 、 Model 、 Service 、 Controller 层代码，支持模板引擎，更有超多自定义配置等您来使用
- **内置分页插件**：基于 MyBatis 物理分页，开发者无需关心具体操作，配置好插件之后，写分页等同于普通 List 查询
- **分页插件支持多种数据库**：支持 MySQL、MariaDB、Oracle、DB2、H2、HSQL、SQLite、Postgre、SQLServer 等多种数据库
- **内置性能分析插件**：可输出 SQL 语句以及其执行时间，建议开发测试时启用该功能，能快速揪出慢查询
- **内置全局拦截插件**：提供全表 delete 、 update 操作智能分析阻断，也可自定义拦截规则，预防误操作

**框架结构**

![](/img/posts/work/mybatis-plus.png)

### 搭建数据库测试环境

以上是[Mybatis-Plus官网](https://baomidou.com/pages/24112f/#%E7%89%B9%E6%80%A7)对其进行的介绍,下面我们言归正传，为了方便测试，我们首先来创建一个测试所使用的数据库。这里我用的MySQL版本是5.7

> 创建 test 数据库
>
> create database test;
>
> 查看数据库
>
> show databases;

![](/img/posts/work/db.png)

接下来我们来创建测试所使用的用户信息表

```mysql
# 创建测试数据表
create table `user` (
	`user_id` INT(10) not null AUTO_INCREMENT COMMENT '用户id',
	`name` VARCHAR(100) not null default '' COMMENT '姓名',
	`hobby` VARCHAR(100) DEFAULT '' COMMENT '爱好',
	`age` INT(6) not null COMMENT '年龄',
	`gender` VARCHAR(10) not null DEFAULT '' COMMENT '性别',
	  PRIMARY KEY (`user_id`)
)
```

然后插入一些测试数据

```mysql
# 插入三条测试数据
INSERT INTO `user` ( `name`, `hobby`, `age`,`gender` )
VALUES
	( '张三','打篮球','24','男' ),
	( '李四','看篮球比赛','38','男' ),
	( '王五','篮球配上背带裤','18','男' );
```

这里如果遇到插入数据报以下错误的话

> Incorrect string value: ‘\xCD\xF5\xE8\xA1’ for column ‘name’ at row 1

但是将汉字改为英文后就不会报错，所以报错原因就是无法插入汉字，也就是MySQL的字符编码问题

> 解决方法

首先输入 alter table 表名 default character set utf8;

将表的编码格式改为utf8，但是发现问题还是没有解决

然后输入show create table 表名;，看到name、hobby、gender的编码格式是latin1，也就是说表的编码格式改为了utf8，但是你要插入汉字的这三列的编码格式还没有改过来，所以依然会报错。

通过
		alter table 表名 change 列名 列名 列类型 character set utf8;
		把列的编码方式也改为utf8，如图

![](/img/posts/work/tableCharacter.png)

然后在执行插入语句即可(这里我使用的是Navicate工具进行执行的，你也可以在命令窗口执行)

![](/img/posts/work/insert.png)

### 搭建Spring Boot工程

以上我们已经完成了数据库部分的测试环境，接下来我们来搭建一个简单的Spring Boot工程

![](/img/posts/work/spring1.png)

![](/img/posts/work/spring2.png)

当然你也可以直接使用下面这种方式直接选择相关的依赖，这里我们为了兼容，因为一些人可能用的是老版本IDEA，没有这个选项，这里我还是习惯自己来注入依赖，比较灵活，也利于排错。

![](/img/posts/work/spring4.png)

点击Create，然后我们就的Maven项目就新建好了，但目前没有任何依赖存在

![](/img/posts/work/spring5.png)

然后我们需要将IDEA中的Maven进行一下配置，因为IDEA自带的Maven仓库连接的是外网，所有当你下载Maven依赖的时候回到外网仓库去下载，速度非常的满，所有要选择自己的Maven，并且配置相应的.conf文件，让其指定到国内Maven仓库镜像。

![](/img/posts/work/spring6.png)

配置好后点击Apply -> OK 即可，下面我们引入测试所需要的相关依赖,一下是我的整个pom.xml文件

>```xml
><?xml version="1.0" encoding="UTF-8"?>
><project xmlns="http://maven.apache.org/POM/4.0.0"
>         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
>         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 http://maven.apache.org/xsd/maven-4.0.0.xsd">
>    <modelVersion>4.0.0</modelVersion>
>
>    <parent>
>        <groupId>org.springframework.boot</groupId>
>        <artifactId>spring-boot-starter-parent</artifactId>
>        <version>3.1.7</version>
>        <relativePath/> <!-- lookup parent from repository -->
>    </parent>
>
>    <groupId>org.example</groupId>
>    <artifactId>WorkQuestion</artifactId>
>    <version>1.0-SNAPSHOT</version>
>
>    <properties>
>        <java.version>17</java.version>
>        <maven.compiler.source>17</maven.compiler.source>
>        <maven.compiler.target>17</maven.compiler.target>
>        <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
>    </properties>
>
>    <dependencies>
>        <dependency>
>            <groupId>org.springframework.boot</groupId>
>            <artifactId>spring-boot-starter</artifactId>
>        </dependency>
>
>
>        <dependency>
>            <groupId>mysql</groupId>
>            <artifactId>mysql-connector-java</artifactId>
>            <version>8.0.29</version>
>        </dependency>
>        <dependency>
>            <groupId>org.projectlombok</groupId>
>            <artifactId>lombok</artifactId>
>            <optional>true</optional>
>        </dependency>
>        <dependency>
>            <groupId>org.springframework.boot</groupId>
>            <artifactId>spring-boot-starter-test</artifactId>
>            <scope>test</scope>
>        </dependency>
>
>        <dependency>
>            <groupId>com.baomidou</groupId>
>            <artifactId>mybatis-plus-boot-starter</artifactId>
>            <version>3.5.5</version>
>        </dependency>
>
>        <dependency>
>            <groupId>org.mybatis</groupId>
>            <artifactId>mybatis-spring</artifactId>
>            <version>3.0.3</version>
>        </dependency>
>
>        <dependency>
>            <groupId>cn.hutool</groupId>
>            <artifactId>hutool-all</artifactId>
>            <version>5.8.25</version>
>        </dependency>
>    </dependencies>
>
>
>    <build>
>        <plugins>
>            <plugin>
>                <groupId>org.springframework.boot</groupId>
>                <artifactId>spring-boot-maven-plugin</artifactId>
>                <configuration>
>                    <excludes>
>                        <exclude>
>                            <groupId>org.projectlombok</groupId>
>                            <artifactId>lombok</artifactId>
>                        </exclude>
>                    </excludes>
>                </configuration>
>            </plugin>
>        </plugins>
>    </build>
>
>
>
></project>
>```

下面我们来新建Spring Boot的配置文件。命名为：application.yml

![](/img/posts/work/spring7.png)

在application.yml文件中做相关的配置（比如数据库配置，MyBatis-plus配置等），相关的图片及配置信息如下：

![](/img/posts/work/spring8.png)

```yaml
spring:
  datasource:
    driverClassName: com.mysql.cj.jdbc.Driver
    username: root
    password: 123456
    url: jdbc:mysql://localhost:3306/test?useSSL=false&characterEncoding=utf-8&serverTimezone=GMT%2B8


mybatis-plus:
  configuration:
    log-impl: org.apache.ibatis.logging.stdout.StdOutImpl
    #开启下划线转驼峰
    map-underscore-to-camel-case: true
    #查询出来的属性如果为null值，默认是不返回这个属性字段的，需要配置为true
    call-setters-on-nulls: true
  mapper-locations: classpath*:mapper/*/*xml
```

下面我们使用MyBatisX这款IDEA插件来自动生成user表的Bean、Mapper、Service等文件，该插件的具体使用方法可以看这个博客[IDEA插件之mybatisX插件使用教程](https://blog.csdn.net/speedwalkman/article/details/130315296)

![](/img/posts/work/spring9.png)

![](/img/posts/work/spring10.png)

然后我们还需要创建一个Application.class类来当作Spring Boot的启动入口

![](/img/posts/work/spring11.png)

```java
package user;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * @author： whc
 * @create： 2024/3/21 15:46
 */
@MapperScan("user.mapper")
@SpringBootApplication
public class Application {
    public static void main(String[] args) {
        SpringApplication.run(Application.class, args);
    }
}

```

至此我们的基本测试环境已经搭建完成，下面我们就来真正的解释MyBatis-Plus中方法的具体用法

### .like    .likeLeft    .likeRight 的用法

首先我们先来看一下数据库中目前所存在的数据

![](/img/posts/work/spring12.png)

现在我们来模拟相应的需求，解释这三种匹配方式

#### 需求一：查询爱好中包含 '篮球' 的用户（.like）

> ```java
> @SpringBootTest
> 
> public class UserTest {
> 
>     @Autowired
>     private UserService userService;
> 
>     @Test
>     void userTest() {
>         List<User> userList = userService.lambdaQuery()
>                 .like(User::getHobby, "篮球")
>                 .list();
> 
>         for (User user : userList) {
>             System.out.println(user);
>         }
>     }
> }
> ```

以上测试程序的执行结果：

```mysql
# 查询语句
SELECT user_id,name,hobby,age,gender FROM user WHERE (hobby LIKE ?)

# 填充参数   Mybatis-Plus 会自动在传入的参数上添加 '' 单引号
%篮球%
```

![](/img/posts/work/spring13.png)

从执行结果上可以看出来，在传入参数进行模糊匹配时 **.like **的时候会在参数的左右两边都加上**%**,也就是说，会查出来所有爱好中包括 ‘篮球’ 的记录，总共有三条。

#### 需求二：查询爱好是以 '篮球' 结尾 的用户（.likeLeft）

```java
  @Test
    void userTest2() {
        List<User> userList = userService.lambdaQuery()
                .likeLeft(User::getHobby, "篮球")
                .list();

        for (User user : userList) {
            System.out.println(user);
        }
    }
```

以上测试程序的执行结果：

```mysql
# 查询语句
SELECT user_id,name,hobby,age,gender FROM user WHERE (hobby LIKE ?)

# 填充参数   Mybatis-Plus 会自动在传入的参数上添加 '' 单引号
%篮球
```

![](/img/posts/work/spring14.png)

从执行结果上可以看出来，在传入参数进行模糊匹配时 **.likeLeft **的时候会在参数的左边都加上**%**,也就是说，会查出来所有爱好中以 ‘篮球’ 为结尾的记录，总共有一条。

#### 需求三：查询爱好是以 '篮球' 开头 的用户（.likeRigth）

```java
  @Test
    void userTest2() {
        List<User> userList = userService.lambdaQuery()
                .likeRight(User::getHobby, "篮球")
                .list();

        for (User user : userList) {
            System.out.println(user);
        }
    }
```

以上测试程序的执行结果：

```mysql
# 查询语句
SELECT user_id,name,hobby,age,gender FROM user WHERE (hobby LIKE ?)

# 填充参数   Mybatis-Plus 会自动在传入的参数上添加 '' 单引号
篮球%
```

![](/img/posts/work/spring15.png)

从执行结果上可以看出来，在传入参数进行模糊匹配时 **.likeRight **的时候会在参数的右边都加上**%**,也就是说，会查出来所有爱好中以 ‘篮球’ 为开头的记录，总共有一条。

#### 需求四：查询性别为男名字为张三或者年龄等于18的记录（eq、and、or）

为了方便测试效果，我们向数据库中插入两条性别为女的记录

```mysql
insert intr `user` ( `name`, `hobby`, `age`,`gender` )
VALUES
	( '小丽', '听音乐', '22', '女'),
	( '小花', '唱歌', '40', '女');
```

![](/img/posts/work/db2.png)

```java
@Test
    void userTest4() {
        List<User> userList = userService.lambdaQuery()
                .eq(User::getGender, "男")
                .and(t -> t.eq(User::getName, "张三")
                        .or()
                        .eq(User::getAge, 18))
                .list();


        for (User user : userList) {
            System.out.println(user);
        }
    }
```

以上测试程序的执行结果：

```mysql
# 查询语句
SELECT user_id,name,hobby,age,gender FROM user WHERE (gender = ? AND (name = ? OR age = ?))

# 填充参数   Mybatis-Plus 会自动在传入的参数上添加 '' 单引号
男     张三    18
```

![](/img/posts/work/spring16.png)

这里我们是模拟复杂查询的情况，在实际工作中这种查询需求是很多见的，这时候对于MyBatis-plus中的各种查询方法的组合使用就非常的重要。

#### 需求五：查询性别为男的爱好包括篮球或者听音乐的记录(eq()、and()、or()、like())

为了方便测试我们在添加一条记录信息

```mysql
INSERT INTO `test`.`user` (`name`, `hobby`, `age`, `gender`) VALUES ('光洙', '听音乐', 34, '男')
```

目前数据库中的记录

![](/img/posts/work/db3.png)

```java
    @Test
    void userTest5() {
        List<User> userList = userService.lambdaQuery()
                .eq(User::getGender, "男")
                .and(t -> t.like(User::getHobby, "篮球").or().like(User::getHobby, "音乐"))
                .list();
        
        for (User user : userList) {
            System.out.println(user);
        }
    }
```

以上测试程序的执行结果：

```mysql
# 查询语句
SELECT user_id,name,hobby,age,gender FROM user WHERE (gender = ? AND (hobby LIKE ? OR hobby LIKE ?))

# 填充参数   Mybatis-Plus 会自动在传入的参数上添加 '' 单引号
男     %篮球%    %音乐%
```

![](/img/posts/work/spring17.png)
