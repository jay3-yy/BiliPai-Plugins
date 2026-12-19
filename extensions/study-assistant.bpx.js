/// <reference path="../types/bpx-env.d.ts" />

/** @type {BpxPackage} */
globalThis.BPX = {
  manifest: {
    bpxVersion: 2,
    id: "official.study.note_assistant",
    name: "视频学习笔记与重点清单",
    version: "1.0.0",
    description: "纯本地零联网：在视频详情页用表单记录重点时间点与笔记，支持二级页面回顾与一键跳转复习。",
    license: "MIT",
    licenseNote: "BiliPai 官方示例扩展，纯本地按账号隔离存储",
    author: {
      name: "BiliPai Lab",
      github: "jay3-yy",
      bio: "把长视频课程变成可回跳的随身复习清单"
    },
    mounts: [
      { slot: "detail.companion", id: "notes", title: "学习笔记", entry: "onOpenSheet", priority: 20 }
    ],
    permissions: {
      videoContext: ["metadata"],
      storage: true,
      clipboardWrite: true
    }
  },
  handlers: {
    async onOpenSheet(ctx) {
      const storageKey = "notes:" + (ctx.bvid || "default");
      const raw = await BiliPai.storage.get(storageKey);
      let notes = [];
      try {
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) notes = parsed;
      } catch (_) {
        notes = [];
      }

      const action = ctx.callback && ctx.callback.action;
      let payload = {};
      if (ctx.callback && ctx.callback.payload) {
        try { payload = JSON.parse(ctx.callback.payload); } catch (_) { payload = {}; }
      }

      if (action === "add_note") {
        const text = String(payload.content || "").trim();
        if (!text) {
          return {
            title: "学习笔记",
            pageId: "home",
            navigation: "replace",
            blocks: [
              { type: "callout", title: "提示", content: "请输入笔记内容后再保存。" },
              { type: "actions", buttons: [{ label: "返回笔记", callbackAction: "open_home" }] }
            ]
          };
        }
        const secRaw = String(payload.timeSec || "").trim();
        const sec = secRaw ? Math.max(0, parseInt(secRaw, 10) || 0) : null;
        notes.unshift({
          id: String(Date.now()),
          content: text.slice(0, 200),
          tag: String(payload.tag || "重点"),
          timeSec: sec
        });
        notes = notes.slice(0, 30);
        await BiliPai.storage.set(storageKey, JSON.stringify(notes));
      } else if (action === "clear_notes") {
        notes = [];
        await BiliPai.storage.remove(storageKey);
      } else if (action === "open_detail") {
        const target = notes.find((n) => n.id === payload.id);
        if (target) {
          const timeLabel = target.timeSec != null ? "（" + target.timeSec + " 秒处）" : "";
          const copyText = (ctx.title || ctx.bvid || "") + timeLabel + "\n[" + target.tag + "] " + target.content;
          return {
            title: "笔记详情",
            pageId: "detail",
            navigation: "push",
            blocks: [
              { type: "callout", title: target.tag + timeLabel, content: target.content },
              {
                type: "actions",
                buttons: [
                  ...(target.timeSec != null ? [{ label: "跳到此处", seekSec: target.timeSec }] : []),
                  { label: "复制这条笔记", copyText },
                  { label: "返回列表", navigate: "pop" }
                ]
              }
            ]
          };
        }
      }

      const listItems = notes.map((item) => ({
        id: item.id,
        title: item.content,
        subtitle: item.timeSec != null ? "点击查看详情或跳到 " + item.timeSec + " 秒" : "点击查看详情或复制",
        badge: item.tag,
        meta: item.timeSec != null ? item.timeSec + "s" : "笔记",
        callbackAction: "open_detail",
        callbackPayload: JSON.stringify({ id: item.id })
      }));

      const markdownExport = notes
        .map((n) => "- [" + n.tag + "]" + (n.timeSec != null ? " [" + n.timeSec + "s]" : "") + " " + n.content)
        .join("\n");

      return {
        title: "学习笔记（" + notes.length + "）",
        pageId: "home",
        navigation: "replace",
        blocks: [
          {
            type: "form",
            title: "新增笔记",
            callbackAction: "add_note",
            submitLabel: "保存到本机",
            formFields: [
              { key: "content", type: "textarea", label: "笔记内容", placeholder: "写下本段重点、结论或待查问题…", required: true },
              { key: "timeSec", type: "text", label: "关联秒数（可选）", placeholder: "例如 125" },
              {
                key: "tag",
                type: "select",
                label: "标签",
                default: "重点",
                options: [
                  { label: "重点", value: "重点" },
                  { label: "疑问", value: "疑问" },
                  { label: "结论", value: "结论" }
                ]
              }
            ]
          },
          ...(listItems.length > 0
            ? [
                { type: "list", title: "已保存的笔记", listItems },
                {
                  type: "actions",
                  buttons: [
                    { label: "复制全部笔记", copyText: (ctx.title || "") + "\n" + markdownExport },
                    { label: "清空本视频笔记", callbackAction: "clear_notes" }
                  ]
                }
              ]
            : [
                { type: "callout", title: "还没有笔记", content: "在上方填写内容即可按账号保存在本机，不上传任何服务器。" }
              ])
        ]
      };
    }
  }
};
