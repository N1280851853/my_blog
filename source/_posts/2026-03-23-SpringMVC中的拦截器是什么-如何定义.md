---
title: 'Spring MVC中的拦截器是什么,如何定义'
date: '2026-03-23 09:00:00'
updated: '2026-08-17 09:00:00'
description: >-
  Spring MVC 拦截器详解：在请求到达 Controller 前、执行后、视图渲染后三个时机插入自定义逻辑的 AOP
  机制，常用于登录校验、耗时统计与请求日志；两步定义——实现 HandlerInterceptor 三个方法并在 WebMvcConfigurer
  注册路径，附扩展知识与面试追问。
keywords: 'SpringMVC,拦截器,HandlerInterceptor,登录校验'
categories:
  - Java基础
tags:
  - SpringMVC
  - 拦截器
  - Spring
comments: true
abbrlink: 6e48da25
---

**拦截器**是 Spring MVC 提供的一种 AOP 机制，能在请求到达 Controller 之前、Controller 执行之后、视图渲染完成之后这三个时机插入自定义逻辑。

常用来做登录校验、接口耗时统计、请求日志这些横切关注点，不用把这些代码散落在每个 Controller 里。

定义拦截器就两步：

1）实现 HandlerInterceptor 接口，重写三个方法：

- preHandle：Controller 执行前调用，返回 false 直接打断请求
- postHandle：Controller 执行后、视图渲染前调用，能修改 ModelAndView
- afterCompletion：整个请求结束后调用，不管有没有异常都会执行，适合做资源清理

2）在 WebMvcConfigurer 里注册拦截器，配置要拦截哪些路径、排除哪些路径

```java
public class LoginInterceptor implements HandlerInterceptor {
    
    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, 
                            Object handler) throws Exception {
        String token = request.getHeader("Authorization");
        if (token == null || !tokenService.verify(token)) {
            response.setStatus(401);
            response.getWriter().write("{\"code\":401,\"msg\":\"未登录\"}");
            return false;  // 打断请求，不再往下走
        }
        return true;
    }
}

@Configuration
public class WebConfig implements WebMvcConfigurer {
    
    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new LoginInterceptor())
                .addPathPatterns("/api/**")
                .excludePathPatterns("/api/login", "/api/register", "/api/public/**");
    }
}
```

![](/img/posts/springmvc/1.png)

## 扩展知识

### 拦截器链的执行顺序

配置多个拦截器时，执行顺序跟注册顺序有关。preHandle 按注册顺序正着执行，postHandle 和afterCompletion 倒着执行（即先注册的后执行对吗），跟栈的先进后出一个道理。

> 一、多个拦截器的整体执行顺序
>
> 在 **Spring MVC** 中，多个 `HandlerInterceptor` 的执行顺序 **确实与注册顺序有关**。
>
> 假设你注册顺序如下：
>
> ```
> registry.addInterceptor(interceptorA);
> registry.addInterceptor(interceptorB);
> registry.addInterceptor(interceptorC);
> ```
>
> 那么拦截器链为：
>
> ```
> A → B → C → Controller
> ```
>
> ------
>
> 二、三个方法的执行顺序
>
> 1️⃣ preHandle —— 正序执行（Forward Order）
>
> 执行方向：
>
> ```
> A.preHandle()
>    ↓
> B.preHandle()
>    ↓
> C.preHandle()
>    ↓
> Controller
> ```
>
> ✔ **先注册的先执行**
>
> 原因：
>
> Spring 在进入 Handler 前，按数组顺序遍历 interceptor。
>
> 源码逻辑（简化）：
>
> ```
> for (HandlerInterceptor interceptor : interceptors) {
>     interceptor.preHandle(...);
> }
> ```
>
> ------
>
> 2️⃣ postHandle —— 逆序执行（Reverse Order）
>
> Controller 执行完成后：
>
> ```
> C.postHandle()
>    ↑
> B.postHandle()
>    ↑
> A.postHandle()
> ```
>
> ✔ **先注册的后执行**
>
> ------
>
> 3️⃣ afterCompletion —— 逆序执行（Reverse Order）
>
> 请求完全结束（视图渲染完 / 异常结束）：
>
> ```
> C.afterCompletion()
>    ↑
> B.afterCompletion()
>    ↑
> A.afterCompletion()
> ```
>
> ✔ 同样倒序。
>
> ------
>
> 三、为什么是这种设计？（核心理解 ⭐）
>
> Spring MVC 的拦截器本质是：
>
> > **责任链模式（Chain of Responsibility） + 栈式回溯**
>
> 可以类比：
>
> ```
> 进入系统：   压栈
> 离开系统：   出栈
> ```
>
> ------
>
> 执行过程像函数调用栈
>
> 进入阶段（preHandle）
>
> ```
> push A
> push B
> push C
> ```
>
> 返回阶段（postHandle / afterCompletion）
>
> ```
> pop C
> pop B
> pop A
> ```
>
> 这和：
>
> ```java
> try {
>     A.before();
>     try {
>         B.before();
>         try {
>             C.before();
>             controller();
>         } finally { C.after(); }
>     } finally { B.after(); }
> } finally { A.after(); }
> ```
>
> 是完全一致的。
>
> ------
>
> 四、官方执行时序图（强烈建议记住）
>
> ```
> 请求进入
>    ↓
> A.preHandle
>    ↓
> B.preHandle
>    ↓
> C.preHandle
>    ↓
> Controller
>    ↓
> C.postHandle
>    ↓
> B.postHandle
>    ↓
> A.postHandle
>    ↓
> 视图渲染
>    ↓
> C.afterCompletion
>    ↓
> B.afterCompletion
>    ↓
> A.afterCompletion
> ```
>
> ------
>
> 五、一个非常重要的细节（很多人不知道）⚠️
>
> 如果某个 preHandle 返回 false
>
> 例如：
>
> ```
> A.preHandle → true
> B.preHandle → false ❌
> ```
>
> 那么：
>
> ### 会发生：
>
> ✅ 已执行过 `preHandle` 的拦截器会执行 `afterCompletion`
>
> 执行顺序：
>
> ```
> A.preHandle
> B.preHandle (false)
> 
> B.postHandle ❌ 不执行
> A.postHandle ❌ 不执行
> 
> A.afterCompletion ✅ 执行
> ```
>
> 注意：
>
> 👉 **只有成功通过 preHandle 的 interceptor 才会参与回调**
>
> Spring 内部维护了一个：
>
> ```
> interceptorIndex
> ```
>
> 来记录执行到哪里。

有个细节要注意：如果某个拦截器的 preHandle 返回 false，后面的拦截器和 Controller 都不会执行，但已经执行过 preHandle 的拦截器，它们的 afterCompletion 还是会被调用。这个设计是为了保证资源能被正确释放。

可以通过 order 方法控制优先级：

```java
@Override
public void addInterceptors(InterceptorRegistry registry) {
    registry.addInterceptor(new LogInterceptor()).order(1);      // 先执行
    registry.addInterceptor(new AuthInterceptor()).order(2);     // 后执行
    registry.addInterceptor(new RateLimitInterceptor()).order(0); // 最先执行
}
```

![](/img/posts/springmvc/2.png)

### 拦截器和过滤器的区别

| 维度       | 拦截器 Interceptor           | 过滤器 Filter                        |
| ---------- | ---------------------------- | ------------------------------------ |
| 规范       | Spring MVC 的东西            | Servlet 规范，跟 Spring 没关系       |
| 作用范围   | 只拦截 Controller 请求       | 拦截所有请求，包括静态资源           |
| 执行时机   | DispatcherServlet 之后       | DispatcherServlet 之前               |
| 获取上下文 | 能拿到 handler、ModelAndView | 只有 request、response               |
| 依赖注入   | 可以注入 Spring Bean         | 早期版本不行，Spring Boot 2.x 后可以 |
| 异常处理   | 能被 @ControllerAdvice 捕获  | 需要自己 try-catch                   |

实际项目里怎么选？跨域处理、字符编码、请求压缩这些通用的 Servlet 层面的事情用 Filter；登录校验、权限控制、接口审计这些跟业务相关的用 Interceptor。

请求进来的完整链路是：Filter → DispatcherServlet → Interceptor.preHandle → Controller → Interceptor.postHandle → 视图渲染 → Interceptor.afterCompletion → Filter。

### 异步请求的拦截器处理

Controller 返回 Callable 或 DeferredResult 做异步处理时，普通拦截器会有问题。preHandle 在主线程执行，但 postHandle 和 afterCompletion 可能在异步线程执行，线程上下文丢失。

Spring 提供了 AsyncHandlerInterceptor 接口，多了个 afterConcurrentHandlingStarted 方法，在异步处理开始时调用，可以在这里做清理工作。

```java
public class AsyncInterceptor implements AsyncHandlerInterceptor {
    
    @Override
    public void afterConcurrentHandlingStarted(HttpServletRequest request,
            HttpServletResponse response, Object handler) {
        // 异步请求开始时调用，主线程即将释放
        // 可以在这里清理 ThreadLocal 之类的东西
    }
}
```

### 实战：接口耗时统计拦截器

统计每个接口的执行时间，超过 500ms 的记录告警日志：

```java
public class PerformanceInterceptor implements HandlerInterceptor {
    
    private static final ThreadLocal<Long> START_TIME = new ThreadLocal<>();
    
    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response,
                            Object handler) {
        START_TIME.set(System.currentTimeMillis());
        return true;
    }
    
    @Override
    public void afterCompletion(HttpServletRequest request, HttpServletResponse response,
                               Object handler, Exception ex) {
        long cost = System.currentTimeMillis() - START_TIME.get();
        START_TIME.remove();  // 防止内存泄漏
        
        String uri = request.getRequestURI();
        if (cost > 500) {
            log.warn("慢接口告警: {} 耗时 {}ms", uri, cost);
        } else {
            log.info("接口: {} 耗时 {}ms", uri, cost);
        }
    }
}
```

注意 afterCompletion 里一定要 remove ThreadLocal，不然用线程池复用线程时会内存泄漏。

### preHandle 的 handler 参数能干嘛

handler 参数是个 Object，实际类型通常是 HandlerMethod，可以从里面拿到 Controller 的方法信息，做一些基于注解的动态控制：

```java
@Override
public boolean preHandle(HttpServletRequest request, HttpServletResponse response,
                        Object handler) {
    if (handler instanceof HandlerMethod) {
        HandlerMethod method = (HandlerMethod) handler;
        // 检查方法上有没有 @LoginRequired 注解
        LoginRequired annotation = method.getMethodAnnotation(LoginRequired.class);
        if (annotation != null) {
            // 需要登录校验
            return checkLogin(request, response);
        }
    }
    return true;
}
```

这个技巧很实用，可以自定义注解实现细粒度的权限控制，比 addPathPatterns 配置路径灵活多了。

## 面试官追问

#### 提问：拦截器能拦截静态资源吗？

回答：可以拦截静态资源请求，只要配置了匹配的路径模式。只是通常业务中只配置特定接口路径所以不会拦截到静态资源。

#### 提问：postHandle 和 afterCompletion 有什么区别？用哪个做日志记录比较好？

回答：postHandle 在视图渲染前调用，如果 Controller 抛异常就不会执行；afterCompletion 不管有没有异常都会执行，而且能拿到异常对象。记日志肯定用 afterCompletion，能统计到异常请求的情况，也能保证资源释放。

#### 提问：WebMvcConfigurer 和 WebMvcConfigurationSupport 有什么区别？

回答：WebMvcConfigurer 是接口，可以多个配置类同时生效，是 Spring Boot 推荐的方式。WebMvcConfigurationSupport 是个类，继承它会导致 Spring Boot 的自动配置全部失效，静态资源映射、消息转换器这些都得自己配。除非要完全接管 MVC 配置，否则别用 WebMvcConfigurationSupport。

#### 提问：拦截器里能注入 Service 吗？直接 new 出来的拦截器能用 @Autowired 吗？

回答：只要拦截器是 Spring 容器管理的 Bean，就可以依赖注入，所以可以注入 Service。直接 new 出来的对象不受 Spring 管理，@Autowired 不会生效。要让拦截器支持依赖注入，得把它注册成 Bean，然后在 addInterceptors 里注入这个 Bean 而不是 new。或者用 ApplicationContext.getBean() 手动获取，但这样不够优雅。

> 例如：
>
> ```
> @Component
> public class LoginInterceptor implements HandlerInterceptor {
> 
>     @Autowired
>     private UserService userService;
> 
> }
> ```
>
> 这里完全合法。
>
> Spring 启动时发生了什么？
>
> 流程：
>
> ```
> Spring Boot 启动
>       ↓
> 扫描 @Component
>       ↓
> 创建 LoginInterceptor Bean
>       ↓
> 依赖注入 UserService
>       ↓
> WebMvcConfigurer 注册 interceptor
>       ↓
> DispatcherServlet 使用它
> ```
>
> > # 
>
> 二、正确写法（推荐方式）
>
> ✅ Step 1：拦截器交给 Spring 管理
>
> ```
> @Component
> public class AuthInterceptor implements HandlerInterceptor {
> 
>     @Resource
>     private UserService userService;
> 
> }
> ```
>
> ------
>
> ✅ Step 2：注册拦截器（不要 new！）
>
> ```
> @Configuration
> public class WebMvcConfig implements WebMvcConfigurer {
> 
>     @Autowired
>     private AuthInterceptor authInterceptor;
> 
>     @Override
>     public void addInterceptors(InterceptorRegistry registry) {
>         registry.addInterceptor(authInterceptor);
>     }
> }
> ```
>
> ------
>
> 三、❌ 最大的坑：自己 new 拦截器
>
> 很多人这样写：
>
> ```
> registry.addInterceptor(new AuthInterceptor());
> ```
>
> 结果：
>
> ```
> userService == null ❌
> ```
>
> 为什么？
>
> 因为：
>
> ```
> new AuthInterceptor()
>       ↓
> 绕过 Spring IoC
>       ↓
> 没有依赖注入
> ```
>
> Spring 根本不知道这个对象存在。
>
> ------
>
> 本质区别
>
> | 写法                | 是否 Spring Bean | 能否注入 |
> | ------------------- | ---------------- | -------- |
> | `@Component` + 注入 | ✅                | ✅        |
> | `new Interceptor()` | ❌                | ❌        |
>
> ------
>
> 四、为什么 Filter 经常不能注入，但 Interceptor 可以？
>
> 这是很多人混淆的点。
>
> | 对比       | Filter       | Interceptor |
> | ---------- | ------------ | ----------- |
> | 属于       | Servlet 规范 | Spring MVC  |
> | 创建者     | Tomcat       | Spring      |
> | 生命周期   | Web 容器     | Spring IoC  |
> | 默认可注入 | ❌            | ✅           |
>
> Filter 早于 Spring 初始化。
>
> Interceptor 完全在 Spring 体系内。
>
> ------
>
> 五、生命周期与线程安全（重要）
>
> 拦截器默认：
>
> ```
> singleton（单例）
> ```
>
> 意味着：
>
> ```
> 一个 interceptor
> 处理所有请求线程
> ```
>
> 所以：
>
> ✅ 可以注入 Service
>  ❌ 不要存请求级状态
>
> ------
>
> 错误示例
>
> ```
> @Component
> public class BadInterceptor implements HandlerInterceptor {
> 
>     private User currentUser; // ❌ 线程不安全
> }
> ```
>
> ------
>
> 正确方式
>
> 使用：
>
> - `HttpServletRequest`
> - `ThreadLocal`
> - Spring RequestScope Bean
>
> ------
>
> 六、一个高级注意点（很多人没意识到）⭐
>
> 拦截器注入 Service 时可能出现循环依赖
>
> 例如：
>
> ```
> Interceptor → UserService
> UserService → MVC组件 → Interceptor
> ```
>
> 可能导致：
>
> ```
> BeanCurrentlyInCreationException
> ```
>
> 解决方案：
>
> ```
> @Lazy
> @Autowired
> private UserService userService;
> ```
>
> 或拆分职责。
>
> ------
>
> 七、实际企业常见用法
>
> 拦截器注入 Service 通常用于：
>
> ✅ 登录态校验
>  ✅ Token 解析
>  ✅ 权限验证
>  ✅ 操作日志
>  ✅ 租户隔离
>  ✅ API 限流
>
> 示例：
>
> ```
> @Override
> public boolean preHandle(HttpServletRequest req,
>                          HttpServletResponse resp,
>                          Object handler) {
> 
>     String token = req.getHeader("Authorization");
> 
>     User user = userService.parseToken(token);
> 
>     if (user == null) {
>         resp.setStatus(401);
>         return false;
>     }
> 
>     return true;
> }
> ```
>
> ------
>
> 八、总结（直接记忆版）
>
> 一句话：
>
> > **拦截器能不能注入 Service，取决于它是不是 Spring Bean。**
>
> ✔ `@Component` 创建 → 可以注入
>  ❌ `new` 创建 → 不可以注入



很多公司逐渐不用 Interceptor 做权限校验，而改用 Spring Security Filter Chain？
