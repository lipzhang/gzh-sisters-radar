# gzh-sisters-radar

**姐妹功课 · 公众号信息雷达**

给「姐妹功课」后面每天找选题用的：**灯塔专业版全网剧集/综艺日榜** + GitHub 上可用的文娱热榜源 + 可复跑的采集/核验脚本 + 每日信息筛选与八卦选题 SOP + 新的 `gzh-sisters` 写作 skill。

> 2026-12-27 15:55 用户纠偏：剧综成稿要写**娱乐八卦/吃瓜**（人物关系、旧怨、结局、争议），不是行业分析；本仓库的榜单/份额只做“这瓜有多热”的背景。

![Node](https://img.shields.io/badge/node-%E2%89%A520-339933) ![License](https://img.shields.io/badge/license-MIT-blue)

> 首发：2026-12-27。没有第三方依赖。数据来自公开页面/公开仓库，仅做内部选题参考；不是灯塔官方合作项目。

## 这个仓库解决什么

1. **每天直接拿榜**：灯塔专业版官方 H5「网播」→ 剧集-全部、综艺-全部，各 Top30；可回看历史、可算排名和份额变化。
2. **知道还能用谁**：GitHub 上真正跑得通的灯塔、猫眼、文娱热榜、通用热榜项目，以及它们各自的边界（`docs/02-github-sources.md`）。
3. **让榜变成选题**：数据 → 日报 → 社交线索 → 一张可证伪的选题卡；不是写“今天谁第一了”。
4. **让 agent 直接开工**：姐妹功课专用写作 skill → [`skills/gzh-sisters/SKILL.md`](skills/gzh-sisters/SKILL.md)。

## 快速开始

要求 Node.js 20+（用内置 `fetch`，不用 `npm install`）。

```powershell
git clone https://github.com/lipzhang/gzh-sisters-radar.git
cd gzh-sisters-radar
npm run check

# 默认：09:00 后取昨天全日榜（09:00 前取前天），回看 7 天
npm run fetch

# 指定某天 / 回看 7 天
npm run fetch -- --date=2026-12-26 --lookback=7

# 与 GitHub 文娱热榜交叉核验（只用节目名匹配，只当线索）
npm run social -- --date=2026-12-26 --top=10
```

输出：

- `data/YYYY-MM-DD.json`：当日剧集/综艺各 30 条标准化快照 + `stats`
- `reports/YYYY-MM-DD-灯塔剧综日报.md`：Top15、集中度、位次升降、平台/题材/上线时长
- `reports/YYYY-MM-DD-社交热榜交叉核验.md`：social 命令生成

仓库里已经放了 **2026-12-20 → 2026-12-26 的 7 天快照** 和 12-26 的全套样例：

- [`reports/2026-12-26-灯塔剧综日报.md`](reports/2026-12-26-灯塔剧综日报.md)
- [`reports/2026-12-26-传播分析样例.md`](reports/2026-12-26-传播分析样例.md)
- [`reports/2026-12-26-社交热榜交叉核验.md`](reports/2026-12-26-社交热榜交叉核验.md)

## 12-26 长什么样

- 剧集 Top1：《心诉》正片播放市占率 **11.61%**、正片播放量 **2519.3 万次**；《新聊斋》10.50% 第二。
- 综艺 Top1：《后会友期》**17.07%**；《喜人奇妙夜 第三季》13.68% 第二。
- 7 天里，剧集第一名换过两次：《云初令》→《新聊斋》→《心诉》；不是一部剧一直霸榜。
- 综艺 Top30 中位上线 66 天、20 个上线 ≥30 天；不是“新综都能上”。

这些数字是**12-26 全日榜**。**实时榜与全日榜会不同**：12-27 13:20 的实时综艺第1是《喜人奇妙夜 第三季》13.50%，第3才是《后会友期》9.67%。报数必须带「日期 + 实时/全日」。

## 文件地图

| 路径 | 是什么 |
|---|---|
| `fetch-daily.js` | 拉灯塔日榜 → 校验/标准化 → `data/` → `reports/` 日报 |
| `dengta-client.js` | 灯塔 H5 匿名 MTop 客户端：`_m_h5_tk` + MD5 签名、config/rank 调用、响应校验 |
| `social-check.js` | 从 GitHub 的 `entertainment-ranking` JSON 查节目名，输出社交线索（可能误配，回原链接核） |
| `verify-data.js` | 数据快照检查：30×2、排名 1..30、mediaId 唯一、stats 一致 |
| `data/` | 7 天快照 JSON（不含 Cookie、token、账号） |
| `reports/` | 日报 / 传播分析样例 / 社交交叉核验（2026-12-26） |
| `docs/01-dengta-daily.md` | **灯塔接口+字段+口径+三个大坑**（必读） |
| `docs/02-github-sources.md` | GitHub 可用项目全部清单、怎么验证、怎么搜到的 |
| `docs/03-daily-sop.md` | 每日 10–20 分钟的信息搜集 SOP + 选题卡 |
| `docs/04-gzh-sisters-skill.md` | 新 skill 怎么用、装哪儿、怎么维护 |
| `skills/gzh-sisters/SKILL.md` | **姐妹功课专用写作 skill**（本地已装 `C:\Users\A\.dsh\skills\gzh-sisters\SKILL.md`） |
| `.github/workflows/daily-dengta.yml` | 09:30 北京时间自动拉前一日榜（也支持手动触发） |
| `sources.json` | 数据源/参考项目机器可读清单 |

## 每日 4 步

1. `npm run fetch`：取昨天全日榜（或指定日期）→ `npm run check`。
2. 读 `reports/...灯塔剧综日报.md`：先看榜首、CR3/5/10、risers/fallers、平台/题材/上线天数；只挑 **1–2 个变化**。
3. `npm run social -- --date=YYYY-MM-DD --top=10`：找社交线索。**这是线索，不是证实**；写前回原帖/原榜。
4. 跑 1 个公开事实（定档/收官/官方规则/财报）→ 写 1 张可证伪的选题卡 → 写稿交给 `gzh-sisters` skill。

## 必须记住的口径

- 剧集看「正片播放量（次）+ 正片播放市占率」；综艺看「正片播放市占率 + 播放指数」。**播放指数不是次数**，剧集万次与综艺指数不能比。
- 灯塔「正片播放」≠ 云合「正片有效播放」≠ CSM 收视率。
- `beaconviewhot` 的「灯塔舆情热度」H5 返回 200，但 30 条值全是 194966（疑似占位）——**不能用**。
- 排名变化由脚本用 `mediaId` 比前一天 Top30 自己算；`rankChange` 字段未采用。前日不在 Top30 ≠ 新开播。
- 平台计数按 `platformCode`，多平台会重复计；独播/多平台另看 `platforms`。
- **榜只证明结果，不证明原因**。不能由份额跌就写“口碑崩”。

更多见 [`docs/01-dengta-daily.md`](docs/01-dengta-daily.md)。

## GitHub 来源（详细见 `docs/02-github-sources.md`）

- [hentailong/sunrain-dashboard](https://github.com/hentailong/sunrain-dashboard)：唯一直接验证灯塔网播 H5→v3.0 JSON 的工程（单剧、只有剧集）；本仓库按它的公开说明复测了剧集+综艺。
- [2698228164/rex-modules](https://github.com/2698228164/rex-modules)：灯塔热播动漫，Datart 分享页；只动漫。
- [2kuai/RexWidgets](https://github.com/2kuai/RexWidgets)：猫眼网播热度剧集+综艺，分平台；第二源。
- [jinzc/entertainment-ranking](https://github.com/jinzc/entertainment-ranking)：每小时文娱热榜聚合；本仓库 `social-check.js` 就用它的 JSON。
- [zcx220963-maker/dailyhot](https://github.com/zcx220963-maker/dailyhot)、[ItQianChen/news-summary](https://github.com/ItQianChen/news-summary)：通用热榜→LLM 报告的参考。

**没搜到现成的“灯塔剧综日榜→娱乐八卦选题→公众号”一体项目**，所以把接口、脚本、SOP 和 skill 自己接起来了。

## 每日自动更新

`.github/workflows/daily-dengta.yml` 每天 01:30 UTC（北京时间 09:30）运行 `fetch-daily.js --lookback=7`，尽力跑 `social-check`，`verify-data.js` 通过后提交 `data/`、`reports/`。也可以 Actions → Run workflow 手动传 `date`（YYYY-MM-DD）。

如果上游改版，Action 会失败——修接口，**不要拿旧数据当好数据**。

## 边界

- 这是官方 H5 的匿名内部接口，不是公开开发者 API，没 SLA、不是商务授权。只做内部低频选题参考，别转卖原始数据，别说“获灯塔授权”。
- 社交热榜是第三方聚合源，heat 的原始口径各不相同，不能当统一声量；只用来找线索。
- 剧照/海报/明星照有版权；不要拿来做封面，封面用文生图/编辑向静物或数据卡。
- 与微信公众平台无关；发布仍需按本机规则与公众号后台操作。

## 姊妹文件

- 规则总库：`G:\obsidian\DEEPSEEK\公众号写作\14-灯塔剧综热榜.md`、`03-姐妹功课.md`、`09-选题雷达.md`
- 本地数据工具：`E:\download\mimocode-windows-x64\灯塔热播\`
- 新 skill：`C:\Users\A\.dsh\skills\gzh-sisters\SKILL.md`（由原 `gzh-writing` 中姐妹功课部分重构而来）

MIT © 2026 lipzhang
