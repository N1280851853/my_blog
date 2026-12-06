---
title: LangGraph4j入门
date: '2025-12-11 09:00:00'
updated: '2025-12-11 09:00:00'
description: >-
  LangGraph4j 入门：以 AI 代码生成平台需要按场景搜索随机图片的需求为例，对比交给 AI 自主调用工具与标准化工作流两种方案，介绍这个 Java
  版 AI 工作流框架的核心 StateGraph 有向图、节点边状态与循环支持，可与 Langchain4j 和 Spring AI 集成。
keywords: 'LangGraph4j,StateGraph,AI工作流,Java'
categories:
  - AI
tags:
  - LangGraph4j
  - Agent
  - 工作流
comments: true
abbrlink: 73a731d5
---

[视频教程](https://www.codefather.cn/course/1948291549923344386/section/1955460523385991169?contentType=video)第十期：AI工作流（1）

[文字教程](https://www.codefather.cn/course/1948291549923344386/section/1955468615553167362)：10-AI工作流

假设目前有一个需求：在我们“Ai代码生成平台”开发的时候，生成出来的前端页面是需要填充[随机图片](https://picsum.photos/)的，我们可能希望ai在选择随机图片的时候能够更加符合场景，让生成的网站更真实一些。

## 解决方法一：

如果想要实现该需求，其实只需要提供给 AI 图片搜索工具就好，交给框架和 AI 来决定什么时候调用工具，自动执行。

但是，对于可标准化（即一定是明确的东西）的工作流程（搜集图片是在生成网站前的固定步骤，而不是说一边生成，一边看着需要哪些图片），**能标准化的建议标准化**，不要交给 AI 来自主判断，这样可以减少随机性和误差，而且还可以自主对流程进行新增、编排和优化。

## 解决方法二：LangGraph4j工作流

[LangGraph4j](https://langgraph4j.github.io/langgraph4j/) 是一个 Java 实现的开源 AI 工作流框架，它受到了 Python 版本 LangGraph 的启发，能够与 Langchain4j 和 Spring AI 无缝集成，而且这个框架还是 [开源](https://github.com/langgraph4j/langgraph4j) 的。

根据 [官方特性文档](https://langgraph4j.github.io/langgraph4j/features/)，LangGraph4j 提供了以下核心能力，我们依次来学习。

### 核心特性

#### StateGraph 工作流图

在 LangGraph4j 中，StateGraph 是主要使用的核心类，用于定义应用程序的结构。

它将复杂的 AI 工作流抽象为一个 **有向图** 的概念。每个 **节点** 代表一个具体的操作单元，比如调用 LLM 生成文本、搜索外部数据、处理用户输入等。节点之间通过 **边=** 来连接，多个节点之间通过 **状态** 来共享数据，形成了一个完整的处理流程。

和传统的有向无环图（DAG）不同，LangGraph4j 支持循环，比如一个智能体可能需要根据结果回到之前的步骤进行重试，或者需要在某个条件满足之前持续循环执行某个逻辑。

注意，使用图之前必须编译，编译过程不仅会进行基础的结构检查（比如检查是否有孤立的节点），还会定义运行时参数，创建一个不可变的、可运行的图 `CompiledGraph<S extends AgentState>`。
