---
title: Spring Boot 整合 Redis 实战指南
date: '2026-08-06 09:05:00'
updated: '2026-08-06 09:05:00'
description: >-
  Spring Boot 整合 Redis 实战指南：从快速开始与核心配置讲起，覆盖序列化、RedisTemplate
  五大类型操作、注解式缓存、缓存三大经典问题、分布式锁、限流、排行榜、消息与延迟队列、Session 共享、Lua 脚本、哨兵集群、多数据源与
  Testcontainers 集成测试等 23 个专题。
keywords: 'Redis,SpringBoot,缓存,分布式锁,Redisson'
categories:
  - 数据库
tags:
  - Redis
  - SpringBoot
  - 缓存
comments: true
abbrlink: 2950f043
---


> 基于 Spring Boot 3.x + spring-boot-starter-data-redis（默认 Lettuce 客户端）
> 涵盖：基础配置、序列化、五大类型操作、缓存注解、三大缓存问题（穿透/击穿/雪崩）、缓存与 DB 一致性方案、分布式锁（含 Redisson）、限流、排行榜、消息队列、延迟队列、Session 共享、Bitmap/HyperLogLog/GEO 高级场景、Lua 脚本、管道、事务、集群哨兵配置、监控运维、验证码/Token 鉴权/秒杀等高频业务场景、多数据源、集成测试、最佳实践

---

## 目录

- [一、快速开始](#一快速开始)
- [二、核心配置详解](#二核心配置详解)
- [三、序列化：必须迈过的坎](#三序列化必须迈过的坎)
- [四、RedisTemplate 五大类型操作](#四redistemplate-五大类型操作)
- [五、注解式缓存（Spring Cache）](#五注解式缓存spring-cache)
- [六、缓存三大经典问题与解决方案](#六缓存三大经典问题与解决方案)
- [七、分布式锁](#七分布式锁)
- [八、接口限流](#八接口限流)
- [九、排行榜（ZSet 实战）](#九排行榜zset-实战)
- [十、消息队列三种实现](#十消息队列三种实现)
- [十一、延迟队列](#十一延迟队列)
- [十二、Spring Session 会话共享](#十二spring-session-会话共享)
- [十三、高级数据结构场景](#十三高级数据结构场景)
- [十四、Lua 脚本与原子操作](#十四lua-脚本与原子操作)
- [十五、管道与批量操作](#十五管道与批量操作)
- [十六、事务](#十六事务)
- [十七、哨兵与集群配置](#十七哨兵与集群配置)
- [十八、监控与运维](#十八监控与运维)
- [十九、最佳实践与常见坑](#十九最佳实践与常见坑)
- [二十、高频业务场景实战](#二十高频业务场景实战)
- [二十一、多 Redis 数据源配置](#二十一多-redis-数据源配置)
- [二十二、集成测试（Testcontainers）](#二十二集成测试testcontainers)
- [二十三、附录：完整项目结构参考](#二十三附录完整项目结构参考)

---

## 一、快速开始

### 1.1 引入依赖

```xml
<!-- Maven -->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-data-redis</artifactId>
</dependency>
```

> Spring Boot 2.x 之后默认客户端从 Jedis 换成了 **Lettuce**（基于 Netty，线程安全，支持异步/响应式）。一般无需额外引包。

### 1.2 最小配置

```yaml
spring:
  data:
    redis:
      host: 127.0.0.1
      port: 6379
      password: yourpassword   # 无密码可省略
      database: 0
```

> ⚠️ 注意：Spring Boot 2.x 的配置前缀是 `spring.redis.*`，3.x 改为 `spring.data.redis.*`（3.x 中旧前缀仍兼容，但建议用新写法）。

### 1.3 第一个例子

```java
@Service
@RequiredArgsConstructor
public class DemoService {

    private final StringRedisTemplate stringRedisTemplate;

    public void demo() {
        stringRedisTemplate.opsForValue().set("hello", "world", Duration.ofMinutes(10));
        String value = stringRedisTemplate.opsForValue().get("hello");
        System.out.println(value); // world
    }
}
```

---

## 二、核心配置详解

### 2.1 完整单节点配置（含连接池）

```yaml
spring:
  data:
    redis:
      host: 127.0.0.1
      port: 6379
      password: yourpassword
      database: 0
      timeout: 5000            # 命令超时时间（毫秒）
      connect-timeout: 5000    # 建立连接超时
      client-type: lettuce     # 默认即 lettuce，可改 jedis
      lettuce:
        pool:
          max-active: 16       # 最大连接数（默认 8）
          max-idle: 8          # 最大空闲连接（默认 8）
          min-idle: 2          # 最小空闲连接（默认 0）
          max-wait: 3000       # 获取连接最大等待毫秒数，-1 不限
        shutdown-timeout: 200ms
```

**连接池参数怎么定？**
- 并发不高（QPS < 1000）：默认值基本够用
- 高并发：`max-active` 建议 20~50，不要盲目调大——Redis 单线程处理命令，连接太多反而增加服务端负担
- 出现 `Could not get a resource from the pool`：连接池耗尽，检查是否存在慢命令/大 key，或适当增大 `max-active` 和 `max-wait`

### 2.2 使用 Jedis 客户端（可选）

```xml
<dependency>
    <groupId>redis.clients</groupId>
    <artifactId>jedis</artifactId>
</dependency>
```

```yaml
spring:
  data:
    redis:
      client-type: jedis
      jedis:
        pool:
          max-active: 16
```

**Lettuce vs Jedis 选型**：默认用 Lettuce 即可。只有老项目强依赖 Jedis API 或需要 Jedis 特有功能时才换。

---

## 三、序列化：必须迈过的坎

### 3.1 为什么默认配置会踩坑

Spring Boot 自动装配的 `RedisTemplate<Object, Object>` 默认使用 **JDK 序列化**，存进去的数据在 redis-cli 里看到的是乱码（`\xAC\xED\x00\x05...`），且：

- 可读性差，无法人工排查
- 体积大（JDK 序列化带类元信息）
- 与其他语言（Python/Go/Node）不互通

### 3.2 三种序列化方案对比

| 方案 | 序列化器 | 优点 | 缺点 | 适用 |
|---|---|---|---|---|
| JDK | `JdkSerializationRedisSerializer` | 无需额外配置 | 乱码、体积大、跨语言不兼容 | ❌ 不推荐 |
| JSON | `GenericJackson2JsonRedisSerializer` | 可读、跨语言、带类型信息（反序列化不丢类型） | 体积比二进制大，带 `@class` 字段 | ✅ **对象缓存首选** |
| String | `StringRedisSerializer` | 最简洁 | 只能存字符串 | ✅ key 必选；简单 value 适用 |

### 3.3 推荐配置：自定义 RedisTemplate

```java
@Configuration
public class RedisConfig {

    @Bean
    public RedisTemplate<String, Object> redisTemplate(RedisConnectionFactory factory) {
        RedisTemplate<String, Object> template = new RedisTemplate<>();
        template.setConnectionFactory(factory);

        // key 和 hashKey 用 String 序列化
        StringRedisSerializer keySerializer = new StringRedisSerializer();
        template.setKeySerializer(keySerializer);
        template.setHashKeySerializer(keySerializer);

        // value 和 hashValue 用 JSON 序列化（带类型信息）
        GenericJackson2JsonRedisSerializer valueSerializer =
                new GenericJackson2JsonRedisSerializer();
        template.setValueSerializer(valueSerializer);
        template.setHashValueSerializer(valueSerializer);

        template.afterPropertiesSet();
        return template;
    }
}
```

### 3.4 两个 Template 的分工

| Template | 自动装配 | 序列化 | 适用场景 |
|---|---|---|---|
| `StringRedisTemplate` | ✅ 自带 | 全部 String | 计数器、分布式锁、Token、验证码 |
| `RedisTemplate` | 需自定义（如上） | 可配置 | 缓存 Java 对象 |

```java
@RequiredArgsConstructor
public class CacheService {
    private final StringRedisTemplate stringRedisTemplate;  // 字符串场景
    private final RedisTemplate<String, Object> redisTemplate; // 对象场景
}
```

### 3.5 自定义 JSON 序列化（处理时间类型等）

```java
@Bean
public GenericJackson2JsonRedisSerializer jsonRedisSerializer() {
    ObjectMapper om = new ObjectMapper();
    om.registerModule(new JavaTimeModule());                    // 支持 LocalDateTime
    om.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS); // 时间输出为 ISO 字符串
    om.activateDefaultTyping(                                   // 保留类型信息
            LaissezFaireSubTypeValidator.instance,
            ObjectMapper.DefaultTyping.NON_FINAL,
            JsonTypeInfo.As.PROPERTY);
    return new GenericJackson2JsonRedisSerializer(om);
}
```

> ⚠️ `activateDefaultTyping` 会在 JSON 中写入 `@class` 字段。注意：**这存在反序列化安全风险的讨论**，内网可信环境可用；若担心安全问题，可改用不带类型信息的 `Jackson2JsonRedisSerializer<T>`（每个类型一个 Template，或用 `ObjectMapper` 手动转换）。

---

## 四、RedisTemplate 五大类型操作

### 4.1 String（opsForValue）

```java
ValueOperations<String, Object> ops = redisTemplate.opsForValue();

// 基础读写
ops.set("user:token:1001", "abc123");                              // SET
ops.set("user:token:1001", "abc123", Duration.ofMinutes(30));      // SET EX
Object token = ops.get("user:token:1001");                         // GET

// 不存在才设置（分布式锁的核心）
Boolean locked = ops.setIfAbsent("lock:order:1", "thread-1", Duration.ofSeconds(10));

// 批量操作
ops.multiSet(Map.of("k1", "v1", "k2", "v2"));                      // MSET
List<Object> values = ops.multiGet(List.of("k1", "k2"));           // MGET

// 计数器（Long 类型，注意用 StringRedisTemplate 或配置好序列化）
Long pv = stringRedisTemplate.opsForValue().increment("article:1001:pv");      // INCR
stringRedisTemplate.opsForValue().increment("article:1001:pv", 10);            // INCRBY
stringRedisTemplate.opsForValue().decrement("stock:sku:1001");                 // DECR

// 取旧值设新值
Object old = ops.getAndSet("config:switch", "on");                 // GETSET

// 追加 / 长度
ops.append("log:today", "new line\n");                             // APPEND
```

### 4.2 Hash（opsForHash）

```java
HashOperations<String, String, Object> ops = redisTemplate.opsForHash();

// 存储用户对象
ops.put("user:1001", "name", "张三");                    // HSET
ops.putAll("user:1001", Map.of("age", 25, "city", "北京")); // HMSET

// 读取
Object name = ops.get("user:1001", "name");              // HGET
Map<String, Object> user = ops.entries("user:1001");     // HGETALL
List<Object> fields = ops.multiGet("user:1001", List.of("name", "age")); // HMGET

// 其他
Boolean exists = ops.hasKey("user:1001", "name");        // HEXISTS
Long size = ops.size("user:1001");                       // HLEN
ops.delete("user:1001", "city");                         // HDEL
ops.increment("user:1001", "age", 1);                    // HINCRBY
```

**典型场景：Java 对象 ↔ Hash 互转**

```java
User user = new User(1001L, "张三", 25);

// 对象 → Hash（用 Jackson 转 Map 再 putAll）
Map<String, Object> map = objectMapper.convertValue(user, new TypeReference<>() {});
redisTemplate.opsForHash().putAll("user:1001", map);

// Hash → 对象
Map<Object, Object> entries = redisTemplate.opsForHash().entries("user:1001");
User restored = objectMapper.convertValue(entries, User.class);
```

### 4.3 List（opsForList）

```java
ListOperations<String, Object> ops = redisTemplate.opsForList();

ops.leftPush("queue:task", "task-1");                    // LPUSH
ops.rightPushAll("queue:task", "t2", "t3");              // RPUSH 多个
Object task = ops.rightPop("queue:task");                // RPOP

// 阻塞弹出：最多等 30 秒（简单消息队列消费者）
Object msg = ops.rightPop("queue:task", Duration.ofSeconds(30));  // BRPOP

List<Object> all = ops.range("queue:task", 0, -1);       // LRANGE
Long len = ops.size("queue:task");                       // LLEN
ops.trim("news:latest", 0, 99);                          // LTRIM：只保留最新 100 条
ops.set("queue:task", 0, "newValue");                    // LSET
ops.remove("queue:task", 1, "bad-task");                 // LREM
```

### 4.4 Set（opsForSet）

```java
SetOperations<String, Object> ops = redisTemplate.opsForSet();

ops.add("article:1001:likers", "user1", "user2", "user3"); // SADD
Boolean liked = ops.isMember("article:1001:likers", "user1"); // SISMEMBER
Set<Object> likers = ops.members("article:1001:likers");      // SMEMBERS
Long count = ops.size("article:1001:likers");                 // SCARD
ops.remove("article:1001:likers", "user2");                   // SREM

// 集合运算：共同关注、共同好友
Set<Object> common = ops.intersect("user:1:follows", "user:2:follows"); // SINTER
Set<Object> union = ops.union("user:1:tags", "user:2:tags");            // SUNION
Set<Object> diff = ops.difference("user:1:tags", "user:2:tags");        // SDIFF

// 随机抽奖
Object winner = ops.pop("lottery:candidates");             // SPOP（弹出并移除）
List<Object> lucky = ops.randomMembers("lottery:candidates", 3); // 随机取 3 个不移除
```

### 4.5 ZSet / SortedSet（opsForZSet）

```java
ZSetOperations<String, Object> ops = redisTemplate.opsForZSet();

ops.add("rank:video", "video-1001", 1500);                 // ZADD
ops.incrementScore("rank:video", "video-1001", 100);       // ZINCRBY +100 热度

// TOP 10（倒序，带分数）
Set<ZSetOperations.TypedTuple<Object>> top10 =
        ops.reverseRangeWithScores("rank:video", 0, 9);
top10.forEach(t -> System.out.println(t.getValue() + " -> " + t.getScore()));

Long rank = ops.reverseRank("rank:video", "video-1001");   // 排名（0 开始）
Double score = ops.score("rank:video", "video-1001");      // ZSCORE
Long total = ops.size("rank:video");                       // ZCARD
Long hotCount = ops.count("rank:video", 1000, 999999);     // 分数区间计数 ZCOUNT
ops.removeRange("rank:video", 0, -101);                    // 只保留前 100 名
```

### 4.6 Key 通用操作

```java
// 过期时间
redisTemplate.expire("user:1001", Duration.ofHours(2));        // EXPIRE
Long ttl = redisTemplate.getExpire("user:1001");               // TTL（秒）
redisTemplate.persist("user:1001");                            // 移除过期时间

// 删除与判断
redisTemplate.delete("user:1001");                             // DEL
redisTemplate.delete(List.of("k1", "k2", "k3"));               // 批量删
Boolean exists = redisTemplate.hasKey("user:1001");            // EXISTS
DataType type = redisTemplate.type("user:1001");               // TYPE

// 模糊查 key（测试环境用，生产禁用 keys！）
Set<String> keys = redisTemplate.keys("user:*");

// 生产环境用 SCAN（渐进式，不阻塞）
Set<String> result = new HashSet<>();
try (Cursor<String> cursor = redisTemplate.scan(
        ScanOptions.scanOptions().match("user:*").count(1000).build())) {
    cursor.forEachRemaining(result::add);
}

// 重命名
redisTemplate.rename("oldKey", "newKey");
```

---

## 五、注解式缓存（Spring Cache）

> 适合标准 CRUD 缓存场景，代码零侵入。复杂业务（如缓存重建、批量操作）仍建议用 RedisTemplate。

### 5.1 开启缓存

```java
@SpringBootApplication
@EnableCaching   // 开启注解缓存
public class Application { }
```

### 5.2 核心注解

```java
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserMapper userMapper;

    // 查：有缓存直接返回，没有则执行方法并写入缓存
    // key 支持 SpEL 表达式
    @Cacheable(cacheNames = "user", key = "#id")
    public User getById(Long id) {
        return userMapper.selectById(id);
    }

    // 写：方法一定执行，然后更新缓存（适合更新操作）
    @CachePut(cacheNames = "user", key = "#user.id")
    public User update(User user) {
        userMapper.updateById(user);
        return user;
    }

    // 删：方法执行后删除缓存
    @CacheEvict(cacheNames = "user", key = "#id")
    public void delete(Long id) {
        userMapper.deleteById(id);
    }

    // 条件缓存：id > 100 才缓存，结果为空不缓存
    @Cacheable(cacheNames = "user", key = "#id",
               condition = "#id > 100", unless = "#result == null")
    public User getByIdConditional(Long id) {
        return userMapper.selectById(id);
    }

    // 组合注解：一次操作多个缓存
    @Caching(evict = {
        @CacheEvict(cacheNames = "user", key = "#id"),
        @CacheEvict(cacheNames = "userList", allEntries = true)
    })
    public void deleteAndRefresh(Long id) {
        userMapper.deleteById(id);
    }
}
```

### 5.3 自定义 CacheManager（关键！）

> 默认配置所有缓存共用一个序列化方式且**没有过期时间**。生产环境必须自定义：

```java
@Configuration
@EnableCaching
public class CacheConfig {

    @Bean
    public RedisCacheManager cacheManager(RedisConnectionFactory factory) {
        // 通用配置：JSON 序列化 + 默认 30 分钟过期 + 不缓存 null
        RedisCacheConfiguration defaultConfig = RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(Duration.ofMinutes(30))
                .serializeKeysWith(RedisSerializationContext.SerializationPair
                        .fromSerializer(new StringRedisSerializer()))
                .serializeValuesWith(RedisSerializationContext.SerializationPair
                        .fromSerializer(new GenericJackson2JsonRedisSerializer()))
                .disableCachingNullValues();

        // 按缓存名定制不同 TTL
        Map<String, RedisCacheConfiguration> cacheConfigs = new HashMap<>();
        cacheConfigs.put("user", defaultConfig.entryTtl(Duration.ofHours(1)));
        cacheConfigs.put("hotData", defaultConfig.entryTtl(Duration.ofMinutes(5)));
        cacheConfigs.put("dict", defaultConfig.entryTtl(Duration.ofDays(1)));

        return RedisCacheManager.builder(factory)
                .cacheDefaults(defaultConfig)
                .withInitialCacheConfigurations(cacheConfigs)
                .build();
    }
}
```

### 5.4 注解缓存的坑

| 坑 | 说明与对策 |
|---|---|
| 同类内部调用失效 | `@Cacheable` 基于 AOP 代理，`this.getById()` 自调用不经过代理 → 缓存不生效。对策：注入自身或拆到不同类 |
| key 冲突 | 不同方法的 `cacheNames` 必须区分，key 表达式注意拼接前缀 |
| 缓存与 DB 一致性 | 更新顺序：**先更新 DB，再删缓存**（`@CacheEvict`），而不是先删缓存再更新 |
| 事务回滚 | 方法事务回滚但缓存已删/已改 → 配合 `@TransactionalEventListener` 或接受最终一致性 |

---

## 六、缓存三大经典问题与解决方案

### 6.1 缓存穿透（查询不存在的数据）

**现象**：恶意请求不存在的 id，缓存和 DB 都 miss，每次打到数据库。

**方案一：缓存空值（简单，推荐先用）**

```java
public User getById(Long id) {
    String key = "user:" + id;
    Object cached = redisTemplate.opsForValue().get(key);
    if (cached != null) {
        // 空值缓存标记：约定 NULL 字符串代表"数据库里没有"
        return "NULL".equals(cached) ? null : (User) cached;
    }
    User user = userMapper.selectById(id);
    if (user == null) {
        // 空值也缓存，TTL 短一点（防穿透）
        redisTemplate.opsForValue().set(key, "NULL", Duration.ofMinutes(2));
        return null;
    }
    redisTemplate.opsForValue().set(key, user, Duration.ofMinutes(30));
    return user;
}
```

**方案二：布隆过滤器（适合海量 key）**

```java
// 启动时将已有 id 加载进布隆过滤器（可用 Redisson 实现）
RBloomFilter<Long> bloomFilter = redisson.getBloomFilter("user:id:filter");
bloomFilter.tryInit(1000000L, 0.01);  // 容量 100 万，误判率 1%

public User getById(Long id) {
    if (!bloomFilter.contains(id)) {
        return null;  // 一定不存在，直接拦截
    }
    // ...走正常缓存逻辑
}
```

> 布隆过滤器特性：**说没有就一定没有，说有不一定有**（存在误判，但误判只会多查一次 DB，可接受）。缺点：删除麻烦（可用计数布隆过滤器或定期重建）。

### 6.2 缓存击穿（热点 key 过期瞬间）

**现象**：某个超热 key 过期瞬间，大量请求同时打到 DB。

**方案一：互斥锁重建（强一致）**

```java
public Product getHotProduct(Long id) {
    String key = "product:" + id;
    Product product = (Product) redisTemplate.opsForValue().get(key);
    if (product != null) {
        return product;
    }

    String lockKey = "lock:product:" + id;
    // 只有一个线程能拿到锁去查 DB
    if (Boolean.TRUE.equals(redisTemplate.opsForValue()
            .setIfAbsent(lockKey, "1", Duration.ofSeconds(10)))) {
        try {
            // 双重检查：拿到锁后再查一次缓存
            product = (Product) redisTemplate.opsForValue().get(key);
            if (product != null) {
                return product;
            }
            product = productMapper.selectById(id);
            redisTemplate.opsForValue().set(key, product, Duration.ofMinutes(30));
            return product;
        } finally {
            redisTemplate.delete(lockKey);
        }
    } else {
        // 没拿到锁：短暂等待后重试
        Thread.sleep(50);
        return getHotProduct(id);
    }
}
```

**方案二：逻辑过期（高可用，返回旧数据）**

```java
// value 中额外存一个逻辑过期时间，不设物理 TTL（永不过期）
public Product getHotProduct(Long id) {
    String key = "product:" + id;
    CacheWrapper wrapper = (CacheWrapper) redisTemplate.opsForValue().get(key);
    if (wrapper == null) {
        return null;
    }
    if (wrapper.getExpireTime().isAfter(LocalDateTime.now())) {
        return wrapper.getData();  // 未过期，直接返回
    }
    // 已逻辑过期：异步重建，本次先返回旧数据
    if (Boolean.TRUE.equals(redisTemplate.opsForValue()
            .setIfAbsent("lock:product:" + id, "1", Duration.ofSeconds(10)))) {
        CompletableFuture.runAsync(() -> {
            try {
                Product fresh = productMapper.selectById(id);
                redisTemplate.opsForValue().set(key,
                        new CacheWrapper(fresh, LocalDateTime.now().plusMinutes(30)));
            } finally {
                redisTemplate.delete("lock:product:" + id);
            }
        });
    }
    return wrapper.getData();  // 返回旧数据，保证可用性
}
```

**选型**：资金、库存类用互斥锁（要准确）；资讯、商品详情类用逻辑过期（要快）。

### 6.3 缓存雪崩（大量 key 同时过期 / Redis 宕机）

```java
// 方案一：TTL 加随机值，打散过期时间（最简单有效）
int baseTtl = 30 * 60;
int randomTtl = baseTtl + ThreadLocalRandom.current().nextInt(600); // 30~40 分钟随机
redisTemplate.opsForValue().set(key, value, Duration.ofSeconds(randomTtl));

// 方案二：热点数据不过期 + 后台定时刷新
// 方案三：Redis 宕机防护 → 主从 + 哨兵高可用（见第十七章）
// 方案四：服务侧兜底 → 熔断降级（Sentinel / Resilience4j）+ 本地缓存（Caffeine 多级缓存）
```

**多级缓存架构**（抗高并发终极方案）：

```
请求 → Caffeine 本地缓存（ms 级，抗住大部分流量）
     → Redis 分布式缓存（共享，防实例间不一致）
     → 数据库
```

### 6.4 缓存与数据库一致性方案

> 面试和实践中都绕不开的问题。核心结论：**没有完美方案，只有取舍**。

**方案一：Cache Aside（旁路缓存，最常用）**

```
读：先读缓存 → miss 则读 DB → 写入缓存 → 返回
写：先更新 DB → 再删除缓存（注意：是删除，不是更新！）
```

为什么是"删除缓存"而不是"更新缓存"？
- 更新缓存在并发下可能产生脏数据（两个写请求交叉覆盖）
- 有些缓存值需要多表关联计算，更新成本高；删除后等下次读时再惰性加载更划算

```java
@Transactional
public void updateUser(User user) {
    userMapper.updateById(user);                    // 1. 先更新 DB
    redisTemplate.delete("user:" + user.getId());   // 2. 再删缓存
}
```

**方案二：延迟双删（缓解主从延迟/并发读写导致的脏数据）**

```java
public void updateUser(User user) {
    redisTemplate.delete("user:" + user.getId());   // 1. 先删一次
    userMapper.updateById(user);                    // 2. 更新 DB
    // 3. 延迟（如 500ms~1s，视主从同步耗时）后再删一次
    CompletableFuture.runAsync(() -> {
        try { Thread.sleep(500); } catch (InterruptedException ignored) {}
        redisTemplate.delete("user:" + user.getId());
    });
}
```

> 原理：更新 DB 期间可能有并发读请求把旧值写回缓存，延迟二次删除清掉这份脏数据。延迟删除建议用 MQ 延迟消息代替 `Thread.sleep`，避免应用重启丢失。

**方案三：监听 binlog 异步同步（最终一致性最强，架构最重）**

```
MySQL → Canal/Debezium 监听 binlog → MQ → 消费端更新/删除 Redis
```

> 适合对一致性要求高、写多读多的核心数据（如商品、价格）。中小项目用方案一/二即可。

**方案对比：**

| 方案 | 一致性 | 复杂度 | 适用 |
|---|---|---|---|
| Cache Aside（先更库再删缓存） | 最终一致（极端并发下有短暂窗口） | 低 | ✅ 绝大多数业务 |
| 延迟双删 | 窗口进一步缩小 | 中 | 读写并发较高的场景 |
| binlog 订阅 | 最强最终一致 | 高 | 核心业务、大团队 |

---

## 七、分布式锁

### 7.1 手实现版（理解原理）

```java
public String tryLock(String key, String requestId, Duration expire) {
    Boolean ok = redisTemplate.opsForValue().setIfAbsent("lock:" + key, requestId, expire);
    return Boolean.TRUE.equals(ok) ? requestId : null;
}

// 解锁必须用 Lua 保证原子性：防止误删别人的锁
private static final String UNLOCK_SCRIPT =
        "if redis.call('get', KEYS[1]) == ARGV[1] then " +
        "   return redis.call('del', KEYS[1]) " +
        "else return 0 end";

public boolean unlock(String key, String requestId) {
    Long result = stringRedisTemplate.execute(
            new DefaultRedisScript<>(UNLOCK_SCRIPT, Long.class),
            List.of("lock:" + key), requestId);
    return result != null && result == 1L;
}
```

> 手写版的缺陷：不支持可重入、锁续期要自己实现（看门狗）、阻塞等待要自己轮询。**生产环境直接用 Redisson。**

### 7.2 Redisson（生产推荐）

**引入依赖：**

```xml
<dependency>
    <groupId>org.redisson</groupId>
    <artifactId>redisson-spring-boot-starter</artifactId>
    <version>3.27.2</version>
</dependency>
```

**使用（自动看门狗续期、可重入、支持等待）：**

```java
@Service
@RequiredArgsConstructor
public class StockService {

    private final RedissonClient redissonClient;

    public void deductStock(Long skuId) {
        RLock lock = redissonClient.getLock("lock:stock:" + skuId);
        try {
            // tryLock(等待时间, 持有时间, 单位)
            // 持有时间传 -1：启用看门狗，默认 30s 自动续期（每 10s 续一次）
            if (lock.tryLock(5, -1, TimeUnit.SECONDS)) {
                try {
                    // 业务逻辑：查库存、扣减
                } finally {
                    if (lock.isHeldByCurrentThread()) {
                        lock.unlock();
                    }
                }
            } else {
                throw new BizException("系统繁忙，请稍后重试");
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
```

**Redisson 锁类型速查：**

| 锁 | API | 场景 |
|---|---|---|
| 可重入锁 | `getLock()` | 最常用 |
| 公平锁 | `getFairLock()` | 按请求顺序获取（性能略低） |
| 读写锁 | `getReadWriteLock()` | 读多写少，读读共享 |
| 信号量 | `getSemaphore()` | 限流、控制并发数 |
| 闭锁 | `getCountDownLatch()` | 分布式任务协调 |

**注解式分布式锁（自行封装 AOP）：**

```java
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface DistributedLock {
    String key();                    // SpEL，如 "'lock:order:' + #orderId"
    long waitTime() default 5;       // 等待秒数
    long leaseTime() default -1;     // 持有秒数，-1 用看门狗
}

@Aspect
@Component
@RequiredArgsConstructor
public class DistributedLockAspect {

    private final RedissonClient redissonClient;

    @Around("@annotation(dl)")
    public Object around(ProceedingJoinPoint pjp, DistributedLock dl) throws Throwable {
        String key = SpelParser.parse(dl.key(), pjp);  // 自实现 SpEL 解析
        RLock lock = redissonClient.getLock(key);
        if (!lock.tryLock(dl.waitTime(), dl.leaseTime(), TimeUnit.SECONDS)) {
            throw new BizException("请勿重复提交");
        }
        try {
            return pjp.proceed();
        } finally {
            if (lock.isHeldByCurrentThread()) {
                lock.unlock();
            }
        }
    }
}
```

---

## 八、接口限流

### 8.1 固定窗口计数（简单）

```java
public boolean allowRequest(String userId, int limit, Duration window) {
    String key = "rate:" + userId + ":" + (System.currentTimeMillis() / window.toMillis());
    Long count = stringRedisTemplate.opsForValue().increment(key);
    if (count != null && count == 1) {
        stringRedisTemplate.expire(key, window);
    }
    return count != null && count <= limit;
}
```

> 缺点：窗口边界可能瞬时 2 倍流量。

### 8.2 滑动窗口（ZSet 实现，精确）

```java
private static final String SLIDING_WINDOW_SCRIPT = """
        local key = KEYS[1]
        local now = tonumber(ARGV[1])
        local window = tonumber(ARGV[2])
        local limit = tonumber(ARGV[3])
        -- 移除窗口外的记录
        redis.call('zremrangebyscore', key, 0, now - window)
        local count = redis.call('zcard', key)
        if count < limit then
            redis.call('zadd', key, now, now .. ':' .. math.random())
            redis.call('pexpire', key, window)
            return 1
        end
        return 0
        """;

public boolean allowRequestSliding(String userId, int limit, Duration window) {
    Long result = stringRedisTemplate.execute(
            new DefaultRedisScript<>(SLIDING_WINDOW_SCRIPT, Long.class),
            List.of("rate:slide:" + userId),
            String.valueOf(System.currentTimeMillis()),
            String.valueOf(window.toMillis()),
            String.valueOf(limit));
    return Long.valueOf(1L).equals(result);
}
```

### 8.3 Redisson 令牌桶（一行接入）

```java
RRateLimiter rateLimiter = redissonClient.getRateLimiter("rate:api:createOrder");
rateLimiter.trySetRate(RateType.OVERALL, 10, 1, RateIntervalUnit.SECONDS); // 每秒 10 个令牌
boolean allowed = rateLimiter.tryAcquire();  // 尝试获取一个令牌
```

---

## 九、排行榜（ZSet 实战）

```java
@Service
@RequiredArgsConstructor
public class RankService {

    private final RedisTemplate<String, Object> redisTemplate;
    private static final String RANK_KEY = "rank:sales:weekly";

    /** 上报销量（累计分数） */
    public void reportSales(String productId, long amount) {
        redisTemplate.opsForZSet().incrementScore(RANK_KEY, productId, amount);
    }

    /** 获取 TOP N（带分数） */
    public List<RankItem> topN(int n) {
        Set<ZSetOperations.TypedTuple<Object>> tuples =
                redisTemplate.opsForZSet().reverseRangeWithScores(RANK_KEY, 0, n - 1);
        return tuples == null ? List.of() : tuples.stream()
                .map(t -> new RankItem((String) t.getValue(), t.getScore()))
                .toList();
    }

    /** 查询某商品排名与分数（从 1 开始展示） */
    public RankItem getRank(String productId) {
        Long rank = redisTemplate.opsForZSet().reverseRank(RANK_KEY, productId);
        Double score = redisTemplate.opsForZSet().score(RANK_KEY, productId);
        return rank == null ? null : new RankItem(productId, score, rank + 1);
    }

    /** 查询用户前后各 5 名（"你附近的人"式排名） */
    public Set<Object> aroundMe(String productId) {
        Long rank = redisTemplate.opsForZSet().reverseRank(RANK_KEY, productId);
        if (rank == null) return Set.of();
        long start = Math.max(0, rank - 5);
        return redisTemplate.opsForZSet().reverseRange(RANK_KEY, start, rank + 5);
    }

    /** 每周清零：把旧榜改名存档，新建本周榜 */
    public void archiveAndReset() {
        String archiveKey = RANK_KEY + ":" + LocalDate.now().minusWeeks(1);
        if (Boolean.TRUE.equals(redisTemplate.hasKey(RANK_KEY))) {
            redisTemplate.rename(RANK_KEY, archiveKey);
            redisTemplate.expire(archiveKey, Duration.ofDays(30));
        }
    }
}
```

---

## 十、消息队列三种实现

### 10.1 List 阻塞队列（最简单）

```java
// 生产者
redisTemplate.opsForList().leftPush("queue:order", orderJson);

// 消费者（独立线程循环）
@Component
@RequiredArgsConstructor
public class OrderConsumer {

    private final RedisTemplate<String, Object> redisTemplate;

    @PostConstruct
    public void consume() {
        Executors.newSingleThreadExecutor().submit(() -> {
            while (!Thread.currentThread().isInterrupted()) {
                // BRPOP：阻塞 5 秒，拿不到再循环（避免空转）
                Object msg = redisTemplate.opsForList()
                        .rightPop("queue:order", Duration.ofSeconds(5));
                if (msg != null) {
                    handle(msg);
                }
            }
        });
    }
}
```

> 缺点：无 ACK 机制（pop 后崩溃消息丢失）、无多消费者组。对可靠性有要求请用 Stream。

### 10.2 Pub/Sub 发布订阅

```java
// 配置监听容器
@Configuration
public class PubSubConfig {

    @Bean
    public RedisMessageListenerContainer container(RedisConnectionFactory factory,
                                                   MessageListenerAdapter listener) {
        RedisMessageListenerContainer container = new RedisMessageListenerContainer();
        container.setConnectionFactory(factory);
        container.addMessageListener(listener, new PatternTopic("channel:notify"));
        return container;
    }

    @Bean
    public MessageListenerAdapter listener(NotifySubscriber subscriber) {
        // 指定订阅者的处理方法名
        return new MessageListenerAdapter(subscriber, "onMessage");
    }
}

@Component
public class NotifySubscriber {
    public void onMessage(String message, String channel) {
        System.out.println("收到频道 " + channel + " 的消息: " + message);
    }
}

// 发布
redisTemplate.convertAndSend("channel:notify", "订单已支付");
```

> 缺点：消息不持久化，订阅者不在线就丢。适用：配置变更广播、在线状态通知等允许丢失的场景。

### 10.3 Stream 消费组（可靠，Redis 5.0+）

```java
// 1. 创建消费组（key 不存在则自动创建）
// XGROUP CREATE stream:order group1 0 MKSTREAM
try {
    redisTemplate.opsForStream().createGroup("stream:order", "group1");
} catch (RedisSystemException e) {
    // BUSYGROUP：组已存在，忽略
}

// 2. 生产者追加消息（XADD）
Map<String, String> body = Map.of("orderId", "1001", "amount", "99.00");
RecordId recordId = redisTemplate.opsForStream()
        .add(StreamRecords.mapBacked(body).withStreamKey("stream:order"));

// 3. 消费者组读取（XREADGROUP），阻塞 2 秒
@SuppressWarnings("unchecked")
List<MapRecord<String, Object, Object>> records = redisTemplate.opsForStream().read(
        Consumer.from("group1", "consumer-1"),
        StreamReadOptions.empty().count(10).block(Duration.ofSeconds(2)),
        StreamOffset.create("stream:order", ReadOffset.lastConsumed(">")));

// 4. 处理成功后 ACK
if (records != null) {
    for (MapRecord<String, Object, Object> record : records) {
        handle(record.getValue());
        redisTemplate.opsForStream().acknowledge("stream:order", "group1", record.getId());
    }
}

// 5. 补偿：读取未 ACK 的挂起消息（处理消费者崩溃）
List<MapRecord<String, Object, Object>> pending = redisTemplate.opsForStream().read(
        Consumer.from("group1", "consumer-1"),
        StreamOffset.create("stream:order", ReadOffset.from("0")));
```

---

## 十一、延迟队列

> 原理：ZSet 的 score 存执行时间戳，后台线程轮询到期任务。

```java
@Component
@RequiredArgsConstructor
public class DelayQueueService {

    private final RedisTemplate<String, Object> redisTemplate;
    private static final String DELAY_KEY = "delay:task";

    /** 投递延迟任务 */
    public void submit(String taskId, String payload, Duration delay) {
        long executeAt = System.currentTimeMillis() + delay.toMillis();
        redisTemplate.opsForZSet().add(DELAY_KEY, taskId + "|" + payload, executeAt);
    }

    /** 轮询消费（Scheduled 每秒执行） */
    @Scheduled(fixedDelay = 1000)
    public void poll() {
        long now = System.currentTimeMillis();
        Set<Object> dueTasks = redisTemplate.opsForZSet()
                .rangeByScore(DELAY_KEY, 0, now, 0, 100);
        if (dueTasks == null || dueTasks.isEmpty()) {
            return;
        }
        for (Object task : dueTasks) {
            // 先删后处理：删除成功才处理，保证多实例下只有一个实例执行
            Long removed = redisTemplate.opsForZSet().remove(DELAY_KEY, task);
            if (removed != null && removed > 0) {
                execute(task);  // 如：关闭超时未支付订单
            }
        }
    }
}
```

**典型应用**：30 分钟未支付自动关单、定时提醒、失败重试。

---

## 十二、Spring Session 会话共享

> 多实例部署时，将 Session 存到 Redis，实现登录态共享。

```xml
<dependency>
    <groupId>org.springframework.session</groupId>
    <artifactId>spring-session-data-redis</artifactId>
</dependency>
```

```yaml
spring:
  session:
    store-type: redis
    timeout: 30m
    redis:
      namespace: myapp:session
      flush-mode: on-save
```

**零代码侵入**：引入依赖 + 配置即生效，`HttpSession` 的读写自动走 Redis。

```java
@PostMapping("/login")
public Result login(HttpSession session, @RequestBody LoginForm form) {
    session.setAttribute("userId", 1001L);  // 自动写入 Redis
    return Result.ok();
}
```

**常用扩展**：单用户单端登录（踢出旧会话）——登录时删除该用户旧 sessionId：

```java
@RequiredArgsConstructor
public class SessionService {
    private final RedisIndexedSessionRepository sessionRepository;

    public void kickOutOtherSessions(Long userId) {
        Map<String, ? extends Session> sessions =
                sessionRepository.findByPrincipalName(userId.toString());
        sessions.keySet().forEach(sessionRepository::deleteById);
    }
}
```

---

## 十三、高级数据结构场景

### 13.1 Bitmap：用户签到

```java
// 签到：key = sign:userId:yyyyMM，offset = 第几天
public void sign(Long userId, LocalDate date) {
    String key = "sign:" + userId + ":" + date.format(DateTimeFormatter.ofPattern("yyyyMM"));
    redisTemplate.opsForValue().setBit(key, date.getDayOfMonth() - 1, true);
}

// 统计当月签到天数
public Long signCount(Long userId, String yearMonth) {
    String key = "sign:" + userId + ":" + yearMonth;
    return redisTemplate.execute((RedisCallback<Long>) conn ->
            conn.stringCommands().bitCount(key.getBytes()));
}

// 判断某天是否签到
public Boolean isSigned(Long userId, LocalDate date) {
    String key = "sign:" + userId + ":" + date.format(DateTimeFormatter.ofPattern("yyyyMM"));
    return redisTemplate.opsForValue().getBit(key, date.getDayOfMonth() - 1);
}
```

> 1 亿用户每人每天 1 bit，一年签到数据仅约 4GB——Bitmap 是签到/在线状态场景的性价比之王。

### 13.2 HyperLogLog：UV 统计

```java
// 记录 UV（误差约 0.81%，内存固定 12KB）
redisTemplate.opsForHyperLogLog().add("uv:page:home:20260806", "user-1001", "user-1002");

// 统计 UV
Long uv = redisTemplate.opsForHyperLogLog().size("uv:page:home:20260806");

// 合并多天的 UV（算周活/月活）
redisTemplate.opsForHyperLogLog().union("uv:week",
        "uv:page:home:20260806", "uv:page:home:20260807");
```

> 需要精确去重计数（不允许误差）时用 Set；海量数据允许微小误差时 HyperLogLog 完胜。

### 13.3 GEO：附近的人/门店

```java
// 录入位置
redisTemplate.opsForGeo().add("geo:shop",
        new Point(116.404, 39.915), "shop-1001");  // 北京坐标

// 查询指定坐标 5km 内的门店
Circle circle = new Circle(new Point(116.40, 39.90),
        new Distance(5, Metrics.KILOMETERS));
GeoResults<RedisGeoCommands.GeoLocation<Object>> results =
        redisTemplate.opsForGeo().radius("geo:shop", circle);

// 计算两个门店距离
Distance distance = redisTemplate.opsForGeo()
        .distance("geo:shop", "shop-1001", "shop-1002", Metrics.KILOMETERS);
```

---

## 十四、Lua 脚本与原子操作

> 多步 Redis 操作必须保证原子性时（如"检查库存再扣减"），用 Lua 脚本——Redis 执行脚本期间不会被其他命令打断。

```java
// 场景：库存扣减（防超卖）
private static final String DEDUCT_STOCK_SCRIPT = """
        local stock = tonumber(redis.call('get', KEYS[1]) or '-1')
        if stock <= 0 then
            return -1  -- 库存不足
        end
        redis.call('decr', KEYS[1])
        return stock - 1  -- 返回剩余库存
        """;

public long deductStock(Long skuId) {
    Long remaining = stringRedisTemplate.execute(
            new DefaultRedisScript<>(DEDUCT_STOCK_SCRIPT, Long.class),
            List.of("stock:" + skuId));
    if (remaining == null || remaining < 0) {
        throw new BizException("库存不足");
    }
    return remaining;
}
```

**脚本管理建议**：

```java
// 复杂脚本放 resources/lua/ 目录，启动时加载
@Bean
public RedisScript<Long> deductStockScript() throws IOException {
    String script = new String(
            new ClassPathResource("lua/deduct_stock.lua").getInputStream().readAllBytes(),
            StandardCharsets.UTF_8);
    return new DefaultRedisScript<>(script, Long.class);
}
```

---

## 十五、管道与批量操作

> 批量操作时，Pipeline 把 N 次网络往返压缩成 1 次，性能提升可达 10 倍以上。

```java
// 反例：循环单条写入 = 1000 次网络 RTT
for (int i = 0; i < 1000; i++) {
    redisTemplate.opsForValue().set("k" + i, "v" + i);
}

// 正例：Pipeline 一次往返
redisTemplate.executePipelined((RedisCallback<Object>) conn -> {
    StringRedisConnection stringConn = (StringRedisConnection) conn;
    for (int i = 0; i < 1000; i++) {
        stringConn.set("k" + i, "v" + i);
    }
    return null;
});

// 批量读取
List<Object> results = redisTemplate.executePipelined((RedisCallback<Object>) conn -> {
    StringRedisConnection stringConn = (StringRedisConnection) conn;
    for (int i = 0; i < 1000; i++) {
        stringConn.get("k" + i);
    }
    return null;
});
```

**注意事项**：
- Pipeline 中的命令是**批量发送、逐个执行**，不保证原子性（要原子性用 Lua）
- 单次 Pipeline 命令数量建议控制在几千以内，过大拆分批
- 优先用 `MSET`/`MGET`/`HMSET` 等原生批量命令，它们本身就是原子的

---

## 十六、事务

```java
// RedisTemplate 事务模式（乐观锁 WATCH + MULTI/EXEC）
List<Object> results = redisTemplate.execute(new SessionCallback<>() {
    @Override
    public List<Object> execute(RedisOperations operations) {
        operations.watch("account:a");               // 监视：被改则事务失败
        Object balance = operations.opsForValue().get("account:a");
        operations.multi();                          // 开启事务
        operations.opsForValue().decrement("account:a", 100);
        operations.opsForValue().increment("account:b", 100);
        return operations.exec();                    // 提交；若 watched key 被改返回 null
    }
});
if (results == null) {
    // 事务失败：余额被并发修改，重试
}
```

> ⚠️ 注意：Redis 事务**不支持回滚**，与数据库事务语义不同。事务中不建议放查询操作（入队时不执行，exec 才返回）。需要事务隔离时配合 `@Transactional` + `RedisConnectionUtils` 绑定连接，或优先用 Lua 脚本代替。

---

## 十七、哨兵与集群配置

### 17.1 哨兵模式（高可用，主从自动切换）

```yaml
spring:
  data:
    redis:
      sentinel:
        master: mymaster
        nodes:
          - 192.168.1.101:26379
          - 192.168.1.102:26379
          - 192.168.1.103:26379
      password: yourpassword
```

### 17.2 集群模式（数据分片，水平扩展）

```yaml
spring:
  data:
    redis:
      cluster:
        nodes:
          - 192.168.1.101:7001
          - 192.168.1.102:7002
          - 192.168.1.103:7003
        max-redirects: 3     # 集群重定向最大次数
      password: yourpassword
```

**集群模式注意事项**：
- 多 key 操作（MGET、事务、Lua）要求所有 key 在**同一 slot** → 用 hash tag 强制同槽：`{user1001}.profile`、`{user1001}.orders`
- Pipeline 跨节点会受限，需按 slot 分组
- 客户端故障转移时可能出现短暂 `CLUSTERDOWN`，业务需重试

### 17.3 读写分离（Lettuce 从节点读）

```java
@Bean
public LettuceClientConfigurationBuilderCustomizer readFromReplica() {
    return builder -> builder.readFrom(ReadFrom.REPLICA_PREFERRED);  // 优先从节点读
}
```

> 适用读多写少且能接受毫秒级主从延迟的场景。注意：从节点数据可能滞后，强一致读仍走主节点。

---

## 十八、监控与运维

### 18.1 Spring Boot Actuator 指标

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-actuator</artifactId>
</dependency>
<dependency>
    <groupId>io.micrometer</groupId>
    <artifactId>micrometer-registry-prometheus</artifactId>
</dependency>
```

```yaml
management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics,prometheus
  endpoint:
    health:
      show-details: always
```

访问 `/actuator/health` 可看到 Redis 连通性状态；配合 Prometheus + Grafana 监控连接数、命中率。

### 18.2 自定义缓存命中率统计

```java
@Component
@RequiredArgsConstructor
public class CacheMetrics {

    private final MeterRegistry registry;
    private final AtomicLong hits = new AtomicLong();
    private final AtomicLong misses = new AtomicLong();

    @PostConstruct
    public void init() {
        Gauge.builder("cache.hit.ratio", this, CacheMetrics::hitRatio)
                .register(registry);
    }

    public void onHit() { hits.incrementAndGet(); }
    public void onMiss() { misses.incrementAndGet(); }

    public double hitRatio() {
        long total = hits.get() + misses.get();
        return total == 0 ? 0 : (double) hits.get() / total;
    }
}
```

### 18.3 线上排查常用命令

```bash
# 连接后执行
INFO memory            # 内存使用：used_memory_human、mem_fragmentation_ratio
INFO stats             # 命中率：keyspace_hits / keyspace_misses
SLOWLOG GET 10         # 慢查询
CLIENT LIST            # 当前连接（发现异常 IP）
CONFIG GET maxmemory*  # 内存与淘汰策略
DBSIZE                 # key 总量
```

---

## 十九、最佳实践与常见坑

### 19.1 Key 设计规范

```
格式：业务名:模块:唯一标识[:子属性]
示例：
  mall:user:1001              用户信息
  mall:order:20260806:detail  订单详情
  mall:stock:sku:888          库存

规则：
✅ 冒号分层、见名知意、统一小写
✅ 控制长度（太长浪费内存，太短可读性差）
❌ 不要包含空格、换行
❌ 不要一个实例混存多个系统（用 database 或独立实例隔离）
```

### 19.2 高危操作清单

| 操作 | 风险 | 替代方案 |
|---|---|---|
| `redisTemplate.keys("*")` | 全量扫描，阻塞主线程 | `scan()` 渐进式遍历 |
| `FLUSHALL` / `FLUSHDB` | 清库 | 生产禁用：`rename-command FLUSHALL ""` |
| `HGETALL` 大 hash | 一次拉全量，阻塞 | `HSCAN` 分批 |
| `SMEMBERS` 大集合 | 同上 | `SSCAN` |
| Pipeline 一次塞几十万命令 | 客户端/服务端内存暴涨 | 分批，每批几千 |

### 19.3 大 Key 与热 Key

**大 Key**（如 10 万元素的 List、5MB 的 String）：
- 危害：网络阻塞、内存倾斜、删除时阻塞主线程（`UNLINK` 异步删除代替 `DEL`）
- 发现：`redis-cli --bigkeys`、`MEMORY USAGE key`
- 治理：拆分（大 hash 拆成 `user:1001:base` / `user:1001:ext`）、压缩、换数据结构

**热 Key**（如秒杀商品库存）：
- 发现：`redis-cli --hotkeys`（需 LFU 策略）、监控 QPS
- 治理：本地缓存兜底、key 拆分（`stock:sku:1:a`、`stock:sku:1:b` 分散压力，汇总读取）

### 19.4 序列化与类型转换陷阱

```java
// 坑：GenericJackson2 存 Long，取出来可能是 Integer（数值小时）
Long val = (Long) redisTemplate.opsForValue().get("count");  // 可能 ClassCastException

// 对策：数值计数统一用 StringRedisTemplate + increment 系列
// 或取出时用 Number 接收再转换
Number num = (Number) redisTemplate.opsForValue().get("count");
long val = num.longValue();
```

### 19.5 上线前检查清单

- [ ] RedisTemplate 已配置 String key + JSON value 序列化
- [ ] 所有缓存 key 都设置了 TTL（防止内存无限增长）
- [ ] TTL 加了随机抖动（防雪崩）
- [ ] 空值/布隆过滤器防穿透
- [ ] 热点接口有互斥锁或逻辑过期防击穿
- [ ] 连接池参数按业务量调整
- [ ] `maxmemory` 已设置且配置了淘汰策略
- [ ] 生产环境禁用 `KEYS`/`FLUSHALL` 等高危命令
- [ ] 密码 + 内网访问 + 安全组限制来源 IP
- [ ] 接入了健康检查与监控告警

---

## 二十、高频业务场景实战

### 20.1 短信 / 邮箱验证码

```java
@Service
@RequiredArgsConstructor
public class CaptchaService {

    private final StringRedisTemplate redis;

    private static final Duration CAPTCHA_TTL = Duration.ofMinutes(5);
    private static final Duration SEND_INTERVAL = Duration.ofMinutes(1);

    /** 发送验证码：带 60 秒防重复发送限制 */
    public void sendCaptcha(String phone) {
        String limitKey = "captcha:limit:" + phone;
        // setIfAbsent 成功 = 距离上次发送超过 1 分钟
        if (!Boolean.TRUE.equals(redis.opsForValue()
                .setIfAbsent(limitKey, "1", SEND_INTERVAL))) {
            throw new BizException("发送太频繁，请 1 分钟后重试");
        }
        String code = String.valueOf(ThreadLocalRandom.current().nextInt(100000, 999999));
        redis.opsForValue().set("captcha:" + phone, code, CAPTCHA_TTL);
        smsClient.send(phone, code);  // 调用短信服务商
    }

    /** 校验：验证成功立即删除（一次性） */
    public boolean verify(String phone, String inputCode) {
        String key = "captcha:" + phone;
        String code = redis.opsForValue().get(key);
        if (code != null && code.equals(inputCode)) {
            redis.delete(key);
            return true;
        }
        return false;
    }
}
```

### 20.2 Token 登录鉴权（无 Session 方案）

```java
// 登录：生成 token，用户信息存 Redis
public String login(String username, String password) {
    User user = authService.check(username, password);
    String token = UUID.randomUUID().toString().replace("-", "");
    // key: login:token:{token}，value: 用户信息，TTL 2 小时
    redisTemplate.opsForValue().set("login:token:" + token, user, Duration.ofHours(2));
    // 反向索引：实现"单端登录踢人"（覆盖旧 token）
    redisTemplate.opsForValue().set("login:user:" + user.getId(), token, Duration.ofHours(2));
    return token;
}

// 拦截器：校验 token 并自动续期（活跃用户不掉线）
public User checkToken(String token) {
    String key = "login:token:" + token;
    User user = (User) redisTemplate.opsForValue().get(key);
    if (user == null) {
        throw new BizException("登录已过期");
    }
    redisTemplate.expire(key, Duration.ofHours(2));  // 滑动续期
    return user;
}

// 登出
public void logout(String token) {
    redisTemplate.delete("login:token:" + token);
}
```

### 20.3 全局唯一 ID 生成（订单号）

```java
/** 利用 INCR 原子自增生成趋势递增的唯一 ID：前缀 + 日期 + 序列号 */
public String generateOrderNo(String bizPrefix) {
    String date = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
    String key = "id:gen:" + bizPrefix + ":" + date;
    Long seq = stringRedisTemplate.opsForValue().increment(key);
    if (seq != null && seq == 1) {
        stringRedisTemplate.expire(key, Duration.ofDays(2));  // 首次设置过期
    }
    // 如：ORD20260806000001（每日从 1 开始，6 位补齐）
    return bizPrefix + date + String.format("%06d", seq);
}
```

> 优势：比 UUID 短、趋势递增（利于 DB 索引）、可读性强、支持分业务独立计数。QPS 要求极高时可改用号段模式（一次 INCRBY 100 缓存到本地）。

### 20.4 防重复提交（幂等）

```java
/** 接口幂等：同一用户相同请求 N 秒内只处理一次 */
public boolean checkIdempotent(String userId, String requestFingerprint) {
    String key = "idem:" + userId + ":" + DigestUtils.md5DigestAsHex(
            requestFingerprint.getBytes(StandardCharsets.UTF_8));
    return Boolean.TRUE.equals(redisTemplate.opsForValue()
            .setIfAbsent(key, "processing", Duration.ofSeconds(10)));
}

// 使用：进入业务方法前调用，返回 false 直接拒绝
if (!checkIdempotent(userId, requestBody.toString())) {
    throw new BizException("请勿重复提交");
}
```

### 20.5 秒杀下单完整链路（综合案例）

```
① 秒杀开始前提早把库存预热到 Redis：stock:sku:1001 = 100
② 用户请求 → 限流（第八章）→ 防重（20.4）
③ Lua 脚本原子扣减 Redis 库存（第十四章），库存不足直接返回失败
④ 扣减成功 → 发 MQ 异步创建订单（DB 落库 + 扣真实库存）
⑤ Redis 记录已购买用户 Set（seckill:bought:1001），防一人多单
```

```java
private static final String SECKILL_SCRIPT = """
        -- KEYS[1]: 库存key  KEYS[2]: 已购用户集合key  ARGV[1]: 用户id
        if redis.call('sismember', KEYS[2], ARGV[1]) == 1 then
            return -2  -- 重复购买
        end
        local stock = tonumber(redis.call('get', KEYS[1]) or '-1')
        if stock <= 0 then
            return -1  -- 售罄
        end
        redis.call('decr', KEYS[1])
        redis.call('sadd', KEYS[2], ARGV[1])
        return 1  -- 成功
        """;

public String seckill(Long skuId, Long userId) {
    Long result = stringRedisTemplate.execute(
            new DefaultRedisScript<>(SECKILL_SCRIPT, Long.class),
            List.of("stock:sku:" + skuId, "seckill:bought:" + skuId),
            userId.toString());
    if (result == null || result == -2) throw new BizException("每人限购一件");
    if (result == -1) throw new BizException("已售罄");
    mqProducer.sendCreateOrder(skuId, userId);  // 异步下单
    return "抢购成功，订单生成中";
}
```

---

## 二十一、多 Redis 数据源配置

> 场景：缓存和分布式锁分别用不同 Redis 实例，或读写不同集群。需要关闭自动装配，手动声明多套 ConnectionFactory / Template。

```yaml
app:
  redis:
    cache:
      host: 192.168.1.10
      port: 6379
      password: pass1
    lock:
      host: 192.168.1.20
      port: 6379
      password: pass2
```

```java
@Configuration
public class MultiRedisConfig {

    @Bean
    @Primary   // 主数据源，防止其他自动装配注入歧义
    public RedisConnectionFactory cacheFactory(
            @Value("${app.redis.cache.host}") String host,
            @Value("${app.redis.cache.port}") int port,
            @Value("${app.redis.cache.password}") String password) {
        RedisStandaloneConfiguration config = new RedisStandaloneConfiguration(host, port);
        config.setPassword(password);
        return new LettuceConnectionFactory(config);
    }

    @Bean
    public RedisConnectionFactory lockFactory(
            @Value("${app.redis.lock.host}") String host,
            @Value("${app.redis.lock.port}") int port,
            @Value("${app.redis.lock.password}") String password) {
        RedisStandaloneConfiguration config = new RedisStandaloneConfiguration(host, port);
        config.setPassword(password);
        return new LettuceConnectionFactory(config);
    }

    @Bean
    @Primary
    public RedisTemplate<String, Object> cacheRedisTemplate(
            @Qualifier("cacheFactory") RedisConnectionFactory factory) {
        return buildTemplate(factory);
    }

    @Bean
    public RedisTemplate<String, Object> lockRedisTemplate(
            @Qualifier("lockFactory") RedisConnectionFactory factory) {
        return buildTemplate(factory);
    }

    /** 抽取公共方法：序列化配置同第三章 */
    private RedisTemplate<String, Object> buildTemplate(RedisConnectionFactory factory) {
        RedisTemplate<String, Object> template = new RedisTemplate<>();
        template.setConnectionFactory(factory);
        StringRedisSerializer keySerializer = new StringRedisSerializer();
        template.setKeySerializer(keySerializer);
        template.setHashKeySerializer(keySerializer);
        GenericJackson2JsonRedisSerializer valueSerializer =
                new GenericJackson2JsonRedisSerializer();
        template.setValueSerializer(valueSerializer);
        template.setHashValueSerializer(valueSerializer);
        template.afterPropertiesSet();
        return template;
    }
}
```

```java
// 使用时用 @Qualifier 指定
public BizService(@Qualifier("cacheRedisTemplate") RedisTemplate<String, Object> cacheRedis,
                  @Qualifier("lockRedisTemplate") RedisTemplate<String, Object> lockRedis) { }
```

> ⚠️ 关闭默认装配避免冲突：排除 `RedisAutoConfiguration` 和 `RedisRepositoriesAutoConfiguration`，或保证主数据源加 `@Primary`。

---

## 二十二、集成测试（Testcontainers）

> 不推荐 embedded-redis（多年不维护，不支持 Redis 6+ 协议）。用 Testcontainers 起一个真实 Redis 容器做集成测试。

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-testcontainers</artifactId>
    <scope>test</scope>
</dependency>
<dependency>
    <groupId>org.testcontainers</groupId>
    <artifactId>testcontainers</artifactId>
    <scope>test</scope>
</dependency>
```

```java
@SpringBootTest
@Testcontainers
class CacheServiceTest {

    @Container
    @ServiceConnection   // Spring Boot 3.1+ 自动把容器连接信息注入配置
    static GenericContainer<?> redis =
            new GenericContainer<>(DockerImageName.parse("redis:7-alpine"))
                    .withExposedPorts(6379);

    @Autowired
    private StringRedisTemplate redisTemplate;

    @Test
    void testSetAndGet() {
        redisTemplate.opsForValue().set("test:key", "value", Duration.ofMinutes(1));
        assertEquals("value", redisTemplate.opsForValue().get("test:key"));
    }
}
```

> 需要本机装有 Docker。无法使用 Docker 的环境可降级方案：连一个测试专用 Redis 实例（注意隔离 database 并测试后清理）。

---

## 二十三、附录：完整项目结构参考

```
src/main/java/com/example/
├── config/
│   ├── RedisConfig.java            # RedisTemplate 序列化配置
│   ├── CacheConfig.java            # CacheManager 多缓存名 TTL 配置
│   └── PubSubConfig.java           # 发布订阅监听容器
├── annotation/
│   └── DistributedLock.java        # 分布式锁注解
├── aspect/
│   └── DistributedLockAspect.java  # 锁 AOP 切面
├── service/
│   ├── CacheService.java           # 通用缓存封装（含穿透/击穿防护）
│   ├── RankService.java            # 排行榜
│   ├── DelayQueueService.java      # 延迟队列
│   └── RateLimitService.java       # 限流
├── mq/
│   ├── StreamProducer.java         # Stream 生产者
│   └── StreamConsumer.java         # Stream 消费组消费者
└── util/
    └── RedisKeyConstants.java      # key 前缀统一管理

src/main/resources/
├── application.yml                 # Redis 连接与池配置
└── lua/
    ├── deduct_stock.lua            # 扣库存脚本
    └── sliding_window.lua          # 滑动窗口限流脚本
```

**通用 Redis 工具类封装示例：**

```java
@Component
@RequiredArgsConstructor
public class RedisCache {

    private final RedisTemplate<String, Object> redisTemplate;

    public void set(String key, Object value, Duration ttl) {
        redisTemplate.opsForValue().set(key, value, ttl);
    }

    @SuppressWarnings("unchecked")
    public <T> T get(String key) {
        return (T) redisTemplate.opsForValue().get(key);
    }

    /** 读穿缓存：带空值防穿透 + 随机 TTL 防雪崩 */
    public <T> T getOrLoad(String key, Duration baseTtl, Supplier<T> loader, Class<T> type) {
        Object cached = redisTemplate.opsForValue().get(key);
        if (cached != null) {
            return "NULL".equals(cached) ? null : (T) cached;
        }
        T data = loader.get();
        long ttl = baseTtl.toSeconds() + ThreadLocalRandom.current().nextInt(300);
        redisTemplate.opsForValue().set(key,
                data == null ? "NULL" : data, Duration.ofSeconds(ttl));
        return data;
    }

    public boolean delete(String... keys) {
        redisTemplate.delete(List.of(keys));
        return true;
    }

    public boolean tryLock(String key, Duration expire) {
        return Boolean.TRUE.equals(
                redisTemplate.opsForValue().setIfAbsent("lock:" + key, "1", expire));
    }
}
```

---

*本文档基于 Spring Boot 3.x / Spring Data Redis 3.x / Lettuce 编写，示例代码可直接用于生产项目（请按业务调整参数）。*
