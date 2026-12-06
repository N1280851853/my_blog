---
title: JWT + Redis黑名单 实现分布式session存储
date: '2025-12-11 09:05:00'
updated: '2025-12-11 09:05:00'
description: >-
  分布式 Session 存储三种方案：Redis 分布式 Session（Spring Session）与无状态 JWT 的原理优缺点，重点推荐 JWT 加
  Redis 黑名单的现代方案，覆盖登录、校验、登出踢人逻辑，并给出整合 Spring Security 的全套代码与测试方法。
keywords: 'JWT,Redis,黑名单,分布式Session,SpringSecurity'
categories:
  - Java基础
tags:
  - JWT
  - Redis
  - Session
comments: true
abbrlink: f4674d05
---

下面我给你 **非常详细、可直接落地** 地讲解分布式 Session 的三大主流方案的**完整实现方式**，包含：

- Redis 分布式 Session（Spring Session）
- JWT 无状态方案
- JWT + Redis 黑名单（现代最佳方案之一）

你可以直接把代码复制到 SpringBoot 项目里用。

------

## 🟥 **一、Redis 分布式 Session（Spring Session）**

适合：
 **传统 session 登录、SpringSecurity、后端模板渲染、需要可控失效、会话数据较多的场景**

------

### 🎯 **原理**

- Session 不再保存在 Tomcat/服务实例中
- 每次登录会生成 Session ID，放入 Cookie（通常是 `SESSION`）
- Session 内容统一存入 Redis（Hash 结构）
- 任何一台实例都能从 Redis 取到 Session → 分布式共享

------

### 🧩 **实现步骤**

#### **1）添加依赖**

```
<dependency>
    <groupId>org.springframework.session</groupId>
    <artifactId>spring-session-data-redis</artifactId>
</dependency>

<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-data-redis</artifactId>
</dependency>
```

------

#### **2）配置 Redis 作为 Session 存储**

```
spring:
  session:
    store-type: redis
  redis:
    host: 127.0.0.1
    port: 6379
```

------

#### **3）无须任何 Java 代码！**

Spring Session 会自动：

- 替换 HttpSession
- 将数据存入：`spring:session:sessions:*`
- 自动处理过期
- 自动在多实例之间共享

------

### 🎉 **优点**

- 对业务代码透明
- 支持自动过期
- 完整兼容 Spring Security

------

### ⚠️ **缺点**

- 每次请求都访问 Redis
- Session 大的话性能受影响

------

## 🟩 **二、JWT（无状态 Session）**

适合：
 **前后端分离、移动端、微服务、不需要服务端存 Session 的场景**

------

### 🎯 **原理**

- 后端登录校验成功后创建 JWT（自包含用户数据）
- 客户端保存 JWT（Header + Payload + Signature）
- 每次请求带上 `Authorization: Bearer xxx`
- 服务端只需验证签名，不需要 Redis
- 完全无状态！扩展性极强

------

### 🧩 **实现步骤**

------

#### **1）添加依赖（jjwt）**

```
<dependency>
    <groupId>io.jsonwebtoken</groupId>
    <artifactId>jjwt-api</artifactId>
    <version>0.11.5</version>
</dependency>
<dependency>
    <groupId>io.jsonwebtoken</groupId>
    <artifactId>jjwt-impl</artifactId>
    <version>0.11.5</version>
    <scope>runtime</scope>
</dependency>
<dependency>
    <groupId>io.jsonwebtoken</groupId>
    <artifactId>jjwt-jackson</artifactId>
    <version>0.11.5</version>
    <scope>runtime</scope>
</dependency>
```

------

#### **2）生成 JWT**

```
public String createToken(String username) {
    return Jwts.builder()
            .setSubject(username)
            .setIssuedAt(new Date())
            .setExpiration(Date.from(Instant.now().plus(Duration.ofHours(3))))
            .signWith(SignatureAlgorithm.HS256, secretKey)
            .compact();
}
```

------

#### **3）解析 + 校验 JWT**

```
public Claims parse(String token) {
    return Jwts.parser()
            .setSigningKey(secretKey)
            .parseClaimsJws(token)
            .getBody();
}
```

------

#### **4）在 Filter 中校验 Token**

```
String token = request.getHeader("Authorization");
if (token != null && token.startsWith("Bearer ")) {
    token = token.substring(7);
    Claims claims = jwtUtil.parse(token);
    String username = claims.getSubject();
}
```

------

### 🎉 **优点**

- 无状态，不依赖 Redis
- 性能极高
- 横向扩展无限制

------

### ⚠️ **缺点**

- 无法主动让 Token 失效（必须等过期）
- 用户登出无法立即生效

------

## 🟦 **三、JWT + Redis 黑名单（强烈推荐的现代方案）**

满足：

- 🔥 无状态
- 🔥 可以主动失效（登出、踢人等）
- 🔥 性能高
- 🔥 横向扩展
- 🔥 可配合单点登录、网关中间件

这是现在最合理的做法。

------

## 🔵 方案原理

### 🔹 登录

1. 用户登录成功 → 生成 JWT
2. JWT 不进 Redis，仍然无状态
3. 下发给客户端

------

### 🔹 校验

正常解析 JWT，并检查：

```
此 token 是否已在 Redis 黑名单中
```

------

### 🔹 登出 / 踢人 / 修改角色

将 token 加入 Redis 黑名单：

```
redis.set(token, "black", token剩余有效期)
```

------

### 🔹 优点

- 无状态（不存 session）
- 又能手动让 Token 失效（Redis 黑名单）
- 性能非常好
- 适合微服务
- 不需要 Session Sticky

------

## 🧩 **完整实现步骤（最详细版本）**

------

### **1）Redis 工具类**

```
@Service
public class RedisService {

    @Autowired
    private StringRedisTemplate redis;

    public void blacklistToken(String token, long expireSeconds) {
        redis.opsForValue().set("blacklist:" + token, "1", expireSeconds, TimeUnit.SECONDS);
    }

    public boolean isBlacklisted(String token) {
        return Boolean.TRUE.equals(redis.hasKey("blacklist:" + token));
    }
}
```

------

### **2）JWT 登出逻辑**

```
public void logout(String token) {
    Claims claims = jwtUtil.parse(token);
    Date exp = claims.getExpiration();

    long now = System.currentTimeMillis();
    long ttl = (exp.getTime() - now) / 1000;

    if (ttl > 0) {
        redisService.blacklistToken(token, ttl);
    }
}
```

------

### **3）Filter 中校验黑名单**

```
String token = getToken(request);

if (!StringUtils.isEmpty(token)) {
    if (redisService.isBlacklisted(token)) {
        throw new RuntimeException("Token 已失效");
    }

    Claims claims = jwtUtil.parse(token);
    // 设置用户信息进 Security / ThreadLocal
}
```

------

### **4）Token 黑名单存储结构**

```
blacklist:<token> = 1 (过期时间为 token 的剩余时间)
```

无需手动清理，会自动过期。

------

## 🎉 **这个方案适用于：**

- 前后端分离
- 登录系统
- ***需要立刻失效 Token***
- 单点登录
- 微服务网关（Nginx / Spring Cloud Gateway / Kong 等）

几乎所有现代系统。





## 整合 Spring Security + JWT + 黑名单的全套代码

好的，我给你一套**可直接运行、结构清晰、包含 Spring Security + JWT + Redis 黑名单** 的完整方案。
 这套代码是**真实可落地的企业级架构**，你直接复制即可跑。

------

## 🚀 **项目结构（推荐）**

```
src/main/java
└── com.example.securityjwt
    ├── config
    │     ├── SecurityConfig.java        # Spring Security 配置
    │     ├── JwtAuthenticationFilter.java # Token 认证过滤器
    │     └── JwtUtil.java               # JWT 工具类
    │
    ├── controller
    │     └── AuthController.java        # 登录 / 登出接口
    │
    ├── service
    │     ├── RedisService.java          # Redis 黑名单
    │     ├── CustomUserDetailsService.java # 用户查询
    │     └── AuthService.java           # 登录逻辑（生成 JWT）
    │
    └── entity
          └── User.java
```

------

## 🧩 **1. pom.xml 依赖**

```
<dependencies>
    <!-- security -->
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-security</artifactId>
    </dependency>

    <!-- web -->
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-web</artifactId>
    </dependency>

    <!-- redis -->
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-data-redis</artifactId>
    </dependency>

    <!-- JWT -->
    <dependency>
        <groupId>io.jsonwebtoken</groupId>
        <artifactId>jjwt-api</artifactId>
        <version>0.11.5</version>
    </dependency>
    <dependency>
        <groupId>io.jsonwebtoken</groupId>
        <artifactId>jjwt-impl</artifactId>
        <version>0.11.5</version>
        <scope>runtime</scope>
    </dependency>
    <dependency>
        <groupId>io.jsonwebtoken</groupId>
        <artifactId>jjwt-jackson</artifactId>
        <version>0.11.5</version>
        <scope>runtime</scope>
    </dependency>
</dependencies>
```

------

## 🧩 **2. application.yml（重点 Redis）**

```
server:
  port: 8080

spring:
  redis:
    host: 127.0.0.1
    port: 6379

jwt:
  secret: 1234567890abcdef1234567890abcdef   # 自己改强一点
  expire: 3600   # token 有效期（秒）
```

------

## 🧩 **3. JwtUtil.java（生成 + 解析 JWT）**

```
@Component
public class JwtUtil {

    @Value("${jwt.secret}")
    private String secret;

    @Value("${jwt.expire}")
    private long expireSeconds;

    public String createToken(String username) {
        Date now = new Date();
        Date exp = new Date(now.getTime() + expireSeconds * 1000);

        return Jwts.builder()
                .setSubject(username)
                .setIssuedAt(now)
                .setExpiration(exp)
                .signWith(SignatureAlgorithm.HS256, secret)
                .compact();
    }

    public Claims parse(String token) {
        return Jwts.parser()
                .setSigningKey(secret)
                .parseClaimsJws(token)
                .getBody();
    }
}
```

------

## 🧩 **4. RedisService（黑名单）**

```
@Service
public class RedisService {

    @Autowired
    private StringRedisTemplate redis;

    public void addToBlacklist(String token, long expireSeconds) {
        redis.opsForValue().set("blacklist:" + token, "1", expireSeconds, TimeUnit.SECONDS);
    }

    public boolean isBlacklisted(String token) {
        return Boolean.TRUE.equals(redis.hasKey("blacklist:" + token));
    }
}
```

------

## 🧩 **5. SecurityConfig（核心安全配置）**

```
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Autowired
    private JwtAuthenticationFilter jwtAuthenticationFilter;

    @Autowired
    private CustomUserDetailsService userDetailsService;

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {

        http.csrf().disable()
            .authorizeHttpRequests((auth) -> auth
                .requestMatchers("/auth/login", "/auth/logout").permitAll()
                .anyRequest().authenticated()
            )
            .userDetailsService(userDetailsService)
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
```

------

## 🧩 **6. JwtAuthenticationFilter（请求过滤器）**

```
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    @Autowired
    private JwtUtil jwtUtil;
    @Autowired
    private RedisService redisService;
    @Autowired
    private CustomUserDetailsService userDetailsService;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws IOException, ServletException {

        String token = request.getHeader("Authorization");
        if (token != null && token.startsWith("Bearer ")) {
            token = token.substring(7);

            // 黑名单校验
            if (redisService.isBlacklisted(token)) {
                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                return;
            }

            try {
                Claims claims = jwtUtil.parse(token);
                String username = claims.getSubject();

                UserDetails user = userDetailsService.loadUserByUsername(username);

                UsernamePasswordAuthenticationToken auth =
                        new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities());
                SecurityContextHolder.getContext().setAuthentication(auth);

            } catch (ExpiredJwtException e) {
                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                return;
            }
        }

        chain.doFilter(request, response);
    }
}
```

------

## 🧩 **7. CustomUserDetailsService（从数据库查用户）**

这里先给你写死一个用户，方便跑通。

```
@Service
public class CustomUserDetailsService implements UserDetailsService {

    @Override
    public UserDetails loadUserByUsername(String username) {
        return User.withUsername("admin")
                .password("{noop}123456")    // 明文：123456
                .roles("USER")
                .build();
    }
}
```

------

## 🧩 **8. AuthService（登录逻辑）**

```
@Service
public class AuthService {

    @Autowired
    private AuthenticationManager authManager;

    @Autowired
    private JwtUtil jwtUtil;

    public String login(String username, String password) {
        UsernamePasswordAuthenticationToken token =
                new UsernamePasswordAuthenticationToken(username, password);

        authManager.authenticate(token);  // 登录校验

        return jwtUtil.createToken(username);
    }
}
```

------

## 🧩 **9. AuthController（登录 + 登出管理黑名单）**

```
@RestController
@RequestMapping("/auth")
public class AuthController {

    @Autowired
    private AuthService authService;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private RedisService redisService;

    @PostMapping("/login")
    public Map<String, Object> login(@RequestParam String username,
                                     @RequestParam String password) {

        String token = authService.login(username, password);

        return Map.of("token", token);
    }

    @PostMapping("/logout")
    public String logout(@RequestHeader("Authorization") String header) {

        String token = header.substring(7);
        Claims claims = jwtUtil.parse(token);

        long expire = (claims.getExpiration().getTime() - System.currentTimeMillis()) / 1000;
        redisService.addToBlacklist(token, expire);

        return "ok";
    }
}
```

------

## 🟩 **如何测试？**

#### **1）登录**

```
POST http://localhost:8080/auth/login
body:
username=admin
password=123456
```

得到：

```
{
  "token": "xxx.yyy.zzz"
}
```

------

#### **2）访问受保护接口**

```
GET http://localhost:8080/hello
Header:
Authorization: Bearer xxx.yyy.zzz
```

------

#### **3）登出（加入黑名单）**

```
POST http://localhost:8080/auth/logout
Header:
Authorization: Bearer xxx.yyy.zzz
```

再访问接口会返回 401。
