'use strict';
/**
 * 迁移批次验证脚本（只读）
 * 用法: node tools/migrate-check.js
 * 检查：frontmatter.json 各条目 → 目标文件存在、abbrlink 已写回、public/posts/<abbrlink>.html 存在、
 *       YAML 可解析、正文图片引用在 public 中存在、abbrlink 全局唯一。
 */
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const ROOT = path.join(__dirname, '..');
const POSTS = path.join(ROOT, 'source', '_posts');
const PUBLIC = path.join(ROOT, 'public');
const DATA = path.join(__dirname, 'migrate-data');

const fm = JSON.parse(fs.readFileSync(path.join(DATA, 'frontmatter.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(DATA, 'manifest.json'), 'utf8'));
const byRel = {};
manifest.files.forEach(f => { byRel[f.rel] = f; });

const SRC = 'D:/program/idea_project/blog/docs/docs';
const ZW = /[\u200B-\u200F\u2060-\u2064\uFEFF\u061C\u180E]/g;
const strip = s => s.replace(ZW, '');
const fenceRe = /^((?:\s{0,3}>\s?)+)?\s{0,3}(`{3,}|~{3,})(.*)$/;

// 提取围栏内容（含 blockquote 围栏）；mermaid 围栏单独分桶
function extractFences(text) {
  const lines = text.split(/\r?\n/);
  const code = [], mermaid = [];
  let fence = null, isMM = false, buf = [];
  for (const line of lines) {
    const m = line.match(fenceRe);
    if (fence) {
      if (m && m[2][0] === fence.ch && m[2].length >= fence.len && m[3].trim() === '') {
        (isMM ? mermaid : code).push(buf.join('\n'));
        fence = null; buf = [];
      } else buf.push(line);
      continue;
    }
    if (m) { fence = { ch: m[2][0], len: m[2].length }; isMM = /^\s*mermaid\s*$/i.test(m[3]); buf = []; }
  }
  return { code, mermaid };
}

// 目标文件：普通围栏 + {% mermaid %} 标签内容
function extractTarget(text) {
  const r = extractFences(text);
  const mmRe = /\{% mermaid %\}\n([\s\S]*?)\{% endmermaid %\}/g;
  let m;
  while ((m = mmRe.exec(text))) r.mermaid.push(m[1].replace(/\n$/, ''));
  return r;
}

let ok = 0, problems = [];
const abbrlinks = {};
// 全站 abbrlink 唯一性（含既有文章）
for (const f of fs.readdirSync(POSTS)) {
  if (!f.endsWith('.md')) continue;
  const t = fs.readFileSync(path.join(POSTS, f), 'utf8');
  const m = t.match(/^abbrlink:\s*['"]?([0-9a-f]+)['"]?\s*$/m);
  if (m) {
    if (abbrlinks[m[1]]) problems.push(`abbrlink 碰撞: ${m[1]} (${abbrlinks[m[1]]} vs ${f})`);
    abbrlinks[m[1]] = f;
  }
}

for (const rel of Object.keys(fm)) {
  const entry = fm[rel];
  const mf = byRel[rel];
  const target = `${mf.finalDate.slice(0, 10)}-${entry.stem}.md`;
  const p = path.join(POSTS, target);
  if (!fs.existsSync(p)) { problems.push(`${rel}: 目标文件缺失 ${target}`); continue; }
  const text = fs.readFileSync(p, 'utf8');
  const parts = text.split('---');
  let parsed;
  try { parsed = yaml.load(parts[1]); } catch (e) { problems.push(`${rel}: YAML 解析失败 ${e.message}`); continue; }
  if (!parsed.title || !parsed.date || !parsed.categories || !parsed.tags || !parsed.description) problems.push(`${rel}: front-matter 字段缺失`);
  const am = text.match(/^abbrlink:\s*['"]?([0-9a-f]+)['"]?\s*$/m);
  if (!am) { problems.push(`${rel}: abbrlink 未写回（generate 未跑？）`); continue; }
  const html = path.join(PUBLIC, 'posts', am[1] + '.html');
  if (!fs.existsSync(html)) problems.push(`${rel}: public/posts/${am[1]}.html 缺失`);
  // 图片引用存在性
  const body = parts.slice(2).join('---');
  const imgRe = /\/img\/posts\/[^)\s"']+/g;
  let im;
  while ((im = imgRe.exec(body))) {
    if (!fs.existsSync(path.join(PUBLIC, im[0]))) problems.push(`${rel}: 图片产物缺失 ${im[0]}`);
  }
  ok++;
}

// 代码块逐字完整性校验（源围栏内容 vs 目标围栏+mermaid 标签内容，去零宽字符后比对）
let integrityChecked = 0, integrityBad = [];
for (const rel of Object.keys(fm)) {
  const mf = byRel[rel];
  const target = `${mf.finalDate.slice(0, 10)}-${fm[rel].stem}.md`;
  const tp = path.join(POSTS, target);
  if (!fs.existsSync(tp)) continue;
  const srcText = fs.readFileSync(path.join(SRC, rel), 'utf8');
  const tgtText = fs.readFileSync(tp, 'utf8');
  const s = extractFences(srcText), t = extractTarget(tgtText);
  const norm = arr => arr.map(x => strip(x).replace(/\s+$/, '')).sort();
  const sc = norm(s.code), tc = norm(t.code), sm = norm(s.mermaid), tm = norm(t.mermaid);
  if (JSON.stringify(sc) !== JSON.stringify(tc) || JSON.stringify(sm) !== JSON.stringify(tm)) {
    integrityBad.push({ rel, srcCode: sc.length, tgtCode: tc.length, srcMM: sm.length, tgtMM: tm.length });
  }
  integrityChecked++;
}
console.log(`代码块完整性：检查 ${integrityChecked} 篇，不一致 ${integrityBad.length} 篇`);
integrityBad.slice(0, 20).forEach(x => console.log('  ✗ ' + JSON.stringify(x)));

console.log(`条目 ${Object.keys(fm).length}，通过 ${ok}，问题 ${problems.length}`);
problems.slice(0, 40).forEach(p => console.log('  ✗ ' + p));
const htmlCount = fs.existsSync(path.join(PUBLIC, 'posts')) ? fs.readdirSync(path.join(PUBLIC, 'posts')).filter(f => f.endsWith('.html')).length : 0;
console.log(`public/posts/*.html 总数: ${htmlCount}（期望 = 3 既有 + ${Object.keys(fm).length} 已迁移）`);
if (problems.length) process.exitCode = 1;