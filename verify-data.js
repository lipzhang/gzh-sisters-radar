'use strict';

// 快速校验 data/*.json：每份应有剧集/综艺各 30 条、rank 1..30、mediaId 唯一，统计与行数据一致。
const fs = require('node:fs');
const path = require('node:path');

const dataDir = path.join(__dirname, 'data');
const files = fs.existsSync(dataDir) ? fs.readdirSync(dataDir).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort() : [];
let failures = 0;
let checkedRows = 0;
const fail = message => { failures++; console.error('FAIL ' + message); };

if (!files.length) fail('data/ 下没有快照 JSON');
for (const file of files) {
  const expectedDate = file.slice(0, -5);
  let d;
  try { d = JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8')); } catch (e) { fail(file + ' JSON: ' + e.message); continue; }
  if (d.reportDate !== expectedDate) fail(file + ' reportDate 不一致');
  if (!d.generatedAt) fail(file + ' 无 generatedAt');
  for (const key of ['drama', 'variety']) {
    const b = d.categories && d.categories[key];
    if (!b || !Array.isArray(b.rows)) { fail(file + ' 缺 ' + key); continue; }
    if (b.rows.length !== 30) fail(file + ' ' + key + ' 不是 30 条: ' + b.rows.length);
    const ids = new Set();
    b.rows.forEach((r, i) => {
      if (r.rank !== i + 1) fail(file + ' ' + key + ' rank 不是 ' + (i + 1) + ': ' + r.rank);
      if (!r.mediaId || ids.has(r.mediaId)) fail(file + ' ' + key + ' mediaId 空或重复: ' + r.mediaId);
      ids.add(r.mediaId);
      if (!r.name) fail(file + ' ' + key + ' 缺 name');
      if (typeof r.sharePct !== 'number' || r.sharePct < 0 || r.sharePct > 100) fail(file + ' ' + key + ' 市占率异常: ' + r.sharePct);
      if (typeof r.vvCnt !== 'number') fail(file + ' ' + key + ' vvCnt 非数字');
    });
    checkedRows += b.rows.length;
  }
  for (const key of ['drama', 'variety']) {
    const s = d.stats && d.stats[key], b = d.categories[key];
    if (!s || !b) continue;
    const top1 = b.rows[0];
    if (s.top1.name !== top1.name) fail(file + ' ' + key + ' top1 不一致');
    const cr3 = Math.round(100 * b.rows.slice(0, 3).reduce((x, r) => x + r.sharePct, 0)) / 100;
    if (Math.abs(cr3 - s.cr3) > 0.05) fail(file + ' ' + key + ' cr3 不一致: ' + cr3 + ' vs ' + s.cr3);
  }
  console.log('OK ' + file + '（30×2 条）');
}
if (failures) { console.error('\nFAILED: ' + failures); process.exit(1); }
console.log('\n全部通过：' + files.length + ' 份快照，' + checkedRows + ' 条节目');
