# 向 BiliPai 社区扩展源投稿指南（Contributing）

感谢你为 BiliPai 生态贡献 `.bpx` v2 扩展！本仓库采用 **PR 自动校验 + 合并后自动签名发布** 流程，任何开发者都可以按以下步骤提交或更新扩展。

---

## 1. 开发与本地自检

```bash
# 1. 将你的扩展文件放到 extensions/ 目录
#    - 脚本类扩展：extensions/<短名>.bpx.js
#    - 声明式规则/皮肤：extensions/<短名>.bpx.json

# 2. 在 .bpx.js 首行引用类型声明，获得 VS Code / WebStorm 智能补全
/// <reference path="../types/bpx-env.d.ts" />

# 3. 静态合规体检（与 PR CI 规则完全一致）
node scripts/validate-bpx.mjs extensions

# 4. 电脑端本地沙盒试跑（验证权限声明与返回契约）
node scripts/run-bpx.mjs extensions/<你的文件>.bpx.js
# 如需测试真实外网请求（仅放行 permissions.networkDomains 内域名）：
node scripts/run-bpx.mjs extensions/<你的文件>.bpx.js --allow-network
```

---

## 2. 必须遵守的审稿红线

1. **ID 命名规范**：反向域名全小写，推荐使用 `community.<你的昵称>.<功能名>`（最多 64 字符），后续升级不得变更 ID。
2. **明文可读**：严禁压缩、混淆代码（单行长度不超过 450 字符，禁止 `_0x...` 等混淆标识符）。
3. **最小权限原则**：
   - `permissions.videoContext` 仅声明实际读取的字段；
   - `permissions.networkDomains` 仅填写精确 HTTPS 域名，禁止通配符 `*` 或私网/本地地址；
   - `copyText` 需声明 `clipboardWrite: true`，`openUri` 需声明 `openExternalLink: true`；
   - `type: "secret"` 设置项严禁包含 `default` 值，不得硬编码任何个人 API Key。
4. **内容与合规边界**：
   - 严禁绕过 B 站大会员/付费鉴权、窃取登录凭证或接入盗版侵权资源；
   - `theme.skin` 扩展必须填写 `licenseNote` 明确原创或可再分发授权协议；
   - 避免存在灾难性回溯风险的嵌套量词正则（ReDoS）。
5. **异常与空态兜底**：接口超时、无字幕、空简介或未配置 API Key 时应返回清晰可读的中文提示，避免静默白屏或连续抛错触发客户端 3 次熔断。

---

## 3. 版本升级规范

[协议与迁移说明](./docs/SLOTS_AND_RUNTIME.md) 列出各入口的协议要求。新扩展使用 BPX v2。用 `minAppVersionCode` 声明最低应用版本码，使用 `node scripts/validate-bpx.mjs extensions --target-app-code=686` 检查目标版本。v1 的迁移警告不阻止投稿。


- 每次功能或修复更新请按 SemVer 递增 `manifest.version`（如 `1.0.0` → `1.0.1`）；
- 保持 `manifest.id` 与签名源一致，宿主核对来源、签名、权限和挂载位置后，只继承同名且类型不变的设置。

---

## 4. 提交 Pull Request

1. Fork 本仓库并创建分支，提交位于 `extensions/` 下的扩展文件；
2. 填写 PR 模板中的挂载槽、权限清单、本地试跑与真机测试结果；
3. 等待 `Validate BPX Pull Request` 工作流全部通过；
4. 维护者审核合并到 `main` 后，GitHub Actions 会自动签名并发布最新 `registry.json` 到 GitHub Pages。
