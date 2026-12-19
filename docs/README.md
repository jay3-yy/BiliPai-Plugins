# BiliPai BPX v2 插件开发者文档

欢迎来到 BiliPai 官方插件市场与开发者文档！无需配置 Android Studio，也无需编写任何 Android UI 代码——扩展只需处理数据并返回结构化契约，宿主自动按 **Material 3、Miuix 与 Android 13+ 液态玻璃** 三路径渲染原生界面。

## 文档导航

| 文档 | 内容 |
| --- | --- |
| [协议、版本兼容与八个插槽](./SLOTS_AND_RUNTIME.md) | 全部 8 个挂载槽、`globalThis.BiliPai` QuickJS API、权限矩阵、超时/体积限制与签名吊销规则 |
| [评论输入扩展开发指南（`comment.composer`）](./COMMENT_COMPOSER.md) | 自定义键盘、颜文字、长按变体、零代码常用语、`draftRead` 脚本改写、`choices` 候选与本地 `.zip` 表情包 |
| [类型声明 `bpx-env.d.ts`](../types/bpx-env.d.ts) | VS Code / WebStorm 智能补全与完整契约定义 |
| [投稿与审稿规范](../CONTRIBUTING.md) | ID 命名、明文可读、最小权限、版本升级与 PR 流程 |

## 3 分钟快速上手

支持 **Node.js 18+** 或 **Bun**：

```bash
# 1. 创建新扩展脚手架（自带 bpx-env.d.ts 类型补全）
node scripts/create-bpx.mjs community.yourname.my_ext --slot=detail.companion
# 或创建评论自定义键盘扩展（.bpx.json）：
node scripts/create-bpx.mjs community.yourname.my_keys --slot=comment.composer

# 2. 静态合规体检（与 PR CI 完全一致）
node scripts/validate-bpx.mjs ./my_ext --target-app-code=686
node scripts/validate-bpx.mjs ./my_keys --target-app-code=686
node scripts/validate-bpx.mjs extensions

# 3. 电脑端本地沙盒试跑（支持离线与 --allow-network）
node scripts/run-bpx.mjs extensions/comment-formatter.bpx.js
node scripts/run-bpx.mjs extensions/bangumi-wiki.bpx.js --allow-network
```

## 文件形态

- **声明式规则 / 主题 / 自定义键盘（`.bpx.json`）**：顶层直接是 manifest 字段，零 JS 执行开销，适合 `feed.pipe`、`theme.skin` 与纯按键/表情类 `comment.composer`。
- **脚本扩展（`.bpx.js`）**：声明 `globalThis.BPX = { manifest: { ... }, handlers: { ... } }`，`manifest` 必须为纯静态字面量对象，显式指定的 `entry` 与 `handlers` 键名一致。常规脚本可省略入口名并使用默认处理函数，评论脚本按键必须在按键或挂载上指定入口。首行加 `/// <reference path="../types/bpx-env.d.ts" />` 可获得完整补全。

## 真机安装与调试

1. **直接订阅本市场**：在 BiliPai 打开 **设置 → 插件中心 → 外部扩展 → 管理扩展源**，默认官方源已指向 `https://jay3-yy.github.io/BiliPai-Plugins/registry.json`（旧版本可手动添加）。
2. **本地试装**：插件中心 → **外部扩展 → 从本地导入扩展（`.bpx.js` / `.bpx.json`）**，或 **粘贴源码 / `bilipai://ext/preview` 链接**。
3. **离线表情包**：插件中心 → **外部扩展 → 导入本地表情包（`.zip`）**（零联网直接作为评论图片发送）。
4. **诊断与熔断**：在已安装扩展卡片点 **诊断** 执行试运行与查看日志；非瞬态网络异常累计 3 次会自动熔断停用。

## 签名、吊销与密钥安全

- 本市场使用 **ECDSA P-256**（原生兼容 Android 8+）对每个扩展源码进行签名，生成包含 `publicKeyPem`、`sha256`、`signature` 与 `revokedIds` 的 `registry.json` 发布到 GitHub Pages。
- BiliPai 客户端硬编码钉扎本市场官方公钥指纹，跳过首次联网 TOFU；如私钥轮换需随新版本客户端同步更新指纹。
- 发现存在问题或违规的扩展时，将其 ID 写入根目录 [`revoked.json`](../revoked.json) 的 `revokedIds` 并合入 `main`，客户端同步后会自动拦截安装并按来源隔离停用已安装记录。
