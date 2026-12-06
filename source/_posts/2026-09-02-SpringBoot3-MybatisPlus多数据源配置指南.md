---
title: Spring Boot 3.x + MyBatis-Plus 多数据源配置完整指南
date: '2026-09-02 09:00:00'
updated: '2026-09-02 09:00:00'
description: >-
  Spring Boot 3.x 与 MyBatis-Plus 多数据源配置完整指南：从多数据源的本质与整体架构讲起，逐步完成依赖、yml、实体、Mapper
  与数据源配置类，编写测试验证，详解关键注解机制，附常见坑排错手册与五步心法总结。
keywords: 'SpringBoot3,MyBatis-Plus,多数据源,排错'
categories:
  - Java基础
tags:
  - SpringBoot
  - MyBatis-Plus
  - 多数据源
comments: true
mermaid: true
abbrlink: 96781f04
---


> 本文档以一个真实可运行的项目为蓝本：一个应用同时连接**验收环境**与**生产环境**两个 MySQL 数据库（表结构完全一致），共用同一套 Mapper 接口，对两库的 `r_component_source` 表做数据对比。

***

## 目录

1. [多数据源的本质与整体架构](#1-多数据源的本质与整体架构)
2. [环境要求与依赖配置（pom.xml）](#2-环境要求与依赖配置pomxml)
3. [配置文件 application.yml](#3-配置文件-applicationyml)
4. [实体类（映射数据库表）](#4-实体类映射数据库表)
5. [Mapper 接口（定义数据库操作）](#5-mapper-接口定义数据库操作)
6. [核心：数据源配置类（一步步拆解）](#6-核心数据源配置类一步步拆解)
7. [编写测试验证多数据源](#7-编写测试验证多数据源)
8. [关键注解与机制详解](#8-关键注解与机制详解)
9. [常见坑与排错手册](#9-常见坑与排错手册)

***

## 1. 多数据源的本质与整体架构

### 1.1 为什么"默认配置"做不到多数据源

Spring Boot 的自动配置遵循 **"约定优于配置"**：当 classpath 上有 `mysql-connector-j` 和 MyBatis-Plus 的 starter 时，`DataSourceAutoConfiguration` 会自动创建**一个** `DataSource` Bean（读取 `spring.datasource.*` 配置），`MybatisPlusAutoConfiguration` 再用这唯一的 DataSource 创建**一个** `SqlSessionFactory`，最后扫描所有 `@Mapper` 接口绑定到这一个工厂上。

这套流程是为**单库**设计的。要连两个库，就必须**夺回控制权**：自己定义两套 `DataSource → SqlSessionFactory → SqlSessionTemplate → Mapper` 链路，并阻止自动配置"好心办坏事"。

### 1.2 整体架构图

{% mermaid %}
flowchart TB
    subgraph APP["Spring Boot 应用"]
        subgraph ACCEPT["验收环境链路（@Primary 主链路）"]
            A1["acceptDataSourceProperties<br/>读取 accept.datasource.* 配置"]
            --> A2["acceptDataSource<br/>(HikariCP 连接池)"]
            --> A3["acceptSqlSessionFactory<br/>(MyBatis-Plus 会话工厂)"]
            --> A4["acceptSqlSessionTemplate<br/>(线程安全会话模板)"]
            --> A5["acceptComponentSourceMapper<br/>(Mapper 接口代理)"]
        end

        subgraph PROD["生产环境链路"]
            B1["prodDataSourceProperties<br/>读取 prod.datasource.* 配置"]
            --> B2["prodDataSource<br/>(HikariCP 连接池)"]
            --> B3["prodSqlSessionFactory"]
            --> B4["prodSqlSessionTemplate"]
            --> B5["prodComponentSourceMapper<br/>(同一个 Mapper 接口的另一个代理)"]
        end
    end

    A2 -.->|"JDBC"| DB1[("MySQL 验收库<br/>rm-uf6z...:3306/report_new")]
    B2 -.->|"JDBC 只读"| DB2[("MySQL 生产库<br/>rm-uf63...:3306/report_new")]

    style ACCEPT fill:#e8f5e9,stroke:#4caf50
    style PROD fill:#fff3e0,stroke:#ff9800
{% endmermaid %}

**关键认知**：两个环境共用**同一个** Mapper 接口（`ComponentSourceDOMapper`），但容器里注册了该接口的**两个 Bean**（`acceptComponentSourceMapper` 和 `prodComponentSourceMapper`），各自绑定到不同的 `SqlSessionTemplate`，从而指向不同的数据库。调用哪个 Bean，SQL 就发往哪个库。

### 1.3 一条 SQL 的完整调用链路

以测试方法中 `acceptMapper.selectAllExcludeFileByte()` 为例：

{% mermaid %}
sequenceDiagram
    participant Test as 测试类
    participant Proxy as MapperProxy<br/>(MyBatis 动态代理)
    participant Template as acceptSqlSessionTemplate
    participant Factory as acceptSqlSessionFactory
    participant CP as HikariCP 连接池
    participant DB as 验收库 MySQL

    Test->>Proxy: acceptMapper.selectAllExcludeFileByte()
    Note over Proxy: @Select 注解上找到 SQL
    Proxy->>Template: 执行查询（委托给 SqlSession）
    Template->>Factory: openSession()
    Factory->>CP: getConnection()
    CP->>DB: 建立复用 TCP 连接
    Factory-->>Template: 返回 SqlSession（含 Executor）
    Template->>DB: 发送 SQL，映射结果集为 List<ComponentSourceDO>
    Template-->>Proxy: 返回结果
    Proxy-->>Test: List<ComponentSourceDO>
{% endmermaid %}

***

## 2. 环境要求与依赖配置（pom.xml）

**这一步做什么**：引入 Spring Boot 3.5.x 父工程、MyBatis-Plus 的 **boot3 专用 starter**、MySQL 驱动。版本组合是第一个容易踩的坑，务必对齐。

```xml
<parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>3.5.13</version>
    <relativePath/>
</parent>

<properties>
    <java.version>17</java.version>  <!-- Boot 3.x 最低要求 Java 17 -->
</properties>

<dependencies>
    <!-- Web 场景可按需替换；本项目是对比工具，用基础 starter 即可 -->
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter</artifactId>
    </dependency>

    <!-- ★ 多数据源核心依赖 ★ -->
    <dependency>
        <groupId>com.baomidou</groupId>
        <artifactId>mybatis-plus-spring-boot3-starter</artifactId>
        <version>3.5.17</version>
    </dependency>

    <!-- MySQL 驱动：runtime 即可，编译期不需要 -->
    <dependency>
        <groupId>com.mysql</groupId>
        <artifactId>mysql-connector-j</artifactId>
        <scope>runtime</scope>
    </dependency>

    <!-- 测试支撑（JUnit 5 + Spring TestContext） -->
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-test</artifactId>
        <scope>test</scope>
    </dependency>

    <!-- 实体类用 @Data 简化 -->
    <dependency>
        <groupId>org.projectlombok</groupId>
        <artifactId>lombok</artifactId>
    </dependency>
</dependencies>
```

**每个依赖的作用与效果**：

| 依赖                                  | 干什么用                                                                        | 缺了会怎样                                                  |
| ----------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------ |
| `mybatis-plus-spring-boot3-starter` | 提供 `MybatisSqlSessionFactoryBean`、`MybatisConfiguration` 等 MyBatis-Plus 专属类 | 用普通 mybatis starter 的话，BaseMapper 的 CRUD 方法会报"无效的绑定语句" |
| `mysql-connector-j`                 | JDBC 驱动，负责与 MySQL 通信                                                        | 启动报 `Cannot load driver class`                         |
| `spring-boot-starter-test`          | 内嵌 JUnit 5、Mockito、Spring 测试上下文                                             | 无法写 `@SpringBootTest` 测试                               |
| `lombok`                            | 编译期生成 getter/setter                                                         | 实体类需要手写访问器（不影响运行）                                      |

> **⚠️ 版本坑**：Spring Boot **2.x** 要用 `mybatis-plus-boot-starter`；Spring Boot **3.x** 必须用 `mybatis-plus-spring-boot3-starter`（`mybatis-spring` 2.x 之前的版本不兼容 `jakarta.*` 命名空间）。

***

## 3. 配置文件 application.yml

**这一步做什么**：为两个库各自定义一份连接信息。注意我们把前缀从官方默认的 `spring.datasource` 改成了**自定义前缀**（`accept.datasource` / `prod.datasource`），这是手动配置模式的第一个关键动作。

```yaml
spring:
  application:
    name: report_new_multiple_Data

# ==================== 双数据源配置 ====================
# accept: 验收环境（数据源1，主数据源 @Primary）
accept:
  datasource:
    url: jdbc:mysql://rm-uf6z5p6799a080qtlyo.mysql.rds.aliyuncs.com:3306/report_new?serverTimezone=Asia/Shanghai&useUnicode=true&characterEncoding=utf-8&useSSL=false&rewriteBatchedStatements=true
    username: root
    password: YourPassword
    driver-class-name: com.mysql.cj.jdbc.Driver
    hikari:                      # 连接池按数据源独立配置
      maximum-pool-size: 5
      minimum-idle: 1
      connection-timeout: 10000

# prod: 生产环境（数据源2，只读账号）
prod:
  datasource:
    url: jdbc:mysql://rm-uf631v2v2ta40j077go.mysql.rds.aliyuncs.com:3306/report_new?serverTimezone=Asia/Shanghai&useUnicode=true&characterEncoding=utf-8&useSSL=false&rewriteBatchedStatements=true
    username: report_read_only
    password: YourPassword
    driver-class-name: com.mysql.cj.jdbc.Driver
    hikari:
      maximum-pool-size: 5
      minimum-idle: 1
      connection-timeout: 10000
      read-only: true            # 只读账号，连接级只读保护
```

**要点逐条解释**：

- **自定义前缀**：写成 `accept.datasource.*` / `prod.datasource.*` 而不是 `spring.datasource.*`。这样 Spring Boot 的 `DataSourceAutoConfiguration` 找不到默认配置，就不会抢着创建单例 DataSource，把创建权完全交给我们第 6 步的配置类。

- **hikari 子块**：连接池参数（池大小、超时）必须挂在数据源前缀下，稍后通过 `@ConfigurationProperties("accept.datasource.hikari")` 二次绑定生效。两个库的池子完全独立、互不影响。

- **read-only: true**：HikariCP 会把底层 JDBC 连接设为只读模式，为生产库加一道保险，防止误写。

- **URL 参数**：`serverTimezone` 防时区报错、`characterEncoding=utf-8` 防中文乱码、`rewriteBatchedStatements=true` 提升批量操作性能。

***

## 4. 实体类（映射数据库表）

**这一步做什么**：定义与表 `r_component_source` 一一对应的 Java 类，MyBatis-Plus 靠注解完成"列 ↔ 字段"的映射，后续 SQL 结果集会自动填充进这个类的实例。

```java
@TableName(value = "r_component_source")   // 指定表名
@Data                                      // Lombok 生成 getter/setter/toString 等
public class ComponentSourceDO {

    @TableId(value = "id", type = IdType.AUTO)  // 主键，数据库自增
    private Long id;

    @TableField("type")
    private Integer type;

    @TableField("name")
    private String name;

    @TableField("view_html")
    private String viewHtml;   // ★ 驼峰映射：view_html → viewHtml

    @TableField("html_render_type")
    private Integer htmlRenderType;

    @TableField("md5_str")
    private String md5Str;

    @TableField("file_byte")        // mediumblob → byte[]
    private byte[] fileByte;

    @TableField(value = "gmt_create", fill = FieldFill.INSERT)
    private LocalDateTime gmtCreate;

    @TableField(value = "gmt_modified", fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime gmtModified;

    @TableField("is_deleted")
    @TableLogic                     // 逻辑删除标记：MP 自动为查询追加 is_deleted=0
    private Integer isDeleted;
}
```

**注解效果说明**：

- `@TableName` / `@TableField`：把类、字段绑定到具体表和列。若全局开启了驼峰映射（第 6 步会开启），列名符合 `snake_case → camelCase` 规律时 `@TableField` 可以省略。

- `@TableId(type = IdType.AUTO)`：声明主键策略为数据库自增，insert 后 MyBatis-Plus 会回填生成的主键。

- `@TableLogic`：逻辑删除。之后通过 BaseMapper 的查询方法会自动追加 `AND is_deleted = 0`；**注意**：本项目的原生 `@Select` SQL 不受此影响，所以能查出已删除记录（数据对比场景恰好需要）。

***

## 5. Mapper 接口（定义数据库操作）

**这一步做什么**：声明"要执行哪些 SQL"。继承 `BaseMapper` 白得一套通用 CRUD；复杂的用 `@Select` 原生 SQL。

```java
public interface ComponentSourceDOMapper extends BaseMapper<ComponentSourceDO> {

    /**
     * 查询全部记录（含逻辑删除的记录）。
     * 原生 SQL 绕过 MyBatis-Plus 逻辑删除过滤。
     */
    @Select("SELECT id, type, name, view_html, html_render_type, md5_str, file_name, file_type, "
            + "file_byte, gmt_create, gmt_modified, is_deleted FROM r_component_source")
    List<ComponentSourceDO> selectAllIncludeDeleted();

    /**
     * 查询除 file_byte 外的全部字段，避免加载大字段占用内存。
     */
    @Select("SELECT id, type, name, view_html, html_render_type, md5_str, file_name, file_type, "
            + "gmt_create, gmt_modified, is_deleted FROM r_component_source")
    List<ComponentSourceDO> selectAllExcludeFileByte();
}
```

**设计意图**：**两库表结构一致 → 一个 Mapper 接口足够**。接口本身不关心连的是哪个库，连哪个库由第 6 步"把这个接口分别绑定到哪条数据源链路"决定。

**注意：这个接口上不要加** **`@Mapper`** **注解！** 加了 `@Mapper`（或主类扫到了 `@MapperScan`），自动配置就会把它绑到默认的（唯一一个）SqlSessionFactory 上，与我们的手动绑定冲突。我们改用第 6 步的 `MapperFactoryBean` 显式注册。

***

## 6. 核心：数据源配置类（一步步拆解）

这是整个多数据源的灵魂。**总原则：每个数据源一套五件套**：

{% mermaid %}
flowchart LR
    subgraph 每个数据源的五件套
        P["① DataSourceProperties<br/>绑定 yml 配置"] --> D["② DataSource<br/>(Hikari 连接池)"]
        D --> F["③ SqlSessionFactory<br/>(MyBatis-Plus 工厂)"]
        F --> T["④ SqlSessionTemplate<br/>(线程安全会话门面)"]
        T --> M["⑤ MapperFactoryBean<br/>(产出 Mapper 代理)"]
    end
{% endmermaid %}

### 6.1 为什么是这五件（每层干什么）

| 组件                     | 职责                                                         | 为什么必须有                              |
| ---------------------- | ---------------------------------------------------------- | ----------------------------------- |
| ① DataSourceProperties | 承接 yml 中 url/username/password                             | 让配置类型安全地进入代码                        |
| ② DataSource           | 物理连接的管理者（HikariCP 池）                                       | 所有 SQL 最终都要从池里拿连接执行                 |
| ③ SqlSessionFactory    | **每个**创建会话的工厂；持有 MyBatis-Plus 全局配置（驼峰映射、逻辑删除插件等）           | 决定"这套 Mapper 用什么规则解析结果集"            |
| ④ SqlSessionTemplate   | Spring 事务安全的 SqlSession 门面，自动参与 `@Transactional`，线程安全可单例注入 | 直接用 SqlSession 需手动管理生命周期，模板替你管      |
| ⑤ MapperFactoryBean    | 生成 Mapper 接口的动态代理 Bean，并把代理的每次调用路由到指定 Template             | **同一个 Mapper 接口出现两个 Bean、指向两个库的关键** |

### 6.2 主数据源配置（验收环境）

```java
@Configuration
public class AcceptDataSourceConfig {

    // ────────── ① 配置属性 Bean ──────────
    // 干什么：把 yml 中 accept.datasource.* 的值装进 DataSourceProperties 对象
    // 效果：url/账号/密码以类型安全的方式进入容器，供下一步建连接池
    @Bean
    @Primary  // 主数据源标记：同类 Bean 有多个时，不指定名字注入的就是它
    @ConfigurationProperties("accept.datasource")
    public DataSourceProperties acceptDataSourceProperties() {
        return new DataSourceProperties();
    }

    // ────────── ② 连接池 ──────────
    // 干什么：用上一步的属性构建 HikariCP 连接池；
    //         第二个 @ConfigurationProperties 再把 accept.datasource.hikari.* 
    //         （池大小、超时等）绑定到池对象上
    // 效果：得到一个真正可用的物理连接池；yml 里 hikari 子块全部生效
    @Bean
    @Primary
    @ConfigurationProperties("accept.datasource.hikari")
    public HikariDataSource acceptDataSource(
            @Qualifier("acceptDataSourceProperties") DataSourceProperties acceptDataSourceProperties) {
        return acceptDataSourceProperties.initializeDataSourceBuilder()
                .type(HikariDataSource.class)
                .build();
    }

    // ────────── ③ SqlSessionFactory ──────────
    // 干什么：创建 MyBatis-Plus 专属工厂（MybatisSqlSessionFactoryBean），
    //         绑定本数据源，并写入全局规则
    // 效果：通过这个工厂创建的会话，执行 BaseMapper CRUD 不会报
    //       "Invalid bound statement"；下划线列自动映射驼峰字段
    @Bean(name = "acceptSqlSessionFactory")
    @Primary
    public SqlSessionFactory acceptSqlSessionFactory(
            @Qualifier("acceptDataSource") DataSource acceptDataSource) throws Exception {
        MybatisSqlSessionFactoryBean factoryBean = new MybatisSqlSessionFactoryBean();
        factoryBean.setDataSource(acceptDataSource);

        // MybatisConfiguration 是 MP 扩展版：支持逻辑删除、字段自动填充等
        MybatisConfiguration configuration = new MybatisConfiguration();
        configuration.setMapUnderscoreToCamelCase(true); // view_html → viewHtml
        factoryBean.setConfiguration(configuration);

        GlobalConfig globalConfig = new GlobalConfig();
        globalConfig.setBanner(false);  // 关掉 MP 启动横幅
        factoryBean.setGlobalConfig(globalConfig);

        // 需要分页插件时在这里加：
        // MybatisPlusInterceptor interceptor = new MybatisPlusInterceptor();
        // interceptor.addInnerInterceptor(new PaginationInnerInterceptor(DbType.MYSQL));
        // configuration.addInterceptor(interceptor);

        return factoryBean.getObject();
    }

    // ────────── ④ SqlSessionTemplate ──────────
    // 干什么：包装上一步的工厂，提供线程安全、与 Spring 事务联动的会话门面
    // 效果：并发调用不用管会话开关；@Transactional 里多个 Mapper 调用可同事务
    @Bean(name = "acceptSqlSessionTemplate")
    @Primary
    public SqlSessionTemplate acceptSqlSessionTemplate(
            @Qualifier("acceptSqlSessionFactory") SqlSessionFactory acceptSqlSessionFactory) {
        return new SqlSessionTemplate(acceptSqlSessionFactory);
    }

    // ────────── ⑤ Mapper 绑定（点睛之笔）──────────
    // 干什么：注册 MapperFactoryBean，产出 ComponentSourceDOMapper 的代理对象，
    //         Bean 名为 acceptComponentSourceMapper，代理内部走 accept 的 Template
    // 效果：@Autowired @Qualifier("acceptComponentSourceMapper") 拿到的 mapper，
    //       每次调用 SQL 都发往【验收库】
    @Bean(name = "acceptComponentSourceMapper")
    @Primary
    public MapperFactoryBean<ComponentSourceDOMapper> acceptComponentSourceMapper(
            @Qualifier("acceptSqlSessionTemplate") SqlSessionTemplate acceptSqlSessionTemplate) {
        MapperFactoryBean<ComponentSourceDOMapper> factoryBean =
                new MapperFactoryBean<>(ComponentSourceDOMapper.class);
        factoryBean.setSqlSessionTemplate(acceptSqlSessionTemplate);
        return factoryBean;
    }
}
```

### 6.3 第二数据源配置（生产环境）

结构与 6.2 **完全对称**，只有三处不同：

1. 前缀换成 `prod.datasource.*`；
2. **所有** **`@Primary`** **全部去掉**（一个容器只能有一个 Primary）；
3. Bean 名换成 `prod*` 系列。

```java
@Configuration
public class ProdDataSourceConfig {

    @Bean
    @ConfigurationProperties("prod.datasource")
    public DataSourceProperties prodDataSourceProperties() {
        return new DataSourceProperties();
    }

    @Bean
    @ConfigurationProperties("prod.datasource.hikari")
    public HikariDataSource prodDataSource(
            @Qualifier("prodDataSourceProperties") DataSourceProperties prodDataSourceProperties) {
        return prodDataSourceProperties.initializeDataSourceBuilder()
                .type(HikariDataSource.class)
                .build();
    }

    @Bean(name = "prodSqlSessionFactory")
    public SqlSessionFactory prodSqlSessionFactory(
            @Qualifier("prodDataSource") DataSource prodDataSource) throws Exception {
        MybatisSqlSessionFactoryBean factoryBean = new MybatisSqlSessionFactoryBean();
        factoryBean.setDataSource(prodDataSource);

        MybatisConfiguration configuration = new MybatisConfiguration();
        configuration.setMapUnderscoreToCamelCase(true);
        factoryBean.setConfiguration(configuration);

        GlobalConfig globalConfig = new GlobalConfig();
        globalConfig.setBanner(false);
        factoryBean.setGlobalConfig(globalConfig);

        return factoryBean.getObject();
    }

    @Bean(name = "prodSqlSessionTemplate")
    public SqlSessionTemplate prodSqlSessionTemplate(
            @Qualifier("prodSqlSessionFactory") SqlSessionFactory prodSqlSessionFactory) {
        return new SqlSessionTemplate(prodSqlSessionFactory);
    }

    // 与验收环境【同一个 Mapper 接口】，绑定到生产 Template —— 双库复用一套接口
    @Bean(name = "prodComponentSourceMapper")
    public MapperFactoryBean<ComponentSourceDOMapper> prodComponentSourceMapper(
            @Qualifier("prodSqlSessionTemplate") SqlSessionTemplate prodSqlSessionTemplate) {
        MapperFactoryBean<ComponentSourceDOMapper> factoryBean =
                new MapperFactoryBean<>(ComponentSourceDOMapper.class);
        factoryBean.setSqlSessionTemplate(prodSqlSessionTemplate);
        return factoryBean;
    }
}
```

### 6.4 Bean 依赖装配全景图

启动时 Spring 按依赖关系创建所有 Bean（先属性 → 连接池 → 工厂 → 模板 → Mapper 代理）：

{% mermaid %}
flowchart TB
    subgraph 容器启动时的装配顺序
        direction TB
        YML["application.yml<br/>accept.datasource.* / prod.datasource.*"] 
        P1["acceptDataSourceProperties"] -.绑定.-> YML
        P2["prodDataSourceProperties"] -.绑定.-> YML
        P1 --> D1["acceptDataSource (@Primary)"]
        P2 --> D2["prodDataSource"]
        D1 --> F1["acceptSqlSessionFactory (@Primary)"]
        D2 --> F2["prodSqlSessionFactory"]
        F1 --> T1["acceptSqlSessionTemplate (@Primary)"]
        F2 --> T2["prodSqlSessionTemplate"]
        T1 --> M1["acceptComponentSourceMapper<br/>→ 验收库"]
        T2 --> M2["prodComponentSourceMapper<br/>→ 生产库"]
    end

    M1 -.同一个接口的两个实现代理.-> IFACE["ComponentSourceDOMapper<br/>(接口)"]
    M2 -.-> IFACE

    style M1 fill:#e8f5e9,stroke:#4caf50
    style M2 fill:#fff3e0,stroke:#ff9800
{% endmermaid %}

***

## 7. 编写测试验证多数据源

**这一步做什么**：通过 `@Qualifier` 按名字注入两个 Mapper 代理，同时查两个库并对比数据——这是验证多数据源真正生效的最直接方式。

```java
@SpringBootTest
class ReportNewMultipleDataApplicationTests {

    // 按 Bean 名精确注入 → 代理指向验收库
    @Autowired
    @Qualifier("acceptComponentSourceMapper")
    private ComponentSourceDOMapper acceptMapper;

    // 按 Bean 名精确注入 → 代理指向生产库
    @Autowired
    @Qualifier("prodComponentSourceMapper")
    private ComponentSourceDOMapper prodMapper;

    @Test
    void compareViewHtmlByName() {
        // 两条查询走完全不同的数据库连接
        List<ComponentSourceDO> acceptRows = acceptMapper.selectAllExcludeFileByte();
        List<ComponentSourceDO> prodRows = prodMapper.selectAllExcludeFileByte();

        // ……按 name 分组、逐条比较 view_html，输出差异组件名单……
    }
}
```

**注入效果说明**：

- 若写 `@Autowired ComponentSourceDOMapper mapper;`（不带 Qualifier），会匹配到 `@Primary` 的 `acceptComponentSourceMapper`（因为接口有两个 Bean 时默认取主）。

- `@Qualifier("prodComponentSourceMapper")` 则强制选中生产链路的代理。

- 一个类型、两个 Bean、按需取用——这就是"共用一套 Mapper 操作两个库"的全部秘密。

***

## 8. 关键注解与机制详解

### 8.1 `@Primary` — 选出一个"默认人"

容器中存在多个同类型 Bean（两个 `DataSourceProperties`、两个 `SqlSessionFactory`……）时，凡是不带 `@Qualifier` 的注入点都会报 `NoUniqueBeanDefinitionException`。给验收链路全部标上 `@Primary` 后：

- 不指定名字的注入 → 拿到验收链路；

- 显式 `@Qualifier` → 可选任意链路。

- **铁律**：同类型 Bean 中有且只能有一个 `@Primary`。

### 8.2 `@Qualifier` — 按名字点名

注入/传参时用 Bean 名指定具体实例，`@Bean(name = "xxx")` 的 name 就是 Qualifier 用的名字。它优先级高于 `@Primary`。

### 8.3 `MapperFactoryBean` — 一个接口，两个代理

```java
MapperFactoryBean<ComponentSourceDOMapper> fb = new MapperFactoryBean<>(ComponentSourceDOMapper.class);
fb.setSqlSessionTemplate(prodSqlSessionTemplate);
```

它是一个 `FactoryBean<T>`：容器注入的其实是它 `getObject()` 的产物——接口的**动态代理**。代理内部持有指定 Template，方法调用被翻译为 SQL 执行。用两次、绑定两个 Template，就得到指向两个库的同接口 Bean。这也是它与 `@MapperScan` 的本质区别：`@MapperScan` 批量扫描但只能绑一个工厂。

### 8.4 事务边界 — 多数据源的隐形深坑

`@Transactional` 默认只管理**一个**事务管理器（主数据源）。跨库操作需要显式指定：

```java
@Bean
public DataSourceTransactionManager acceptTxManager(
        @Qualifier("acceptDataSource") DataSource ds) { return new DataSourceTransactionManager(ds); }

@Bean
public DataSourceTransactionManager prodTxManager(
        @Qualifier("prodDataSource") DataSource ds) { return new DataSourceTransactionManager(ds); }

// 使用时必须指明，否则两个库的操作都在主库事务里，生产库写入不会回滚！
@Transactional(transactionManager = "prodTxManager")
public void updateProd(...) { ... }
```

**核心认知：Spring 的本地事务不能跨库**。真要"两个库同时成功/同时失败"，需要 JTA/Atomikos 分布式事务，或业务层做补偿。

***

## 9. 常见坑与排错手册

| #  | 症状                                                                  | 原因                                                                                 | 解法                                                                      |
| -- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| 1  | 启动报 `NoUniqueBeanDefinitionException: DataSourceProperties`         | 两个同类型 Bean 且都没有 `@Primary`                                                         | 给其中一条链路的所有 Bean 加 `@Primary`                                            |
| 2  | 启动报 `Cannot load driver class`                                      | 未引 MySQL 驱动或 yml 的 driver 写错                                                       | 加 `mysql-connector-j`，检查 `driver-class-name`                            |
| 3  | BaseMapper 方法报 `Invalid bound statement (not found)`                | 用了普通 `mybatis-spring` 的 `SqlSessionFactoryBean` 而不是 `MybatisSqlSessionFactoryBean` | 五件套第③步必须用 `MybatisSqlSessionFactoryBean` + `MybatisConfiguration`       |
| 4  | 字段全是 null / 列没映射上                                                   | 没开驼峰映射                                                                             | `configuration.setMapUnderscoreToCamelCase(true)` 或列名加 `@TableField`    |
| 5  | `Property 'sqlSessionFactory' or 'sqlSessionTemplate' are required` | `MapperFactoryBean` 没注入 Template/Factory                                           | `fb.setSqlSessionTemplate(...)` 必须调用                                    |
| 6  | 明明注入的是生产 Mapper，却查了验收库                                              | 两套 `MapperFactoryBean` 绑到了同一个 Template                                             | 检查 ⑤ 里的 `@Qualifier` 是否指向各自 Template                                    |
| 7  | 生产库写入不回滚                                                            | `@Transactional` 用了默认（主库）事务管理器                                                     | `@Transactional(transactionManager = "prodTxManager")`                  |
| 8  | yml 的 hikari 池参数不生效                                                 | 只绑定了一层 `@ConfigurationProperties`                                                  | 数据源 Bean 上需要**第二个** `@ConfigurationProperties("xxx.datasource.hikari")` |
| 9  | Mapper 接口加了 `@Mapper`/被 `@MapperScan` 扫到，启动报绑定冲突                    | 自动配置也想绑定这个接口                                                                       | 手动模式下去掉 `@Mapper` 注解和 `@MapperScan`，完全交给 `MapperFactoryBean`            |
| 10 | Boot 2 升 3 后 MyBatis 全挂                                             | `mybatis-plus-boot-starter`（javax）与 Boot3（jakarta）不兼容                              | 换 `mybatis-plus-spring-boot3-starter`                                   |

***

## 附：最终项目结构

```
src/main/java/com/whc/report_new_multiple_data
├── ReportNewMultipleDataApplication.java   # 启动类（无 @MapperScan！）
├── config/
│   ├── AcceptDataSourceConfig.java         # 验收库五件套（@Primary）
│   └── ProdDataSourceConfig.java           # 生产库五件套
├── entity/
│   └── ComponentSourceDO.java              # 表映射实体
└── mapper/
    └── ComponentSourceDOMapper.java        # 共用 Mapper 接口（无 @Mapper）

src/main/resources/
└── application.yml                         # accept/prod 双前缀连接配置

src/test/java/...
└── ReportNewMultipleDataApplicationTests.java  # @Qualifier 双注入对比测试
```

***

## 总结：五步心法

1. **依赖对齐**：Boot 3.x ↔ `mybatis-plus-spring-boot3-starter` ↔ Java 17+。
2. **配置让位**：yml 用自定义前缀（`accept.datasource` / `prod.datasource`），逼退自动配置。
3. **五件套 × N**：每个库一套 Properties → DataSource → SqlSessionFactory → SqlSessionTemplate → MapperFactoryBean，链路内 `@Qualifier` 精确连线。
4. **一主多从**：恰好一条链路标 `@Primary` 兜底默认注入，其余按名取用。
5. **事务分家**：跨库必须显式指定事务管理器，本地事务不跨库。
