---
title: pull与fetch的区别
date: '2026-06-17 09:00:00'
updated: '2026-06-17 09:00:00'
description: >-
  辨析 git fetch 与 git pull 的行为差异：fetch 只下载远端更新不改工作区，pull 等价于 fetch 加 merge
  会立即合并；配合示例说明如何先用 fetch 查看差异再手动合并，给出日常协作中更稳妥的用法建议。
keywords: 'Git,fetch,pull,merge,远程仓库'
categories:
  - Git
tags:
  - Git
  - 远程仓库
comments: true
abbrlink: b07541fd
---

`git fetch`：只下载远端更新，不改你当前代码

`git pull`：下载后直接合并，工作区可能立刻变化

可以理解为：

> ```powershell
> git pull = git fetch + git merge
> ```

例子：

你当前在 `master`，远端 `origin/master` 有新提交。

执行 `git fetch` 后：

- 本地会知道远端有新提交
- `origin/master` 会更新
- 你当前 `master` 不变
- 工作区文件不变

这时你可以先看差异：

```powershell
git log --oneline master..origin/master
git diff master origin/master
```

执行 `git pull` 后：

- 先取回远端更新
- 再把远端更新合并进当前 `master`
- 你的当前分支和工作区可能马上发生变化
- 如果有冲突，会直接进入冲突处理

所以一般建议：

- 想先看看远端改了什么，用 `git fetch`
- 确认没问题再自己合并，用：

> ```powershell
> git merge origin/master
> ```
