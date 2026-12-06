'use strict';
/**
 * 遗留图片整改：把 source/_posts/img、img2 移动到规范位置 source/img/posts/git、git2，
 * 并同步改写 2026-12-06-git.md 的图片引用为站内绝对路径。
 * 用法: node tools/migrate-legacy-img.js [--dry-run]
 *
 * 安全策略：
 *  - 仅用 renameSync 移动文件（不删除任何文件内容）；重名且字节一致时覆盖去重，
 *    重名但内容不同则中止并报告（绝不覆盖不同内容）。
 *  - 移动后仅当源目录为空时 rmdirSync 移除空目录。
 *  - 引用改写只针对图片 markdown ](./img/、](./img2/ 与 HTML <img src>，逐类计数。
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'source');
const dry = process.argv.includes('--dry-run');
const sha = p => crypto.createHash('sha1').update(fs.readFileSync(p)).digest('hex');

const PAIRS = [
  { from: path.join(SRC, '_posts', 'img'), to: path.join(SRC, 'img', 'posts', 'git'), url: '/img/posts/git/' },
  { from: path.join(SRC, '_posts', 'img2'), to: path.join(SRC, 'img', 'posts', 'git2'), url: '/img/posts/git2/' }
];

const report = { moved: 0, dedup: 0, conflicts: [], dirsRemoved: [] };

for (const { from, to } of PAIRS) {
  if (!fs.existsSync(from)) { console.log('源目录不存在，跳过:', from); continue; }
  fs.mkdirSync(to, { recursive: true });
  const files = fs.readdirSync(from);
  for (const f of files) {
    const sp = path.join(from, f);
    const dp = path.join(to, f);
    if (!fs.statSync(sp).isFile()) { console.log('跳过非文件:', sp); continue; }
    if (fs.existsSync(dp)) {
      if (sha(sp) !== sha(dp)) { report.conflicts.push({ file: f, from, to }); continue; }
      report.dedup++;
    } else {
      report.moved++;
    }
    if (!dry) fs.renameSync(sp, dp); // 移动；重名一致时覆盖去重
  }
  // 源目录为空则移除
  if (!dry && fs.existsSync(from) && fs.readdirSync(from).length === 0) {
    fs.rmdirSync(from);
    report.dirsRemoved.push(from);
  }
}

// 改写 git.md 引用
const post = path.join(SRC, '_posts', '2026-12-06-git.md');
let text = fs.readFileSync(post, 'utf8');
const before = text;
const counts = {};
// markdown 图片：](./img/ → ](/img/posts/git/ ；](./img2/ → ](/img/posts/git2/
// 先处理 img2（更长前缀），再 img，避免 img 前缀误匹配 img2
text = text.replace(/\]\(\.\/img2\//g, () => { counts['./img2/'] = (counts['./img2/'] || 0) + 1; return '](/img/posts/git2/'; });
text = text.replace(/\]\(\.\/img\//g, () => { counts['./img/'] = (counts['./img/'] || 0) + 1; return '](/img/posts/git/'; });
// 兼容无 ./ 前缀的裸 img/ 与反斜杠（如有）
text = text.replace(/\]\(img2\//g, () => { counts['img2/'] = (counts['img2/'] || 0) + 1; return '](/img/posts/git2/'; });
text = text.replace(/\]\(img\//g, () => { counts['img/'] = (counts['img/'] || 0) + 1; return '](/img/posts/git/'; });
// HTML <img src="./img/...">
text = text.replace(/(<img[^>]+src=["'])\.\/img2\//g, (m, p1) => { counts['html img2'] = (counts['html img2'] || 0) + 1; return p1 + '/img/posts/git2/'; });
text = text.replace(/(<img[^>]+src=["'])\.\/img\//g, (m, p1) => { counts['html img'] = (counts['html img'] || 0) + 1; return p1 + '/img/posts/git/'; });

const changed = text !== before;
if (changed && !dry) fs.writeFileSync(post, text, 'utf8');

console.log('== 移动结果 ==');
console.log('纯移动(目标无):', report.moved, '| 重名一致覆盖去重:', report.dedup, '| 内容冲突:', report.conflicts.length);
if (report.conflicts.length) console.log('冲突明细:', JSON.stringify(report.conflicts));
console.log('移除空目录:', report.dirsRemoved.map(d => path.relative(SRC, d)).join(', ') || '(dry-run 未执行)');
console.log('== 引用改写 ==', JSON.stringify(counts), '| 文件改动:', changed);
if (dry) console.log('[dry-run] 未写入任何改动');
if (report.conflicts.length) process.exitCode = 1;