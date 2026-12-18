# 八大宿主插槽与 QuickJS 沙盒运行时

## 八大挂载槽（Host Slots）

新扩展统一推荐 `bpxVersion: 2`（非 `video_detail` 的 `action.menu` 目标、`permissions.events` 与 `comment.composer` 的 `action: "script"` 均要求 `bpxVersion: 2`）。

| `slot` | 挂载位置 | 形态 | 超时 | 示例 |
| --- | --- | --- | --- | --- |
| `detail.companion` | 视频详情页伴侣胶囊与半屏面板（支持流式 `emit`、可点击 HTTPS 链接、时间戳跳转、`callbackAction`） | `.bpx.js` | 25s | [`link-radar.bpx.js`](../extensions/link-radar.bpx.js)、[`ai-summary.bpx.js`](../extensions/ai-summary.bpx.js) |
| `action.menu` | 5 处快捷菜单（`video_detail` / `video_card` / `related_video` / `comment` / `player_more`） | `.bpx.js` | 10s | [`menu-notes.bpx.js`](../extensions/menu-notes.bpx.js)、[`quick-copy-meta.bpx.js`](../extensions/quick-copy-meta.bpx.js) |
| `player.track` | 播放器进度条章节打点、外挂字幕轨、外挂弹幕 | `.bpx.js` | 12s | [`desc-chapters.bpx.js`](../extensions/desc-chapters.bpx.js)、[`external-danmaku.bpx.js`](../extensions/external-danmaku.bpx.js) |
| `home.lens` | 首页推荐流重排与徽标 | `.bpx.js` | 2.5s | [`scene-lens.bpx.js`](../extensions/scene-lens.bpx.js)、[`hidden-gems-lens.bpx.js`](../extensions/hidden-gems-lens.bpx.js) |
| `community.craft` | 视频评论区置顶摘要卡与刷屏折叠 | `.bpx.js` | 2.5s | [`comment-rep.bpx.js`](../extensions/comment-rep.bpx.js) |
| `comment.composer` | 评论输入面板扩展键盘、颜文字、本地/HTTPS 图片表情包及受控草稿改写 | `.bpx.json` / `.bpx.js` | 10s（脚本） | [`comment-keyboard.bpx.json`](../extensions/comment-keyboard.bpx.json)、[`comment-formatter.bpx.js`](../extensions/comment-formatter.bpx.js) |
| `feed.pipe` | 首页/搜索推荐流声明式规则（`hide` / `fold` / `badge` / `rewriteTitle`） | `.bpx.json` | 原生快路径 | [`declickbait.bpx.json`](../extensions/declickbait.bpx.json) |
| `theme.skin` | 浅色 / 深色 / 液态玻璃三材质光学配色 Token | `.bpx.json` | 原生快路径 | [`three-material-skin.bpx.json`](../extensions/three-material-skin.bpx.json) |

## QuickJS 沙盒运行时接口

Android 宿主在独立进程 QuickJS 沙盒（24 MiB 内存、1 MiB 栈、硬超时中断）中执行 `.bpx.js`。可用桥接仅限 `globalThis.BiliPai`：

- `BiliPai.http.get(url, headers?)` / `post(url, body, headers?)` / `streamSse(url, init, onEvent)`
  - 物理无 Cookie、禁止重定向、拦截内网/回环/代理连接；
  - 仅允许 `permissions.networkDomains` 中精确声明的 HTTPS 域名（禁止通配符 `*`）；
  - 返回 `{ status, ok, body, headers }`。
- `BiliPai.html.parse(html, baseUri?)`：原生 Jsoup 解析，支持 `.select()` / `.selectOne()` 嵌套查询。
- `BiliPai.crypto.{md5, sha256, hmacSha256, base64Encode, base64Decode}`。
- `BiliPai.storage.{get, set, remove}`：需 `permissions.storage: true`，单值 ≤ 64 KiB、最多 128 键、按账号与命名空间隔离。
- `BiliPai.log(level?, msg)` 与 `console.{debug, log, info, warn, error}`。

**禁止假设存在** `fetch`、`XMLHttpRequest`、`WebSocket`、`localStorage`、`window`、`document` 或任何浏览器 DOM 全局对象。

## 权限字段

| 字段 | 说明 |
| --- | --- |
| `videoContext` | 可选子集：`metadata`、`subtitles`、`comments`、`candidates`、`historySummary`、`playbackPosition` |
| `networkDomains` | 精确 HTTPS 域名白名单（最多 64 个） |
| `storage` | 允许使用 `BiliPai.storage.*` |
| `clipboardWrite` | 允许 `action.menu` 或面板按钮返回 `copyText` |
| `openExternalLink` | 允许返回外部 HTTPS `openUri` |
| `draftRead` | 允许用户在评论输入面板**主动点击** `script` 按键时读取当前 `draft` 与 `selection`（不具备发送评论权限） |
| `events` | BPX v2 脚本可订阅生命周期事件：`installed` / `updated` / `enabled` / `settingsChanged` / `restored` / `accountChanged` / `resumed` |

## 资源限制与安全规范

- 单文件源码上限：`192 KiB`（`MAX_BPX_SOURCE_BYTES`）。
- 声明式设置项 `type`：`header`、`divider`、`switch`、`segment`、`select`、`slider`、`text`、`secret`、`stringList`。`secret` 严禁设置 `default`，导出与跨设备迁移时会自动剔除。
- `theme.skin` 必须提供 `licenseNote`，且 `liquidGlass.tintOpacity` 位于 `0.08..0.45`。
- 脚本保持明文可读、无混淆、无灾难性回溯正则（ReDoS）。
- 不得借用用户登录凭证、绕过付费鉴权或嵌入侵权资源。
