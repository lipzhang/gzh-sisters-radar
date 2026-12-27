# 02 · GitHub 上能用到的内容（2026-12-27 核验）

这次查 GitHub，目标不是“抄一个爬虫”，而是找**能直接用的数据源、接口验证和传播侧线索**。结论：没有现成的一体化“灯塔剧集+综艺日榜→传播分析→公众号选题”项目；最有用的是下面 3 个，其余可当备选或结构参考。

## 一张表

| 项目 | 能提供什么 | 与灯塔/剧综的关系 | 怎么用 |
|---|---|---|---|
| [hentailong/sunrain-dashboard](https://github.com/hentailong/sunrain-dashboard) | 灯塔官方 H5 网播→MTop v3.0 的接口说明、匿名 token+MD5、字段和口径 | **最对口**：给了灯塔剧集接口，但只做单部剧、只看剧集 | 看 [docs/dengta-data-access.md](https://github.com/hentailong/sunrain-dashboard/blob/main/docs/dengta-data-access.md) 和 [backend/dengta_api.py](https://github.com/hentailong/sunrain-dashboard/blob/main/backend/dengta_api.py)；本次按它的公开说明复测了剧集+综艺 |
| [2698228164/rex-modules](https://github.com/2698228164/rex-modules) | 灯塔「热播动漫」日/周/月榜，走公开 Datart 分享页，不用登录 | **灯塔但只动漫** | [modules/dengta-hot-anime.js](https://github.com/2698228164/rex-modules/blob/main/modules/dengta-hot-anime.js)，参考它处理周期榜单和海报的思路 |
| [2kuai/RexWidgets](https://github.com/2kuai/RexWidgets) | 猫眼网播热度：**剧集+综艺**，全网+分平台；每天 15:50 UTC 自动生成 | 另一家（猫眼），可当第二源 | `data/maoyan-web-heat.json`；它用 Playwright 在页面内取数（H5guard） |
| [jinzc/entertainment-ranking](https://github.com/jinzc/entertainment-ranking) | 每小时聚合微博文娱榜、抖音娱乐/明星榜、百度影视/电视剧榜、B站影视/娱乐榜、豆瓣新片/热门剧集 | **传播侧线索**，不是播放量 | `data/entertainment_data.json`；本仓库 `social-check.js` 用它按节目名查提及 |
| [zcx220963-maker/dailyhot](https://github.com/zcx220963-maker/dailyhot) | 多平台热榜→LLM 报告→追问（口播稿/深度分析），FastAPI+Next.js | 通用热榜，不直接给剧综 | 参考“采集→报告→追问”的产品结构 |
| [ItQianChen/news-summary](https://github.com/ItQianChen/news-summary) | 多平台热榜+评论→跨平台事件聚类→评论筛选→LLM Markdown 日报 | 通用热点，不直接给剧综 | 参考“跨平台聚类+评论摘要+日报文件”的流水线 |
| [jxxghp/moviepilot-plugins](https://github.com/jxxghp/moviepilot-plugins) | 插件市场里有猫眼剧集/网综榜订阅（需页面校验） | 备选：猫眼榜 | 可在仓库中找 `maoyanrank` 相关插件；只作备选 |

## 最对口的两个：具体怎么读到

### 1. hentailong/sunrain-dashboard

- 这是查到的**唯一直接验证灯塔 H5 网播接口**的公开工程。它的文档写清了：
  - 官方 Android 安装包里的 H5 路由 → `dengtapro.taopiaopiao.com/webcasts.html`；
  - 接口是 `mtop.alipictures.gravitywave.media.config.get` 和 `...media.rank.list`，v3.0；
  - `configCode=1` 剧集、`typeCode=12` 全部、`platformCode=beaconmarketshare_play_vv` 正片播放；
  - `vvCnt` = 当日正片播放量、`cnt` = 市占率、`mediaRank` 从 0 起、`modifiedTime` 北京时间；
  - H5 的匿名 Cookie（`_m_h5_tk`）+ MD5 请求签名，无需账号/企业认证。
- 它自己的后端只抓一部剧（《今天是太阳雨》）的日/小时数据，**没做综艺，也没做 Top30 总榜**。本仓库补上了：剧集全部+综艺全部、各30条、7天回看、自动报告和传播交叉核验。
- **核验**：2026-12-27 按它的参数实测 14 个日榜（2 类 × 7 天）全成功。

### 2. 2698228164/rex-modules

- `dengta-hot-anime.js` 说它的数据来自灯塔 App「网播」里公开的 **Datart 报表分享页**（`datart.taopiaopiao.com/api/v1`，一个 shareId），不用登录；每天约 8 点更新前一天。
- 它只有「热播动漫」的新番/年番/古风/都市/科幻榜，日/周/月榜。**不能拿来抓剧集/综艺**，但说明灯塔除了 MTop，还可能有公开分享报表这条路，供以后查。
- 它顺便印证了「灯塔每天约 8 点更新前一天」这个时间点。

## 传播侧：怎么用 GitHub 的聚合数据

[jinzc/entertainment-ranking](https://github.com/jinzc/entertainment-ranking) 每小时把多个公开榜合成一个 JSON：

```text
https://raw.githubusercontent.com/jinzc/entertainment-ranking/main/data/entertainment_data.json
```

顶层是 `update_time` + `sources`；每个 source 有 `source_name`、`items[]`（`rank/title/heat/url`）。当前含 10 个源：微博文娱、抖音娱乐、抖音明星、百度电影、百度电视剧、B站影视、B站娱乐、豆瓣新片、豆瓣正在上映、豆瓣热门剧集。

- 用法：`node social-check.js --date=2026-12-26 --top=10`。
  - 读取当天 `data/2026-12-26.json` 的 Top10，把剧名按「去掉第X季/空格标点」拿去做子串匹配；
  - 输出 `reports/2026-12-26-社交热榜交叉核验.md`（每个节目命中哪个榜、第几名、链接）；
  - 访问 GitHub raw 失败会重试，并换 `cdn.jsdelivr.net` 镜像。
- **只能当线索**：微博 heat 是名次、抖音是站内播放数、B站是视频播放、豆瓣只是条目排名；它们是不同口径。写前要回到原帖/原榜单看日期、账号、量。
- 这个聚合数据源的事实：微博榜 50 条、抖音娱乐 20 条、抖音明星 20 条、百度影视各 10、B站两个各 50、豆瓣各 50（2026-12-27 快照）。

## 还可以参考的：通用“热榜→分析”结构

- **dailyhot**：自然语言 → 抓到多平台热榜 → LLM 报告 → 追问（“对第一条详细分析，写一篇 3000 字口播稿”）。它支持抖音/B站/头条/百度等，不含灯塔。值得借的是“主干+辅助分层”和“报告+追问”的界面。
- **news-summary**：抓多个平台的榜单+评论 → 跨平台事件聚类 → 选代表评论 → LLM 生成 Markdown 日报。值得借的是“把同一事件的不同来源放一起，不要只看单榜”。
- 这两个都是通用热点，不解决剧综数据；但可参考怎么把“数据 → 稿件标题/角度”。

## 我们是怎么搜到的（下次可复用）

1. `web_search` 搜这些词组：`灯塔专业版 剧集 热度榜 综艺 接口`、`github 灯塔专业版 爬虫 API 剧集 综艺`、`site:github.com 灯塔 剧集 数据 爬虫 接口`、`site:github.com 猫眼 专业版 电视剧 热度 爬虫`。
2. GitHub 自带 repo 搜索对这类中文细词很弱：`灯塔 网播`、`灯塔 爬虫` 当时是 0 个，`灯塔专业版` 结果一堆 README 跑偏的大杂烩。**别只看搜索排名**，要打开看 README、源码、日期。
3. 关键词：`灯塔专业版`、`灯塔 网播`、`dengta`、`taopiaopiao`、`gravitywave`、`猫眼网播热度`、`文娱热榜`、`剧集 热度榜`。查代码找 `gravitywave.media.rank.list` / `beaconmarketshare_play_vv`。
4. 验证三层：① README 说的功能是否真有代码；② 数据/接口是否还能用（实测请求）；③ 它限制什么（单剧、单平台、没数据、要登录）。
5. GitHub 仓库不一定有许可证/可能没有 `LICENSE`；想拷代码先看许可证，没许可就别直接搬。本仓库只参考公开的接口说明，重新写了自己的客户端和脚本。

## 检索时记下来的坑

- 只看到 `SUCCESS` 不代表数据可信：灯塔 `beaconviewhot` 的 200 里全是同值 194966，一眼假；要抽查值有没有变化、是否重复。
- 有的仓库 star 高但只是“聚合了别人的 README”；真正能用的往往是刚创建的 0 star 小项目（sunrain-dashboard、rex-modules 都是）。
- 聚合榜单不能当官方 API：它的数据来自 tophub + 原站；有假数据/延迟/术语差异，标清“据某聚合源，2026-12-27 13:25 快照”。
- 平台数据不是全平台：灯塔的正片播放不包括盗版、海外、站内 UGC 剪辑；只衡量它覆盖的播放。
