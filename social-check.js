'use strict';

const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.basename(__dirname) === 'scripts' ? path.resolve(__dirname, '..') : __dirname;
const AGG_URLS = ['https://raw.githubusercontent.com/jinzc/entertainment-ranking/main/data/entertainment_data.json', 'https://cdn.jsdelivr.net/gh/jinzc/entertainment-ranking@main/data/entertainment_data.json'];
async function fetchAgg() {
  let last;
  for (const url of AGG_URLS) for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': 'gzh-sisters-radar' }, signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error('aggregator HTTP ' + res.status);
      return await res.json();
    } catch (e) { last = e; console.error('retry ' + url + ': ' + (e.cause?.message || e.message)); }
  }
  throw new Error('聚合 JSON 获取失败: ' + (last?.cause?.message || last?.message));
}

function args(argv) {
  const out = { date: null, top: 10 };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--date') out.date = argv[++i];
    else if (argv[i].startsWith('--date=')) out.date = argv[i].slice(7);
    else if (argv[i] === '--top') out.top = Number(argv[++i]);
    else if (argv[i].startsWith('--top=')) out.top = Number(argv[i].slice(6));
    else throw new Error('Unknown arg: ' + argv[i]);
  }
  if (!out.date || !/^\d{4}-\d{2}-\d{2}$/.test(out.date)) throw new Error('Usage: node scripts/social-check.js --date=YYYY-MM-DD [--top=10]');
  return out;
}

const norm = s => String(s || '').toLowerCase().replace(/\s+/g, '').replace(/[·•・:：—–\-（）()《》<>“”"'!?！？,.，。]/g, '');
function bases(name) {
  const raw = String(name || '').trim();
  const noSeason = raw.replace(/(第[一二三四五六七八九十0-9]+季|第[一二三四五六七八九十0-9]+期|season\s*\d+)/gi, '').trim();
  const out = [norm(noSeason)];
  const first = noSeason.split(/\s+/)[0];
  if (first && first !== noSeason) out.push(norm(first));
  return [...new Set(out)].filter(x => x.length >= 2);
}

async function main() {
  const opt = args(process.argv.slice(2));
  const dataFile = path.join(ROOT, 'data', opt.date + '.json');
  if (!fs.existsSync(dataFile)) throw new Error('没有 ' + dataFile + '，先跑 npm run fetch -- --date=' + opt.date);
  const daily = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  const agg = await fetchAgg();
  const groups = Object.values(agg.sources || {}).filter(x => Array.isArray(x.items));
  const out = ['# 社交热榜交叉核验 · ' + opt.date, '', '> 来源：`jinzc/entertainment-ranking` 聚合 JSON（不是原始平台 API）；聚合更新时间 ' + agg.update_time + '。', '> 只用于找传播线索。按节目名模糊匹配，可能有同名误配；要引用请回到链接看原帖/日期/互动量。', ''];
  for (const key of ['drama', 'variety']) {
    const board = daily.categories[key];
    out.push('## ' + board.label + ' Top ' + opt.top, '');
    for (const show of board.rows.slice(0, opt.top)) {
      const needles = bases(show.name);
      const hits = [];
      for (const g of groups) {
        const items = g.items.filter(item => { const t = norm(item.title || item.name || ''); return needles.some(n => t.includes(n)); });
        if (items.length) hits.push({ source: g.source_name || g.source_key, items });
      }
      out.push('### ' + show.rank + '. ' + show.name + ' · 市占率 ' + show.sharePct.toFixed(2) + '%');
      if (!hits.length) { out.push('- 没有匹配项（可能是不在榜、名字写法不同，或该聚合源未覆盖）', ''); continue; }
      out.push('- 命中：' + hits.map(h => h.source + ' ' + h.items.length + ' 条').join('；'));
      for (const h of hits) for (const item of h.items.slice(0, 4)) out.push('  - ' + h.source + ' #' + item.rank + '：' + String(item.title).replace(/\s+/g, ' ').slice(0, 150) + (item.url ? ' — ' + item.url : ''));
      out.push('');
    }
  }
  out.push('## 使用提示', '', '- 这是“是否有人在讨论”的种子，不是有效声量：微博榜 heat 只有名次、抖音是站内播放、B站是视频播放、豆瓣只是条目排名。', '- 真正写稿前至少点开两个原链接，记录标题、发布时间、账号和互动量；无法回到原页的，不写进事实段。', '');
  const text = out.join('\n');
  const outFile = path.join(ROOT, 'reports', opt.date + '-社交热榜交叉核验.md');
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, text, 'utf8');
  console.log(text);
  console.error('written ' + outFile);
}

main().catch(e => { console.error(e.stack || e.message); process.exit(1); });