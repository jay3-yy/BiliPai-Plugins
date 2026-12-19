# 评论输入扩展开发指南（`comment.composer`）

`comment.composer` 让扩展在不替换系统输入法的前提下，为 BiliPai 全应用评论输入面板（视频详情、评论半屏、竖屏视频流、番剧、动态等）注入**自定义快捷键盘、颜文字/排版符号、本地或 HTTPS 图片表情包**，以及**用户主动点击触发的草稿改写脚本**。

安装并启用后，评论框「发布」按钮左侧会出现独立的扩展键盘图标按钮（仅已安装时显示），点击即可直达扩展面板并自动收起系统软键盘；再次点击切回系统键盘。

---

## 1. 声明式面板（`.bpx.json`，零 JS 开销）

```json
{
  "bpxVersion": 2,
  "id": "community.yourname.my_keys",
  "name": "我的指路键盘",
  "version": "1.0.0",
  "author": { "name": "YourName" },
  "mounts": [{ "slot": "comment.composer", "id": "main", "title": "快捷键盘", "priority": 10 }],
  "settings": [
    {
      "key": "my_phrases",
      "type": "stringList",
      "title": "常用语（每行一条）",
      "default": ["感谢课代表省流，已三连！", "蹲一个出处/BGM {{cursor}}"]
    }
  ],
  "composer": {
    "tabs": [
      {
        "id": "keys",
        "title": "快捷键盘",
        "layout": "keyboard",
        "columns": 4,
        "keys": [
          { "label": "空降 {{time}}", "insert": "{{time}} ", "style": "accent", "span": 2 },
          {
            "label": "「」",
            "insert": "「{{selection}}{{cursor}}」",
            "variants": ["【{{selection}}{{cursor}}】", "（{{selection}}{{cursor}}）"]
          },
          { "label": "退格", "action": "backspace", "style": "muted" },
          { "label": "引用视频", "insert": "{{bvid}}《{{title}}》{{cursor}}" },
          { "label": "回复", "insert": "{{replyTo}} {{cursor}}" },
          { "label": "换行", "action": "newline", "style": "muted" },
          { "label": "撤销", "action": "undo", "style": "muted" }
        ]
      },
      {
        "id": "phrases",
        "title": "我的常用语",
        "layout": "kaomoji",
        "settingsKey": "my_phrases",
        "keys": []
      }
    ]
  }
}
```

### 字段速查

- **`tabs`**（1..8 个）：
  - `id`：Tab 内唯一标识（≤ 64 字符）。
  - `title`：Tab 标题（≤ 24 字符）。
  - `layout`：`keyboard`（按列网格，支持 `span`）、`kaomoji`（自适应胶囊网格）、`stickers`（图片表情网格）。
  - `columns`：每行列数（`2..8`，默认 `4`）。
  - `settingsKey`（可选）：引用 `manifest.settings` 中的 `type: "stringList"` 字段，宿主按换行展开为用户可自行编辑的常用语按钮（保留中文逗号）；不支持 `stickers`。
  - `keys`（最多 160 项；绑定了 `settingsKey` 时允许为空）。
- **`keys` 单项**：
  - `label`：按钮文案（≤ 48 字符）。
  - `action`：`insert`（默认）、`backspace`（码点安全退格）、`newline`、`clear_selection`、`undo`（最多 16 步撤销栈）、`script`（仅 BPX v2 `.bpx.js`）。
  - `insert`：插入文本模板（≤ 500 字符），支持变量：
    - `{{time}}`：当前播放时间（如 `01:23`）
    - `{{selection}}`：当前选中文字
    - `{{cursor}}`：插入后的光标位置
    - `{{replyTo}}`：当前回复对象昵称
    - `{{date}}`：当天日期（`yyyy-MM-dd`）
    - `{{bvid}}` / `{{title}}` / `{{owner}}`：当前视频/分集上下文（无视频上下文的场景为空串）
  - `span`：占用列数（`1..columns`）。
  - `style`：`normal`（默认）、`accent`、`muted`。
  - `variants`（最多 12 项，单项 ≤ 200 字符）：长按按钮弹出变体菜单，选中后同样支持变量替换与撤销。
  - `imageUrl`：`stickers` 必填；HTTPS URL 必须声明在 `permissions.networkDomains`（单图 ≤ 4 MiB，仅接受 PNG / JPEG / GIF / WebP 魔数，LRU 缓存上限 `64 MiB`），点击后作为真实评论图片附件上传。
  - `entry`：`action: "script"` 时的 `handlers` 函数名。省略时读取挂载的 `entry`，两处至少填写一处。

---

## 2. 脚本交互（`action: "script"`，仅 BPX v2 `.bpx.js`）

需要读取草稿时，必须在 `permissions` 中显式声明 **`draftRead: true`**（安装审计弹窗会向用户展示）。插件**没有**发送评论权限，所有整段改写都会先展示预览确认条。

```js
/// <reference path="../types/bpx-env.d.ts" />

/** @type {BpxPackage} */
globalThis.BPX = {
  manifest: {
    bpxVersion: 2,
    id: "community.yourname.formatter",
    name: "我的评论排版器",
    version: "1.0.0",
    author: { name: "YourName" },
    mounts: [{ slot: "comment.composer", id: "main", title: "智能排版", entry: "formatTimeline" }],
    permissions: { draftRead: true, videoContext: ["metadata", "playbackPosition"] },
    composer: {
      tabs: [{
        id: "tools",
        title: "智能排版",
        layout: "keyboard",
        columns: 2,
        keys: [{ label: "时间轴排版", action: "script", entry: "formatTimeline", style: "accent" }]
      }]
    }
  },
  handlers: {
    formatTimeline(ctx) {
      const draft = String(ctx?.draft || "").trim();
      if (!draft) return { toast: "请先输入内容" };
      return {
        replaceText: draft.replace(/\s+(?=\d{1,2}:\d{2}(?::\d{2})?)/g, "\n"),
        toast: "已整理为时间轴目录"
      };
    }
  }
};
```

### 返回对象 `BpxComposerTransformResult`（至少一项非空）

- `replaceText`：弹出「取消 / 采纳」预览条，用户点击「采纳」才替换草稿并压入撤销栈（超过 1000 字会被拦截）。
- `insertText`：在光标处插入并压入撤销栈（支持模板占位符）。
- `choices`：可选候选列表 `[{ label, insertText?, replaceText?, imageUrl?, hint? }]`，适合**关键词搜梗图**、**多风格语气改写**或**多条引用候选**。图片候选的 `imageUrl` 同样强制走域名白名单校验。
- `toast`：面板顶部轻量提示文案。

本地试跑验证：

```bash
node scripts/run-bpx.mjs extensions/comment-formatter.bpx.js
```

---

## 3. 本地离线表情包（`.zip`）

用户无需图床即可在 BiliPai 插件中心选择 **导入本地表情包（`.zip`）**（包含 PNG / JPEG / GIF / WebP）：

- 宿主按魔数校验真实格式（单图 ≤ 4 MiB、总解压 ≤ 32 MiB、最多 60 张），忽略 `__MACOSX` 与隐藏文件，并拦截路径穿越；
- 生成使用受限本地 scheme `bpx-local://<packId>/<fileName>` 的零联网 `.bpx.json` 扩展；
- 点击直接通过 `FileProvider` 输出 `content://` Uri 作为真实评论图片上传；卸载扩展时自动清理对应文件。
