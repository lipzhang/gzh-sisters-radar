# 04 · 新 skill：`gzh-sisters`

这是基于原 `/gzh-writing` 的**姐妹功课专用**写作 skill，不是把公司号规则改个名字。

- 原 `gzh-writing` 仍保留，用于「不断进步每一天」及其他综合场景。
- 新的 `gzh-sisters` 只服务姐妹功课：女性向消费功课 + 2026-12-27 新增的电视剧/综艺娱乐八卦（15:55 用户纠偏：要八卦那种，不是行业分析）。
- 已安装到 `C:\Users\A\.dsh\skills\gzh-sisters\SKILL.md`，同一份存于本仓库。

## 怎么用

- 用户说“写姐妹功课”“写一篇女生向稿”“今天姐妹号写什么”“写篇剧综八卦”时，授权系统读 `gzh-sisters`。
- 写 `不断进步每一天` 公司稿仍读 `gzh-writing`。两者别混：公司稿的固定金句、七篇/两周结构、`check-gzh.js` 都不要拿到本号。

## 安装到另一台机器 / 新会话

```powershell
git clone https://github.com/lipzhang/gzh-sisters-radar.git
Copy-Item -Recurse .\gzh-sisters-radar\skills\gzh-sisters "$HOME\.dsh\skills\gzh-sisters"
```

如果已经存在同名 skill，先备份再覆盖。DSH 会从 skills 目录扫描，新 skill 的 description 会进入选择的 skill catalog。

## 这份 skill 里有什么

- 开工顺序：03 → 07/复盘 → 01/04/06 → 14（剧综专用）；发布前 13。
- 账号指纹：AppID、author、路径，以及“只用本号登录态”的防错。
- 选立场/人设，消费 + 剧综两条选题线。
- 成稿三问、标题 17–24 字、1800–2500 字、5–8 个 H2。
- **日更产能（16:55 用户）**：每天 1 部电视剧 + 1 个综艺，紧跟当天更新；同一剧/综都加同名合集（如 `紫色大丽花`、`后会友期`）。
- **每篇四件套（16:55 用户）**：原创（文字原创/作者 姐妹功课）→ 保存 → 赞赏（账户 姐妹功课）→ 留言自动精选公开 → 同名合集 → 保存并重开确认。
- 排版硬规则：无 markdown 表格、中文全角、禁 `「」`、编号空行、图位、金句、REFERENCE。
- 配图：姐妹功课奶油底 `#F6F0E4`，文生图/编辑向静物封面；ljg 工具分轨。**16:05 用户要求剧综稿可搜相关图**：节目方海报/公开报道截图可插，逐张标图源、仅作评论配图（见 `04` 第九节）。
- 图注与尾注（16:26 用户）：独立行 `图N｜…。图源：…` 由 `wechat-styles.js` 自动渲染为 **12px / #888888 / 居中**；文末固定 `图片说明：公开报道中的节目截图及节目方海报，仅作评论配图，如权利人异议联系删除。`（12px 斜体灰，和 REFERENCE 同级）；不手写 HTML。
- 正文不重复标题：公众号自带主标，渲染用 `markdownToHtml(md, urls, { skipTitle: true })`；md 首行 H1 只给 prepublish / 存档。
- 文风（16:26 用户：“文风有点冷淡，吃瓜的话可以再激烈点”）：剧综八卦要短句、反问、吐槽、明确站队、情绪递进；激烈只加在语气，事实/引语/网友指控仍逐条标来源。
- 发布：`prepublish-check-girl.js`（不是 `check-gzh.js`），`publish-girl-*.js`，`author: 姐妹功课`；改已有草稿走 `draft/update`（`update-girl-*.js`）+ `draft/get` 回读。**写完立即发表（2026-12-27 16:55 用户：「不，这两个都现在发」）**：不勾定时，当天第 1 篇群发通知开、第 2 篇关，走到微信验证二维码发用户；扫完回读发表记录/公开页（原创标、合集、赞赏、写留言）。
- 剧综口径：日榜 vs 实时榜、播放量 vs 播放指数、`beaconviewhot` 陷阱。

## 维护

`C:\Users\A\.dsh\skills\gzh-sisters\SKILL.md` 与本仓库的 `skills/gzh-sisters/SKILL.md` 是一份内容。修改规则后同步两处，并记 `G:\obsidian\DEEPSEEK\公众号写作\README.md` 更新记录。
