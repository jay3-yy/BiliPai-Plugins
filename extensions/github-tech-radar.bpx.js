/// <reference path="../types/bpx-env.d.ts" />

/** @type {BpxPackage} */
globalThis.BPX = {
  manifest: {
    bpxVersion: 2,
    id: "community.feed.github_radar",
    name: "GitHub 开源雷达与搜索",
    version: "1.0.0",
    description: "无需登录：在独立频道浏览近期热门开源项目，并支持按关键词聚合搜索 GitHub 仓库。",
    license: "MIT",
    licenseNote: "MIT 开源脚本，仅调用 GitHub 公开只读搜索接口",
    author: {
      name: "BiliPai Lab",
      github: "jay3-yy",
      bio: "看技术视频时顺手查开源仓库"
    },
    mounts: [
      { slot: "channel.feed", id: "trending_repos", title: "开源雷达", entry: "loadChannelFeed", priority: 10 },
      { slot: "search.source", id: "repo_search", title: "GitHub 搜索", entry: "search", priority: 10 }
    ],
    permissions: {
      networkDomains: ["api.github.com"],
      openExternalLink: true
    },
    settings: [
      {
        key: "language",
        type: "select",
        title: "默认编程语言筛选",
        default: "",
        options: [
          { label: "全部语言", value: "" },
          { label: "Kotlin", value: "kotlin" },
          { label: "TypeScript", value: "typescript" },
          { label: "Rust", value: "rust" },
          { label: "Python", value: "python" }
        ]
      }
    ]
  },
  handlers: {
    async loadChannelFeed(ctx, settings) {
      const page = Number(ctx.page || 1);
      const pageSize = Math.min(20, Math.max(5, Number(ctx.pageSize || 15)));
      const lang = String(settings.language || "").trim();
      const q = lang ? "stars:>1000+language:" + encodeURIComponent(lang) : "stars:>5000";
      const url =
        "https://api.github.com/search/repositories?q=" + q +
        "&sort=updated&order=desc&per_page=" + pageSize + "&page=" + page;

      const resp = await BiliPai.http.get(url, { Accept: "application/vnd.github+json" });
      if (!resp.ok) throw new Error("GitHub API 返回 HTTP " + resp.status);
      const data = JSON.parse(resp.body || "{}");
      const rawItems = Array.isArray(data.items) ? data.items : [];
      const items = rawItems.map((repo) => ({
        id: String(repo.id),
        title: String(repo.full_name || repo.name || ""),
        subtitle: String(repo.description || "暂无简介").slice(0, 140),
        authorName: repo.owner ? String(repo.owner.login || "") : "",
        badge: repo.language ? String(repo.language) : "Repo",
        publishedAt: "★ " + Number(repo.stargazers_count || 0),
        openUri: String(repo.html_url || "")
      }));
      return {
        items,
        hasMore: rawItems.length >= pageSize && page < 5
      };
    },
    async search(ctx) {
      const query = String(ctx.query || "").trim();
      if (!query) return { items: [], hasMore: false, total: 0 };
      const page = Number(ctx.page || 1);
      const pageSize = Math.min(20, Math.max(5, Number(ctx.pageSize || 15)));
      const url =
        "https://api.github.com/search/repositories?q=" + encodeURIComponent(query) +
        "&sort=stars&order=desc&per_page=" + pageSize + "&page=" + page;

      const resp = await BiliPai.http.get(url, { Accept: "application/vnd.github+json" });
      if (!resp.ok) throw new Error("GitHub 搜索失败：HTTP " + resp.status);
      const data = JSON.parse(resp.body || "{}");
      const rawItems = Array.isArray(data.items) ? data.items : [];
      const items = rawItems.map((repo) => ({
        id: String(repo.id),
        title: String(repo.full_name || repo.name || ""),
        subtitle: String(repo.description || "暂无简介").slice(0, 140),
        authorName: repo.owner ? String(repo.owner.login || "") : "",
        badge: repo.language ? String(repo.language) : "Repo",
        publishedAt: "★ " + Number(repo.stargazers_count || 0),
        openUri: String(repo.html_url || "")
      }));
      return {
        items,
        hasMore: rawItems.length >= pageSize && page < 5,
        total: Number(data.total_count || items.length)
      };
    }
  }
};
