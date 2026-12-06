'use strict';
/**
 * docsify → Hexo 迁移扫描脚本（只读源库，不写任何源文件）
 * 用法: node tools/migrate-docsify-scan.js
 * 输出: tools/migrate-data/manifest.json + 控制台摘要
 *
 * 职责：
 *  - 递归扫描源目录全部 .md，标记跳过项
 *  - fence-aware 提取：标题剖面 / mermaid 围栏 / Nunjucks 风险 / 图片引用 / 本地互链
 *  - 零宽字符、水印空格串、base64 垃圾串、垃圾空标题检测
 *  - 日期四来源：显式日期 > 文件名日期 > git 创建日期(--follow 改名追溯) > mtime
 *  - 对全部迁移项按 (日期, 源路径) 全局排序，09:00:00 起每篇 +5 分钟错开
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const SRC = 'D:/program/idea_project/blog/docs/docs';
const REPO = 'D:/program/idea_project/blog';
const OUT_DIR = path.join(__dirname, 'migrate-data');

// 跳过清单（方案 3.1，11 项）
const SKIP = {
  '_coverpage.md': 'docsify 封面配置',
  '_navbar.md': 'docsify 导航栏',
  '_sidebar.md': 'docsify 侧边栏（仅作 title 参考）',
  'README.md': 'docsify 首页自我介绍，与本站关于页重叠（待确认可转关于页）',
  '01/Java/README.md': '8 行纯导航存根',
  'ai/gongju/readme.md': '1 行纯外链',
  'ai/小项目/记账本/kimi/.workbuddy/memory/2026-08-12.md': 'AI 工具记忆日志，非文章',
  'git/git.md': '与本站 2026-12-06-git.md（git引言，abbrlink 9850e89e）确认重复',
  'git/git使用过程中遇到的一些场景.md': '3 行存根仅 2 链接（目标文章均独立迁移）',
  'mysql/performance/mysql数据库中一些语句的高级用法.md': '6 行纯链接书签无正文（待确认）',
  '数据结构/图.md': '空文件'
};

const ZW_RE = /[\u200B-\u200F\u2060-\u2064\uFEFF\u061C\u180E]/g;
const WM_SPACE_RE = /[\u2000-\u200A\u205F]{2,}/g;
const B64_RE = /[A-Za-z0-9+/]{20,}=[A-Za-z0-9+/=]{20,}/g;
const REF_RE = /(!?)\[[^\]]*\]\(\s*([^)\s]+)(?:\s+["'][^"']*["'])?\s*\)/g;
const IMG_TAG_RE = /<img[^>]+src=["']([^"']+)["']/gi;

function walk(dir, base, out) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, ent.name);
    const rel = base ? base + '/' + ent.name : ent.name;
    if (ent.isDirectory()) walk(abs, rel, out);
    else if (ent.name.toLowerCase().endsWith('.md')) out.push(rel);
  }
  return out;
}

function gitDates(rel) {
  // --follow 追溯改名；输出 newest→oldest，首行=最后修改，末行=创建
  const r = spawnSync('git', ['-c', 'core.quotepath=false', 'log', '--follow', '--format=%ad', '--date=short', '--', 'docs/docs/' + rel], { cwd: REPO, encoding: 'utf8', timeout: 30000 });
  if (r.status !== 0 || !r.stdout) return { created: null, lastTouch: null };
  const lines = r.stdout.trim().split(/\r?\n/).filter(Boolean);
  if (!lines.length) return { created: null, lastTouch: null };
  return { created: lines[lines.length - 1], lastTouch: lines[0] };
}

function pad(n) { return String(n).padStart(2, '0'); }

function filenameDate(rel) {
  const name = path.basename(rel);
  let m = name.match(/^(\d{4})(\d{2})(\d{2})\.md$/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = name.match(/^(\d{4})年(\d{1,2})月(\d{1,2})日/);
  if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  return null;
}

function explicitDate(lines) {
  // 前 3 个非空行中「独占一行」的完整年月日
  let seen = 0;
  for (const line of lines) {
    const t = line.trim();
    if (!t) continue;
    if (++seen > 3) break;
    const m = t.match(/^(20\d{2})[\/\-年.](\d{1,2})[\/\-月.](\d{1,2})日?$/);
    if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  }
  return null;
}

function analyze(text) {
  const lines = text.split(/\r?\n/);
  let fence = null;
  const headings = [];
  const images = [];
  const links = [];
  const nunjucks = [];
  const garbage = [];
  let mermaid = 0;
  let inFrontMatter = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (i === 0 && /^---\s*$/.test(line)) { inFrontMatter = true; continue; }
    if (inFrontMatter) { if (/^---\s*$/.test(line)) inFrontMatter = false; continue; }

    // 围栏匹配：支持 blockquote 内围栏（> ```lang）
    const fm = line.match(/^((?:\s{0,3}>\s?)+)?\s{0,3}(`{3,}|~{3,})(.*)$/);
    if (fence) {
      if (/\{\{|\{%/.test(line)) nunjucks.push({ line: i + 1, inFence: true, text: line.trim().slice(0, 100) });
      if (fm && fm[2][0] === fence.ch && fm[2].length >= fence.len && fm[3].trim() === '') fence = null;
      continue;
    }
    if (fm) {
      fence = { ch: fm[2][0], len: fm[2].length };
      if (/^\s*mermaid\s*$/i.test(fm[3])) mermaid++;
      continue;
    }

    const hm = line.match(/^(#{1,6})(\s+(.*))?$/);
    if (hm) headings.push({ line: i + 1, level: hm[1].length, text: (hm[3] || '').trim() });

    if (/\{\{|\{%/.test(line)) nunjucks.push({ line: i + 1, inFence: false, text: line.trim().slice(0, 100) });

    // 垃圾空标题（仅文件头 10 行内）：# / # / ### / # ### / # ## 等
    if (i < 10 && /^(#{1,6}\s*)+$/.test(line) && line.trim() !== '') garbage.push({ line: i + 1, text: line });

    // base64 垃圾串（围栏外）
    let gm;
    B64_RE.lastIndex = 0;
    while ((gm = B64_RE.exec(line))) garbage.push({ line: i + 1, base64: gm[0].slice(0, 60) + '…', full: gm[0] });

    // markdown 图片与链接（围栏外）
    let m;
    REF_RE.lastIndex = 0;
    while ((m = REF_RE.exec(line))) {
      const raw = m[2];
      if (/^(https?:|mailto:|data:|ftp:)/i.test(raw)) continue;
      if (raw.startsWith('#')) continue;
      if (m[1] === '!') images.push({ line: i + 1, raw, kind: 'md' });
      else links.push({ line: i + 1, raw });
    }
    // HTML <img>（围栏外）
    IMG_TAG_RE.lastIndex = 0;
    while ((m = IMG_TAG_RE.exec(line))) {
      const raw = m[1];
      if (/^(https?:|data:)/i.test(raw)) continue;
      images.push({ line: i + 1, raw, kind: 'html' });
    }
  }
  return { lines, headings, images, links, nunjucks, garbage, mermaid };
}

function resolveImage(fileRel, raw) {
  let target = raw.replace(/\\/g, '/');
  try { target = decodeURIComponent(target); } catch (e) { /* 保留原样 */ }
  let abs;
  if (/^[A-Za-z]:\//.test(target)) abs = target;               // Windows 绝对路径（Typora）
  else if (target.startsWith('/')) abs = path.join(SRC, target); // docs 根相对
  else abs = path.resolve(path.dirname(path.join(SRC, fileRel)), target);
  abs = abs.replace(/\\/g, '/');
  const exists = fs.existsSync(abs);
  const dir = path.dirname(abs).replace(/\\/g, '/');
  const slugDir = dir.startsWith(SRC.replace(/\\/g, '/'))
    ? path.relative(SRC, dir).replace(/\\/g, '/')
    : '__typora__';
  return { resolved: abs, exists, slugDir, file: path.basename(abs) };
}

function main() {
  const rels = walk(SRC, '', []).sort();
  const files = [];
  const imgDirs = {};
  const missing = [];

  for (const rel of rels) {
    const abs = path.join(SRC, rel);
    const text = fs.readFileSync(abs, 'utf8');
    const hash = crypto.createHash('sha1').update(text).digest('hex');
    const a = analyze(text);
    const st = fs.statSync(abs);
    const mtimeDate = `${st.mtime.getFullYear()}-${pad(st.mtime.getMonth() + 1)}-${pad(st.mtime.getDate())}`;
    const gd = SKIP[rel] ? { created: null, lastTouch: null } : gitDates(rel);
    const fd = filenameDate(rel);
    const ed = explicitDate(a.lines);
    const recommended = ed || fd || gd.created || mtimeDate;
    const dateSource = ed ? 'explicit' : fd ? 'filename' : gd.created ? 'git' : 'mtime';

    const images = a.images.map(im => {
      const r = resolveImage(rel, im.raw);
      if (r.exists) imgDirs[r.slugDir] = (imgDirs[r.slugDir] || 0) + 1;
      else missing.push({ file: rel, line: im.line, raw: im.raw, resolved: r.resolved });
      return Object.assign({}, im, r);
    });

    const zw = (text.match(ZW_RE) || []).length;
    const wm = (text.match(WM_SPACE_RE) || []).length;
    const firstH1 = a.headings.find(h => h.level === 1 && h.text);

    files.push({
      rel, hash,
      skip: !!SKIP[rel], skipReason: SKIP[rel] || null,
      bytes: st.size, lineCount: a.lines.length,
      titleCandidate: firstH1 ? firstH1.text : null,
      headings: a.headings.map(h => ({ line: h.line, level: h.level, text: h.text.slice(0, 60) })),
      headingLevels: a.headings.reduce((acc, h) => { acc[h.level] = (acc[h.level] || 0) + 1; return acc; }, {}),
      dates: { explicit: ed, filename: fd, gitCreated: gd.created, gitLastTouch: gd.lastTouch, mtime: mtimeDate },
      recommendedDate: recommended, dateSource,
      images, links: a.links,
      mermaidCount: a.mermaid,
      nunjucksHits: a.nunjucks,
      garbageHeadings: a.garbage.filter(g => !g.base64),
      base64Garbage: a.garbage.filter(g => g.base64),
      zeroWidthCount: zw, watermarkSpaceRuns: wm
    });
  }

  // 全局时分秒错开：迁移项按 (日期, 源路径) 排序，同日 09:00:00 起 +5min
  const migrate = files.filter(f => !f.skip);
  migrate.sort((x, y) => x.recommendedDate === y.recommendedDate
    ? (x.rel < y.rel ? -1 : 1)
    : (x.recommendedDate < y.recommendedDate ? -1 : 1));
  const perDay = {};
  for (const f of migrate) {
    const i = perDay[f.recommendedDate] = (perDay[f.recommendedDate] || 0);
    perDay[f.recommendedDate]++;
    const mins = 9 * 60 + i * 5;
    f.finalDate = `${f.recommendedDate} ${pad(Math.floor(mins / 60))}:${pad(mins % 60)}:00`;
    const upDate = f.dates.gitLastTouch || f.recommendedDate;
    f.finalUpdated = `${upDate} ${pad(Math.floor(mins / 60))}:${pad(mins % 60)}:00`;
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify({ generatedAt: new Date().toISOString(), src: SRC, total: files.length, migrateCount: migrate.length, files }, null, 1), 'utf8');

  // 控制台摘要
  console.log(`总 .md: ${files.length}，迁移: ${migrate.length}，跳过: ${files.length - migrate.length}`);
  console.log('\n== 日期来源分布 ==');
  const srcDist = {};
  migrate.forEach(f => { srcDist[f.dateSource] = (srcDist[f.dateSource] || 0) + 1; });
  console.log(srcDist);
  console.log('\n== 同日文章数（>=5）==');
  Object.entries(perDay).filter(([, n]) => n >= 5).sort().forEach(([d, n]) => console.log(`  ${d}: ${n} 篇`));
  console.log('\n== 图片目录（slugDir → 引用次数）==');
  Object.entries(imgDirs).sort().forEach(([d, n]) => console.log(`  ${d}: ${n}`));
  console.log('\n== 缺失图片引用 ==');
  missing.forEach(m => console.log(`  ${m.file}:${m.line} → ${m.raw}`));
  console.log('\n== Nunjucks 风险命中 ==');
  files.filter(f => f.nunjucksHits.length).forEach(f => console.log(`  ${f.rel}: ${JSON.stringify(f.nunjucksHits)}`));
  console.log('\n== mermaid 围栏 ==');
  files.filter(f => f.mermaidCount).forEach(f => console.log(`  ${f.rel}: ${f.mermaidCount}`));
  console.log('\n== base64 垃圾串 / 垃圾标题 / 零宽 ==');
  files.filter(f => f.base64Garbage.length || f.garbageHeadings.length || f.zeroWidthCount || f.watermarkSpaceRuns).forEach(f =>
    console.log(`  ${f.rel}: b64=${f.base64Garbage.length} garbageH=${f.garbageHeadings.length} zw=${f.zeroWidthCount} wm=${f.watermarkSpaceRuns}`));
  console.log('\n== mtime 兜底 / 未入库 ==');
  migrate.filter(f => f.dateSource === 'mtime' || !f.dates.gitCreated).forEach(f => console.log(`  ${f.rel}: ${f.recommendedDate} (${f.dateSource})`));
  console.log('\n== 本地互链总数 ==', migrate.reduce((s, f) => s + f.links.length, 0));
  console.log('\nmanifest 已写入 tools/migrate-data/manifest.json');
}

main();