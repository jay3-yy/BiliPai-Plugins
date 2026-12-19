/// <reference path="../types/bpx-env.d.ts" />

/** @type {BpxPackage} */
globalThis.BPX = {
  manifest: {
    bpxVersion: 2,
    id: "official.player.smart_study",
    name: "智能学习倍速与片头跳过",
    version: "1.0.0",
    description: "纯本地离线运行：支持学习模式自动切换倍速、跳过固定时长片头，以及看完温和休息提醒。",
    license: "MIT",
    licenseNote: "BiliPai 官方示例扩展，纯本地离线控制，自带防循环冷却",
    author: {
      name: "BiliPai Lab",
      github: "jay3-yy",
      bio: "刷公开课更省心，片头与倍速交给规则"
    },
    mounts: [
      { slot: "player.control", id: "main", title: "学习播放助手", entry: "onPlayerEvent", priority: 10 }
    ],
    permissions: {
      videoContext: ["metadata", "playbackPosition"],
      playerControl: true,
      events: ["player.started", "player.position", "player.paused", "player.ended", "player.rateChanged"]
    },
    settings: [
      { key: "enable_study_rate", type: "switch", title: "开播时自动应用学习倍速", default: false },
      { key: "study_rate", type: "slider", title: "默认学习倍速", default: 1.25, min: 0.5, max: 2.5, step: 0.25, unit: "x" },
      { key: "skip_intro_sec", type: "slider", title: "自动跳过片头（0 秒关闭）", default: 0, min: 0, max: 120, step: 5, unit: "秒" },
      { key: "end_reminder", type: "switch", title: "播完提示休息与整理笔记", default: true }
    ]
  },
  handlers: {
    async onPlayerEvent(ctx, settings) {
      const skipIntroSec = Number(settings.skip_intro_sec || 0);
      const studyRate = Number(settings.study_rate || 1.25);
      const posSec = Number(ctx.positionMs || 0) / 1000;
      const durationSec = Number(ctx.durationSec || 0);

      if (ctx.event === "player.started" && settings.enable_study_rate) {
        if (Math.abs(Number(ctx.rate || 1.0) - studyRate) > 0.05) {
          return {
            action: "setRate",
            playbackRate: studyRate,
            reason: "学习模式已自动设为 " + studyRate + "x"
          };
        }
      }

      if (ctx.event === "player.position" && skipIntroSec > 0 && durationSec > skipIntroSec + 10) {
        if (posSec >= 0.5 && posSec < skipIntroSec) {
          return {
            action: "seek",
            seekSec: skipIntroSec,
            reason: "已跳过片头至 " + skipIntroSec + " 秒"
          };
        }
      }

      if (ctx.event === "player.ended" && settings.end_reminder) {
        return {
          action: "toast",
          toast: "本节已看完，记得喝口水并整理要点"
        };
      }

      return { action: "none" };
    }
  }
};
