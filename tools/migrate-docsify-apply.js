'use strict';
/**
 * docsify → Hexo 迁移机械转换脚本
 * 用法: node tools/migrate-docsify-apply.js [--force]
 * 输入: tools/migrate-data/manifest.json + frontmatter.json（LLM 语义层逐批生成）
 * 输出: source/_posts/<date>-<stem>.md + source/img/posts/<slug>/* + apply-report.json
 *
 * 转换规则（全部 fence-aware，代码块内容逐字保留）：
 *  1. 删除文件头垃圾空标题行（# / ### / # ### / # ##）
 *  2. 首个真实 H1 与 title 归一化一致 → 删除（标题上移入 front-matter）
 *  3. 标题层级统一平移使正文最低标题级 = ##（代码围栏内不动）
 *  4. 零宽字符清除（全文，含围栏内——不可见水印非内容）；水印空格串仅围栏外清除
 *  5. base64 垃圾串：仅 entry.garbageClean=true 时移除并逐处记录
 *  6. ```mermaid 围栏 → {% mermaid %}…{% endmermaid %} + mermaid: true
 *  7. 含 {{ }}/{% %} 的普通代码围栏 → {% raw %} 包裹（防 Nunjucks 求值）
 *  8. 图片引用（围栏外 md + html）→ 复制并按 slug 映射改写为 /img/posts/<slug>/<file>
 *     - nio.md ./img/duo. 截断引用 → duo.png 修复（记录）
 *     - Typora 本机绝对路径图 → 复制救回 work-solid
 *     - 缺失 → 保留原引用 + 记录
 *  9. 互链：仅 MANUAL_MAP（git/git.md → 现有 9850e89e）当场改写，其余留给 links 脚本
 * 10. front-matter 由 js-yaml 序列化；不写 abbrlink/sticky/password/cover
 * 幂等：目标已存在默认跳过（--force 覆盖）；图片同尺寸跳过。
 */
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const ROOT = path.join(__dirname, '..');
const SRC = 'D:/program/idea_project/blog/docs/docs';
const DATA = path.join(__dirname, 'migrate-data');
const POSTS = path.join(ROOT, 'source', '_posts');
const IMG_OUT = path.join(ROOT, 'source', 'img', 'posts');

const SLUG_MAP = {
  '01/Java/thymeleaf': 'thymeleaf',
  '01/rpc': 'rpc',
  '01/rpc/network/img': 'rpc-network',
  '01/springMybatis/img': 'mybatis',
  '01/springMybatis/plusimg': 'mybatis-plus',
  '01/springbootdatajdbc/img': 'datajdbc',
  'RocketMQ/img': 'rocketmq',
  'WebSocket/img': 'websocket',
  '__typora__': 'work-solid',
  'ai/cursor/img': 'ai-cursor',
  'ai/langchain/img': 'ai-langchain',
  'ai/skill/img': 'ai-skill',
  'ai/笔记/img': 'ai-notes',
  'git/img': 'git',
  'git/img2': 'git2',
  'java/Spring AI/images': 'springai',
  'java/designmode/img': 'designmode',
  'java/javaFundation/img': 'javafundation',
  'java/spring/mvc/img': 'springmvc',
  'maven/sikll/img': 'maven',
  'mianshi/场景题/img': 'mianshi-scene',
  'mianshi/面试题/img': 'mianshi-interview',
  'netty/img': 'netty',
  'product/img': 'product',
  'typora/img': 'typora',
  'windows/windows的使用技巧/img': 'windows',
  'work/enjoy/img': 'work-enjoy',
  'work/img': 'work',
  'work/question/img': 'work-question',
  '操作系统/用户态和内核态之间的切换/images': 'os-kernel'
};

const MANUAL_LINK_MAP = { 'git/git.md': '/posts/9850e89e.html' };

const ZW_RE = /[\u200B-\u200F\u2060-\u2064\uFEFF\u061C\u180E]/g;
const WM_SPACE_RE = /[\u2000-\u200A\u205F]{2,}/g;
const B64_RE = /[A-Za-z0-9+/]{20,}=[A-Za-z0-9+/=]{20,}/g;
const REF_RE = /(!?)\[[^\]]*\]\(\s*([^)\s]+)(?:\s+["'][^"']*["'])?\s*\)/g;
const IMG_TAG_RE = /(<img[^>]+src=["'])([^"']+)(["'])/gi;
const GARBAGE_H_RE = /^(#{1,6}\s*)+$/;

const norm = s => String(s).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// 围栏匹配：支持 blockquote 内围栏（> ```lang）
function fenceMatch(line) { return line.match(/^((?:\s{0,3}>\s?)+)?\s{0,3}(`{3,}|~{3,})(.*)$/); }

function isFenceClose(line, fence) {
  const fm = fenceMatch(line);
  return fm && fm[2][0] === fence.ch && fm[2].length >= fence.len && fm[3].trim() === '';
}

function headingMatch(line) { return line.match(/^(#{1,6})(\s+(.*))?$/); }

// 与 scan 一致的图片解析
function resolveImage(fileRel, raw) {
  let target = raw.replace(/\\/g, '/');
  try { target = decodeURIComponent(target); } catch (e) {}
  let abs;
  if (/^[A-Za-z]:\//.test(target)) abs = target;
  else if (target.startsWith('/')) abs = path.join(SRC, target);
  else abs = path.resolve(path.dirname(path.join(SRC, fileRel)), target);
  return abs.replace(/\\/g, '/');
}

function transform(rel, mf, entry, report) {
  const text = fs.readFileSync(path.join(SRC, rel), 'utf8');
  let lines = text.split(/\r?\n/);
  const rec = { rel, imagesCopied: [], imageFixes: [], missingImages: [], garbageRemoved: [], zwRemoved: 0, wmRemoved: 0, headingShift: 0, mermaidConverted: 0, rawWrapped: 0, manualLinks: [], clampedHeadings: [] };

  // 1. 删除文件头垃圾空标题（允许其间空行）
  let start = 0;
  while (start < lines.length) {
    const t = lines[start];
    if (t.trim() === '') { start++; continue; }
    if (GARBAGE_H_RE.test(t) && t.trim() !== '') {
      // 仅当是纯 # 组合（无实际文字）才算垃圾
      if (/^[\s#]+$/.test(t)) { rec.garbageRemoved.push({ line: start + 1, text: t, kind: 'empty-heading' }); start++; continue; }
    }
    break;
  }
  lines = lines.slice(start);

  // 2. 首个真实标题若为 H1 且与 title 归一化一致 → 删除
  let fence = null;
  let firstHeadingIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    const fm = fenceMatch(lines[i]);
    if (fence) { if (isFenceClose(lines[i], fence)) fence = null; continue; }
    if (fm) { fence = { ch: fm[2][0], len: fm[2].length }; continue; }
    const hm = headingMatch(lines[i]);
    if (hm) { firstHeadingIdx = i; break; }
  }
  let titleH1Removed = false;
  if (firstHeadingIdx >= 0) {
    const hm = headingMatch(lines[firstHeadingIdx]);
    if (hm[1].length === 1 && hm[3] && norm(hm[3]) === norm(entry.title)) {
      lines.splice(firstHeadingIdx, 1);
      titleH1Removed = true;
    }
  }
  rec.titleH1Removed = titleH1Removed;

  // 3. 计算标题平移量（围栏外）
  fence = null;
  let minLevel = 99, maxLevel = 0;
  for (const line of lines) {
    const fm = fenceMatch(line);
    if (fence) { if (isFenceClose(line, fence)) fence = null; continue; }
    if (fm) { fence = { ch: fm[2][0], len: fm[2].length }; continue; }
    const hm = headingMatch(line);
    if (hm && hm[3] && hm[3].trim()) { minLevel = Math.min(minLevel, hm[1].length); maxLevel = Math.max(maxLevel, hm[1].length); }
  }
  const shift = minLevel === 99 ? 0 : 2 - minLevel;
  rec.headingShift = shift;

  // 4~9. 单 pass 状态机
  const out = [];
  fence = null;
  let mermaidFence = null;
  let buf = null; // 普通围栏缓冲 {open, lines}
  const imgByLine = {};
  // 图片引用按原始行号索引不可靠（前面删了行），改为逐行现场匹配
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    const zwBefore = (line.match(ZW_RE) || []).length;
    if (zwBefore) { line = line.replace(ZW_RE, ''); rec.zwRemoved += zwBefore; }

    const fm = fenceMatch(line);
    if (fence) {
      if (isFenceClose(line, fence)) {
        if (mermaidFence) { out.push('{% endmermaid %}'); mermaidFence = null; }
        else if (buf) {
          const hasNj = buf.lines.some(l => /\{\{|\{%/.test(l));
          if (hasNj) { out.push('{% raw %}'); rec.rawWrapped++; }
          out.push(buf.open, ...buf.lines, line);
          if (hasNj) out.push('{% endraw %}');
          buf = null;
        } else out.push(line);
        fence = null;
      } else {
        if (mermaidFence) out.push(line);
        else if (buf) buf.lines.push(line);
        else out.push(line);
      }
      continue;
    }
    if (fm) {
      fence = { ch: fm[2][0], len: fm[2].length };
      if (/^\s*mermaid\s*$/i.test(fm[3])) { out.push('{% mermaid %}'); mermaidFence = fence; rec.mermaidConverted++; }
      else buf = { open: line, lines: [] };
      continue;
    }

    // 围栏外：标题平移
    const hm = headingMatch(line);
    if (hm && hm[3] && hm[3].trim() && shift !== 0) {
      let lv = hm[1].length + shift;
      if (lv > 6) { lv = 6; rec.clampedHeadings.push(line.slice(0, 50)); }
      if (lv < 1) lv = 1;
      line = '#'.repeat(lv) + (hm[2] || '');
    }

    // base64 垃圾串（仅授权文件）
    if (entry.garbageClean) {
      line = line.replace(B64_RE, m => { rec.garbageRemoved.push({ kind: 'base64', text: m }); return ''; });
    }

    // 水印空格串（围栏外）
    const wmBefore = (line.match(WM_SPACE_RE) || []).length;
    if (wmBefore) { line = line.replace(WM_SPACE_RE, ''); rec.wmRemoved += wmBefore; }

    // 图片改写（md 引用）
    line = line.replace(REF_RE, (whole, bang, raw) => {
      if (bang !== '!') {
        // 本地互链：仅 MANUAL_MAP
        let t = raw.replace(/\\/g, '/');
        try { t = decodeURIComponent(t); } catch (e) {}
        const normT = t.replace(/^\.\//, '').replace(/^\//, '');
        if (MANUAL_LINK_MAP[normT]) { rec.manualLinks.push({ raw, to: MANUAL_LINK_MAP[normT] }); return whole.replace(raw, MANUAL_LINK_MAP[normT]); }
        return whole;
      }
      if (/^(https?:|data:|mailto:)/i.test(raw)) return whole;
      let abs = resolveImage(rel, raw);
      let exists = fs.existsSync(abs);
      let fixedRaw = null;
      if (!exists && /\.$/.test(abs)) {           // duo. 截断修复
        const cand = abs + 'png';
        if (fs.existsSync(cand)) { abs = cand; exists = true; fixedRaw = raw; }
      }
      if (!exists) { rec.missingImages.push({ raw, resolved: abs }); return whole; }
      const dir = path.dirname(abs).replace(/\\/g, '/');
      const slugDir = dir.startsWith(SRC) ? path.relative(SRC, dir).replace(/\\/g, '/') : '__typora__';
      const slug = SLUG_MAP[slugDir] || slugDir.replace(/[\/\\]/g, '-').toLowerCase();
      if (!SLUG_MAP[slugDir]) report.unmappedDirs.add(slugDir);
      const file = path.basename(abs);
      const destDir = path.join(IMG_OUT, slug);
      const dest = path.join(destDir, file);
      if (!fs.existsSync(dest) || fs.statSync(dest).size !== fs.statSync(abs).size) {
        fs.mkdirSync(destDir, { recursive: true });
        fs.copyFileSync(abs, dest);
        rec.imagesCopied.push(`${slug}/${file}`);
      }
      if (fixedRaw) rec.imageFixes.push({ from: fixedRaw, to: `/img/posts/${slug}/${file}` });
      return whole.replace(raw, `/img/posts/${slug}/${file}`);
    });

    // HTML <img>（围栏外）
    line = line.replace(IMG_TAG_RE, (whole, pre, raw, post) => {
      if (/^(https?:|data:)/i.test(raw)) return whole;
      const abs = resolveImage(rel, raw);
      if (!fs.existsSync(abs)) { rec.missingImages.push({ raw, resolved: abs, kind: 'html' }); return whole; }
      const dir = path.dirname(abs).replace(/\\/g, '/');
      const slugDir = dir.startsWith(SRC) ? path.relative(SRC, dir).replace(/\\/g, '/') : '__typora__';
      const slug = SLUG_MAP[slugDir] || slugDir.replace(/[\/\\]/g, '-').toLowerCase();
      const file = path.basename(abs);
      const destDir = path.join(IMG_OUT, slug);
      const dest = path.join(destDir, file);
      if (!fs.existsSync(dest) || fs.statSync(dest).size !== fs.statSync(abs).size) {
        fs.mkdirSync(destDir, { recursive: true });
        fs.copyFileSync(abs, dest);
        rec.imagesCopied.push(`${slug}/${file}`);
      }
      return pre + `/img/posts/${slug}/${file}` + post;
    });

    out.push(line);
  }

  // front-matter
  const fmObj = {
    title: entry.title,
    date: mf.finalDate,
    updated: mf.finalUpdated,
    description: entry.description,
    keywords: entry.keywords || (entry.tags || []).join(','),
    categories: entry.categories,
    tags: entry.tags,
    comments: true
  };
  if (rec.mermaidConverted > 0) fmObj.mermaid = true;
  if (entry.mathjax) fmObj.mathjax = true;
  const fmText = yaml.dump(fmObj, { lineWidth: -1, noRefs: true, quotingType: '"' });
  const target = `${mf.finalDate.slice(0, 10)}-${entry.stem}.md`;
  const body = out.join('\n').replace(/\s+$/, '') + '\n';
  return { target, content: '---\n' + fmText + '---\n\n' + body, rec, fmObj };
}

function main() {
  const force = process.argv.includes('--force');
  const manifest = JSON.parse(fs.readFileSync(path.join(DATA, 'manifest.json'), 'utf8'));
  const fmPath = path.join(DATA, 'frontmatter.json');
  if (!fs.existsSync(fmPath)) { console.error('缺少 frontmatter.json'); process.exit(1); }
  const frontmatter = JSON.parse(fs.readFileSync(fmPath, 'utf8'));
  const byRel = {};
  manifest.files.forEach(f => { byRel[f.rel] = f; });

  const reportPath = path.join(DATA, 'apply-report.json');
  const report = fs.existsSync(reportPath) ? JSON.parse(fs.readFileSync(reportPath, 'utf8')) : { files: {}, unmappedDirs: [] };
  report.unmappedDirs = new Set(report.unmappedDirs || []);
  const run = { at: new Date().toISOString(), written: [], skippedExisting: [], errors: [] };

  for (const rel of Object.keys(frontmatter)) {
    const entry = frontmatter[rel];
    const mf = byRel[rel];
    if (!mf) { run.errors.push({ rel, error: 'manifest 中不存在' }); continue; }
    if (mf.skip) { run.errors.push({ rel, error: '跳过项不应出现在 frontmatter.json' }); continue; }
    try {
      const { target, content, rec, fmObj } = transform(rel, mf, entry, report);
      const dest = path.join(POSTS, target);
      if (fs.existsSync(dest) && !force) { run.skippedExisting.push(target); report.files[rel] = Object.assign(report.files[rel] || {}, rec, { target, status: 'existing' }); continue; }
      // 预 lint：序列化结果必须可解析且字段齐全
      const parsed = yaml.load(content.split('---')[1]);
      if (!parsed.title || !parsed.date || !parsed.categories || !parsed.tags) throw new Error('front-matter 字段缺失');
      const descLen = String(fmObj.description || '').length;
      if (descLen < 40 || descLen > 160) console.warn(`  [warn] ${rel} description 长度 ${descLen}（建议 60~120）`);
      fs.writeFileSync(dest, content, 'utf8');
      run.written.push(target);
      report.files[rel] = Object.assign({}, rec, { target, status: 'written', abbrlink: null });
      console.log(`  ✓ ${target}`);
    } catch (e) {
      run.errors.push({ rel, error: e.message });
      console.error(`  ✗ ${rel}: ${e.message}`);
    }
  }

  report.unmappedDirs = [...report.unmappedDirs];
  report.runs = (report.runs || []).concat(run);
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 1), 'utf8');
  console.log(`\n写入 ${run.written.length}，已存在跳过 ${run.skippedExisting.length}，错误 ${run.errors.length}`);
  if (report.unmappedDirs.length) console.log('未映射图片目录:', report.unmappedDirs);
  if (run.errors.length) { console.log(JSON.stringify(run.errors, null, 1)); process.exitCode = 1; }
}

main();