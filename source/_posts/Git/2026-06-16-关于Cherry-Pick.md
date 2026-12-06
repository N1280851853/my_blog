---
title: 关于Cherry-Pick
date: '2026-06-16 09:00:00'
updated: '2026-06-24 09:00:00'
description: >-
  记录一次真实工作场景：accept 分支代码暂不能上线，需向 master 摘取指定提交，却因本地工作区不干净被 cherry-pick 拒绝；通过
  stash push -u 贮藏现场、切换分支 pull 后摘取、再 stash pop --index 恢复的完整步骤。
keywords: 'Git,cherry-pick,stash,分支管理'
categories:
  - Git
tags:
  - Git
  - cherry-pick
comments: true
abbrlink: 4042177d
---

2026/06/16

## 场景：

今天在工作中遇到一个场景，就是项目有两个分支，一个accept，一个master，由于accept分支的代码有些暂时不能上线，所以只能进行[Cherry-pick](https://git-scm.com/docs/git-cherry-pick/zh_HANS-CN),无法直接进行[Merge](https://git-scm.com/docs/git-merge/zh_HANS-CN)，

## 问题：

但是由于我本地accept代码仓库不是很干净，有已暂存的新文件、未暂存的修改、还有很多未跟踪文件，如果直接进行Cherry-pick的话会提示如下错误：

```
your local changes would be overwritten by cherry-pick.
hint: commit your changes or stash them to proceed.
```

## 解决方法

需要先将本地更改全部先暂存起来，注意这里的暂存不是[add](https://git-scm.com/docs/git-add/zh_HANS-CN)而是[stash](https://git-scm.com/docs/git-stash/zh_HANS-CN),具体步骤如下：

1. 先在accept分支下执行以下命令，将脏文件都贮藏一下：

> ```powershell
> git stash push -u -m "wip accept before cherry-pick to master"
> ```

2. 然后[checkout](https://git-scm.com/docs/git-checkout/zh_HANS-CN)切换到master分支上：

> ```powershell
> git checkout master
> ```

3. 使用[pull](https://git-scm.com/docs/git-pull/zh_HANS-CN)命令把远端分支的最新提交拉到本地，并尝试合并到你当前分支：

> ```powershell
> git pull
> ```

4. 进行cherry-pick:
5. 完成之后checkout切换到accept分支

> ```powershell
> git checkout accept
> ```

6. 恢复现场：

> ```powershell
> git stash pop --index
> ```
