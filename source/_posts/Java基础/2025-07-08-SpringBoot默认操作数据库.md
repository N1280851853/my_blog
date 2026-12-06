---
title: Spring Boot默认对数据库的操作
date: '2025-07-08 09:25:00'
updated: '2025-07-08 09:25:00'
description: >-
  Spring Boot 数据库操作实战：以家居表案例演示默认 JDBC 加 HikariDataSource
  组合的建库、引依赖、配数据源与测试全流程，再将默认数据源切换为 Druid（自定义与 starter 两种方式），并实现 SQL 监控、Web 关联监控与
  SQL 防火墙等监控功能。
keywords: 'SpringBoot,JDBC,HikariCP,Druid,SQL监控'
categories:
  - Java基础
tags:
  - SpringBoot
  - JDBC
  - Druid
comments: true
abbrlink: 2543a353
---

这里主要跟大家分享一下在Spring Boot中如何去对数据库进行操作。

## 一、Spring Boot中默认操作数据库的方式

在Spring Boot中默认机制是使用JDBC+HikariDataSource(数据源)组合，来提供对数据库的操作。

这里我们主要以例子的方式给大家展示，如何通过Spring Boot的默认方式来对数据库进行操作。

### 1.1 前置准备

#### 1.1.1 创建数据库

```mysql
-- 创建 数据库 
CREATE DATABASE spring_boot;
USE spring_boot; 

-- 创建家居表
CREATE TABLE furn(
`id` INT(11) PRIMARY KEY AUTO_INCREMENT, ## id
`name` VARCHAR(64) NOT NULL, ## 家居名
`maker` VARCHAR(64) NOT NULL, ## 厂商
`price` DECIMAL(11,2) NOT NULL, ## 价格
`sales` INT(11) NOT NULL, ## 销量
`stock` INT(11) NOT NULL, ## 库存
`img_path` VARCHAR(256) NOT NULL ## 照片路径
);

-- 初始化家居数据
INSERT INTO furn(`id` , `name` , `maker` , `price` , `sales` , `stock` , `img_path`)
VALUES(NULL , ' 北 欧 风 格 小 桌 子 ' , ' 熊 猫 家 居 ' , 180 , 666 , 7 ,
'assets/images/product-image/1.jpg');
INSERT INTO furn(`id` , `name` , `maker` , `price` , `sales` , `stock` , `img_path`)
VALUES(NULL , ' 简 约 风 格 小 椅 子 ' , ' 熊 猫 家 居 ' , 180 , 666 , 7 ,
'assets/images/product-image/2.jpg');
INSERT INTO furn(`id` , `name` , `maker` , `price` , `sales` , `stock` , `img_path`)
VALUES(NULL , ' 典 雅 风 格 小 台 灯 ' , ' 蚂 蚁 家 居 ' , 180 , 666 , 7 ,
'assets/images/product-image/3.jpg');
INSERT INTO furn(`id` , `name` , `maker` , `price` , `sales` , `stock` , `img_path`)
VALUES(NULL , ' 温 馨 风 格 盆 景 架 ' , ' 蚂 蚁 家 居 ' , 180 , 666 , 7 ,
'assets/images/product-image/4.jpg');

SELECT * FROM furn;
```

#### 1.1.2 引入需要的starter

在pom.xml文件中引入进行数据库开发所需要使用的spring-boot-starter-data-jdbc

```xml
<!--导入springboot父工程-[规定写法,主要指定一些依赖的版本]-->
    <parent>
        <artifactId>spring-boot-starter-parent</artifactId>
        <groupId>org.springframework.boot</groupId>
        <version>2.5.3</version>
    </parent>
	<dependencies>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jdbc</artifactId>
		</dependency>
	</dependencies>

```

![](/img/posts/datajdbc/jdbc.png)

#### 1.1.3 引入数据库驱动

前面的工作做完后只是可以让Spring Boot对数据库进行操作，但是数据库的种类那么多，比如：MySQL，Oracle，SQL Server等等，那我们是不是要告诉Spring Boot我们要操作的数据库类型啊！

在pom.xml文件中指定导入数据库驱动(这里我用的是MySQL)，并指定对应的版本[记得刷新pom.xml文件]

```xml
    <dependency>
        <groupId>mysql</groupId>
        <artifactId>mysql-connector-java</artifactId>
        <version>5.1.49</version>
    </dependency>
```



`问题:`**何为数据库驱动**

我们知道数据库软件可以由各个数据库厂商提供，我们熟知的mysql,oracle,sqlserver,access,db2等等都是由不同的厂商提供的，那么既然是不同的开发商开发，因此对于数据库软件的实现过程都不尽相同。

应用程序也可以由不同的人进行开发，写代码实现的过程也不尽相同(因此应用程序和数据库软件之间属于many-to-many的关系)。如果想让应用软件和数据库之间能够产生交互，并且尽可能相互适应。通俗的来讲就是，一个代码在连接任何数据库时都不用更改，就可以随意切换，一个数据库软件也可以和各种开发人员实现的应用程序无缝连接。这个时候就需要定义应用程序和数据库之间进行交互的规则(标准)。这个标准称之为驱动（Driver）。

开发商在开发数据库软件时提供针对于Driver标准的实现，应用开发人员再开发时，通过标准Driver的调用转换成对实际数据库Driver程序的调用。

因此，每一款数据库软件在实现时都会提供相对于Driver标准的一系列接口和类的实现。更明确一点说就是我们需要获取人家提供的这个驱动包才能保证程序和数据库之间的连接。

<br/>

### 1.2 配置操作数据源的信息

#### 1.2.1 配置数据源

我们的数据源虽然有了，但是如果我们不去对数据源进行相应的配置，它是不知道从哪里取数据的，就好像你有一个空碗，里面没有水，你却拿着碗让别人喝水，人家肯定喝不到对吧！

所以我们现在就往这个碗里"倒入"水。

在resources类路径下面创建Application.yml文件，输入一下配置信息

```yaml
spring:
  datasource:
    #1. localhost:3306 根据自己实际的ip和mysql的端口来配置
    #2. spring_boot : 指定要操作的数据库名称，根据自己实际情况配置
    #2. 如果没有指定useSSL=true(安全连接)，启动项目会报红，但不影响使用(建议加上)
    url: jdbc:mysql://localhost:3306/spring_boot?useSSL=true&useUnicode=true&characterEncoding=utf-8
    username: root    #根据自己实际情况配置
    password: 123456  #根据自己实际情况配置
    driver-class-name: com.mysql.jdbc.Driver
```

#### 1.2.2 创建POJO

创建数据库中furn表所对应的POJO，用来映射表信息。

```java
package com.whc.springboot.bean;

import java.math.BigDecimal;

/**
 *
 */
public class Furn {
    private Integer id;
    private String name;
    private String maker;
    private BigDecimal price;
    private Integer sales;
    private Integer stock;
    private String imgPath = "assets/images/product-image/1.jpg";

    public Furn() {
    }

    public Furn(Integer id, String name, String maker, BigDecimal price, Integer sales, Integer stock, String imgPath) {
        this.id = id;
        this.name = name;
        this.maker = maker;
        this.price = price;
        this.sales = sales;
        this.stock = stock;
        this.imgPath = imgPath;
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getMaker() {
        return maker;
    }

    public void setMaker(String maker) {
        this.maker = maker;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public Integer getSales() {
        return sales;
    }

    public void setSales(Integer sales) {
        this.sales = sales;
    }

    public Integer getStock() {
        return stock;
    }

    public void setStock(Integer stock) {
        this.stock = stock;
    }

    public String getImgPath() {
        return imgPath;
    }

    public void setImgPath(String imgPath) {
        this.imgPath = imgPath;
    }

    @Override
    public String toString() {
        return "Furn{" +
                "id=" + id +
                ", name='" + name + '\'' +
                ", maker='" + maker + '\'' +
                ", price=" + price +
                ", sales=" + sales +
                ", stock=" + stock +
                ", imgPath='" + imgPath + '\'' +
                '}';
    }
}

```

### 1.3 完成测试

前面我们已经将Spring Boot操作数据库的一些准备工作完成了，现在我们可以在Spring Boot中测试一些是否可以获取到数据库的连接，并执行相应的操作。

引入spring-boot-starter-test用来为我们的测试做支撑[记得刷新pom.xml文件]

```xml
		<dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
        </dependency>
```

```java
package com.whc.springboot;

import com.whc.springboot.bean.Furn;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;

import javax.annotation.Resource;
import java.util.List;

/**
 *
 */
@SpringBootTest
public class ApplicationTests {

    //前面已经对数据源进行了配置，数据源会自动将 JdbcTemplate 注入
    @Resource
    private JdbcTemplate jdbcTemplate;

    @Test
    public void contextLoads() {
        BeanPropertyRowMapper<Furn> rowMapper =
                new BeanPropertyRowMapper<>(Furn.class);
        List<Furn> query = jdbcTemplate.query("SELECT * FROM `furn`", rowMapper);
        for (Furn furn : query) {
            System.out.println(furn);
        }

        //可以输出一下我们的数据源类型 [HikariDataSource]
        System.out.println(jdbcTemplate.getDataSource().getClass());
    }
}
```

测试结果：

![](/img/posts/datajdbc/ceshi.png)

### 1.4 问题

`问题:`spring-boot-starter-test、spring-boot-test和JUnit是什么关系？

spring-boot-starter-test是一个聚合的“入门包”，用于经常一起用于在 Spring 应用程序中进行测试的库。

spring-boot-starter-test**包含:**

* JUnit 5(包括与 JUnit 4 向后兼容的老式引擎)
* Spring 测试和 Spring Boot 测试 - 这是 spring-boot-test依赖)
* AssertJ、Hamcrest、Mockito、JSONassert 和 JsonPath。

也就是说Spring Boot在原本的JUnit基础上做了很多增强，支持很多方面的测试。



`注意:`当使用@SpringBootTest注解后必须要有主程序，不然会报Unable to find a @SpringBootConfiguration, you need to use @ContextConfiguration or @SpringBootTest(classes=...) with your test异常提示

<br/>

## 二、修改默认数据源

前面我们看到了Spring Boot在进行数据库操作的时候默认使用的是HikariDataSource数据源，那有的人就说了，我们能不能对默认数据源进行修改，改成我们自己所指定的数据源呢？答案是肯定的。

这里我们同样一例子的方式，一步一步实现对数据源的切换

我这里使用**Druid**为大家进行演示

### 2.1 什么是Druid

Java 程序很大一部分要操作数据库，为了提高性能操作数据库的时候，又不得不使用数据库连接池。

- Druid 是阿里巴巴开源平台上一个数据库连接池实现，结合了 C3P0、DBCP 等 DB 池的优点，同时加入了日志监控。
- Druid 可以很好的监控 DB 池连接和 SQL 的执行情况，天生就是针对监控而生的 DB 连接池。
- Druid 已经在阿里巴巴部署了超过600个应用，经过一年多生产环境大规模部署的严苛考验。
- Spring Boot 2.0 以上默认使用 Hikari 数据源，Hikari 与 Driud 都是当前 Java Web 上最优秀的数据源。
- 关于使用Druid时遇到的一些常见问题 [Github地址](https://github.com/alibaba/druid/wiki/%E5%B8%B8%E8%A7%81%E9%97%AE%E9%A2%98)

### 2.2 将默认数据源切换为Druid[自定义方式]

#### 2.2.1 引入Druid依赖

修改pom.xml文件，引入Druid依赖[记得刷新pom.xml文件]

```xml
		<dependency>
            <groupId>com.alibaba</groupId>
            <artifactId>druid</artifactId>
            <version>1.1.17</version>
        </dependency>
```

#### 2.2.2 注入DruidDataSource

定义一个配置类，用来装配我们的DruidDataSource到Spring的IOC容器中去。

```java
package com.whc.springboot.config;

import com.alibaba.druid.pool.DruidDataSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;

@Configuration //标识一个类为配置类，类似与Spring中的ioc配置文件
public class DruidDataSourceConfig {

    //编写方法，注入 DruidDataSource
    @Bean
    public DataSource dataSource() {
        DruidDataSource druidDataSource = new DruidDataSource();
        return druidDataSource;
    }
}
```

#### 2.2.3 问题

`看一个错误:`现在我们的DruidDataSource虽然注入到了Spring容器中去，但是还没有与我们的application.yml文件的配置相关联，也就是说DruidDataSource无法去读取我们的配置文件，也就无法获取到url、username...一系列配置信息，所以这里会报异常。

![](/img/posts/datajdbc/yichang.png)

解决方法也很简单，只需要添加一个**@ConfigurationProperties**注解即可，该注解的作用是用于获取配置文件中的属性定义并绑定到Java Bean或属性中。

```java
    @ConfigurationProperties("spring.datasource")
    //编写方法，注入 DruidDataSource
    @Bean
    public DataSource dataSource() {
        DruidDataSource druidDataSource = new DruidDataSource();
        return druidDataSource;
    }
```

 @ConfigurationProperties("spring.datasource")指定我们获取的配置信息是从这里获取到的。

![](/img/posts/datajdbc/peizhi.png)

##### 问题一:

为什么加了一个@ConfigurationProperties注解就可以读取到配置信息了?

我们看源码会发现DruidDataSource继承了一个DruidAbstractDataSource类。

![](/img/posts/datajdbc/druid1.png)

我们进入到这个类中会发现一个setUrl方法，当我们去debug的时候会发现Spring Boot在启动的时候，会进入到这个方法中。

![](/img/posts/datajdbc/druid2.png)

并且读取到的jdbcUrl就是我们在application.yml文件中设置的url。

`结论:`当我们使用了@ConfigurationProperties("spring.datasource")这个注解之后，就会去我们的Spring Boot的配置文件(即:resources/applicatiom.yml文件)中找spring下datasource下的各种配置信息，并在注入该注解所在的bean对象时，设置到该bean中，去替换原来默认的配置信息，我们就不需要调用 DruidDataSource 对象的setXxx()方法,底层会自动关联。

##### 问题二:

为什么我们注入了自己的DataSource，默认的HiKariDataSource就失效了？

首先我们先看一下默认的数据源是如何配置的？

```java
@Configuration(proxyBeanMethods = false)
@ConditionalOnClass({ DataSource.class, EmbeddedDatabaseType.class })
@ConditionalOnMissingBean(type = "io.r2dbc.spi.ConnectionFactory")
@EnableConfigurationProperties(DataSourceProperties.class)
@Import({ DataSourcePoolMetadataProvidersConfiguration.class,
		DataSourceInitializationConfiguration.InitializationSpecificCredentialsDataSourceInitializationConfiguration.class,
		DataSourceInitializationConfiguration.SharedCredentialsDataSourceInitializationConfiguration.class })
public class DataSourceAutoConfiguration {
    @Configuration(proxyBeanMethods = false)
	@Conditional(EmbeddedDatabaseCondition.class)
	@ConditionalOnMissingBean({ DataSource.class, XADataSource.class })
	@Import(EmbeddedDataSourceConfiguration.class)
	protected static class EmbeddedDatabaseConfiguration {

	}

	@Configuration(proxyBeanMethods = false)
	@Conditional(PooledDataSourceCondition.class)
	@ConditionalOnMissingBean({ DataSource.class, XADataSource.class })
	@Import({ DataSourceConfiguration.Hikari.class, DataSourceConfiguration.Tomcat.class,
			DataSourceConfiguration.Dbcp2.class, DataSourceConfiguration.OracleUcp.class,
			DataSourceConfiguration.Generic.class, DataSourceJmxConfiguration.class })
	protected static class PooledDataSourceConfiguration {

	}
    ....
}
```

在**DataSourceAutoConfiguration**这个类中，我们会发现里面经常会使用

`@ConditionalOnMissingBean({ DataSource.class, XADataSource.class })`这个注解判断容器是否有DataSource，如果没有，就注入默认的HiKariDataSource，如果有，就不注入默认的HiKariDataSource了。

当我们把我们指定的Druid数据源注销后

![](/img/posts/datajdbc/zhuxiao.png)

debug观察一下，看一看我们的ioc容器中dataSource的类型确实是HiKariDataSource

![](/img/posts/datajdbc/zhuxiao2.png)



然后我们取消注销代码，再次观察ioc容器中的dataSource，可以发现dataSource的类型确实发生了变化

![](/img/posts/datajdbc/zhuxiao3.png)

### 2.3 将默认数据源切换为Druid[引入starter方式]

前面我们使用的是自己引入druid+配置类方式整合Druid和监控，但是会发现还是比较麻烦的，现在我们就使用一种更加轻松的方式来对其进行配置，即：通过引入Druid Spring Boot Satrter的方式来对数据源进行切换，可以让程序员在SpringBoot项目田更加轻松集成Druid和监控。

#### 2.3.1 引入Druid Spring Boot Satrter

在pom.xml文件中引入druid-spring-boot-starter(场景启动器)

```xml
		<dependency>
            <groupId>com.alibaba</groupId>
            <artifactId>druid-spring-boot-starter</artifactId>
            <version>1.1.17</version>
        </dependency>
```

#### 2.3.2 配置监控页面及监控功能

```yaml
spring:
  datasource:
    #1. localhost:3306 根据自己实际的ip和mysql的端口来配置
    #2. spring_boot : 指定要操作的数据库名称，根据自己实际情况配置
    #2. 如果没有指定useSSL=true(安全连接)，启动项目会报红，但不影响使用(建议加上)
    url: jdbc:mysql://localhost:3306/spring_boot?useSSL=true&useUnicode=true&characterEncoding=utf-8
    username: root    #根据自己实际情况配置
    password: 123456  #根据自己实际情况配置
    driver-class-name: com.mysql.jdbc.Driver
    #配置druid和监控功能
    druid:
      stat-view-servlet: #配置监控页面
        enabled: true
        login-username: jack
        login-password: 666
        reset-enable: false
      web-stat-filter:  #配置web监控
        enabled: true   #默认是false
        url-pattern: /* #对所有的url请求进行监控
        exclusions: "*.js,*.gif,*.jpg,*.png,*.css,*.ico,/druid/*"
      filter:
        stat: #配置sql监控
          slow-sql-millis: 1000 #认为1s就是一个慢查询
          log-slow-sql: true #启动慢查询日志
          enabled: true
        wall: #配置sql防火墙
          enabled: true
          config:
            drop-table-allow: false  #不允许进行删除表操作
```

这时Druid数据源已经集成到了我们的Spring Boot中去了，并且基本的监控功能已经打开了。

<br/>

## 三、Druid监控功能在Spring Boot中的实现[自定义方式]

[中文文档]([配置_StatViewServlet配置 · alibaba/druid Wiki (github.com)](https://github.com/alibaba/druid/wiki/配置_StatViewServlet配置))

这里我主要是使用**自定义的方式**切换数据源，所进行配置的详细步骤。

### 3.1 配置监控页面

在DruidDataSourceConfig配置类中使用`ServletRegistrationBean`的方式来为Spring Boot注入一个statViewServlet

```java
package com.whc.springboot.config;

import com.alibaba.druid.pool.DruidDataSource;
import com.alibaba.druid.support.http.StatViewServlet;
import com.alibaba.druid.support.http.WebStatFilter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.boot.web.servlet.ServletRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;
import java.sql.SQLException;
import java.util.Arrays;

@Configuration
public class DruidDataSourceConfig {

    @ConfigurationProperties("spring.datasource")
    //编写方法，注入 DruidDataSource
    @Bean
    public DataSource dataSource() throws SQLException {
        //1. 配置了 @ConfigurationProperties("spring.datasource")
        //    就可以读取application.yml的配置
        //2. 就不需要调用 DruidDataSource 对象的setXxx方法
        DruidDataSource druidDataSource = new DruidDataSource();
        return druidDataSource;
    }

    //配置druid的监控页面功能
    @Bean
    public ServletRegistrationBean statViewServlet() {
        StatViewServlet statViewServlet = new StatViewServlet();
        ServletRegistrationBean<StatViewServlet> registrationBean =
                new ServletRegistrationBean<>(statViewServlet, "/druid/*");

        //设置init-parameter [设置用户名和密码]
        //k-v 中的k必须为固定写法不能修改，v值随意
        registrationBean.addInitParameter("loginUsername", "whc");
        registrationBean.addInitParameter("loginPassword", "123456");

        return registrationBean;
    }
}
```

浏览器去请求对应的url-pattern时是会到达登录页面的<br/>
![](/img/posts/datajdbc/jiank1.png)

![](/img/posts/datajdbc/jiank2.png)

输入前面配置的用户名和密码即可登录！

这时你会发现一下选项页是没有显示的，原因也很简单因为你还没有配置相对于的监控功能，所以也就无法显示。

![](/img/posts/datajdbc/jiank3.png)

下面我就来一一对其进行配置

<br/>

### 3.2 实现SQL监控功能

通过SQL我们可以查看请求次数、显示执行时间，管理者可以根据执行时间来看服务器执行慢的原因，以及是那条sql语句，并作相应处理。

#### 3.2.1 加入监控功能，统计监控信息

前面我们在注入**DruidDataSource**对象的时候，设置一下其filters属性为stat

![](/img/posts/datajdbc/sql1.png)

增加一个**Controller**用来发送sql请求，配合sql监控功能

```java
package com.whc.springboot.controller;

import com.whc.springboot.bean.Furn;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ResponseBody;

import javax.annotation.Resource;
import java.util.List;

@Controller
public class DruidSqlController {

    @Resource
    private JdbcTemplate jdbcTemplate;

    @ResponseBody
    @GetMapping("/sql")
    public List<Furn> crudDB() {
        BeanPropertyRowMapper<Furn> rowMapper =
                new BeanPropertyRowMapper<>(Furn.class);
        List<Furn> furns =
                jdbcTemplate.query("select * from `furn`", rowMapper);
        for (Furn furn : furns) {
            System.out.println(furn);
        }
        return furns;
    }
}
```

#### 3.2.2 完成测试

请求多次该Controller，在对应的sql监控页面查看监控到的sql信息

![](/img/posts/datajdbc/sql2.png)

#### 3.2.3 SQL监控区间分布

SQL监控项上，执行时间、读取行数、更新行数都有区间分布，将耗时分布成8个区间：

- 0 - 1 耗时0到1毫秒的次数
- 1 - 10 耗时1到10毫秒的次数
- 10 - 100 耗时10到100毫秒的次数
- 100 - 1,000 耗时100到1000毫秒的次数
- 1,000 - 10,000 耗时1到10秒的次数
- 10,000 - 100,000 耗时10到100秒的次数
- 100,000 - 1,000,000 耗时100到1000秒的次数
- 1,000,000 - 耗时1000秒以上的次数

记录耗时区间的发生次数，通过区分分布，可以很方便看出SQL运行的极好、普通和极差的分布。 耗时区分分布提供了“执行+RS时分布”，是将执行时间+ResultSet持有时间合并监控，这个能方便诊断返回行数过多的查询。

### 3.3 实现Web关联监控

可以查看web应用以及URL监控

#### 3.3.1 配置WebStatFilter，用于采集web-jdbc关联的监控数据

```java
package com.whc.springboot.config;

import com.alibaba.druid.pool.DruidDataSource;
import com.alibaba.druid.support.http.WebStatFilter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;
import java.sql.SQLException;
import java.util.Arrays;

@Configuration
public class DruidDataSourceConfig {
@Bean
    public FilterRegistrationBean webStatFilter() {
        WebStatFilter webStatFilter = new WebStatFilter();
        FilterRegistrationBean<WebStatFilter> filterRegistrationBean =
                new FilterRegistrationBean<>(webStatFilter);
        //默认对所有的url请求进行监控
        filterRegistrationBean.setUrlPatterns(Arrays.asList("/*"));

        //排除指定的url
        filterRegistrationBean.addInitParameter("exclusions", "*.js,*.gif,*.jpg,*.png,*.css,*.ico,/druid/*");
        return filterRegistrationBean;
    }
}
```

#### 3.3.2 完成测试

可以发现当我们去请求对应的url时会被WebStatFilter监控到，管理者可以根据监控面板信息，来判断是否存在恶意攻击，从而有目标的进行处理。

![](/img/posts/datajdbc/web1.png)

### 3.4 配置SQL防火墙

前面我们在注入**DruidDataSource**对象的时候，设置一下其filters属性添加一个wall

![](/img/posts/datajdbc/wall1.png)

现在我们就已经启用了sql防火墙功能，但是还没有去配置防火墙规则，后面我们再对防火墙规则进行配置

![](/img/posts/datajdbc/wall2.png)

`白名单:`就是哪些SQL语句可以执行

`黑名单:`就是哪些SQL语句不可以被执行

<br/>
