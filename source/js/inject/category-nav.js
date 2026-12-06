/*!
 * category-nav.js —— 分类页「左侧一级目录」改版（站点独立脚本，不改主题源码）
 * ---------------------------------------------------------------------------
 * 作用页：/categories/xxx/ 与其分页（Hexo 分类文章页，正文根 #category）。
 *         分类总览页 /categories/ 的双栏是构建期直出的（scripts/category-nav.js），
 *         本脚本在那边只负责同步吸顶偏移，不做结构改动。
 * 职责：读构建期写进页面的 <script type="application/json" id="cat-nav-data">
 *       （左栏 nav 的完整 HTML，当前分类已在构建期高亮），把 #category 包进
 *       .cat-layout 双栏栅格：左列目录（sticky 吸顶）+ 右列原有文章卡片。
 *       不发起任何网络请求，不改 #category 内部结构——归档卡片改版
 *       （source/js/inject/archive-page.js）照常在里面跑，互不干扰。
 *
 * 守卫：#category 存在 + 数据岛存在且含 nav 才包裹；任一环节缺失页面原样。
 * 幂等：父节点已是 .cat-layout 时直接跳过（pjax 往返 / bfcache 恢复）。
 * 吸顶偏移：主题导航栏滚过阈值才变 fixed（navigation.css 里高 44px），
 *       用 MutationObserver 盯 #page-header 的 class，实时把 --cat-nav-h
 *       写到每个 .cat-layout 上，左栏 sticky top 跟着变（同 archive-page.js 思路）。
 *
 * 卸载：删掉 _config.fomalhaut.yml inject.head 里的引入行即可，无其它依赖。
 * 仓库路径：source/js/inject/category-nav.js
 */

(function () {
  'use strict';

  /** pjax 往返共用：正在监听 class 的 #page-header */
  var watchingHdr = null;

  function getJSON(id) {
    try {
      var el = document.getElementById(id);
      if (!el) return null;
      return JSON.parse(el.textContent || el.innerHTML || 'null');
    } catch (e) {
      return null; // 解析失败按"没有数据"处理，页面原样
    }
  }

  /** 顶栏 fixed 时的高度；非 fixed（页面顶部）为 0 */
  function navH() {
    var nav = document.getElementById('nav');
    var h = 0;
    if (nav) {
      var st = window.getComputedStyle(nav);
      if (st && st.position === 'fixed') h = nav.offsetHeight || 0;
    }
    return h;
  }

  /** 把最新吸顶偏移写给页面上所有双栏容器（分类页 + 总览页） */
  function syncNavH() {
    var h = navH();
    var layouts = document.querySelectorAll('.cat-layout');
    for (var i = 0; i < layouts.length; i++) {
      layouts[i].style.setProperty('--cat-nav-h', h + 'px');
    }
  }

  function init() {
    var root = document.getElementById('category');
    if (root && root.parentNode && !root.parentNode.classList.contains('cat-layout')) {
      var data = getJSON('cat-nav-data');
      if (data && data.nav) {
        var wrap = document.createElement('div');
        wrap.className = 'cat-layout';
        root.parentNode.insertBefore(wrap, root);
        wrap.appendChild(root);
        wrap.insertAdjacentHTML('afterbegin', data.nav);
      }
    }
    syncNavH();
  }

  /* 首屏 + pjax 往返（主题是 pjax 站内跳转），init 幂等 */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  ['pjax:complete', 'pjax:success', 'pjax:end'].forEach(function (ev) {
    document.addEventListener(ev, function () { setTimeout(init, 0); });
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted) init(); });
  window.addEventListener('resize', syncNavH);

  /* 顶栏初始是 absolute，滚动后才被主题加上 nav-fixed（变 fixed）。
     同一个 #page-header 只挂一个观察器（pjax 往返复用），同 archive-page.js。 */
  function watchHdr() {
    var hdr = document.getElementById('page-header');
    if (hdr && window.MutationObserver && watchingHdr !== hdr) {
      watchingHdr = hdr;
      new MutationObserver(syncNavH).observe(hdr, { attributes: true, attributeFilter: ['class'] });
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', watchHdr);
  } else {
    watchHdr();
  }
  ['pjax:complete', 'pjax:success', 'pjax:end'].forEach(function (ev) {
    document.addEventListener(ev, function () { setTimeout(watchHdr, 0); });
  });
})();