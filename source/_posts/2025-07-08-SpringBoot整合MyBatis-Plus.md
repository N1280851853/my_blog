---
title: Spring Boot整合MyBatis-Plus
date: '2025-07-08 09:15:00'
updated: '2025-07-08 09:15:00'
description: >-
  MyBatis-Plus 入门与 Spring Boot 整合实战：介绍 MP 只增强不改变的理念与内置 CRUD、条件构造器、Lambda
  调用、分页插件等特性，演示 DAO 层 BaseMapper 配置与 select 测试、service/controller
  前后端交互，并解答实体类与表名不一致等常见问题。
keywords: 'MyBatis-Plus,SpringBoot,CRUD,条件构造器'
categories:
  - Java基础
tags:
  - MyBatis-Plus
  - SpringBoot
comments: true
abbrlink: fad2cc78
---

## 一、MyBatis-Plus

[>> 官方文档](https://baomidou.com/)

### 1.基本介绍

MyBatis-Plus (opens new window)（简称 MP）是一个 MyBatis (opens new window) 的增强工具，在 MyBatis 的基础上只做增强不做改变，为简化开发、提高效率而生。

> 愿景
>
> 我们的愿景是成为 MyBatis 最好的搭档，就像""魂斗罗""中的 1P、2P，基友搭配，效率翻倍。

具有强大的CRUD操作：内置通用Mapper、通用Service，通过少量配置即可实现单表大部分CRUD操
作，更有强大的条件构造器，满足各类使用需求

### 2.特性[官方]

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

## 二、在Spring Boot中配置MyBatis-Plus

这里我们还是一案例的方式带大家实际配置一把，没有过多的逻辑，只是演示一下如何进行整合

### 1.前置工作

> 1.创建相应的数据库和表

```mysql
CREATE DATABASE `springboot_mybatisplus`
 
USE `springboot_mybatisplus` 

CREATE TABLE `monster` (
`id` INT NOT NULL AUTO_INCREMENT,
`age` INT NOT NULL, 
`birthday` DATE DEFAULT NULL, 
`email` VARCHAR(255) DEFAULT NULL, 
`gender` CHAR(1) DEFAULT NULL, 
`name` VARCHAR(255) DEFAULT NULL, 
`salary` DOUBLE NOT NULL,
PRIMARY KEY (`id`)
) CHARSET=utf8

SELECT * FROM `monster`

INSERT INTO monster VALUES(NULL, 20, '2000-11-11', 'xzj@sohu.com', '男', '蝎子精',
15000.88);
INSERT INTO monster VALUES(NULL, 10, '2011-11-11', 'ytj@sohu.com', '女', '玉兔精',
18000.88);
```

> 2.在pom.xml文件中引入相关的依赖

```xml
<!--导入springboot父工程-[规定写法,主要指定一些依赖的版本]-->
    <parent>
        <artifactId>spring-boot-starter-parent</artifactId>
        <groupId>org.springframework.boot</groupId>
        <version>2.5.3</version>
    </parent>

    <!--引入必要的依赖-->
    <dependencies>

        <!--引入web starter-->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>

        <!--引入mysql驱动 使用Spring Boot版本仲裁 8.0.26-->
        <dependency>
            <groupId>mysql</groupId>
            <artifactId>mysql-connector-java</artifactId>
        </dependency>

        <!--引入配置处理器-->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-configuration-processor</artifactId>
        </dependency>

        <!--引入lombok-->
        <dependency>
            <groupId>org.projectlombok</groupId>
            <artifactId>lombok</artifactId>
        </dependency>

        <!--引入test starter-->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
        </dependency>

        <!--引入druid依赖-->
        <dependency>
            <groupId>com.alibaba</groupId>
            <artifactId>druid</artifactId>
            <version>1.1.17</version>
        </dependency>

        <!--引入 MyBatis-Plus starter-->
        <dependency>
            <groupId>com.baomidou</groupId>
            <artifactId>mybatis-plus-boot-starter</artifactId>
            <version>3.4.3</version>
        </dependency>

    </dependencies>
```

这时可能就会有人问了，引入了MyBatis-Plus starter之后还要不要在引入MyBatis了呢？

我们可以去观察一些maven项目依赖就会发现，其实当我们引入MyBatis Plus starter的时候，已经帮我们引入了MyBatis的相关依赖，其版本随着MyBatis-Plus starter版本而变化

![](/img/posts/mybatis-plus/mybatis1.png)

> 3.在resources目录下创建application.yml配置数据源参数

```
server:
  port: 9999
spring:
  datasource:
    #如果MySQL版本是5.x的 则配置为 com.mysql.jdbc.Driver
    driver-class-name: com.mysql.cj.jdbc.Driver
    url: jdbc:mysql://localhost:3306/springboot_mybatisplus?useSSL=true&useUnicode=true&characterEncoding=utf-8
    username: root
    password: 123456
```

> 4.通过自定义的方式注入DruidDataSource  [>> 详细说明在2.2](/posts/2543a353.html)

```java
package com.whc.springboot.mybatisplus.config;

import com.alibaba.druid.pool.DruidDataSource;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;
import java.sql.SQLException;

@Configuration
public class DruidDataSourceConfig {

    @ConfigurationProperties("spring.datasource")
    //编写方法，注入 DruidDataSource
    @Bean
    public DataSource dataSource() throws SQLException {
        DruidDataSource druidDataSource = new DruidDataSource();
        return druidDataSource;
    }
}
```

### 2.测试

启动一下我们的Spring Boot程序这时会发现，MyBatis已经可以正常工作了。

![](/img/posts/mybatis-plus/qidong.png)

### 3.基本配置[DAO层]

> 1.创建一个javaBean来与我们的monster表进行映射

```java
package com.whc.springboot.mybatisplus.bean;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;

import java.util.Date;

@Data
public class Monster {
    private Integer id;
    private Integer age;
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss", timezone = "GMT+8")
    private Date birthday;
    private String email;
    private String name;
    private String gender;
    private Double salary;
}
```

> 2.配置我们的MonsterMapper.java，定义相关的方法

注意和传统方式的区别

`传统方式:`定义XxxMapper.java,然后根据相关的方法在其对于的XxxMapper.xml文件进行相关的配置。

`MyBatis-Plus中:`直接去继承BaseMapper即可

```java
package com.whc.springboot.mybatisplus.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.whc.springboot.mybatisplus.bean.Monster;
import org.apache.ibatis.annotations.Mapper;

/*
1. 使用@Mapper，单独的指定Mapper
2. 也可以使用扫描的方式来指定，只需要在我们Spring Boot的启动类上添加
@MapperScan(basePackages = {"xxx.xxx要扫描的路径"})即可
3. basePackages:可以指定多个包
 */
@Mapper
public interface MonsterMapper extends BaseMapper<Monster> {
    
}
```

BaseMapper已经提供了很多的crud方法，可以直接使用，如果BaseMapper提供的方法不能满足业务需求，我们可以开发新的方法，并在MonsterMapper.xml文件中进行配置[即也可以用传统方式]。

> 2.在application.yml文件中配置MyBatis-Plus，开启其日志功能

```yaml
mybatis-plus:
  configuration: #配置项和mybatis几乎是相同的
    log-impl: org.apache.ibatis.logging.stdout.StdOutImpl
```

MyBatis-Plus的配置方式和MyBatis是几乎是相同的。





### 4.通过select进行测试

在test目录下创建一个测试类，通过MonsterMapper代理对象来调用相关方法完成测试

```java
package com.whc.springboot.mybatisplus;

import com.whc.springboot.mybatisplus.bean.Monster;
import com.whc.springboot.mybatisplus.mapper.MonsterMapper;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

import javax.annotation.Resource;

@SpringBootTest
public class ApplicationTest {

    @Resource
    private MonsterMapper monsterMapper;

    @Test
    public void testMonsterMapper() {
        Monster monster = monsterMapper.selectById(2);
        System.out.println("monster=" + monster);
    }
}
```

查询确实没有问题

![](/img/posts/mybatis-plus/ceshi1.png)

## 三、前后端进行数据交互

### 1.编写service层

> 1.定义一个MonsterService用MyBatis-Plus来进行开发

`传统方法:` 在接口中 定义方法/声明方法，然后在实现类中进行实现

`MyBatis-Plus中:`我们可以继承父接口 IService，这个 IService 接口中声明了很多的方法,比如crud，如果默认的方法不能满足需求，我们可以声明需要的方法，然后再实现类中进行实现即可

```
package com.whc.springboot.mybatisplus.service;

import com.baomidou.mybatisplus.extension.service.IService;
import com.whc.springboot.mybatisplus.bean.Monster;

public interface MonsterService extends IService<Monster> {
    //自定义方法
}
```

> 2.定义一个MonsterServiceImple.java来实现MonsterService接口

但是如果你去直接实现MonsterService接口的话会提示你让你去实现**IService**接口下的相关方法，那方法很多，让我们一个一个来实现的话特别麻烦，所以MyBatis-Plus帮我们实现了**IService**接口，只需要继承一个**ServiceImpl**类即可。

```java
package com.whc.springboot.mybatisplus.service.impl;

import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.whc.springboot.mybatisplus.bean.Monster;
import com.whc.springboot.mybatisplus.mapper.MonsterMapper;
import com.whc.springboot.mybatisplus.service.MonsterService;
import org.springframework.stereotype.Service;

/**
 * 1. 在实现类中直接进行 implements MonsterService 会报错
 * 2. 在mybatis-plus中，开发Service实现类，要继承ServiceImpl
 * 3. 通过观察可以看到 ServiceImpl 已经帮你
 */
@Service
public class MonsterServiceImpl
        extends ServiceImpl<MonsterMapper, Monster>
        implements MonsterService {

}
```

这里画个图方便大家理解

![](/img/posts/mybatis-plus/guanxi.png)

`注意:`如果MonsterService接口中有自己定义的其他方法，那么我们依然需要单独的在MonsterServiceImpl类中手动实现一下，也就是说我们的MyBatis-Plus并没有破坏原本的MyBatis结构，而是在原来的基础上进行了一个增强。

### 2.编写Controller

```
package com.whc.springboot.mybatisplus.controller;

import com.whc.springboot.mybatisplus.bean.Monster;
import com.whc.springboot.mybatisplus.service.MonsterService;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import javax.annotation.Resource;

@Controller
public class MonsterController {

    @Resource
    private MonsterService monsterService;

    //方法，根据id返回对应的对象
    @GetMapping("/monster")
    @ResponseBody
    public Monster getMonsterById(@RequestParam(value = "id") Integer id) {
        return monsterService.getById(1);
    }
}
```

## 四、问题

## 当实体类和表面不一致时应该怎么办

`@TableName注解的使用:`

如果这个类名例如：Monster和表名monster**一致**，可以映射上，则@TableName**可以省略**
如果这个类名Monster和表名**不一致**，不能映射上，则**需要使用@TableName**指定

通过源码我们可以发现可以通过指定value来映射我们数据库的表名

```java
	 /**
     * 实体对应的表名
     */
    String value() default "";
```
