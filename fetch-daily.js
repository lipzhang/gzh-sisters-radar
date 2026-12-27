'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DengtaClient, H5_PAGE } = require('./dengta-client');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const REPORT_DIR = path.join(ROOT, 'reports');

const CATEGORIES = {
  drama: { key: 'drama', label: '剧集', note: '剧集（全网：电视剧+网剧）', configCode: '1', typeCode: '12', platformCode: 'beaconmarketshare_play_vv', metric: '正片播放量（次）+ 正片播放市占率（%）' },
  variety: { key: 'variety', label: '综艺', note: '综艺（全网：综艺+网综）', configCode: '2', typeCode: '34', platformCode: 'beaconmarketshare', metric: '正片播放市占率（%）+ 播放指数（灯塔原值，不是次数）' }
};

const PLATFORM_NAMES = { iqiyi: '爱奇艺', tencent: '腾讯视频', youku: '优酷', mango: '芒果TV', bilibili: '哔哩哔哩' };

function parseArgs(argv) {
  let dateArg = null, lookback = 7;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') { console.log('用法: node fetch-daily.js [--date=YYYY-MM-DD] [--lookback=7]'); process.exit(0); }
    if (arg.startsWith('--date=')) dateArg = arg.slice(7);
    else if (arg === '--date') dateArg = argv[++i];
    else if (arg.startsWith('--lookback=')) lookback = Number(arg.slice(11));
    else if (arg === '--lookback') lookback = Number(argv[++i]);
    else throw new Error('未知参数: ' + arg);
  }
  if (!Number.isInteger(lookback) || lookback < 1 || lookback > 31) throw new Error('--lookback 须为 1–31 的整数');
  if (dateArg !== null && !/^\d{4}-\d{2}-\d{2}$/.test(dateArg)) throw new Error('--date 格式为 YYYY-MM-DD');
  return { dateArg, lookback };
}

function addDays(ymd, n) {
  const dt = new Date(Date.UTC(Number(ymd.slice(0, 4)), Number(ymd.slice(4, 6)) - 1, Number(ymd.slice(6, 8))));
  dt.setUTCDate(dt.getUTCDate() + n);
  return String(dt.getUTCFullYear()) + String(dt.getUTCMonth() + 1).padStart(2, '0') + String(dt.getUTCDate()).padStart(2, '0');
}

function daysBetween(fromYmd, toYmd) {
  const a = Date.UTC(Number(fromYmd.slice(0, 4)), Number(fromYmd.slice(4, 6)) - 1, Number(fromYmd.slice(6, 8)));
  const b = Date.UTC(Number(toYmd.slice(0, 4)), Number(toYmd.slice(4, 6)) - 1, Number(toYmd.slice(6, 8)));
  return Math.round((b - a) / 86400000);
}

function shanghaiNow() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(p => [p.type, p.value]));
  return { ymd: parts.year + parts.month + parts.day, hour: Number(parts.hour), text: parts.year + '-' + parts.month + '-' + parts.day + ' ' + parts.hour + ':' + Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', minute: '2-digit' }).formatToParts(new Date()).map(p => [p.type, p.value])).minute + ' (Asia/Shanghai)' };
}

function dash(ymd) { return ymd.slice(0, 4) + '-' + ymd.slice(4, 6) + '-' + ymd.slice(6, 8); }
function round(value, digits = 2) { const p = 10 ** digits; return Math.round(value * p) / p; }
function pct(value) { return (value >= 0 ? '+' : '') + value.toFixed(2); }

function normalizeRow(row, index, dateYmd) {
  const cnt = Number(row.cnt);
  const vv = Number(row.vvCnt);
  let daysOnline = null;
  if (/^\d{8}$/.test(String(row.openDay || ''))) {
    const diff = daysBetween(String(row.openDay), dateYmd) + 1;
    if (diff >= 1 && diff <= 3000) daysOnline = diff;
  }
  return {
    rank: Number(row.mediaRank) + 1,
    mediaId: String(row.mediaId || ''),
    name: String(row.mediaName || '').replace(/[\u200B-\u200D\uFEFF]/g, '').trim(),
    sharePct: Number.isFinite(cnt) ? cnt * 100 : null,
    vvCnt: Number.isFinite(vv) ? vv : null,
    vvCntWithUnit: row.vvCntWithUnit || null,
    shownValue: row.columnValue1 ?? null,
    platforms: row.platforms || '',
    platformCode: row.platformCode || '',
    genres: row.filmType ? String(row.filmType).split(',').filter(Boolean) : [],
    openDay: row.openDay || null,
    openDayStr: row.openDayStr || '',
    daysOnline,
    updatedAt: row.modifiedTime || null,
    detailUrl: row.detailUrl || '',
    poster: row.poster || '',
    apiRankChange: row.rankChange ?? null
  };
}

function normalizeBoard(cat, dateYmd, raw, capturedAt) {
  return {
    key: cat.key, label: cat.label, note: cat.note, reportDate: dash(dateYmd),
    request: raw.request, titleInfo: raw.titleInfo, tips: raw.tips, tabList: raw.tabList,
    calendar: { showDate: raw.calendarMap.showDate, startDate: raw.calendarMap.startDate, endDate: raw.calendarMap.endDate, defaultDateType: raw.calendarMap.defaultDateType },
    market: raw.market,
    capturedAt,
    rows: raw.rows.map((row, index) => normalizeRow(row, index, dateYmd)).sort((a, b) => a.rank - b.rank)
  };
}

function summarizeBoard(board, prevBoard) {
  const rows = board.rows;
  const prevByMedia = new Map((prevBoard ? prevBoard.rows : []).map(row => [row.mediaId, row]));
  const share = rows.map(row => row.sharePct || 0);
  const shareSum = n => round(share.slice(0, n).reduce((a, b) => a + b, 0), 2);
  const prevShare = prevBoard ? prevBoard.rows.map(row => row.sharePct || 0) : null;
  const previousShareSum = prevShare ? n => round(prevShare.slice(0, n).reduce((a, b) => a + b, 0), 2) : null;
  const changes = rows.map(row => {
    const prev = prevByMedia.get(row.mediaId);
    return {
      mediaId: row.mediaId, name: row.name, rank: row.rank, prevRank: prev ? prev.rank : null,
      rankDelta: prev ? prev.rank - row.rank : null,
      sharePct: round(row.sharePct || 0, 2),
      shareDeltaPp: prev && row.sharePct != null && prev.sharePct != null ? round(row.sharePct - prev.sharePct, 2) : null,
      vvDeltaPct: board.key === 'drama' && prev && row.vvCnt && prev.vvCnt ? round((row.vvCnt / prev.vvCnt - 1) * 100, 2) : null
    };
  });
  const platformCodes = {};
  let exclusive = 0, multip = 0;
  const genres = {};
  for (const row of rows) {
    for (const code of String(row.platformCode || '').split(',').filter(Boolean)) platformCodes[code] = (platformCodes[code] || 0) + 1;
    if (String(row.platforms).includes('独播')) exclusive++; else multip++;
    for (const genre of row.genres) genres[genre] = (genres[genre] || 0) + 1;
  }
  const sortedCounts = obj => Object.entries(obj).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'));
  const onlineDays = rows.map(row => row.daysOnline).filter(x => x != null).sort((a, b) => a - b);
  const median = onlineDays.length ? onlineDays[Math.floor(onlineDays.length / 2)] : null;
  const rankedChanges = changes.filter(x => x.rankDelta != null);
  return {
    top1: { name: rows[0].name, sharePct: round(rows[0].sharePct || 0, 2), vvCnt: rows[0].vvCnt, vvCntWithUnit: rows[0].vvCntWithUnit },
    cr3: shareSum(3), cr5: shareSum(5), cr10: shareSum(10), cr30: shareSum(30),
    leadOver2Pp: rows.length > 1 ? round((rows[0].sharePct || 0) - (rows[1].sharePct || 0), 2) : null,
    previousCr3: previousShareSum ? previousShareSum(3) : null, previousCr5: previousShareSum ? previousShareSum(5) : null, previousCr10: previousShareSum ? previousShareSum(10) : null,
    platformCodes: Object.fromEntries(sortedCounts(platformCodes).map(([k, v]) => [PLATFORM_NAMES[k] || k, v])),
    exclusive, multip,
    genreTop: sortedCounts(genres).slice(0, 8),
    medianDaysOnline: median, fresh7: onlineDays.filter(x => x <= 7).length, old30: onlineDays.filter(x => x >= 30).length,
    risers: rankedChanges.filter(x => x.rankDelta > 0).sort((a, b) => b.rankDelta - a.rankDelta || b.shareDeltaPp - a.shareDeltaPp).slice(0, 5),
    fallers: rankedChanges.filter(x => x.rankDelta < 0).sort((a, b) => a.rankDelta - b.rankDelta || a.shareDeltaPp - b.shareDeltaPp).slice(0, 5),
    absentFromPrevTop30: prevBoard ? changes.filter(x => x.prevRank == null).slice(0, 8) : [],
    changes
  };
}

function mdTable(board, summary) {
  const lines = ['| 排名 | 节目 | 正片播放量/播放指数 | 播放市占率 | 较前日排名 | 平台 | 上线 |', '|---:|---|---:|---:|---:|---|---|'];
  for (const row of board.rows.slice(0, 15)) {
    const ch = summary.changes.find(x => x.mediaId === row.mediaId);
    let move = '—';
    if (ch && ch.prevRank != null && ch.rankDelta !== 0) move = ch.rankDelta > 0 ? '↑' + ch.rankDelta : '↓' + Math.abs(ch.rankDelta);
    else if (ch && ch.prevRank != null) move = '持平';
    else if (ch && ch.prevRank == null) move = '前日榜外';
    const value = board.key === 'drama' ? (row.vvCntWithUnit ? row.vvCntWithUnit.value + row.vvCntWithUnit.unit : String(row.vvCnt)) : '指数 ' + row.vvCnt;
    lines.push('| ' + row.rank + ' | ' + row.name + ' | ' + value + ' | ' + (row.sharePct || 0).toFixed(2) + '% | ' + move + ' | ' + row.platforms + ' | ' + (row.openDayStr || '') + ' |');
  }
  return lines.join('\n');
}

function renderReport(dataset) {
  const out = [];
  const isRealtime = dataset.reportKind === 'realtime';
  out.push('# 灯塔剧综日报 · ' + dataset.reportDate + (isRealtime ? ' 实时榜（未收官）' : ' 全日榜'));
  out.push('');
  if (isRealtime) out.push('> ⚠️ 这是当天实时榜（showDate=今天、页面标题含「实时」），不是全日榜；数字还会变，不能和前日全日榜混说。');
  out.push('> 数据：灯塔专业版官方 H5 网播日榜（剧集-全部、综艺-全部）。采集：' + dataset.generatedAt + '；数据源更新日期见各榜 modifiedTime。这是内部分析底稿，不是公众号成稿。');
  out.push('> 口径：剧集看「正片播放量（次）」与「播放市占率」；综艺看「正片播放市占率」与「播放指数」。两类榜分母不同，不横向比较数值。');
  out.push('> 灯塔日榜每天约 8 点前更新前一天全日榜。实时榜是当天口径，不能当全日数，也不能和全日榜混说。');
  out.push('');
  for (const key of ['drama', 'variety']) {
    const board = dataset.categories[key], s = dataset.stats[key];
    out.push('## ' + board.label + ' Top 15');
    out.push('');
    out.push(mdTable(board, s));
    out.push('');
    out.push('**数字速读**');
    out.push('');
    out.push('- 榜首：' + s.top1.name + '，市占率 ' + s.top1.sharePct.toFixed(2) + '%，领先第 2 名 ' + (s.leadOver2Pp == null ? '-' : s.leadOver2Pp.toFixed(2)) + ' 个百分点；前3/前5/前10 合计 ' + s.cr3.toFixed(2) + '% / ' + s.cr5.toFixed(2) + '% / ' + s.cr10.toFixed(2) + '%。');
    out.push('- 集中度较前日：前3 ' + (s.previousCr3 == null ? '—' : pct(s.cr3 - s.previousCr3) + 'pp') + '，前5 ' + (s.previousCr5 == null ? '—' : pct(s.cr5 - s.previousCr5) + 'pp') + '，前10 ' + (s.previousCr10 == null ? '—' : pct(s.cr10 - s.previousCr10) + 'pp') + '。');
    out.push('- 上升：' + (s.risers.length ? s.risers.map(x => x.name + '（第' + x.prevRank + '→' + x.rank + '，市占率' + pct(x.shareDeltaPp) + 'pp）').join('；') : '前日无可比重合项') + '。');
    out.push('- 下降：' + (s.fallers.length ? s.fallers.map(x => x.name + '（第' + x.prevRank + '→' + x.rank + '，市占率' + pct(x.shareDeltaPp) + 'pp）').join('；') : '前日无可比重合项') + '。');
    out.push('- 前日未进 Top30：' + (s.absentFromPrevTop30.length ? s.absentFromPrevTop30.map(x => x.name + '（现在第' + x.rank + '）').join('；') : '无') + '。');
    out.push('- Top30 平台覆盖（按 platformCode 计数）：' + Object.entries(s.platformCodes).map(([k, v]) => k + ' ' + v).join('、') + '；独播 ' + s.exclusive + ' 个，多平台 ' + s.multip + ' 个。');
    out.push('- Top30 题材出现次数：' + (s.genreTop.length ? s.genreTop.map(([k, v]) => k + ' ' + v).join('、') : '—') + '。');
    out.push('- 上线时长：中位 ' + (s.medianDaysOnline == null ? '—' : s.medianDaysOnline + ' 天') + '；7 天内 ' + s.fresh7 + ' 个，30 天及以上 ' + s.old30 + ' 个。');
    out.push('');
  }
  out.push('## 数据边界');
  out.push('');
  out.push('- 灯塔网播日榜是「注意力份额」：能证明排位、市占率、平台/题材/生命周期结构，不能直接证明口碑、剧情好坏、因果，也不等于云合有效播放。');
  out.push('- 本脚本只取日榜「正片播放」口径，不把剧集的播放量与综艺的播放指数混算。');
  out.push('- 未接入舆情/评论/搜索指数：不因为上榜就写“全网热议”。要用「舆情热度」另找可靠数据并把口径写清。');
  out.push('- 源为官方 H5 的匿名内部接口（非公开开发者 API），仅内部选题参考；不要转卖接口或高频轮询。');
  return out.join('\n') + '\n';
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const now = shanghaiNow();
  let targetYmd;
  if (args.dateArg) targetYmd = args.dateArg.replaceAll('-', '');
  else targetYmd = now.hour >= 9 ? addDays(now.ymd, -1) : addDays(now.ymd, -2);
  if (targetYmd > now.ymd) throw new Error('不能抓未来的日期: ' + dash(targetYmd));
  const dates = [];
  for (let i = args.lookback - 1; i >= 0; i--) dates.push(addDays(targetYmd, -i));
  console.log('灯塔日榜 → ' + dash(targetYmd) + '（回看 ' + args.lookback + ' 天；当前上海时间 ' + now.text + '）');
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  const client = new DengtaClient();
  const datasets = new Map();
  for (const ymd of dates) {
    const capturedAt = new Date().toISOString();
    const dataset = { schemaVersion: 1, reportKind: ymd === now.ymd ? 'realtime' : 'final', reportDate: dash(ymd), generatedAt: capturedAt, source: { name: '灯塔专业版官方 H5 网播日榜', page: H5_PAGE, access: '官方 H5 匿名 MTop 接口 v3.0（无账号登录）', disclaimer: '网页内部接口，非公开开发者 API；仅作内部选题参考，可能变更。' }, categories: {} };
    let ok = true;
    for (const cat of Object.values(CATEGORIES)) {
      try {
        const raw = await client.rankList(cat, ymd);
        dataset.categories[cat.key] = normalizeBoard(cat, ymd, raw, capturedAt);
        const latest = dataset.categories[cat.key].rows[0]?.updatedAt || '—';
        console.log('  ' + dash(ymd) + ' ' + cat.label + ' 30条 · ' + dataset.categories[cat.key].rows[0]?.name + ' · 榜内时间 ' + latest);
      } catch (error) {
        ok = false;
        console.error('  失败 ' + dash(ymd) + ' ' + cat.label + ': ' + error.message);
      }
    }
    if (ok) datasets.set(ymd, dataset);
    else if (ymd === targetYmd) throw new Error('目标日期 ' + dash(targetYmd) + ' 采集失败，请稍后重试');
  }
  const allDates = [...datasets.keys()].sort();
  for (const ymd of allDates) {
    const ds = datasets.get(ymd);
    ds.stats = {};
    for (const key of ['drama', 'variety']) {
      const prev = datasets.get(addDays(ymd, -1));
      ds.stats[key] = summarizeBoard(ds.categories[key], prev ? prev.categories[key] : null);
    }
    fs.writeFileSync(path.join(DATA_DIR, dash(ymd) + '.json'), JSON.stringify(ds, null, 2) + '\n', 'utf8');
  }
  const target = datasets.get(targetYmd);
  const report = renderReport(target);
  const reportPath = path.join(REPORT_DIR, dash(targetYmd) + '-灯塔剧综日报.md');
  fs.writeFileSync(reportPath, report, 'utf8');
  console.log('已写 ' + path.join(DATA_DIR, dash(targetYmd) + '.json'));
  console.log('已写 ' + reportPath);
}

main().catch(error => { console.error(error.stack || error.message); process.exit(1); });
