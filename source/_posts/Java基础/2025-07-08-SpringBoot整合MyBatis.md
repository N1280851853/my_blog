---
title: Spring Boot整合MyBatis
date: '2025-07-08 09:20:00'
updated: '2025-07-08 09:20:00'
description: 以 monster 表案例演示 Spring Boot 整合 MyBatis：建库建表、切换 Druid 数据源、配置 MyBatis，说明 mybatis-config.xml 在 Spring Boot 中的对应写法，编写 service/controller 完成前后端数据交互并分析常见问题。
keywords: 'SpringBoot,MyBatis,整合,mapper,数据交互'
categories:
  - Java基础
tags:
  - MyBatis
  - SpringBoot
comments: true
abbrlink: 21af3315
---

## 一、Spring Boot中整合MyBatis

这里我们还是以案例的形式带大家看一下如何在Spring Boot中整合MyBatis并且使用。

### 1. 需求

* 将Spring Boot和MyBatis进行整合
* 浏览器输入`http://localhost:9999/monster?id=1`，会得到一条返回记录

### 2. 准备工作

> 1.创建数据库和表

```mysql
CREATE DATABASE `springboot_mybatis` 

USE `springboot_mybatis` 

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

INSERT INTO monster VALUES(NULL, 20, '2000-11-11', 'nmw@sohu.com', '男', '牛魔王', 5000.88);
INSERT INTO monster VALUES(NULL, 10, '2011-11-11', 'bgj@sohu.com', '女', '白骨精', 8000.88);

```

> 2.在pom.xml文件中引入相关的依赖

```xml
<!--导入springboot父工程-[规定写法,主要指定一些依赖的版本]-->
    <parent>
        <artifactId>spring-boot-starter-parent</artifactId>
        <groupId>org.springframework.boot</groupId>
        <version>2.5.3</version>
    </parent>

    <!--引入相关依赖-->
    <dependencies>
        <!--引入web starter-->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>

        <!--引入mybatis starter-->
        <dependency>
            <groupId>org.mybatis.spring.boot</groupId>
            <artifactId>mybatis-spring-boot-starter</artifactId>
            <version>2.2.2</version>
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

    </dependencies>
```

> 3.在resources【类路径下】创建application.yml配置数据源参数

```yaml
server:
  port: 9999  #配置服务器端口
spring:
  datasource:
    driver-class-name: com.mysql.cj.jdbc.Driver
    #1. localhost:3306 根据自己实际的ip和mysql的端口来配置
    #2. spring_boot : 指定要操作的数据库名称，根据自己实际情况配置
    #2. 如果没有指定useSSL=true(安全连接)，启动项目会报红，但不影响使用(建议加上)
    url: jdbc:mysql://localhost:3306/springboot_mybatis?useSSL=true&useUnicode=true&characterEncoding=utf-8
    username: root
    password: 123456
```

> 4.测试一下服务器是否可以正常启动，以及数据源类型

```java
package com.whc.springboot.mybatis;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class Application {
    public static void main(String[] args) {
        SpringApplication.run(Application.class, args);
    }
}
```

启动一下我们的Spring Boot项目，发现是没有问题的，并且数据源采用的是Spring Boot默认的HikariDataSource

![](/img/posts/mybatis/ceshi1.png)

![](/img/posts/mybatis/ceshi2.png)

### 3. 切换数据源

> 1.在pom.xml文件中引入Druid依赖

```xml
		<!--引入druid依赖-->
        <dependency>
            <groupId>com.alibaba</groupId>
            <artifactId>druid</artifactId>
            <version>1.1.17</version>
        </dependency>
```

> 2.使用自定义配置的方式来将数据源切换为Druid [>> 详细说明在2.2](/posts/2543a353.html)

```java
package com.whc.springboot.mybatis.config;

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

可以看到我们的数据源已经切换过来了

![](/img/posts/mybatis/ceshi3.png)

### 4.配置MyBatis

> 1.创建Monster类，用来映射monster表信息【`注意:`属性名要和表字段名保持一致】

```
package com.whc.springboot.mybatis.bean;

import lombok.Data;

import java.util.Date;

@Data
public class Monster {
    private Integer id;
    private Integer age;
    private Date birthday;
    private String email;
    private String name;
    private String gender;
    private Double salary;
}
```

> 2.创建MonsterMapper接口

```
package com.whc.springboot.mybatis.mapper;

import com.whc.springboot.mybatis.bean.Monster;

//在Mapper接口使用 @Mapper 就会扫描，并将Mapper接口对象注入
@Mapper
public interface MonsterMapper {
    //方法，根据id返回Monster对象
    public Monster getMonsterById(Integer id);
}
```

> 3.在resources/mapper/目录下创建MonsterMapper.xml文件

```xml
<!DOCTYPE mapper
        PUBLIC "-//mybatis.org//DTD Mapper 3.0//EN"
        "http://mybatis.org/dtd/mybatis-3-mapper.dtd">

<mapper namespace="com.whc.springboot.mybatis.mapper.MonsterMapper">
    <!--配置getMonsterById-->
    <select id="getMonsterById" resultType="com.whc.springboot.mybatis.bean.Monster">
        SELECT * FROM monster WHERE id=#{id}
    </select>
</mapper>
```

> 4.虽然现在XxxMapper.xml文件已经有了，但是MyBatis并不知道要扫描的XxxMapper.xml文件在哪里，所以这时候就需要我们自己在application.yml文件中**指定一下要扫描的路径**

```yaml
mybatis:
  #指定要扫描的 XxxMapper.xml
  mapper-locations: classpath:mapper/*.xml
```

至此已经可以实现在Spring Boot中使用MyBatis对数据库进行查询操作

![](/img/posts/mybatis/chaxun1.png)

<br/>

## 二、mybatis-config.xml文件在Spring Boot中的体现

我们都知道当我们在使用MyBatis的时候有一个`核心配置文件`mybatis-config.xml，在该文件中可以配置例如jdbc连接信息、别名处理器、注册mapper等。

那这个文件在Spring Boot中是如何体现的呢？下面我带大家一起在Spring Boot中配置一下。

配置方式用两种：

* 一种就是直接通过config-location 可以指定mybatis-config.xml，以传统的方式来配置mybatis

![](/img/posts/mybatis/peizhi1.png)

* 另一种就是直接在application.yml中进行配置[以配置typeAliases为例]

![](/img/posts/mybatis/peizhi2.png)

将MonsterMapper.xml文件中的resultType使用类型别名来测试一下,是可以查询到的

![](/img/posts/mybatis/peizhi3.png)

![](/img/posts/mybatis/chax1.png)

在application.yml配置文件中你可以依据原生的MyBatis的mybatis-config.xml方式配置的字段来进行查找

[MyBatis配置官方文档]([mybatis – MyBatis 3 | 配置](https://mybatis.org/mybatis-3/zh/configuration.html#environments))

`这两种方式的选择:`

* 如果配置比较简单就直接在application.yml中配置即可。
* 如果配置内容比较多，可以考虑单独的做一个mybatis-config.xml文件来进行配置

<br/>

## 三、完成前后端数据交互

### 1.编写service层

> 定义一个MonsterService接口提供一个查询方法，再定义一个其实现子类

```
package com.whc.springboot.mybatis.service.impl;

import com.whc.springboot.mybatis.bean.Monster;
import com.whc.springboot.mybatis.mapper.MonsterMapper;
import com.whc.springboot.mybatis.service.MonsterService;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;

@Service
public class MonsterServiceImpl implements MonsterService {

    //装配MonsterMapper对象
    @Resource
    private MonsterMapper monsterMapper;

    @Override
    public Monster getMonsterById(Integer id) {
        return monsterMapper.getMonsterById(id);
    }
}
```

### 2.编写controller

```java
package com.whc.springboot.mybatis.controller;

import com.whc.springboot.mybatis.bean.Monster;
import com.whc.springboot.mybatis.service.MonsterService;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import javax.annotation.Resource;

@Controller
public class MonsterController {

    //装配MonsterService
    @Resource
    private MonsterService monsterService;

    @ResponseBody
    @GetMapping("/monster")
    public Monster getMonsterById(@RequestParam(value = "id") Integer id) {
        return monsterService.getMonsterById(id);
    }
}
```

### 3.测试

可以看到当我们去请求相应的url时，是可以获取到数据库中的数据的

![](/img/posts/mybatis/ces4.png)

![](/img/posts/mybatis/ces5.png)

至此我们已经完成了Spring Boot与MyBatis的整合。

### 4.看一个问题

我们会发现上面返回来的birthday返回来的数据和数据库中的数据不匹配

`数据库中的数据:`![](/img/posts/mybatis/birthday1.png)

`返回来的数据:`![](/img/posts/mybatis/birthday2.png)

仔细观察后，会发现少了8个小时，为什么？

通过查看相关资料我发现，是因为我们的Spring Boot是以格林威治/格林尼治标准时间为标准的，而我们国家的时区处于东八区，所以要在格林威治的基础上加8个小时

`解决方法:`在我们的Monster的birthday属性上面添加一个 @JsonFormat(pattern = "yyyy-MM-dd", timezone = "GMT+8")注解即可。

`pattern:`时间格式。

`timezone:`表示时区

`GMT:`表示的就是我们的格林威治标准时间

```java
package com.whc.springboot.mybatis.bean;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;

import java.util.Date;

@Data
public class Monster {
    private Integer id;
    private Integer age;
    //通过注解来解决时区问题
    @JsonFormat(pattern = "yyyy-MM-dd", timezone = "GMT+8")
    private Date birthday;
    private String email;
    private String name;
    private String gender;
    private Double salary;
}
```

再次测试，问题解决

![](/img/posts/mybatis/wenti1.png)
