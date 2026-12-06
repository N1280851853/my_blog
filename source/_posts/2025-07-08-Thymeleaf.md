---
title: Thymeleaf
date: '2025-07-08 09:00:00'
updated: '2025-07-08 09:00:00'
description: >-
  Thymeleaf 模板引擎入门：介绍其自然模板机制与 Spring Boot
  集成方式，梳理变量表达式、选择表达式、消息表达式、链接表达式与片段表达式等核心语法，并通过登录页面小案例演示 th:text、th:action
  等属性在前后端数据交互中的实际用法。
keywords: 'Thymeleaf,模板引擎,SpringBoot,表达式'
categories:
  - Java基础
tags:
  - Thymeleaf
  - 模板引擎
  - SpringBoot
comments: true
abbrlink: b12a1160
---


`官方文档:`**https://www.thymeleaf.org/doc/tutorials/3.0/usingthymeleaf.html**

## 基本介绍：

* **Thymeleaf** **是什么**

1. Thymeleaf 是一个跟 Velocity、FreeMarker类似的模板引擎，可完全替代 JSP

2. Thymeleaf 是一个 java 类库，他是一个 xml/xhtml/html5 的模板引擎，可以作为 mvc 的web 应用的 view 层

<br/>

* **Thymeleaf的优点**

1. 实现 JSTL、OGNL 表达式效果， 语法相似, java 程序员上手快
2. Thymeleaf 模版页面无需服务器渲染，也可以被浏览器运行，页面简洁。
    ![](/img/posts/thymeleaf/lizi1.png)
3. SpringBoot 支持 FreeMarker、Thymeleaf、veocity。

<br/>

* **Thymeleaf的缺点**

1. Thymeleaf: Thymeleaf is a modern server-side Java template engine for both web and

   standalone environments

2. 缺点：并不是一个高性能的引擎，适用于单体应用

3. 如果要做一个高并发的应用,选择前后端分离更好

## 机制介绍

1. Thymeleaf 是服务器渲染技术,页面数据是在服务端进行渲染的

2. 比如: manage.html 中一段 thymeleaf 代码, 是在用户请求该页面时，有 thymeleaf 模板引擎完成处理的(在服务端完成), 并将结果页面返回

   ![](/img/posts/thymeleaf/liucheng.png)

3. 因此使用了hymeleaf , 并不是前后端分离



## Thymeleaf 语法

**表达式**

1. **表达式一览**

   | 表达式名字 | 语法   | 用途                              |
   | ---------- | ------ | --------------------------------- |
   | 变量取值   | ${...} | 获取请求域、session域、对象等值   |
   | 选择变量   | ${...} | 获取上下文对象值                  |
   | 消息       | #{...} | 获取国际化等值                    |
   | 链接       | @{...} | 生成链接                          |
   | 片段表达式 | ~{...} | jsp:include作用，引入公共页面片段 |

2. **字面量**

   `文本值:`'hsp edu'，'hello'，...，`数字：`10，7，36，8，...，`布尔值：`true，false

   `空值:`null

   `变量:`name，age，... （变量不能有空格）

3. **文本操作**

   `字符串的拼接:`+

   `变量替换:`|age=${age}|

   <br/>

**运算符**

1. **数学运算**

   `运算符:`+，-，*，/，%

2. **布尔运算**

   `运算符:`and，or

   `一元运算符:`!，not

3. **比较运算**

   `比较:`>，<，>=，<=(gt，lt，ge，le)

   `等式:`==，!=(eq，ne)

4. **条件运算**

   if-then:(if)?(then)

   if-then-else:(if)?(then):(else)

   Default:(value)?:(defaultvalue)

   <br/>

**th属性**

html 有的属性，Thymeleaf 基本都有，而常用的属性大概有七八个。其中 th 属性执行的优
先级从 1~8，数字越低优先级越高

* th:insert：代码块引入，类似的还有 th:replace，th:include，三者的区别较大，若使
  用不恰当会破坏 html 结构，常用于公共代码块提取的场景。优先级最高：order=1
* th:each：遍历循环元素，和 th:text 或 th:value 一起使用。注意该属性修饰的标签位
  置，详细往后看。优先级很高：order=2
* th:if：条件判断，类似的还有 th:unless，th:switch，th:case。优先级较高：order=3
* th:object：声明变量，一般和*{}一起配合使用，达到偷懒的效果。优先级一般：order=4
* th:attr：修改任意属性，实际开发中用的较少，因为有丰富的其他 th 属性帮忙，类
  似的还有 th:attrappend，th:attrprepend。优先级一般：order=5
* th:value：设置当前元素的 value 值，类似修改指定属性的还有 th:src，th:href。优先
  级不高：order=6
* th:text ：设置当前元素的文本内容，相同功能的还有 th:utext，两者的区别在于前
  者不会转义 html 标签，后者会。优先级不高：order=7
* th:fragment：定义代码块，方便被 th:insert 引用。优先级最低：order=8

> **使用 Thymeleaf -th 属性需要注意的细节**：
>
> 1、若要使用 Thymeleaf 语法，首先要声明名称空间：xmlns:th="http://www.thymeleaf.org"
>
> ```html
> <html lang="en" xmlns:th="http://www.thymeleaf.org">
> ```
>
> 2、设置文本内容 th:text，设置 input 的值 th:value，循环输出 th:each，条件判断 th:if，
> 插入代码块 th:insert，定义代码块 th:fragment，声明变量 th:object
>
> 3、th:each 的用法需要格外注意，打个比方：如果你要循环一个 div 中的 p 标签，则 th:each
> 属性必须放在 p 标签上。若你将 th:each 属性放在 div 上，则循环的将是整个 div。
>
> 4、变量表达式中提供了很多的内置方法，该内置方法是用#开头，注意请不要与#{}消息表达式
> 弄混。



## 写一个简单的案例

图解需求说明：

![](/img/posts/thymeleaf/denglu.png)

<br/>

1. 首先在pom.xml文件中引入SpringBoot的父工程及需要使用的.jar文件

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
           <!--引入lombok-->
           <dependency>
               <groupId>org.projectlombok</groupId>
               <artifactId>lombok</artifactId>
           </dependency>
   
           <dependency>
               <groupId>org.springframework.boot</groupId>
               <artifactId>spring-boot-configuration-processor</artifactId>
           </dependency>
   
           <!--引入thymeleaf-start 会进行默认配置(ThymeleafProperties)-->
           <dependency>
               <groupId>org.springframework.boot</groupId>
               <artifactId>spring-boot-starter-thymeleaf</artifactId>
           </dependency>
       </dependencies>
   ```

   

<br/>

2. 然后在类路径下创建一个目录:templates为什么要创建这个名字的目录呐！我们看其对应的配置类就可以发现

![](/img/posts/thymeleaf/thymeleafProper.png)

在这个配置类中规定了我们Thymeleaf文件存放的默认路径，以及文件类型(.html)

<br/>

3. 在类路径下创建静态资源访问路径static，并放入相应的静态资源，为什么取名叫static呐！

![](/img/posts/thymeleaf/jiegou.png)

同样我们找Spring Boot中相应的配置类：WebProperties可以发现这样一行代码

```java
private static final String[] CLASSPATH_RESOURCE_LOCATIONS = new String[]{"classpath:/META-INF/resources/", "classpath:/resources/", "classpath:/static/", "classpath:/public/"};
```

当我们静态资源在这几个目录下的时候，是可以直接请求到的，那有人会问了，如果我不想这几个目录下，我想用我自定义的目录可以吗？

答案是当然可以，你只需要在application.yml(需要自己在classpath下创建)文件中做如下配置即可(体现了我们Spring Boot的COC思想)

```yaml
spring:
  web:
    resources:
      #修改/指定 静态资源的访问路径/位置
      #如果这样配置了，原来的默认访问路径也就失效了，如果想要保留，再指定一下即可
      static-locations: 
      	- classpath:/img/

```

<br/>

4. 在templates下创建一个adminLogin.html页面，这个页面不能也不应该被直接访问到，因为该模板页面通常需要一些数据的渲染，所以我们通常使用后端(Controller)接收请求->保存数据到域(request/response/session/ServletContext)中并转发到对应的静态页->在静态页中取出数据，因此我们不去直接访问templates下的静态页。

   ```html
   <!DOCTYPE html>
   <html lang="en" xmlns:th="http://www.thymeleaf.org">
   <head>
       <meta charset="UTF-8">
       <title>login</title>
   </head>
   <body bgcolor="#CED3FE">
   <img src="images/1.GIF"/>
   <hr/>
   <div style="text-align: center">
       <h1>用户登陆</h1>
       <form action="#" th:action="@{/login}" method="post">
           <label style="color: red" th:text="${msg}"></label><br/>
           用户名:<input type="text" style="width:150px" name="name"/><br/><br/>
           密 码 :<input type="password" style="width:150px" name="password"/><br/><br/>
           <input type="submit" value="登录"/>
           <input type="reset" value="重新填写"/>
       </form>
   </div>
   <hr/>
   <img src="images/logo.png"/>
   </body>
   </html>
   ```

<br/>

5. 定义一个IndexController接收用户的请求，然后转发到adminLogin.html页面

   ```java
   package com.whc.springboot.controller;
   
   import org.springframework.stereotype.Controller;
   import org.springframework.web.bind.annotation.GetMapping;
   
   @Controller
   public class IndexController {
   
       //编写方法，转发到登录页
       @GetMapping(value = {"/", "login"})
       public String login() {
           /**
            * 1. 因为引入了spring-boot-starter-thymeleaf
            * 2. 这里就会直接使用视图解析到 Thymeleaf 下的模板文件 adminLogin.html
            */
           return "adminLogin";
       }
   }
   ```

6. 请求一下对应的路径，测试前面的代码
    ![](/img/posts/thymeleaf/ceshi1.png)

  ![](/img/posts/thymeleaf/ceshi2.png)

  可以看到请求没有问题

  <br/>

7.  定义两个Java Bean用来保存用户数据(这里只是模拟一下，并不走数据库)

   ```java
   package com.whc.springboot.bean;
   
   import lombok.Data;
   
   @Data
   public class Admin {
       private String name;
       private String password;
   }
   ```

   ```java
   package com.whc.springboot.bean;
   
   import lombok.AllArgsConstructor;
   import lombok.Data;
   import lombok.NoArgsConstructor;
   
   @Data
   @AllArgsConstructor
   @NoArgsConstructor
   public class User {
       private Integer id;
       private String name;
       private String password;
       private Integer age;
       private String email;
   }
   ```

   <br/>

8.  定义一个AdminController

   ```java
   package com.whc.springboot.controller;
   
   import com.whc.springboot.bean.Admin;
   import com.whc.springboot.bean.User;
   import org.springframework.stereotype.Controller;
   import org.springframework.ui.Model;
   import org.springframework.util.StringUtils;
   import org.springframework.web.bind.annotation.GetMapping;
   import org.springframework.web.bind.annotation.PostMapping;
   
   import javax.servlet.http.HttpSession;
   import java.util.ArrayList;
   
   @Controller
   public class AdminController {
   
       /**
        *
        * @param admin  会自动封装
        * @param session 为了在不同页面共享数据
        * @param model 如果需要在request域中放入一些数据，可以直接将数据放入到model中
        *              (会自动将model中的数据放入到request域中)
        * @return
        */
       //响应用户的登录请求
       @PostMapping("/login")
       public String login(Admin admin, HttpSession session, Model model) {
   
           //验证用户是否合法
           if(StringUtils.hasText(admin.getName()) && "666".equals(admin.getPassword())) {
               //将登陆用户保存到session
               session.setAttribute("loginAdmin", admin);
   
               //合法，就重定向到manage.html
               //不使用请求转发是为了放在表单刷新页面重复提交的问题
               //manage.html 表示要求找 方法的映射路径为 manage.html
               //因为是重定向，所以浏览器发出第二次请求时，是 http://ip:port/.../manage.html
               return "redirect:/manage.html";
   
           } else {
               //不合法，就重新登陆
               model.addAttribute("msg", "账户/密码错误");
               return "adminLogin";
           }
       }
   
       //处理用户请求 manage.html
       //如果是重定向，浏览器的请求方式默认是get请求
       @GetMapping("/manage.html")
       public String mainPage(Model model, HttpSession session) {
           //这里暂时使用在方法验证，没有加入拦截器
           Object loginAdmin = session.getAttribute("loginAdmin");
           if (null != loginAdmin) { //说明成功登录过
   
               //模拟用户数据，放入到request域中，并显示
               ArrayList<User> users = new ArrayList<>();
               users.add(new User(1, "关羽~", "666666", 20, "gy@sohu.com"));
               users.add(new User(2, "张飞", "666666", 30, "zf@sohu.com"));
               users.add(new User(3, "赵云", "666666", 22, "zy@sohu.com"));
               users.add(new User(4, "马超", "666666", 28, "mc@sohu.com"));
               users.add(new User(5, "黄忠", "666666", 50, "hz@sohu.com"));
   
               //将数据放入到request域中
               model.addAttribute("users", users);
   
               return "manage"; //这里才是通过视图解析到 /templates/manage.html
           } else {
               //返回登录页，并给出提示
               model.addAttribute("msg", "你还没有登录，请重新登录");
               return "adminLogin";  //请求转发到 adminLogin.html
           }
       }
   
       //注销方法
       @GetMapping("/loginOut")
       public String loginOut(HttpSession session) {
           //将用户数据从session中清除掉
           session.removeAttribute("loginAdmin");
           return "adminLogin";
       }
   }
   ```

   <br/>

9.  在templates目录下定义manage.html页面，演示用Thymeleaf的相关标签将request域中数据渲染到该页面中去

   ```html
   <!DOCTYPE html>
   <html lang="en" xmlns:th="http://www.thymeleaf.org">
   <head>
       <meta charset="UTF-8">
       <title>管理后台</title>
   </head>
   <body bgcolor="#CED3FE">
   <img src="images/1.GIF"/>
   <a href='#'>返回管理界面</a>   <a href='/loginOut'>安全退出</a>   欢迎您:[[${session.loginAdmin.name}]]
   <hr/>
   <div style="text-align: center">
       <h1>管理雇员~</h1>
       <table border="1px" cellspacing="0" bordercolor="green" style="width:800px;margin:
   auto">
           <tr bgcolor="pink">
               <td>id</td>
               <td>name</td>
               <td>pwd</td>
               <td>email</td>
               <td>age</td>
           </tr>
           <tr bgcolor="#ffc0cb" th:each="user:${users}">
               <td th:text="${user.id}">a</td>
               <td th:text="${user.name}">b</td>
               <td th:text="${user.password}">c</td>
               <td th:text="${user.email}">d</td>
               <td th:text="${user.age}">e</td>
           </tr>
       </table>
       <br/>
   </div>
   <hr/>
   <img src="images/logo.png"/>
   </body>
   </html>
   ```

10.  写一个Spring Boot的启动类

     ```java
     package com.whc.springboot;   
     //这里会默认扫描该类所在的包及其子包下的Bean
     
     import org.springframework.boot.SpringApplication;
     import org.springframework.boot.autoconfigure.SpringBootApplication;
     
     @SpringBootApplication
     public class Application {
         public static void main(String[] args) {
             SpringApplication.run(Application.class, args);
         }
     }
     ```
![](/img/posts/thymeleaf/saomiao.png)
