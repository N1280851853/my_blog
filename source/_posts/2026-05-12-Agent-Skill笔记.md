---
title: Agent Skill学习笔记
date: '2026-05-12 09:10:00'
updated: '2026-05-12 09:10:00'
description: >-
  Agent Skill 学习笔记：把 Skill 理解为大模型可随时翻阅的说明文档，核心机制是按需加载节省 token；进阶讲解 Reference
  条件触发资料与 Scripts 可执行代码的区别、三层渐进式披露，并对比 Skill 与 MCP 的分工——MCP 提供数据，Skill 教会模型处理数据。
keywords: 'AgentSkill,按需加载,渐进式披露,MCP'
categories:
  - AI
tags:
  - Agent
  - Skill
  - AI
comments: true
abbrlink: d4cc8de5
---

Agent Skill学习笔记

原视频地址：https://www.bilibili.com/video/BV1cGigBQE6n/?spm_id_from=333.1391.0.0&vd_source=f15f25e3d3e7b130c1daafa4a481f5f6

## 概念

简单来说Agent Skill就是大模型可以随时翻阅的**说明文档**

![](/img/posts/ai-notes/17.png)

![](/img/posts/ai-notes/18.png)

这里就体现是Agent Skill的**第一个核心机制：按需加载**，具体的指令内容，只有被模型选中后才会加载给模型去看，能节省很多token

## 高级

### Reference篇

reference其实就是可参考的详细资料，是条件触发的，不一定没次都用

![](/img/posts/ai-notes/19.png)

当我们想要在现有的skill加上一些其他功能时，例如：会议总结助手skill，当会议聊到了钱，自动标注财务合规状态，聊到合同，自动提示法务风险，无需人为再去查询。

想要让ai自动标注财务合规状态或者自动提示法务风险的话，肯定要把法务风险、财务状态等相应的规章制度发给ai，此时如果直接写入到**SKILL.md**，会导致文件过大，消耗很多token，而且也不一定真正有用（如果会议没有聊到钱或者合同）

前面已经了解到了Agent Skill是按需加载进去的



### scripts篇

就是可执行代码，且模型只会关注这个脚本的运行方法以及运行结果，至于脚本的内容，可以说是毫不关注，也就是说即使写了一万行代码所消耗的token数几乎为0





### reference与scripts的区别

**reference是被读取的**，是会被加载到模型上下文中，会消耗token的，**scripts是跑，只会被执行**，不会占用模型上下文





### 渐进式披露机制

渐进式披露（Progressive Disclosure）

在这个结构里一个有三层：

1. 元数据层，这里有所有Agent Skill的名称和描述，它们**是始终加载的**，相当于大模型里的目录

2. 指令层，对应skill.md文件除了名称和描述之外的其余部分，**只有当大模型发现用户的问题与某个Agent Skill相匹配的时候，才会去加载这一层内容**，所以称这一层为**按需加载**
3. 资源层，包含Reference和script两方面内容，相当于在按需加载的指令层基础上又按需加载





### Agent Skill VS MCP

MCP是给大模型提供数据

SKILL是教会大模型如何处理这些数据



skill更适合跑一些轻量级脚本和一些简单逻辑，在代码执行方面，skill的安全性和稳定性都不及MCP
