---
title: 什么是DashScope
date: '2025-07-08 09:30:00'
updated: '2026-01-20 09:30:00'
description: >-
  什么是 DashScope（百炼）：阿里云一站式大模型服务平台，以 MaaS 模式让开发者通过 API
  低成本接入通义千问等模型，介绍模型广场（千问、万相、听悟、视觉与 Embedding）、统一 RESTful API 与多语言
  SDK，以及企业级安全可靠性。
keywords: 'DashScope,百炼,通义千问,MaaS,阿里云'
categories:
  - AI
tags:
  - DashScope
  - 百炼
  - LLM
comments: true
abbrlink: 883e026c
---


DashScope（百炼） 是阿里云推出的一站式大模型服务平台。它的核心目标是让开发者和企业能够方便、低成本地接入和应用各种前沿的人工智能大模型（AI Large Models），尤其是阿里自研的通义千问（Qwen） 系列大模型。

## 1.2 主要特点与核心价值

### 1.2.1 模型即服务 ([MaaS](https://zhida.zhihu.com/search?content_id=263030437&content_type=Article&match_order=1&q=MaaS&zd_token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJ6aGlkYV9zZXJ2ZXIiLCJleHAiOjE3Njc1NzU4NDAsInEiOiJNYWFTIiwiemhpZGFfc291cmNlIjoiZW50aXR5IiwiY29udGVudF9pZCI6MjYzMDMwNDM3LCJjb250ZW50X3R5cGUiOiJBcnRpY2xlIiwibWF0Y2hfb3JkZXIiOjEsInpkX3Rva2VuIjpudWxsfQ.iIr7MXvgQ5Bv9qEBxwm57uIUnLPabYQqjKsoKSW4bDM&zhida_source=entity) - Model as a Service)

开发者无需关心大模型背后庞大的计算基础设施（如GPU集群）、复杂的训练流程和部署工作。只需通过简单的API调用，就能获得最先进的AI能力，按使用量付费，极大地降低了使用门槛和成本。

### **1.2.2 丰富的模型库**

DashScope不仅仅提供一种模型，它提供了一个模型广场，集成了多种功能的模型：

**通义千问（Qwen）**：核心的文本生成与对话大模型，有不同规格的版本（如超大规模、高性能、轻量化版本），用于聊天、创作、编程、逻辑推理等。

**[通义万相](https://zhida.zhihu.com/search?content_id=263030437&content_type=Article&match_order=1&q=通义万相&zd_token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJ6aGlkYV9zZXJ2ZXIiLCJleHAiOjE3Njc1NzU4NDAsInEiOiLpgJrkuYnkuIfnm7giLCJ6aGlkYV9zb3VyY2UiOiJlbnRpdHkiLCJjb250ZW50X2lkIjoyNjMwMzA0MzcsImNvbnRlbnRfdHlwZSI6IkFydGljbGUiLCJtYXRjaF9vcmRlciI6MSwiemRfdG9rZW4iOm51bGx9.hzzwcS7ZU1OH4ftdDI-aMEOoArtMj0LHwvRrwXZ6mqY&zhida_source=entity)**：多模态生成模型，支持**文生图、图生图、风格迁移**等AIGC功能。

**[通义听悟](https://zhida.zhihu.com/search?content_id=263030437&content_type=Article&match_order=1&q=通义听悟&zd_token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJ6aGlkYV9zZXJ2ZXIiLCJleHAiOjE3Njc1NzU4NDAsInEiOiLpgJrkuYnlkKzmgp8iLCJ6aGlkYV9zb3VyY2UiOiJlbnRpdHkiLCJjb250ZW50X2lkIjoyNjMwMzA0MzcsImNvbnRlbnRfdHlwZSI6IkFydGljbGUiLCJtYXRjaF9vcmRlciI6MSwiemRfdG9rZW4iOm51bGx9.pLAK_sj2_TlbrwU9Up9dEJkbGZ2TKljdMZ17bbcfjMs&zhida_source=entity)**：语音处理模型，支持**语音识别（ASR）** 和**语音合成（TTS）**。

**视觉AI模型**：提供如目标检测、图像分割、人脸识别等传统计算机视觉能力。

**Embedding模型**：将文本转换为数值向量，用于搜索、推荐和聚类等任务。

### **1.2.3 统一的API接口**

无论使用哪种模型，开发者都可以通过风格一致的[RESTful API](https://zhida.zhihu.com/search?content_id=263030437&content_type=Article&match_order=1&q=RESTful+API&zd_token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJ6aGlkYV9zZXJ2ZXIiLCJleHAiOjE3Njc1NzU4NDAsInEiOiJSRVNUZnVsIEFQSSIsInpoaWRhX3NvdXJjZSI6ImVudGl0eSIsImNvbnRlbnRfaWQiOjI2MzAzMDQzNywiY29udGVudF90eXBlIjoiQXJ0aWNsZSIsIm1hdGNoX29yZGVyIjoxLCJ6ZF90b2tlbiI6bnVsbH0.oaxQxVX7Hzd9ztm-9mZwcJSWenmpeVo7Oum8kXRUBkw&zhida_source=entity)进行调用，简化了开发流程。阿里云还提供了多种语言的SDK（如Python, Java），让集成变得更加容易。

### **1.2.4 安全、可靠与企业级支持**

作为阿里云的产品，DashScope继承了阿里云在数据安全、合规性、高可用性和弹性伸缩方面的优势。这对于企业用户至关重要。
