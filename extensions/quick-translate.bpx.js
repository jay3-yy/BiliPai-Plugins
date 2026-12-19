/// <reference path="../types/bpx-env.d.ts" />

/** @type {BpxPackage} */
globalThis.BPX = {
  manifest: {
    bpxVersion: 2,
    id: "community.tools.quick_translate",
    name: "评论与简介一键翻译",
    version: "1.0.0",
    description: "借鉴 NagramXF 热门翻译体验：在评论菜单与视频详情一键翻译外语文本，支持自定义兼容 OpenAI 的接口与双语对照。",
    license: "MIT",
    licenseNote: "MIT 开源脚本，用户自备 API Key，绝不携带 B 站登录凭证",
    author: {
      name: "BiliPai Lab",
      github: "jay3-yy",
      bio: "把外语评论和长简介一键译成顺畅中文"
    },
    mounts: [
      { slot: "action.menu", target: "comment", id: "translate_comment", title: "翻译评论", entry: "onTranslate", priority: 15 },
      { slot: "action.menu", target: "video_detail", id: "translate_detail", title: "翻译标题与简介", entry: "onTranslate", priority: 12 }
    ],
    permissions: {
      videoContext: ["metadata", "comments"],
      networkDomains: ["api.deepseek.com", "api.openai.com"],
      clipboardWrite: true
    },
    settings: [
      {
        key: "provider",
        type: "segment",
        title: "翻译接口",
        default: "deepseek",
        options: [
          { label: "DeepSeek", value: "deepseek" },
          { label: "OpenAI", value: "openai" }
        ]
      },
      { key: "apiKey", type: "secret", title: "API Key", description: "仅保存在本机加密存储，不会写入日志", required: true },
      {
        key: "targetLang",
        type: "select",
        title: "目标语言",
        default: "简体中文",
        options: [
          { label: "简体中文", value: "简体中文" },
          { label: "繁體中文", value: "繁體中文" },
          { label: "English", value: "English" },
          { label: "日本語", value: "日本語" }
        ]
      },
      { key: "bilingual", type: "switch", title: "保留原文对照", default: true }
    ]
  },
  handlers: {
    async onTranslate(ctx, settings) {
      const apiKey = String(settings.apiKey || "").trim();
      if (!apiKey) {
        return {
          sheet: {
            title: "需要配置翻译 Key",
            blocks: [
              {
                type: "callout",
                title: "尚未填写 API Key",
                content: "请前往「插件中心 → 外部扩展 → 本扩展配置」填写 DeepSeek 或 OpenAI API Key 后再使用。"
              }
            ]
          }
        };
      }

      const isComment = ctx.target === "comment";
      const sourceText = isComment
        ? String((ctx.comment && ctx.comment.content) || "").trim()
        : [ctx.title || "", ctx.desc || ""].filter(Boolean).join("\n\n").trim();

      if (!sourceText) {
        return { toast: "当前没有可翻译的文本" };
      }

      const targetLang = String(settings.targetLang || "简体中文");
      const isOpenAi = settings.provider === "openai";
      const endpoint = isOpenAi
        ? "https://api.openai.com/v1/chat/completions"
        : "https://api.deepseek.com/chat/completions";
      const model = isOpenAi ? "gpt-4o-mini" : "deepseek-chat";

      const resp = await BiliPai.http.post(
        endpoint,
        JSON.stringify({
          model,
          messages: [
            { role: "system", content: "你是准确的翻译助手，只输出翻译后的正文，不要附加解释。" },
            { role: "user", content: "请将以下内容翻译为" + targetLang + "：\n\n" + sourceText.slice(0, 3000) }
          ]
        }),
        {
          Authorization: "Bearer " + apiKey,
          "Content-Type": "application/json"
        }
      );

      if (!resp.ok) {
        throw new Error("翻译接口返回 HTTP " + resp.status);
      }
      const data = JSON.parse(resp.body || "{}");
      const translated = String(
        (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || ""
      ).trim();

      if (!translated) {
        throw new Error("翻译接口未返回正文");
      }

      const blocks = [
        { type: "callout", title: "译文（" + targetLang + "）", content: translated }
      ];
      if (settings.bilingual) {
        blocks.push({ type: "markdown", content: "**原文**\n\n" + sourceText.slice(0, 1500) });
      }
      blocks.push({
        type: "actions",
        buttons: [{ label: "复制译文", copyText: translated }]
      });

      return {
        sheet: {
          title: isComment ? "评论翻译" : "标题与简介翻译",
          blocks
        }
      };
    }
  }
};
