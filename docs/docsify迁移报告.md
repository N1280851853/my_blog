# docsify 博客批量迁移报告

> 执行日期：2026-12-06 ｜ 源库：`D:\program\idea_project\blog\docs\docs`（全程只读，未改动任何文件）
> 目标：`d:\data\my-blog`（Hexo 6.3 + hexo-theme-fomalhaut）｜ 依据：`docs/写文章教程.md` 与已确认的迁移方案
> 约束遵守：未改 `themes/fomalhaut/`、未手改 `public/`、未部署、未手写 abbrlink、未加 sticky/password、未改 magnet 配置（待确认）。

## 一、结果总览

| 指标 | 数值 |
|---|---|
| 源 .md 总数 | 129 |
| 迁移文章 | **118**（全部写入 `source/_posts/`，UTF-8） |
| 跳过 | 11（见第三节） |
| 复制图片 | **384 张 / 30 个目录**（`source/img/posts/<slug>/`，引用驱动，含 3 张 Typora 本机救回） |
| 全站文章产物 | `public/posts/*.html` = **121**（118 新 + 3 既有） |
| 全量构建 | `npm run clean` + `npm run build` 通过，976 文件生成，**零 YAML/渲染报错** |
| 代码块完整性 | 118 篇逐围栏比对（去零宽字符后），**0 不一致** |
| abbrlink | 全部由 hexo-abbrlink 自动生成写回，全站无碰撞 |
| 互链改写 | 31 条：25 精确 + 4 basename 兜底 + 1 手动映射（git引言）+ 1 未解析保留 |
| mermaid 转换 | 40 处围栏 → `{% mermaid %}`（17 篇文章加 `mermaid: true`） |
| Nunjucks 防护 | 1 处 `{{ }}` 代码块 `{% raw %}` 包裹（不可变性），渲染验证原样输出 |
| 水印清理 | 零宽字符 722 个、水印空格串 18 处、base64 垃圾串 2 处（逐处记录于 `tools/migrate-data/apply-report.json`） |
| 标题层级 | 57 篇发生统一平移（正文最低标题级 = ##），代码围栏内 `#` 未触碰 |
| 本地预览 | `npm run server` 运行于 http://localhost:4000 |

**分类分布**：Java基础 45 ｜ Python 20 ｜ AI 13 ｜ 面试 12 ｜ 行业知识 8 ｜ 计算机基础 7 ｜ Git 5 ｜ 随笔 5 ｜ 数据库 3。

**日期口径**：git 创建日期为主（源库 77 提交，`--follow` 改名追溯，114 篇）；显式日期 1 篇（CherryPick 首行 2026/06/16）；文件名日期 2 篇（两篇日记）；mtime 兜底 1 篇（python study/day1，未入库，已标记）。同日文章按源路径排序自 09:00:00 起每篇 +5 分钟错开。`updated` 取 git 最后修改日。
**与方案的日期差异（以 scan 实测为准）**：MQ简介 2026-05-12（方案 05-14）；什么是DashScope 2025-07-08（方案 2026-01-03）；LangChain概念介绍 2026-08-16（方案 2025-07-26，--follow 未能追溯更早路径）。

## 二、完整映射表（118 篇，含实际 abbrlink）

| 源路径 | 目标文件 | abbrlink | title | date | 分类 | tags |
|---|---|---|---|---|---|---|
| git/gitAdvanced.md | 2025-07-08-IDEA项目使用Git管理.md | 719db293 | IDEA项目使用Git管理 | 2025-07-08 09:35:00 | Git | Git,IDEA,Gitee |
| git/git使用手册.md | 2026-08-05-Git使用指南.md | e18fa95e | Git 使用指南 | 2026-08-05 09:00:00 | Git | Git,命令手册 |
| git/pull与fetch的区别.md | 2026-06-17-pull与fetch的区别.md | b07541fd | pull与fetch的区别 | 2026-06-17 09:00:00 | Git | Git,远程仓库 |
| git/关于CherryPick.md | 2026-06-16-关于Cherry-Pick.md | 4042177d | 关于Cherry-Pick | 2026-06-16 09:00:00 | Git | Git,cherry-pick |
| git/将已关联git仓库的项目取消关联给另一个.md | 2026-11-17-将已关联git仓库的项目取消关联给另一个.md | 7c4598c7 | 将已关联git仓库的项目取消关联给另一个 | 2026-11-17 09:00:00 | Git | Git,远程仓库 |
| typora/README.md | 2025-07-08-Markdown与Typora.md | c825315b | Markdown的基本使用及Typora工具 | 2025-07-08 10:15:00 | 计算机基础 | Markdown,Typora,写作工具 |
| guide.md | 2025-07-08-手动实现RPC项目背景.md | 8dd4c1a3 | 手动实现RPC项目背景 | 2025-07-08 09:40:00 | Java基础 | RPC,Java,项目背景 |
| 01/rpc/README.md | 2025-07-08-初识RPC框架.md | 9527173e | 初识RPC框架 | 2025-07-08 09:05:00 | Java基础 | RPC,框架设计 |
| 01/rpc/network/networkmodel.md | 2025-07-08-深入理解网络通信模型的核心.md | fd48c5f8 | 深入理解网络通信模型的核心 | 2025-07-08 09:10:00 | 计算机基础 | 网络,IO模型,RPC |
| 01/Java/Thymeleaf.md | 2025-07-08-Thymeleaf.md | b12a1160 | Thymeleaf | 2025-07-08 09:00:00 | Java基础 | Thymeleaf,模板引擎,SpringBoot |
| 01/springbootdatajdbc/datajdbc.md | 2025-07-08-SpringBoot默认操作数据库.md | 2543a353 | Spring Boot默认对数据库的操作 | 2025-07-08 09:25:00 | Java基础 | SpringBoot,JDBC,Druid |
| 01/springMybatis/mybatis.md | 2025-07-08-SpringBoot整合MyBatis.md | 21af3315 | Spring Boot整合MyBatis | 2025-07-08 09:20:00 | Java基础 | MyBatis,SpringBoot |
| 01/springMybatis/mp.md | 2025-07-08-SpringBoot整合MyBatis-Plus.md | fad2cc78 | Spring Boot整合MyBatis-Plus | 2025-07-08 09:15:00 | Java基础 | MyBatis-Plus,SpringBoot |
| java/designmode/foreword.md | 2025-07-08-设计模式前言.md | 5491ffa | 设计模式前言 | 2025-07-08 09:50:00 | Java基础 | 设计模式,Java,面向对象 |
| java/designmode/sign.md | 2025-07-08-单例模式.md | 3987ec23 | 什么是单例模式？ | 2025-07-08 09:55:00 | Java基础 | 设计模式,Java,单例 |
| java/designmode/duty.md | 2025-07-08-责任链模式.md | ab805bdd | 什么是责任链模式 | 2025-07-08 09:45:00 | Java基础 | 设计模式,Java,责任链 |
| java/designmode/factory.md | 2025-07-26-工厂模式.md | a24d988e | 工厂设计模式 | 2025-07-26 09:05:00 | Java基础 | 设计模式,Java,工厂 |
| java/designmode/abstract_factory.md | 2025-07-26-抽象工厂模式.md | 9b7d6e62 | 抽象工厂模式 | 2025-07-26 09:00:00 | Java基础 | 设计模式,Java,抽象工厂 |
| java/designmode/建造者模式.md | 2025-08-07-建造者模式.md | 3709559f | 什么是建造者模式 | 2025-08-07 09:10:00 | Java基础 | 设计模式,Java,建造者 |
| java/designmode/原型模式.md | 2025-08-07-原型模式.md | 62806c66 | 什么是原型模式？ | 2025-08-07 09:05:00 | Java基础 | 设计模式,Java,原型 |
| java/designmode/创建型设计模式.md | 2025-08-25-创建型设计模式.md | 9197097e | 创建型设计模式 | 2025-08-25 09:10:00 | Java基础 | 设计模式,Java,创建型 |
| java/designmode/代理模式.md | 2025-08-25-代理模式.md | 227ef7aa | 什么是代理模式？ | 2025-08-25 09:05:00 | Java基础 | 设计模式,Java,代理 |
| java/designmode/结构性设计模式.md | 2025-08-25-结构型设计模式.md | c870133e | 结构型设计模式 | 2025-08-25 09:15:00 | Java基础 | 设计模式,Java,结构型 |
| java/designmode/适配器模式.md | 2025-08-25-适配器模式.md | 6b587688 | 什么是适配器模式? | 2025-08-25 09:20:00 | Java基础 | 设计模式,Java,适配器 |
| java/designmode/装饰模式.md | 2026-01-20-装饰模式.md | e5fa718f | 什么是装饰模式 | 2026-01-20 09:00:00 | Java基础 | 设计模式,Java,装饰 |
| java/javaFundation/README.md | 2025-07-08-初识Java.md | 438635bd | 初识Java | 2025-07-08 10:00:00 | Java基础 | Java,JDK,JVM |
| java/javaFundation/neilian.md | 2025-07-26-什么是方法内联.md | e0b10f9c | 什么是方法内联 | 2025-07-26 09:10:00 | Java基础 | JVM,JIT,方法内联 |
| java/javaFundation/sidaima.md | 2025-07-26-什么是死代码消除.md | 867e770c | 什么是死代码消除 | 2025-07-26 09:15:00 | Java基础 | JVM,JIT,死代码消除 |
| java/javaFundation/for.md | 2025-07-27-什么是循环展开.md | 59bb1d7f | 什么是循环展开 | 2025-07-27 09:00:00 | Java基础 | JVM,JIT,循环展开 |
| java/javaFundation/kongjian.md | 2025-07-27-Java内存区域详解.md | 1ab83311 | Java内存区域详解（重点） | 2025-07-27 09:05:00 | Java基础 | JVM,内存区域,运行时数据 |
| java/javaFundation/range.md | 2025-07-27-什么是范围分析.md | 2df0d330 | 什么是范围分析 | 2025-07-27 09:10:00 | Java基础 | JVM,JIT,范围分析 |
| java/javaFundation/taoyi.md | 2025-07-27-什么是逃逸分析.md | bc0ab985 | 什么是逃逸分析 | 2025-07-27 09:15:00 | Java基础 | JVM,逃逸分析,栈上分配 |
| java/javaFundation/lock.md | 2025-08-07-什么是锁消除.md | 9a287086 | 什么是锁消除 | 2025-08-07 09:15:00 | Java基础 | JVM,锁,CAS |
| java/spring/mvc/Spring MVC中的拦截器是什么,如何定义.md | 2026-03-23-SpringMVC中的拦截器是什么-如何定义.md | 6e48da25 | Spring MVC中的拦截器是什么,如何定义 | 2026-03-23 09:00:00 | Java基础 | SpringMVC,拦截器,Spring |
| java/springboot/annotation/PostConstruct.md | 2025-10-26-PostConstruct注解.md | 652197ce | @PostConstruct | 2025-10-26 09:00:00 | Java基础 | SpringBoot,注解,生命周期 |
| java/springboot/annotation/PreDestroy.md | 2025-10-26-PreDestroy注解.md | 6c1e0b5e | @PreDestroy | 2025-10-26 09:05:00 | Java基础 | SpringBoot,注解,生命周期 |
| java/springboot/annotation/Qualifier.md | 2026-01-26-Qualifier注解.md | c5b6efd9 | @Qualifier | 2026-01-26 09:00:00 | Java基础 | SpringBoot,注解,依赖注入 |
| java/springboot/annotation/Primary.md | 2026-03-01-Primary注解.md | 92b11e0 | @Primary | 2026-03-01 09:00:00 | Java基础 | SpringBoot,注解,依赖注入 |
| java/springboot/skill/DynamicDataBase.md | 2026-01-26-SpringBoot多数据源切换.md | fc4683e3 | Spring Boot+Mybatis实现多数据源切换 | 2026-01-26 09:05:00 | Java基础 | SpringBoot,MyBatis,多数据源 |
| java/springboot/skill/SpringBoot3-MybatisPlus多数据源配置指南.md | 2026-09-02-SpringBoot3-MybatisPlus多数据源配置指南.md | 96781f04 | Spring Boot 3.x + MyBatis-Plus 多数据源配置完整指南 | 2026-09-02 09:00:00 | Java基础 | SpringBoot,MyBatis-Plus,多数据源 |
| java/Spring AI/README.md | 2026-08-18-SpringAI什么是大模型应用.md | 3dde4f1f | 什么是大模型应用 | 2026-08-18 09:00:00 | AI | SpringAI,AI,RAG |
| java/Spring AI/SpringAI-2.0-学习文档.md | 2026-08-17-SpringAI-2.0学习文档.md | fa80dacf | Spring AI 2.0 学习文档 | 2026-08-17 09:00:00 | AI | SpringAI,AI,LLM |
| ai/cursor/README.md | 2025-08-07-Cursor使用技巧.md | 53a97e60 | Cursor使用技巧 | 2025-08-07 09:00:00 | AI | Cursor,AI编程,MCP |
| ai/dashscope/readme.md | 2025-07-08-什么是DashScope.md | 883e026c | 什么是DashScope | 2025-07-08 09:30:00 | AI | DashScope,百炼,LLM |
| ai/langchain/studu_day1/README.md | 2026-08-16-LangChain概念介绍.md | e1e964b1 | LangChain概念介绍 | 2026-08-16 09:10:00 | AI | LangChain,Agent,LLM |
| ai/langGraph4j/LangGraph4j入门.md | 2025-12-11-LangGraph4j入门.md | 73a731d5 | LangGraph4j入门 | 2025-12-11 09:00:00 | AI | LangGraph4j,Agent,工作流 |
| ai/skill/ai使用小技巧.md | 2025-08-25-AI使用小技巧.md | d4bbe171 | AI使用小技巧 | 2025-08-25 09:00:00 | AI | AI,Prompt,效率 |
| ai/小项目/记账本/kimi/overview.md | 2026-08-12-打工人小账本交付说明.md | 65ebdf16 | 打工人小账本 · 交付说明 | 2026-08-12 09:00:00 | AI | AI,小项目,前端 |
| ai/笔记/Agent Skill.md | 2026-05-12-Agent-Skill笔记.md | d4cc8de5 | Agent Skill学习笔记 | 2026-05-12 09:10:00 | AI | Agent,Skill,AI |
| ai/笔记/MCPvsCLI.md | 2026-05-06-MCP与CLI的区别.md | d10c2a95 | MCP VS CLI | 2026-05-06 09:00:00 | AI | MCP,CLI,AI |
| ai/笔记/readme.md | 2025-09-01-AI学习笔记.md | db3c14f6 | AI学习过程中的笔记 | 2025-09-01 09:00:00 | AI | AI,LLM,缓存 |
| ai/笔记/名词解释.md | 2026-05-23-AI名词解释.md | 8edf4de0 | AI名词解释 | 2026-05-23 09:00:00 | AI | ReAct,Agent,术语 |
| ai/笔记/实战.md | 2026-05-12-AI实战提示词模板.md | 25e14bb3 | AI实战：复杂项目需求提示词模板 | 2026-05-12 09:15:00 | AI | Prompt,模板,AI |
| mianshi/场景题/App请求从北京到南京服务器经历了什么.md | 2026-11-17-App请求从北京到南京服务器经历了什么.md | b84a1327 | App请求从北京到南京服务器经历了什么 | 2026-11-17 09:05:00 | 面试 | 网络,DNS,场景题 |
| mianshi/场景题/Java-Stream-Sorted-详解与排序场景.md | 2026-08-03-JavaStreamSorted详解.md | e4a2777d | Java Stream.sorted() 详解与常见排序场景 | 2026-08-03 09:00:00 | 面试 | Java,Stream,排序 |
| mianshi/场景题/TCP连接相关.md | 2026-11-17-TCP为什么是三次握手.md | bc79bfb9 | TCP为什么是三次握手 | 2026-11-17 09:10:00 | 面试 | TCP,网络,面试 |
| mianshi/场景题/博客置顶和收藏功能如何实现.md | 2025-09-01-博客置顶和收藏功能如何实现.md | 1a578163 | 博客置顶和收藏功能如何实现 | 2025-09-01 09:05:00 | 面试 | 场景题,系统设计,Redis |
| mianshi/场景题/即时通讯项目中如何查找历史聊天消息.md | 2025-09-10-即时通讯历史消息查询.md | b381958c | 即时通讯项目中如何查找历史聊天消息 | 2025-09-10 09:00:00 | 面试 | 场景题,IM,分页 |
| mianshi/场景题/如果有1个G的Map触发扩容如何优化.md | 2026-05-12-超大Map扩容优化.md | fada2d0f | 超大Map扩容问题优化 | 2026-05-12 09:20:00 | 面试 | Java,HashMap,性能优化 |
| mianshi/场景题/手机的三种DNS缓存.md | 2026-11-17-手机的三种DNS缓存.md | 90e52fed | 手机的三种DNS缓存 | 2026-11-17 09:15:00 | 面试 | DNS,缓存,移动端 |
| mianshi/场景题/支付宝优惠券事故如何避免.md | 2025-08-25-支付宝优惠券事故如何避免.md | 2ce8ac87 | 支付宝优惠券事故如何避免 | 2025-08-25 09:25:00 | 面试 | 场景题,资损防控,并发 |
| mianshi/场景题/订单30分钟未支付自动释放.md | 2026-06-21-订单30分钟未支付自动释放.md | b7e89924 | 订单30分钟未支付自动释放 | 2026-06-21 09:05:00 | 面试 | 场景题,延迟消息,RocketMQ |
| mianshi/面试题/java基础常见面试题总结-上.md | 2025-08-25-Java基础面试题总结-上.md | 73bd2965 | java基础常见面试题总结(上) | 2025-08-25 09:30:00 | 面试 | Java,面试,Java基础 |
| mianshi/面试题/jdk14中的record关键字.md | 2026-07-30-JDK14record关键字.md | b11869ad | jdk14中的record关键字 | 2026-07-30 09:00:00 | 面试 | Java,record,不可变性 |
| mianshi/面试题/说说什么是java的不可变性.md | 2026-07-30-Java不可变性.md | 93690629 | 说说什么是java的不可变性 | 2026-07-30 09:05:00 | 面试 | Java,不可变性,线程安全 |
| maven/sikll/本地安装jar.md | 2026-03-20-Maven本地安装jar.md | cec807e8 | Maven本地安装jar | 2026-03-20 09:00:00 | Java基础 | Maven,本地仓库 |
| mysql/performance/数据库性能优化.md | 2025-07-08-MySQL数据库性能优化方法.md | 330c17f6 | MySQL数据库性能优化方法 | 2025-07-08 10:05:00 | 数据库 | MySQL,性能优化,索引 |
| netty/nio.md | 2025-07-08-NIO基础.md | e5d14cce | NIO基础 | 2025-07-08 10:10:00 | 计算机基础 | NIO,Netty,网络 |
| product/流程图.md | 2026-05-12-流程图学习.md | d839192c | 流程图学习 | 2026-05-12 09:25:00 | 行业知识 | 产品经理,流程图,业务建模 |
| python/学习文档/GLM 5-3/README.md | 2026-08-18-Python3.14教程GLM版.md | 9ae0e052 | Python 3.14 中文学习教程（GLM版） | 2026-08-18 09:05:00 | Python | Python,教程,目录 |
| python/学习文档/GLM 5-3/第01章-初识Python与环境搭建.md | 2026-08-18-第01章-初识Python与环境搭建.md | cec52723 | 第 01 章 初识 Python 与环境搭建 | 2026-08-18 09:10:00 | Python | Python,环境搭建 |
| python/学习文档/GLM 5-3/第02章-变量与基本数据类型.md | 2026-08-18-第02章-变量与基本数据类型.md | 91eb27ef | 第 02 章 变量与基本数据类型 | 2026-08-18 09:15:00 | Python | Python,数据类型 |
| python/学习文档/GLM 5-3/第03章-运算符与表达式.md | 2026-08-18-第03章-运算符与表达式.md | 202d971a | 第 03 章 运算符与表达式 | 2026-08-18 09:20:00 | Python | Python,运算符 |
| python/学习文档/GLM 5-3/第04章-控制流.md | 2026-08-18-第04章-控制流.md | f5b3284f | 第 04 章 控制流 | 2026-08-18 09:25:00 | Python | Python,控制流 |
| python/学习文档/GLM 5-3/第05章-核心数据结构.md | 2026-08-18-第05章-核心数据结构.md | 37a18ce9 | 第 05 章 核心数据结构 | 2026-08-18 09:30:00 | Python | Python,数据结构 |
| python/学习文档/GLM 5-3/第06章-函数.md | 2026-08-18-第06章-函数.md | ee867f48 | 第 06 章 函数 | 2026-08-18 09:35:00 | Python | Python,函数 |
| python/学习文档/GLM 5-3/第07章-模块与包.md | 2026-08-18-第07章-模块与包.md | 17647d1f | 第 07 章 模块与包 | 2026-08-18 09:40:00 | Python | Python,模块 |
| python/学习文档/GLM 5-3/第08章-面向对象编程.md | 2026-08-18-第08章-面向对象编程.md | bdba71c5 | 第 08 章 面向对象编程 | 2026-08-18 09:45:00 | Python | Python,OOP |
| python/学习文档/GLM 5-3/第09章-异常处理.md | 2026-08-18-第09章-异常处理.md | 36fa0670 | 第 09 章 异常处理 | 2026-08-18 09:50:00 | Python | Python,异常 |
| python/学习文档/GLM 5-3/第10章-文件与IO.md | 2026-08-18-第10章-文件与IO.md | 207f51a | 第 10 章 文件与 IO | 2026-08-18 09:55:00 | Python | Python,文件IO |
| python/学习文档/GLM 5-3/第11章-标准库概览.md | 2026-08-18-第11章-标准库概览.md | 1b263195 | 第 11 章 标准库概览 | 2026-08-18 10:00:00 | Python | Python,标准库 |
| python/学习文档/GLM 5-3/第12章-进阶特性.md | 2026-08-18-第12章-进阶特性.md | fef5d06e | 第 12 章 进阶特性 | 2026-08-18 10:05:00 | Python | Python,进阶 |
| python/学习文档/GLM 5-3/第13章-Python3.14新特性专题.md | 2026-08-18-第13章-Python3.14新特性专题.md | 992c3586 | 第 13 章 Python 3.14 新特性专题 | 2026-08-18 10:10:00 | Python | Python,新特性 |
| python/学习文档/GLM 5-3/附录A-常见错误速查与学习资源.md | 2026-08-18-附录A-常见错误速查与学习资源.md | ae0b7bda | 附录 A 常见错误速查与学习资源 | 2026-08-18 10:15:00 | Python | Python,速查 |
| python/学习文档/Kimi/python-3.14-tutorial.md | 2026-08-18-Python3.14教程Kimi版.md | 612cfd63 | Python 3.14 学习教程（Kimi版） | 2026-08-18 10:20:00 | Python | Python,教程,AI生成 |
| python/学习文档/chatgpt/Python-3.14-学习教程.md | 2026-08-18-Python3.14教程ChatGPT版.md | ede7413d | Python 3.14 学习教程（ChatGPT版） | 2026-08-18 10:25:00 | Python | Python,教程,AI生成 |
| python/ai生成的学习计划/chatgpt/Python基础学习计划_9周.md | 2026-08-17-Python基础学习计划9周ChatGPT版.md | 195e1a57 | Python基础学习计划（9周·ChatGPT版） | 2026-08-17 09:05:00 | Python | Python,学习计划,AI生成 |
| python/ai生成的学习计划/kimi/Python基础学习计划.md | 2026-08-17-Python基础学习计划Kimi版.md | bdcc0d0e | Python基础学习计划（9周·Kimi版） | 2026-08-17 09:10:00 | Python | Python,学习计划,AI生成 |
| python/study/day1/README.md | 2026-11-26-第一个Python程序.md | 86f2c2ef | 第一个Python程序 | 2026-11-26 09:00:00 | Python | Python,入门 |
| Redis/Redis常用命令与配置指南.md | 2026-08-06-Redis常用命令与配置指南.md | cf1d29b7 | Redis 常用命令、安装与配置指南 | 2026-08-06 09:00:00 | 数据库 | Redis,命令,配置 |
| Redis/SpringBoot整合Redis实战指南.md | 2026-08-06-SpringBoot整合Redis实战指南.md | 2950f043 | Spring Boot 整合 Redis 实战指南 | 2026-08-06 09:05:00 | 数据库 | Redis,SpringBoot,缓存 |
| RocketMQ/MQ简介.md | 2026-05-12-MQ简介.md | a8a70307 | MQ简介 | 2026-05-12 09:00:00 | Java基础 | 消息队列,RocketMQ,削峰 |
| RocketMQ/RocketMQ简介.md | 2026-05-12-RocketMQ简介.md | 4560579b | RocketMQ简介 | 2026-05-12 09:05:00 | Java基础 | RocketMQ,消息队列,NameServer |
| RocketMQ/RocketMQ实战.md | 2026-06-21-RocketMQ实战.md | cb3f26bc | RocketMQ实战 | 2026-06-21 09:00:00 | Java基础 | RocketMQ,SpringBoot,消息队列 |
| RocketMQ/消息消费的一些常见问题.md | 2026-08-16-RocketMQ消息消费常见问题.md | d863c88 | RocketMQ消息消费常见问题 | 2026-08-16 09:00:00 | Java基础 | RocketMQ,消息丢失,可靠性 |
| WebSocket/day1/问题引入.md | 2026-08-16-WebSocket问题引入.md | e65b0564 | WebSocket消息推送问题引入 | 2026-08-16 09:05:00 | 计算机基础 | WebSocket,网络,消息推送 |
| windows/windows的使用技巧/windows的命令启动.md | 2025-09-06-Windows的命令启动.md | 783b57d2 | Windows的命令启动 | 2025-09-06 09:00:00 | 计算机基础 | Windows,运行命令 |
| 操作系统/用户态和内核态之间的切换/用户态与内核态切换详解.md | 2026-08-14-用户态与内核态切换详解.md | 70e9927a | 用户态与内核态：切换机制、开销与Java程序全生命周期分析 | 2026-08-14 09:00:00 | 计算机基础 | 操作系统,内核,JVM |
| work/README.md | 2025-07-08-MyBatis-Plus链式查询.md | ceeb9118 | Mybatis-Plus中链式查询and()、or()、like()同时使用 | 2025-07-08 10:20:00 | Java基础 | MyBatis-Plus,条件构造器,Java |
| work/enjoy/README.md | 2025-07-08-Enjoy模板引擎语法案例.md | d6e77b8b | enjoy模版引擎相关语法及使用案例 | 2025-07-08 10:25:00 | Java基础 | Enjoy,JFinal,模板引擎 |
| work/enjoy/enjoy常见场景手册.md | 2026-07-09-Enjoy模板引擎场景手册.md | 27827654 | Enjoy 模板引擎常见场景语法速查 | 2026-07-09 09:00:00 | Java基础 | Enjoy,模板引擎,语法速查 |
| work/idea使用过程中的问题.md | 2026-05-12-IDEA使用技巧.md | 419d96b2 | IDEA使用技巧 | 2026-05-12 09:30:00 | Java基础 | IDEA,快捷键,效率 |
| work/IVD和LDT的区别.md | 2026-07-29-IVD和LDT的区别.md | 11d6e9c0 | IVD和LDT的区别 | 2026-07-29 09:00:00 | 行业知识 | 医学,IVD,LDT |
| work/question/JWT + Redis黑名单 实现分布式session存储.md | 2025-12-11-JWT-Redis黑名单分布式Session.md | f4674d05 | JWT + Redis黑名单 实现分布式session存储 | 2025-12-11 09:05:00 | Java基础 | JWT,Redis,Session |
| work/question/README.md | 2025-07-08-事务与锁的实际应用.md | 2e6ff353 | 事务+锁 的实际应用 | 2025-07-08 10:30:00 | Java基础 | 事务,锁,并发 |
| work/question/场景问题.md | 2025-07-26-场景问题-接口调用重试.md | 5bb7fa9b | 场景问题：接口调用重试 | 2025-07-26 09:20:00 | Java基础 | 重试,指数退避,guava-retrying |
| work/solid/实体瘤报告逻辑记录.md | 2026-07-07-实体瘤报告逻辑记录.md | f17e786b | 实体瘤报告逻辑记录 | 2026-07-07 09:00:00 | 行业知识 | 实体瘤,基因检测,变异分级 |
| work/solid/肿瘤领域的一些名词.md | 2026-07-07-肿瘤领域名词解释.md | f856cb4f | 肿瘤领域的一些名词 | 2026-07-07 09:05:00 | 行业知识 | 肿瘤,医学,术语 |
| work/医学知识.md | 2026-01-24-医学知识.md | 6d8bc04b | 医学知识 | 2026-01-24 09:00:00 | 行业知识 | 医学,TNM分期,肺癌 |
| work/基因检测行业相关内容学习.md | 2026-07-29-基因检测行业相关内容学习.md | b98e0645 | 基因检测行业相关内容学习 | 2026-07-29 09:05:00 | 行业知识 | 基因检测,CNV,医学 |
| work/实体瘤报告检测中的一些概念.md | 2026-01-27-实体瘤报告检测概念.md | 16b2af63 | 实体瘤报告检测中的一些概念 | 2026-01-27 09:00:00 | 行业知识 | 实体瘤,基因检测,医学 |
| work/工作心得.md | 2025-10-26-工作心得.md | 7b88da15 | 工作心得体会 | 2025-10-26 09:10:00 | 随笔 | 工作心得,职场,效率 |
| work/管理团队.md | 2026-01-26-管理团队.md | 67be9ecd | 团队管理 | 2026-01-26 09:10:00 | 随笔 | 团队管理,职场 |
| work/系统数据迁移.md | 2026-03-06-Windows系统数据迁移方案.md | 4f111ed | windows系统数据迁移可行方案 | 2026-03-06 09:00:00 | 计算机基础 | Windows,数据迁移 |
| work/记录新报告品系统遇到的问题.md | 2025-08-25-新报告品系统问题记录.md | 619e522f | 记录新报告品系统遇到的问题 | 2025-08-25 09:35:00 | 行业知识 | 报告系统,问题记录,工作 |
| 个人日记/20260714.md | 2026-07-14-日记.md | cb6fa2fd | 2026-07-14 日记 | 2026-07-14 09:00:00 | 随笔 | 日记,工作心得 |
| 个人日记/2026年10月11日：.md | 2026-10-11-日记.md | 809ed4e7 | 2026年10月11日 | 2026-10-11 09:00:00 | 随笔 | 日记,生活 |
| 个人日记/随心记.md | 2026-11-17-随心记.md | c764beee | 随心记 | 2026-11-17 09:20:00 | 随笔 | 随笔,编程语言,思考 |

## 三、跳过清单（11 项 .md + 非文章文件）

| 源路径 | 原因 |
|---|---|
| `_coverpage.md` | docsify 封面配置 |
| `_navbar.md` | docsify 导航栏 |
| `_sidebar.md` | docsify 侧边栏（仅作 title 参考） |
| `README.md`（根） | docsify 首页自我介绍，与本站关于页重叠；可选转关于页素材（待确认） |
| `01/Java/README.md` | 8 行纯导航存根 |
| `ai/gongju/readme.md` | 1 行纯外链 |
| `ai/小项目/记账本/kimi/.workbuddy/memory/2026-08-12.md` | AI 工具记忆日志 |
| `git/git.md` | 与本站 `2026-12-06-git.md`（git引言，9850e89e）确认重复，未覆盖 |
| `git/git使用过程中遇到的一些场景.md` | 3 行存根仅 2 链接（目标文章均已独立迁移） |
| `mysql/performance/mysql数据库中一些语句的高级用法.md` | 6 行纯链接书签无正文（待确认：可改迁为链接笔记） |
| `数据结构/图.md` | 空文件 |

非 .md 不迁移项：根 `index.html`、`.nojekyll`、`ai/小项目/记账本/提示词.txt`、`ai/小项目/记账本/chatgpt/index.html`、`ai/小项目/记账本/kimi/打工人小账本.html`（HTML 交付物，可选后续作静态页）、`RocketMQ/drawio/*`。

## 四、内容转换与清理记录

1. **标题**：删除文件头垃圾空标题（`#`/`###`/`# ###`/`# ##`，8 篇）；首个真实 H1 与 title 归一化一致时上移入 front-matter；其余标题统一平移使正文最低级为 ##（含 `####` 开头升 2 级、`###` 开头升 1 级、多 H1 降 1 级）。与 title 不一致的 H1（如「简介」「场景：」「SQL优化」）一律保留并降级，零丢失。
2. **代码块**：全部围栏（含 blockquote 内 `> ``` ` 围栏）内容逐字保留，完整性校验 0 不一致；围栏内 `## id` 等 SQL 注释、`#(RESOURCE_HOST)` enjoy 示例、Thymeleaf HTML 示例中的 `<img>` 均未触碰。
3. **mermaid**：40 处 ```` ```mermaid ```` 围栏 → `{% mermaid %}…{% endmermaid %}`，内容逐字保留，front-matter 加 `mermaid: true`；Kimi 教程 11 处渲染验证通过。
4. **Nunjucks**：`说说什么是java的不可变性` L386 双括号初始化代码块 `{% raw %}` 包裹，渲染为 `&#123;&#123;` 原样输出。
5. **水印清理**（源库完好可随时恢复，逐处记录见 apply-report.json）：
   - 零宽字符 722 个（U+200B-200F/2060-2064/FEFF/061C），集中于 designmode 系列（装饰模式 219、代理 76、建造者 73 等）；
   - 水印空格串 18 处（U+2000-200A/205F 连续串，仅围栏外）；
   - base64 垃圾串 2 处：`创建型设计模式.md` L3（`+dPm2h3kcVY…`）、`原型模式.md` L263（`aO8KsSmiaW5…`）。
6. **图片**：引用驱动复制 384 张；反斜杠 `.\img\idea2.png` 归一化；`nio.md` L1630 截断引用 `./img/duo.` → `duo.png` 修复（唯一引用修正）；Typora 本机绝对路径 3 图（`image-20260706193026063/210221201/210242795.png`）验证存在后救回 `work-solid/`；外链 URL 一律未动。
7. **缺失资源**：无（Thymeleaf 的 4 处 `<img src="images/1.GIF/logo.png">` 经核实位于代码围栏内，是 HTML 教学示例而非真实引用，原样保留，不构成缺图）。
8. **front-matter**：title/date/updated/description（60~120 字）/keywords/categories/tags/comments:true；含公式检测 0 命中故未加 mathjax；未加 cover（走主题默认随机封面）；特殊字符（@/：/，/+/（））由 js-yaml 统一序列化，逐文件预 lint 通过。

## 五、互链改写结果（links-report.json）

- **精确解析 25 条**：GLM README→14 章、guide→初识RPC、rpc README→责任链、mp/mybatis→datajdbc、初识Java→5 篇 JIT（省略扩展名）、App请求→手机DNS、RocketMQ实战→订单30分钟（源相对路径错误，根相对解析成功）等。
- **basename 兜底 4 条（模糊修复，请核对）**：PostConstruct↔PreDestroy 互链、DynamicDataBase→Primary/Qualifier（源路径重组后过期）。
- **手动映射 1 条**：gitAdvanced「git入门」→ 现有 `/posts/9850e89e.html`。
- **未解析 1 条（保留原样）**：guide.md L31「返回首页」→ 根 README（被跳过）；可选改 `/`，待确认。
- 文内锚点（如 Git使用指南 16 条目录锚点）保留原样；docsify 与 Hexo 的锚点 slug 规则不同，可能失效，列入待人工确认。

## 六、建议新增 magnet.display 片段（⚠️ 待确认，未写入 _config.yml）

```yaml
    - name: Git
      display_name: Git笔记
      icon: 🍙
    - name: Python
      display_name: Python学习笔记
      icon: 🍜
    - name: AI
      display_name: AI学习笔记
      icon: 🍔
    - name: 面试
      display_name: 面试与场景题
      icon: 🍿
    - name: 行业知识
      display_name: 行业知识笔记
      icon: 🍱
    - name: 随笔
      display_name: 随笔与日记
      icon: 🍵
```

现有 6 条不动，追加后 12 磁贴 = 4 行 × `devide: 3` 整齐。确认前新分类文章正常生成（分类页可用，首页暂无磁贴）。

## 七、待人工处理清单

1. `git/git.md` 重复跳过（已 diff 确认，未覆盖现有 git引言）。
2. `mysql高级用法.md` 纯链接书签跳过（可选改迁为链接笔记）。
3. 根 README 去向（默认跳过；可选转「关于」页素材）。
4. guide「返回首页」链接：保留原样 or 改 `/`。
5. 水印清理复核（2 处 base64 串 + 722 零宽字符，源库可恢复）。
6. **磁贴新增 6 条——等你确认后才改 `_config.yml`**。
7. 分类判断可否决：mianshi 12 篇整体归「面试」；工作心得/管理团队归「随笔」；RocketMQ 归「Java基础」、Redis 归「数据库」。
8. 记账本 HTML 交付物未迁移（可选后续作静态页）。
9. 待定日期：python study/day1（mtime 兜底 2026-11-26）；3 处与方案差异日期见第一节。
10. 文内锚点链接（Git使用指南目录等）在 Hexo 下可能失效，保留原样待核对。
11. 4 条 basename 兜底互链请核对指向。

## 八、验证结果

- `npm run clean` → `npm run build`：976 文件生成，零报错；qoder-static-links 正常执行。
- `tools/migrate-check.js`：118/118 通过（YAML 可解析、字段齐全、abbrlink 写回且全站唯一、HTML 产物存在、图片产物存在）；代码块完整性 0 不一致。
- 渲染抽查：不可变性 `{{ }}` 原样输出、Kimi mermaid 11 处渲染、gitAdvanced 图片与互链可达、Typora 3 图产物存在。
- 本地预览：http://localhost:4000（server 运行中）。建议检查：首页卡片摘要/封面、分类页与标签页、归档页同日文章排序、设计模式系列图片、Python 教程 mermaid 图、Git使用指南目录锚点、实体瘤报告逻辑记录 3 张救回图。

## 九、新增文件清单与回滚

**新增（本次迁移全部改动均为新增，既有文件零改动）**：
- `source/_posts/` 118 个 .md（见第二节映射表）
- `source/img/posts/` 30 个目录 384 张图片
- `tools/migrate-docsify-scan.js`、`tools/migrate-docsify-apply.js`、`tools/migrate-docsify-links.js`、`tools/migrate-check.js`、`tools/migrate-legacy-img.js`
- `tools/migrate-data/`：manifest.json、frontmatter.json、apply-report.json、links-report.json、final-table.txt
- `docs/docsify迁移报告.md`（本文件）

**遗留整改追加改动（见第十节）**：`source/_posts/img`、`img2` 两目录移动并去重到 `source/img/posts/git`（91 张）、`git2`（42 张）；`source/_posts/2026-12-06-git.md` 的 36 处图片引用改写为站内绝对路径。

**回滚**：删除上述新增文件即可完全恢复（既有 3 篇文章与配置未动）；建议按第二节清单核对后由你执行删除/或 git 清理 untracked。未替你执行任何 git commit。

## 十、遗留问题（已整改 ✅）

- 原问题：`source/_posts/img/`(91) + `img2/`(42) 共 133 张图为上次 git 文章迁移遗留，误放 `_posts/` 下（`post_asset_folder: false`）；`2026-12-06-git.md` 用 `./img/` 相对引用，线上会 404。
- 整改（`node tools/migrate-legacy-img.js`）：
  - `_posts/img/` → `source/img/posts/git/`：38 张独有纯移动 + 53 张与迁移副本字节一致覆盖去重；`_posts/img2/` → `source/img/posts/git2/`：42 张全部字节一致去重。**0 内容冲突**，仅用 rename 移动、未删除任何文件内容，移动后移除两个空目录。
  - 合并后 `git/` 91 张、`git2/` 42 张；`2026-12-06-git.md` 的 36 处 `./img/` 引用全部改写为 `/img/posts/git/`（该文不引用 img2）。
  - 验证：源侧 36 引用 0 缺失、无 `./img` 残留；`hexo generate` 零报错；git引言 产物 `public/posts/9850e89e.html` 36 张图片引用 0 缺失，`public/img/posts/git` 91 张，无 `public/posts/img` 残留。