# BiliPai 社区扩展源（Standalone BPX v2 Registry）

本仓库提供 BPX 扩展、开发工具和签名订阅源。新作者请先阅读[版本兼容与最小示例](./docs/SLOTS_AND_RUNTIME.md)。

## 用户如何订阅

1. 打开 BiliPai → **设置 → 插件中心 → 外部扩展 → 管理扩展源**
2. 添加以下 `registry.json` 订阅地址（GitHub Pages 已验签，新版客户端已默认内置）：
   - `https://jay3-yy.github.io/BiliPai-Plugins/registry.json`
3. 列表出现「已验签」徽章后即可按槽位浏览、审查源码并一键安装。

## 开发者文档

- [BPX v2 开发者文档总览](./docs/README.md)
- [十一大宿主插槽与 QuickJS 沙盒运行时](./docs/SLOTS_AND_RUNTIME.md)
- [评论输入扩展开发指南（`comment.composer`）](./docs/COMMENT_COMPOSER.md)
- [TypeScript 类型声明 `types/bpx-env.d.ts`](./types/bpx-env.d.ts)
- [投稿与审稿规范](./CONTRIBUTING.md)

## 新增精选扩展（P1 能力示范）

| 文件 | 插槽 | 说明 |
| :--- | :--- | :--- |
| [`extensions/study-assistant.bpx.js`](./extensions/study-assistant.bpx.js) | `detail.companion` | 视频学习笔记与重点清单（纯本地，`form` + `list` + `push`/`pop` + `storage`） |
| [`extensions/quick-translate.bpx.js`](./extensions/quick-translate.bpx.js) | `action.menu` | 评论与标题简介一键翻译（自备 DeepSeek / OpenAI Key，支持双语对照） |
| [`extensions/smart-study-player.bpx.js`](./extensions/smart-study-player.bpx.js) | `player.control` | 智能学习倍速、片头跳过与播完休息提醒（离线运行，`permissions.playerControl`） |
| [`extensions/github-tech-radar.bpx.js`](./extensions/github-tech-radar.bpx.js) | `channel.feed` / `search.source` | GitHub 开源热门频道与仓库聚合搜索（免登录公开 API） |

---

## 仓库维护者：2 分钟独立建仓与签名初始化

```bash
# 1. 将本目录作为独立仓库初始化并推送到 GitHub（例如 BiliPai-Plugins）
cd plugins/community-registry
git init -b main
git add .
git commit -m "chore: init BiliPai BPX v2 community registry"
git remote add origin https://github.com/<你的用户名>/BiliPai-Plugins.git
git push -u origin main

# 2. 本地生成签名密钥对（默认 ECDSA P-256，全版本兼容 Android 8+；切勿把私钥提交进 Git！）
node scripts/build-registry.mjs --keygen --key-out-dir=/tmp/bpx-keys
```

3. 打开 GitHub 仓库 → **Settings → Secrets and variables → Actions → New repository secret**：
   - Name: `BPX_REGISTRY_PRIVATE_KEY`
   - Value: 粘贴 `/tmp/bpx-keys/bpx-registry-private.pem` 全部内容（含 `-----BEGIN PRIVATE KEY-----` 与 `-----END PRIVATE KEY-----`）
4. 打开 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
5. 每次合并 PR 到 `main` 后，`.github/workflows/publish-registry.yml` 会自动：
   - 校验 `extensions/` 下全部 `.bpx.js` / `.bpx.json`；
   - 计算规范化 SHA-256 与加密签名（默认 ECDSA P-256，原生兼容 Android 8+ 全版本，亦支持 Ed25519）；
   - 读取 `revoked.json` 吊销列表；
   - 生成带 `publicKeyPem` 的 `registry.json`，复验所有签名后自动发布到 GitHub Pages。

---

## 维护工具与类型

工具、类型和协议文档由 BiliPai 主仓库的 `plugins/tools/sync-bpx.mjs` 同步。独立仓库可直接运行 `node --test scripts/bpx-compatibility.test.mjs` 检查历史扩展和版本边界。提交时请一并更新测试和迁移说明。

## 社区作者如何开发与投稿

1. Fork 本仓库，在 `extensions/` 下新建 `<扩展短名>.bpx.js`（或 `.bpx.json`）。
2. 在脚本首行加入类型引用，获得 VS Code / WebStorm 完整补全：
   ```js
   /// <reference path="../types/bpx-env.d.ts" />
   /** @type {BpxPackage} */
   globalThis.BPX = { ... };
   ```
3. 本地运行静态体检与电脑端试跑：
   ```bash
   node scripts/validate-bpx.mjs extensions
   node scripts/run-bpx.mjs extensions/<你的文件>.bpx.js
   ```
4. 提交 Pull Request，CI（`validate-pr.yml`）会自动完成格式、权限、域名与 ReDoS 检查，审核合并后自动签名上线。

更多规范请阅读 [CONTRIBUTING.md](./CONTRIBUTING.md)。
