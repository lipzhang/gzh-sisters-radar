# 01 · 灯塔专业版 · 剧集/综艺全网日榜

> 实测日期：2026-12-27（Asia/Shanghai）。所有字段、数字、坑，以实测为准。

## 一句话

灯塔专业版官方 H5 的「网播」页里，可以匿名读出**剧集（全部）Top30** 和**综艺（全部）Top30**的日榜，也能按日期回看。它不是公开开发者 API，是 H5 自己的 MTop 内部接口；本仓库用官方页面同一套参数取数。

- 官方 H5：<https://dengtapro.taopiaopiao.com/webcasts.html?pageRadiusColor=4884ff>
- 取数脚本：`node fetch-daily.js --date=2026-12-26 --lookback=7`

## 接口

| 项 | 值 |
|---|---|
| Host | `https://acs.m.taopiaopiao.com/h5/<api>/3.0/` |
| appKey | `12574478` |
| 配置接口 | `mtop.alipictures.gravitywave.media.config.get` |
| 榜单接口 | `mtop.alipictures.gravitywave.media.rank.list` |
| 鉴权 | 匿名 `_m_h5_tk` Cookie + `sign=md5(token&t&appKey&data)`；无需登录、企业认证 |
| 版本 | `v=3.0`；`jsv=2.7.5`；`type=originaljson` |

请求是 GET，`data` 是 JSON 字符串；首次请求拿服务器的 `_m_h5_tk`，之后把 `token&t&12574478&data` 做 MD5 作为 `sign` 重发。`dengta-client.js` 会自动做这两步，Cookie 只在内存里。

### 两个主榜的参数

| 榜 | configCode | typeCode | platformCode | 指标 |
|---|---:|---:|---|---|
| 剧集-全部（电视剧+网剧） | `1` | `12` | `beaconmarketshare_play_vv` | 正片播放量（次）+ 正片播放市占率（%） |
| 综艺-全部（综艺+网综） | `2` | `34` | `beaconmarketshare` | 正片播放市占率（%）+ 播放指数 |

都传 `showDate=YYYYMMDD`、`dateType=0`、`isLoop=false`。

其它可用的配置值（来自 `configCode=1/2/3` 的 config 返回）：

- 剧集：`12` 全部、`1` 电视剧、`2` 网剧。
- 综艺：`34` 全部、`3` 综艺、`4` 网综。
- 动漫：`3`（本次没接；另一条路见 `docs/02-github-sources.md` 的 rex-modules）。

## 返回字段（`rankMap.rankList[]`）

| 字段 | 含义 | 用法 |
|---|---|---|
| `mediaRank` | 排名，从 0 起 | 展示 +1 |
| `mediaName` | 节目名 | 可能有零宽字符，清掉 |
| `mediaId` | 灯塔作品 ID | 跨天匹配用它，不要按名字匹配 |
| `vvCnt` | 剧集：正片播放量（次）；综艺：**播放指数** | 别混着叫 |
| `vvCntWithUnit` | 页面显示的 万/亿 值 | 剧集展示：`2519.3万` |
| `cnt` | 正片播放市占率（0–1） | ×100 得 % |
| `columnValue1` | 页面的显示值（市占率两位小数） | 仅作文本核对 |
| `platforms` / `platformCode` | 如 `爱奇艺独播` / `iqiyi`；多平台 `tencent,mango` | `platforms.includes('独播')` 分独播/多平台 |
| `filmType` | 题材，逗号分隔 | 多标签，不是互斥分类 |
| `openDay` / `openDayStr` | 开播日 / 页面上的“上线X天” | 上线天数按 `openDay` 对统计日（含首日）算；`2026-10` 的不要编日 |
| `modifiedTime` | 数据更新时间（北京时间） | 当日实时榜：约 1–2 分钟一变；历史全日榜：次日早 06:50 左右（剧集）/ 当日 23:55 左右（综艺） |
| `detailUrl` / `poster` | 灯塔详情/海报 URL | 只当来源链接；海报版权归原方，别擅自做封面 |

`rankMap.titleInfo` 是列名（`title` / `columnName1`），`rankMap.tips` 是灯塔自己的口径说明；`calendarMap` 含 `showDate`、`startDate`、`endDate`。

## 口径（必背）

- **剧集**：`vvCnt` = 正片播放量（次）；`cnt×100` = 正片播放市占率。如 12-26 的《心诉》：`vvCnt=25193778`、`cnt=0.1160557` → 2519.3 万次、11.61%。
- **综艺**：只把 `cnt×100` 当市占率；`vvCnt=6868` 是「播放指数」。**不能写成 6868 次**，也不能与剧集的万次比大小。
- 两类榜的分母不同；市占率不能跨榜比较。
- 灯塔「正片播放」**不等于**云合「正片有效播放」，也不等于 CSM 收视率。
- 排名变化：脚本用 `mediaId` 比前一天 Top30 自己算。`rankChange` 未采用。前日不在 Top30 ≠ 新开播。
- 多平台 `platformCode` 会重复计；平台覆盖数之和可 >30，不能当互斥节目数。

## 三个大坑

### 1. 实时榜 vs 全日榜

页面默认是**北京时间当天实时榜**（标题写「实时正片播放市占率」）。同一天 13:20 的实时榜和 12-26 的全日榜完全可能是两个第一名：

- 12-26 全日终榜第1：《后会友期》17.07%，第2《喜人奇妙夜 第三季》13.68%。
- 12-27 13:20 实时榜第1：《喜人奇妙夜 第三季》13.50%，第2《向野的我们》10.03%，第3《后会友期》9.67%。

所以写稿必须带「日期 + 实时/全日」：`fetch-daily.js` 会自动把当天数据标成 `reportKind: realtime`，报告标题写「实时榜（未收官）」。**不要把两种口径混在一句话里。**

### 2. `beaconviewhot` 的「灯塔舆情热度」不能用

用 `platformCode=beaconviewhot` 也能返回 200/SUCCESS，`titleInfo.title` 是「灯塔舆情热度」，但 2026-12-27 实测剧集/综艺两份榜的 30 条 `columnValue1` **全是 194966**（疑似占位）。不要拿它写“全网热议”或做声量。要用社交观察：`social-check.js` 走 GitHub 聚合找线索，回原链接核验。

### 3. H5 返回 30 条，日报表只打印前 15

`data/*.json` 保存全部 30 条，`reports/*-灯塔剧综日报.md` 为了好读只列前15；平台的 CR30 数字仍按 30 条算。

## 日期与更新

- H5 可回看：剧集日历起点 2024-01-01，综艺 2019-04-15（至少这次查到的 calendar 范围）。2026-12-20～12-26 七天全成功。
- 脚本默认：09:00 之后取「昨天」；09:00 之前取「前天」，避免刚跨日/未更新的残数。可以 `--date=` 指定。
- `--lookback=7` 会拿目标日及前 6 天，用来算排名/市占率变化；默认 7。

## 合规

- 灯塔没有面向开发者的公开 API 文档；这是**官方 H5 的匿名内部接口**，不是商务授权，没有 SLA、可能随时改版。
- 只做内部、低频的选题研究；别高频轮询，别转卖原始数据，别声称“获灯塔授权”。
- 每天一次抓取 + 最多 7 天回看足够。小规模请求间隔 0.3 秒。
- App 里的「灯塔专业版」可以交叉核对页面；个人可看的功能以产品为准。

## 代码入口

- `dengta-client.js`：签名、config/rank 调用、字段校验。
- `fetch-daily.js`：回看抓取 → `data/YYYY-MM-DD.json` → `reports/YYYY-MM-DD-灯塔剧综日报.md`。
- `verify-data.js`：快照完整性检查（30×2、排名1..30、mediaId 唯一、stats 与行数据一致）。
