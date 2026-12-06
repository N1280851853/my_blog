/* global hexo */

/**
 * category-nav.js —— 分类页「左侧一级目录」改版（站点级脚本，不改 themes/）
 * ---------------------------------------------------------------------------
 * 为什么需要：分类入口 /categories/ 原本只是 redirect 到 /tags/ 文章统计页，
 *   分类以词云形式平铺，没有层级结构；各分类页 /categories/xxx/ 之间也没有
 *   互相跳转的目录。用户要求：左边列出所有一级分类，点击后跳到该分类下全部文章。
 *
 * 做法：注册一个 after_render:html 过滤器，分两种页面注入——
 *   1. 分类总览页（source/categories/index.md，front-matter type: category-hub，
 *      走主题 default-page.pug 渲染出空的 #article-container）：
 *      直接在构建期把完整 HTML 插进 <div id="article-container"> 开标签之后——
 *      左栏 .cat-nav（全部一级分类 + 篇数，含「总览」项）+ 右侧 .cat-hub-main
 *      （每个分类一张卡片：篇数 + 最新 3 篇预览，整卡可点跳分类页）。
 *      纯静态 HTML，不依赖前端 JS，pjax 换页天然可达。
 *   2. 各分类文章页（page.category 为真，含 /categories/xxx/page/N/ 分页）：
 *      在正文根 <div id="category"> 开标签之后插一段
 *        <script type="application/json" id="cat-nav-data">{"v":1,"nav":"<nav …>"}</script>
 *      左栏 HTML 在构建期渲染好（当前分类高亮），前端 source/js/inject/category-nav.js
 *      只负责把 #category 包进 .cat-layout 双栏栅格并把 nav 插到左列。
 *      为什么不放 </head> 前：与 scripts/archive-index.js 同理——主题 pjax 只同步
 *      #body-wrap 子树，head 里只换 <title>，放 head 时 pjax 进站读不到数据。
 *
 * 分类层级：Hexo 的 PostCategory 关联表存了分类链的每一级（见 hexo/lib/models/post.js
 *   setCategories 的 allIds），所以一级分类的 cat.length 天然包含其子孙分类的文章数；
 *   子分类按 parent 字段递归挂在一级分类下面（当前全站都是一级，结构预留）。
 *
 * 降级：本脚本没跑（或异常被吞）时，总览页退回空白默认页、分类页没有左栏，
 *   原有文章列表不受影响。
 * 卸载：删掉本文件 + source/categories/index.md 改回 type: redirect 即可。
 */

'use strict';

const DATA_ID = 'cat-nav-data';
const HUB_TYPE = 'category-hub';
const PREVIEW_NUM = 3;

/** HTML 转义：分类名 / 文章标题来自 front-matter，一律按文本处理 */
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** 站内路径：cat.path 形如 categories/AI/，post.path 形如 posts/xxx.html */
function href(p) {
  return '/' + String(p || '').replace(/^\//, '');
}

/** 路由 path → 当前目录（补前导 / / 去 index.html / 去分页段），用于高亮当前分类 */
function dirOf(path) {
  let p = String(path || '').replace(/index\.html$/, '').replace(/page\/\d+\/$/, '');
  if (p && p.charAt(0) !== '/') p = '/' + p;
  if (p && p.charAt(p.length - 1) !== '/') p += '/';
  return p;
}

/** 文件夹小图标（内联 SVG，不依赖图标 CDN） */
const FOLDER_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>';

const ARROW_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"></polyline></svg>';

/**
 * 把 hexo.locals 里的分类整理成树：[{ name, path, count, children }]。
 * 只保留有文章的分类；同级按篇数降序、同篇数按名称排，大分类在前。
 */
function buildTree() {
  const cats = hexo.locals.get('categories');
  const byParent = {};
  cats.each((c) => {
    const key = c.parent || '';
    (byParent[key] = byParent[key] || []).push(c);
  });

  const sortSiblings = (arr) => arr.sort((a, b) =>
    (b.length - a.length) || String(a.name).localeCompare(String(b.name), 'zh'));

  const walk = (parentKey, depth) => {
    if (depth > 3) return []; // 防御异常层级，正常博客最多两三级
    return sortSiblings(byParent[parentKey] || [])
      .filter((c) => c.length > 0)
      .map((c) => ({
        name: String(c.name || ''),
        path: href(c.path),
        count: c.length,
        doc: c, // 保留 warehouse 文档引用，总览卡片取最新文章用
        children: walk(c._id, depth + 1),
      }));
  };

  return walk('', 0);
}

/** 左栏目录 HTML：总览项 + 一级分类（子分类递归缩进）。currentDir 命中时高亮。 */
function renderNav(tree, total, currentDir, hubDir) {
  const item = (node, depth) => {
    const active = currentDir === node.path || currentDir.indexOf(node.path) === 0;
    let html = '<li>' +
      '<a class="cat-nav-link' + (active ? ' is-active' : '') + '" href="' + esc(node.path) + '"' +
      (active ? ' aria-current="page"' : '') + '>' +
      '<span class="cat-nav-name">' + esc(node.name) + '</span>' +
      '<span class="cat-nav-count">' + node.count + '</span></a>';
    if (node.children.length) {
      html += '<ul class="cat-nav-child">' +
        node.children.map((c) => item(c, depth + 1)).join('') + '</ul>';
    }
    return html + '</li>';
  };

  const overviewActive = currentDir === hubDir;
  return '<nav class="cat-nav" aria-label="分类目录">' +
    '<div class="cat-nav-head">' + FOLDER_SVG + '<span>分类目录</span></div>' +
    '<ul class="cat-nav-list">' +
    '<li><a class="cat-nav-link cat-nav-overview' + (overviewActive ? ' is-active' : '') + '" ' +
    'href="' + esc(hubDir) + '"' + (overviewActive ? ' aria-current="page"' : '') + '>' +
    '<span class="cat-nav-name">总览</span><span class="cat-nav-count">' + total + '</span></a></li>' +
    tree.map((n) => item(n, 0)).join('') +
    '</ul></nav>';
}

/** 总览页右栏：每个一级分类一张卡片（篇数 + 最新 PREVIEW_NUM 篇预览，整卡可点） */
function renderHubMain(tree, total) {
  const cards = tree.map((node) => {
    let previews = '';
    node.doc.posts.sort('-date').limit(PREVIEW_NUM).each((post) => {
      previews += '<span class="cat-hub-card-post">' +
        '<span class="cat-hub-card-post-title">' + esc(post.title || '') + '</span>' +
        '<time>' + (post.date ? post.date.format('YYYY-MM-DD') : '') + '</time></span>';
    });
    return '<a class="cat-hub-card" href="' + esc(node.path) + '" title="' + esc(node.name) + ' · 共 ' + node.count + ' 篇">' +
      '<span class="cat-hub-card-head">' +
      '<span class="cat-hub-card-name">' + esc(node.name) + '</span>' +
      '<span class="cat-hub-card-count">' + node.count + ' 篇</span></span>' +
      '<span class="cat-hub-card-posts">' + previews + '</span>' +
      '<span class="cat-hub-card-more">查看全部 ' + node.count + ' 篇' + ARROW_SVG + '</span>' +
      '</a>';
  }).join('');

  return '<div class="cat-hub-main">' +
    '<div class="cat-hub-head">' +
    '<span class="cat-hub-title">分类总览</span>' +
    '<span class="cat-hub-sum">共 ' + tree.length + ' 个分类 · ' + total + ' 篇文章</span>' +
    '</div>' +
    '<div class="cat-hub-grid">' + cards + '</div>' +
    '</div>';
}

/**
 * 正文内容根开标签的结束位置（插在它后面 = 插进会被 pjax 换页的 #body-wrap 子树）；
 * 找不到返回 -1。只从 #body-wrap 之后开始找，免得命中别处的同名 id。
 */
function contentRootEnd(html, id) {
  const from = html.indexOf('id="body-wrap"');
  const scope = from === -1 ? html : html.slice(from);
  const m = new RegExp('<div[^>]*\\bid=["\']' + id + '["\'][^>]*>').exec(scope);
  if (m) return (from === -1 ? 0 : from) + m.index + m[0].length;
  return -1;
}

hexo.extend.filter.register('after_render:html', function (html, data) {
  try {
    const page = data && data.page;
    if (!page) return html;

    const isHub = page.type === HUB_TYPE;
    const isCategory = !!page.category;
    if (!isHub && !isCategory) return html;
    if (html.indexOf('id="' + DATA_ID + '"') !== -1 || html.indexOf('class="cat-layout"') !== -1) return html;

    const tree = buildTree();
    if (!tree.length) return html;
    const total = tree.reduce((sum, n) => sum + n.count, 0);
    const hubDir = href(hexo.config.category_dir + '/');
    const currentDir = dirOf(data.path);
    const nav = renderNav(tree, total, isHub ? hubDir : currentDir, hubDir);

    if (isHub) {
      // 总览页：完整双栏 HTML 直接进 #article-container（default-page.pug 的正文根）
      const hub = '<div class="cat-layout">' + nav + renderHubMain(tree, total) + '</div>';
      const at = contentRootEnd(html, 'article-container');
      if (at !== -1) return html.slice(0, at) + hub + html.slice(at);
      return html;
    }

    // 分类文章页：左栏 HTML 装进 JSON 数据岛，前端脚本负责包双栏栅格
    // 写 '</script' 会提前闭合标签，统一转义（同 archive-index.js）
    const json = JSON.stringify({ v: 1, nav: nav }).replace(/<\//g, '<\\/');
    const tag = '<script type="application/json" id="' + DATA_ID + '">' + json + '</script>';
    const at = contentRootEnd(html, 'category');
    if (at !== -1) return html.slice(0, at) + tag + html.slice(at);
    return html;
  } catch (e) {
    hexo.log.warn('[category-nav] 生成分类目录失败，页面按无左栏降级：' + (e && e.message));
    return html;
  }
});