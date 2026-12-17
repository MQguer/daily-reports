# 每日日报

[日报首页](https://mqguer.github.io/daily-reports/) · [最新一期](https://mqguer.github.io/daily-reports/latest.html) · [示例预览](https://mqguer.github.io/daily-reports/examples/sample.html)

**本仓库及 Pages 站点公开可见，请仅提交可对外分享的内容。**

GitHub Pages 从 `master` 的 `/docs` 目录发布。每期都是一份可以直接分享的 HTML 文件。

## 接入定时任务

1. 按北京时间确定日报日期。参考[首期日报](docs/reports/2026-12-17.html)的版式，生成 UTF-8 的完整 HTML，文件名使用 `YYYY-MM-DD.html`。
2. 核对公开范围，删除个人信息、内部链接、凭据和未公开数据。把来自外部的数据按文本转义，避免直接拼接未经审核的 HTML。
3. 将当天的 HTML 提交到 `master` 分支的 `docs/reports/` 目录，同步更新 `data/history.json` 的当日记录。同一天重跑时更新同名文件，没有变化就跳过。不要覆盖其他日期。
4. 等待 Pages 部署成功，打开当期链接核对标题和日期后再分享。

举例，2026 年 12 月 17 日对应的仓库路径是 `docs/reports/2026-12-17.html`，对应的网址路径是站点首页下的 `reports/2026-12-17.html`。

## 日报版式

- 以[首期日报](docs/reports/2026-12-17.html)为模板，沿用蓝紫色、双栏封面、十栏导航和适合长文阅读的窄版正文。手机上改用单栏，导航可横向滑动。
- 每期将 [CSS](docs/style.css)、[外观切换脚本](docs/theme.js) 和 [SVG 插图](docs/cover.svg) 内联到 HTML，保留浅色、深色、跟随系统三种模式和跨页偏好。正文与实验离线可读可用。
- 更新期号、日期、标题、导语、统计、上期链接和十个栏目的内容。插图可随主题调整。同步更新实验脚本、图示、锚点和来源，检查是否遗留首期内容。

## 归档规则

- 首页自动按文件名倒序列出日报，`latest.html` 自动跳转到最新一期。没有正式日报时展示示例。
- 日报直接以 `<!doctype html>` 开头，不要添加 YAML 文件头。用 `../` 返回首页。
- `docs/reports/` 只放日期命名的 HTML 日报。保留 Jekyll 构建，不要添加 `.nojekyll`。
- 仓库负责归档和发布。每日内容由独立的定时任务生成。
