---
kind: frontend_style
name: Fomalhaut Hexo 主题前端样式体系（Stylus + CSS 变量 + 站点级覆盖）
category: frontend_style
scope:
    - '**'
source_files:
    - themes/fomalhaut/source/css/index.styl
    - themes/fomalhaut/source/css/var.styl
    - themes/fomalhaut/source/css/_global/index.styl
    - themes/fomalhaut/source/css/_mode/darkmode.styl
    - themes/fomalhaut/source/css/_global/function.styl
    - themes/fomalhaut/source/css/_layout/sidebar.styl
    - themes/fomalhaut/source/css/_page/homepage.styl
    - themes/fomalhaut/source/css/_tags/note.styl
    - source/css/mobile-drawer.css
    - source/css/site-inject.css
---

## 1. 技术栈与构建管线

- **主题层**：基于 hexo-theme-fomalhaut，使用 **Stylus** 作为样式预处理器（`themes/fomalhaut/source/css/index.styl` 为入口），通过 Hexo 的 Stylus 插件在构建时编译。
- **站点层**：`source/css/` 下存放站点级纯 CSS 增强文件（如 `mobile-drawer.css`、`avatar-glow.css`、`navigation.css` 等），由 Gulp 管线复制到 `public/css/`，经 `_config.fomalhaut.yml` 的 `inject.head` 注入页面，不参与主题 Stylus 编译。
- **CSS 变量**：运行时主题色通过 JS（`fomal.js` / `appearance-*` 模块）写入 `:root` 上的 `--theme-color` 等自定义属性；Stylus 编译期变量（`$xxx`）仅用于生成这些 CSS 变量和默认值。
- **浏览器兼容**：站点层 CSS 对 `color-mix()` 采用「硬编码回退 + `color-mix()`」双行写法（见 `mobile-drawer.css` 注释），以兼容不支持该特性的旧浏览器。

## 2. 核心文件与目录

| 位置 | 作用 |
|---|---|
| `themes/fomalhaut/source/css/index.styl` | Stylus 入口，按条件引入 search/lantern 等可选样式 |
| `themes/fomalhaut/source/css/var.styl` | 设计令牌集中地：颜色、字体、字号、note/button/tab/timeline 等组件 token |
| `themes/fomalhaut/source/css/_global/index.styl` | `:root` CSS 变量映射、body/h1-h6/hr/table/blockquote 等全局基础样式 |
| `themes/fomalhaut/source/css/_mode/darkmode.styl` | `[data-theme='dark']` 下的变量覆写与第三方组件适配 |
| `themes/fomalhaut/source/css/_layout/*.styl` | 布局类样式（aside、footer、post、sidebar、rightside 等） |
| `themes/fomalhaut/source/css/_page/*.styl` | 页面级样式（homepage、archives、categories、tags、404、flink） |
| `themes/fomalhaut/source/css/_tags/*.styl` | 主题标签插件样式（note、button、tabs、timeline、gallery 等） |
| `themes/fomalhaut/source/css/_index_card_style/*.styl` | 首页卡片风格（multicard、slidecard） |
| `themes/fomalhaut/source/css/_highlight/*.styl` | highlight.js / prismjs 高亮主题 |
| `themes/fomalhaut/source/css/_load_style/*.styl` | 多种加载动画主题 |
| `themes/fomalhaut/source/css/_flink_style/*.styl` | 友链展示风格（butterfly、flexcard、volantis） |
| `source/css/mobile-drawer.css` | 站点级抽屉菜单重写（不改动主题源码） |
| `source/css/site-inject.css` | 站点级通用注入样式 |

## 3. 架构与约定

### 3.1 分层组织
主题 Stylus 按职责分目录：`_global`（基础）、`_layout`（布局）、`_page`（页面）、`_tags`（标签组件）、`_mode`（模式）、`_highlight`、`_third-party`、`_custom`。入口 `index.styl` 按顺序 `@import`，保证层叠优先级。

### 3.2 设计令牌（Design Tokens）
所有视觉常量集中在 `var.styl`，分为三类：
- **主题色派生**：`$themeColorEnable = hexo-config('theme_color.enable')`，若开启则从 `_config.yml` 读取 `main/paginator/link_color/hr_color/code_foreground/code_background/toc_color/blockquote_padding_color/blockquote_background_color/meta_color/button_hover/scrollbar_color` 等字段，否则回退到 `$bright-blue` / `$strong-cyan` / `$light-orange` 等内置色。
- **字体与排版**：`$font-family`、`$code-font-family`、`$font-size`、`$text-line-height` 等，均支持 `hexo-config('font.*')` 覆盖。
- **组件 token**：note 五种语义类型（default/primary/info/success/warning/danger）、按钮颜色族（blue/pink/red/purple/orange/green）、tab、timeline 等。

这些 Stylus 变量在 `_global/index.styl` 中映射到 `:root` 上的 CSS 变量（如 `--global-bg`、`--font-color`、`--btn-bg`、`--blockquote-bg` 等），供运行时 JS 动态修改。

### 3.3 深色模式策略
`darkmode.styl` 仅在 `hexo-config('darkmode.enable') || hexo-config('display_mode') == 'dark'` 时生效，通过 `[data-theme='dark']` 选择器覆写全部 CSS 变量，并额外处理第三方组件（Gitalk、Disqusjs、aplayer、lazyload img 等）的 `filter: brightness(.8)` 适配。

### 3.4 响应式策略
- 断点集中在 `_global/function.styl` 中的 mixin：`maxWidth900()`、`maxWidth768()`、`minWidth768()`、`maxWidth600()`、`minWidth901()`、`minWidth1024()`、`minWidth2000()` 等。
- 首页卡片（multicard/slidecard）使用三档断点：`≥1069px`、`572–1068px`、`≤572px`。
- 友链风格（volantis/flexcard）也有各自断点（768/500/2048 等）。

### 3.5 站点级覆盖原则
`source/css/mobile-drawer.css` 的头部注释明确声明了站点样式文件的编写约定：
- **不修改主题源码**，新增独立 CSS 文件；
- 通过 `_config.fomalhaut.yml` → `inject.head` 引入，放在 `/css/site-inject.css` 之后，确保层叠优先级高于主题 `index.css`；
- 配色一律从 `var(--theme-color)` 派生，深色模式只覆盖变量；
- 对主题内联样式或 `!important` 规则，用精确选择器 + `!important` 覆盖（例如主题 `hr{border:2px dashed !important}` 被本文件用 `border:0 !important` 替换）。

## 4. 观察到的约定与约束

- **Stylus 编译期 vs CSS 运行期分离**：`$` 变量仅用于编译期计算，运行时可变的主题色走 `:root` 上的 `--*` 变量（由 JS 写入）。
- **主题配置驱动样式开关**：大量样式片段被 `hexo-config('xxx.enable')` 包裹（search、local_search、lantern、beautify、hr_icon、lazyload、preloader、darkmode 等），未启用时不会输出对应 CSS。
- **可选功能按需引入**：`index.styl` 根据配置条件 `@import` 搜索、灯笼等样式块，避免无用代码。
- **移动端优先的抽屉样式**：站点级 `mobile-drawer.css` 将抽屉宽度改为 `min(86vw, 340px)`，同时修正主题固定 `300px` 在小屏下的溢出问题。
- **无障碍**：`mobile-drawer.css` 提供 `@media (prefers-reduced-motion: reduce)` 分支，禁用所有动画与过渡，并用静态阴影替代呼吸灯。
- **第三方库样式隔离**：highlight/prismjs、normalize、leaflet（`source/js/tag-map/leaflet-*.css`）等第三方样式单独存放，不与主题样式混编。
- **PWA 与图标**：`source/manifest.json`、`favicon.ico`、`sw.js` 与主题 `includes/head/pwa.pug` 共同构成 PWA 能力，不在 Stylus 范围内但属于前端资源的一部分。

## 5. 未采用的方案

- 无 Tailwind、PostCSS、Sass、Less；统一使用 Stylus。
- 无 CSS-in-JS、无组件库（如 Ant Design / Element UI），UI 完全手写 Stylus。
- 无 CSS Modules / BEM 命名规范——主题使用 Pug 模板生成的 ID/class（如 `#sidebar`、`.menus_items`、`.site-page`），站点层通过更具体的选择器覆盖。
