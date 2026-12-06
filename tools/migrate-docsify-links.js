'use strict';
/**
 * docsify → Hexo 迁移互链二阶段改写脚本
 * 用法: node tools/migrate-docsify-links.js
 * 前置: 全部文章已写入且首次 hexo generate 已把 abbrlink 写回 front-matter
 *
 * 解析顺序：手动映射 → 文章目录相对 → docs 根相对（补 .md / README）→ 唯一 basename 兜底（模糊修复，报告）
 * 无法解析：保留原样 + 报告。幂等：只匹配旧路径键，已改写的 /posts/ 链接不再命中。
 */
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const ROOT = path.join(__dirname, '..');
const POSTS = path.join(ROOT, 'source', '_posts');
const DATA = path.join(__dirname, 'migrate-data');

// 指向被跳过文章、但本站已有对应文章的旧路径 → 现有 abbrlink
const MANUAL_MAP = { 'git/git.md': '9850e89e' };

const manifest = JSON.parse(fs.readFileSync(path.join(DATA, 'manifest.json'), 'utf8'));
const frontmatter = JSON.parse(fs.readFileSync(path.join(DATA, 'frontmatter.json'), 'utf8'));
const byRel = {};
manifest.files.forEach(f => { byRel[f.rel] = f; });

// 1. 读回全部文章 abbrlink，建立 源路径 → {target, abbrlink} 映射
const relMap = {};   // src rel → {target, abbrlink}
const baseIndex = {}; // basename(无扩展名) → [src rel]
for (const rel of Object.keys(frontmatter)) {
  const mf = byRel[rel];
  const target = `${mf.finalDate.slice(0, 10)}-${frontmatter[rel].stem}.md`;
  const p = path.join(POSTS, target);
  if (!fs.existsSync(p)) { console.error('目标缺失: ' + target); continue; }
  const text = fs.readFileSync(p, 'utf8');
  const fmText = text.split('---')[1];
  const fm = yaml.load(fmText);
  const abbrlink = fm.abbrlink ? String(fm.abbrlink) : null;
  if (!abbrlink) { console.error('abbrlink 未写回: ' + target); continue; }
  relMap[rel] = { target, abbrlink };
  const base = path.basename(rel).replace(/\.md$/i, '');
  (baseIndex[base] = baseIndex[base] || []).push(rel);
}

function normPath(p) {
  return path.posix.normalize(p.replace(/\\/g, '/')).replace(/^\.\//, '');
}

function resolveLink(fromRel, raw) {
  let t = raw.replace(/\\/g, '/');
  try { t = decodeURIComponent(t); } catch (e) {}
  const hashIdx = t.indexOf('#');
  const anchor = hashIdx >= 0 ? t.slice(hashIdx) : '';
  let p = hashIdx >= 0 ? t.slice(0, hashIdx) : t;
  if (!p) return null; // 纯锚点不处理
  p = p.replace(/^\//, ''); // docs 根相对
  const manualKey = normPath(p);
  if (MANUAL_MAP[manualKey]) return { rel: null, abbrlink: MANUAL_MAP[manualKey], anchor, kind: 'manual' };

  const dir = path.posix.dirname(fromRel);
  const candidates = [normPath(path.posix.join(dir, p)), normPath(p)];
  for (const cand of candidates) {
    for (const suffix of ['', '.md', '/README.md', '/readme.md']) {
      const key = cand + suffix;
      if (relMap[key]) return { rel: key, abbrlink: relMap[key].abbrlink, anchor, kind: suffix ? 'exact+suffix' : 'exact' };
    }
  }
  // 唯一 basename 兜底（过期/错误路径）
  const base = path.posix.basename(p).replace(/\.md$/i, '');
  const matches = baseIndex[base] || [];
  if (matches.length === 1) return { rel: matches[0], abbrlink: relMap[matches[0]].abbrlink, anchor, kind: 'fuzzy-basename' };
  return null;
}

const report = { resolved: [], fuzzy: [], manual: [], unresolved: [], alreadyManual: [] };
let changedFiles = 0;

for (const rel of Object.keys(frontmatter)) {
  const mf = byRel[rel];
  if (!mf.links || !mf.links.length) continue;
  const info = relMap[rel];
  if (!info) continue;
  const p = path.join(POSTS, info.target);
  let text = fs.readFileSync(p, 'utf8');
  let changed = false;
  for (const link of mf.links) {
    const r = resolveLink(rel, link.raw);
    if (!r) {
      report.unresolved.push({ file: rel, target: info.target, line: link.line, raw: link.raw });
      continue;
    }
    const newUrl = `/posts/${r.abbrlink}.html${r.anchor}`;
    const needle = `](${link.raw})`;
    if (text.includes(needle)) {
      text = text.split(needle).join(`](${newUrl})`);
      changed = true;
      const entry = { file: rel, target: info.target, raw: link.raw, to: newUrl, kind: r.kind, resolvedRel: r.rel };
      if (r.kind === 'fuzzy-basename') report.fuzzy.push(entry);
      else if (r.kind === 'manual') report.manual.push(entry);
      else report.resolved.push(entry);
    } else {
      // 已被 apply 阶段手动改写（如 gitAdvanced → 9850e89e）
      report.alreadyManual.push({ file: rel, raw: link.raw, to: newUrl });
    }
  }
  if (changed) { fs.writeFileSync(p, text, 'utf8'); changedFiles++; }
}

fs.writeFileSync(path.join(DATA, 'links-report.json'), JSON.stringify(report, null, 1), 'utf8');
console.log(`互链改写：精确 ${report.resolved.length}，模糊兜底 ${report.fuzzy.length}，手动映射 ${report.manual.length}，已改写 ${report.alreadyManual.length}，未解析 ${report.unresolved.length}；改动文件 ${changedFiles}`);
if (report.fuzzy.length) { console.log('\n== 模糊修复（basename 兜底，请核对）=='); report.fuzzy.forEach(x => console.log(`  ${x.file}: ${x.raw} → ${x.to}`)); }
if (report.unresolved.length) { console.log('\n== 未解析（保留原样）=='); report.unresolved.forEach(x => console.log(`  ${x.file}:${x.line} → ${x.raw}`)); }