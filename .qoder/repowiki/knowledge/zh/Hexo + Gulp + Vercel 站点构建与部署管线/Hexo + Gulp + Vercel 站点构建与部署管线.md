---
kind: build_system
name: Hexo + Gulp + Vercel 站点构建与部署管线
category: build_system
scope:
    - '**'
source_files:
    - package.json
    - _config.yml
    - _config.fomalhaut.yml
    - gulpfile.js
    - tools/deploy-vercel.js
    - tools/qoder-static-links.js
    - vercel.json
    - themes/fomalhaut/_config.yml
    - themes/fomalhaut/package.json
    - .github/dependabot.yml
---

## 1. 使用的系统与总体思路

该仓库是一个基于 hexo-theme-fomalhaut（源自 Butterfly）的 Hexo 博客站点根工程。构建流程以 Hexo 为渲染核心，辅以 Gulp 对产物进行二次压缩，并通过 Vercel 函数/静态托管完成发布；同时提供面向 Qoder 静态托管平台的后处理脚本。

- 渲染引擎：Hexo 6.x（package.json 中声明 hexo ^6.2.0，engines.node >= 18）
- 主题：fomalhaut（位于 themes/fomalhaut/），使用 Pug 模板、Stylus 样式、PWA Service Worker
- 构建管线：npm run build → hexo generate → node tools/qoder-static-links.js
- 开发服务器：npm run server → hexo server
- 部署命令：npm run deploy（Git 推送）、npm run deploy:vercel（Vercel 代理模式一键部署）
- 产物目录：public/（由 Hexo 生成，随后被 Gulp 压缩和 qoder 后处理）

## 2. 关键文件

- package.json：定义 Node 版本约束、Hexo 依赖、所有 Hexo 插件与 Gulp 压缩工具，暴露 build/clean/deploy/deploy:vercel/server 五个 npm scripts
- _config.yml：Hexo 站点配置，permalink 使用 posts/:abbrlink.html（crc32+hex 短链接），source_dir: source，public_dir: public，skip_render 排除第三方 JS/CSS 原文件，部署目标（git + baidu_url_submitter）
- _config.fomalhaut.yml：主题级配置，ai_chat.api_key 是 Vercel 代理模式的密钥来源之一
- gulpfile.js：三个 Gulp 任务——compress（terser 压缩 JS）、minify-css（clean-css 压缩 CSS，排除 site-inject.css 与 twikoo.css）、minify-html（htmlclean + html-minifier-terser），默认并行执行三者
- tools/deploy-vercel.js：Vercel 代理模式部署脚本，从 .ai-chat-key / DEEPSEEK_API_KEY / _config.fomalhaut.yml 读取 API Key，注入环境变量后顺序执行 hexo clean → generate → deploy
- tools/qoder-static-links.js：Hexo 生成后的后处理，把指向存在目录的内部链接改写为显式 index.html，并删除 public/api、public/functions、vercel.json 等 Vercel/Cloudflare 专用产物
- vercel.json：Vercel 函数路由 api/chat/completions.js（maxDuration 60s, memory 512MB, region hkg1）
- themes/fomalhaut/_config.yml：主题自身配置（语言、布局、CDN、加载动画等）
- themes/fomalhaut/package.json：主题自身的依赖（与站点根分离）
- scaffolds/*.md：Hexo CLI 脚手架模板（post/page/draft）
- .github/dependabot.yml：Dependabot 自动更新依赖（无 CI workflow）

## 3. 架构与约定

### 3.1 构建阶段

1. hexo generate 将 source/ 下的 Markdown/HTML/Pug/Stylus 渲染到 public/
2. tools/qoder-static-links.js 作为 build 脚本的第二步运行，做两件事：遍历 public/**/*.html，把形如 /archives/ 的目录 href 改写为 /archives/index.html，适配不支持目录索引的静态托管平台；递归删除 public/api、public/functions、vercel.json，因为 Qoder 平台保留这些路由且无法运行 serverless 函数
3. 可选地通过 Gulp 对 public/ 中的 JS/CSS/HTML 进行二次压缩（当前 npm run build 不直接调用 gulp，需手动或 CI 中追加）

### 3.2 部署阶段

- Git 部署：npm run deploy 走 Hexo 内置 hexo-deployer-git，推送到 https://github.com/yourname/yourname.github.io.git（占位地址，实际应替换）
- Vercel 代理模式：npm run deploy:vercel 调用 tools/deploy-vercel.js，要求以下任一来源提供 sk-... 开头的 API Key：环境变量 DEEPSEEK_API_KEY、站点根 .ai-chat-key（已加入 .gitignore，不进仓库）、_config.fomalhaut.yml 中 ai_chat.api_key 字段。脚本用 spawnSync 顺序执行 hexo clean/generate/deploy，并把 key 注入子进程环境变量，使 scripts/ai-chat-inject.js 在构建时把页面配置改为走同源 /api 代理
- Qoder 静态托管：npm run build 产出的 public/ 可直接上传；qoder 后处理脚本会清理 Vercel 专属目录

### 3.3 内容组织约定

- 源码位于 source/，遵循 Hexo 标准结构：_posts/、_data/、css/、js/、box/、personal/、social/、site/ 等
- 文章 URL 使用 posts/:abbrlink.html，短链接算法为 crc32 + hex（见 _config.yml abbrlink 段）
- 第三方库（leaflet、winbox.bundle.min.js、jquery.min.js 等）直接放在 source/js/ 下，并通过 skip_render 跳过 Nunjucks 渲染，原样复制到 public/js/

### 3.4 测试

前端模块行为测试位于 tools/tests/，使用 Node 内置 node:test（.test.cjs 后缀），覆盖 appearance-backgrounds、cursor-effects、fireflies、navigation、snow、sw-cache、theme-color 等模块，独立于 Hexo 构建流程。

## 4. 约定与约束

- Node 版本：package.json 的 engines.node >= 18 强制运行时最低版本
- 构建入口：npm run build 固定为 hexo generate && node tools/qoder-static-links.js，两步串行
- API Key 安全：tools/deploy-vercel.js 明确要求 key 来自环境变量、.ai-chat-key 或主题配置，且注释说明它只会进函数的环境变量，不会写进页面；key 文件已在 .gitignore 中忽略
- Vercel 函数配置：vercel.json 仅声明 api/chat/completions.js，region 锁定 hkg1，超时 60s、内存 512MB
- Gulp 压缩规则：JS 匹配 ./public/**/*.js 但排除 *.min.js，输出回 ./public；CSS 排除 site-inject.css 与 twikoo.css（因含 @container 容器查询，clean-css 会误删规则，详见 gulpfile.js 注释）；HTML 启用 removeComments、collapseWhitespace、minifyJS、minifyCSS、minifyURLs
- Hexo skip_render 白名单：js/tag-map/*、js/ai-chat.js、box/astronomy/voyager.html 明确跳过渲染，保持原样复制
- Permalink 约定：文章 URL 格式固定为 posts/:abbrlink.html，归档页每页 12 篇（archive_generator.per_page: 12），首页每页 9 篇（index_generator.per_page: 9）
- 部署目标：_config.yml 的 deploy 段目前指向 GitHub Pages 占位地址，实际生产环境应替换为真实仓库
- 无 CI pipeline：仓库没有 GitHub Actions/GitHub Workflows 或其他 CI 配置文件，仅保留 .github/dependabot.yml 用于依赖更新提醒
- 主题与站点解耦：主题代码位于 themes/fomalhaut/，拥有独立的 _config.yml、package.json、plugins.yml，站点根只通过 theme: fomalhaut 引用