# 日报排版

日常生成只填写内容。渲染器负责布局、计数、转义、复用样式和脚本。输出一个可离线阅读的完整 HTML 文件。八个栏目使用相同的布局规则，日期和内容不能写进模板。

## 生成

在临时工作目录中保留仓库相对路径。取同一版本的 `template/layout.html`、`template/reader.js`、`template/render.py`、`docs/style.css`、`docs/theme.js`、`docs/cover.svg`。用 Python 3 标准库生成，过程无需联网。先在临时目录验证，再提交当期成品，避免失败时覆盖已发布页面。

```sh
python3 template/render.py issue.json > report.html
```

## 临时稿 issue.json

输入是一个 JSON 对象。下表每行对应一个字段或一组字段。示意中的省略号按实际内容替换，日期按北京时间。所有字段都用纯文本，不填写 HTML 或 CSS。

| 字段 | 格式 |
| --- | --- |
| `date`、`time`、`volume`、`minutes` | 日期 YYYY-MM-DD、生成时间 HH:MM、数字期号、预计阅读分钟数 |
| `previous`、`revision` | 可选。上期用 `["YYYY-MM-DD","上期标题"]`，仅修订时填写修订时间 HH:MM |
| `headline` | `["主标题前半句","后半句"]`，拼接后也是专题标题。两段各尽量不超过 8 个汉字 |
| `intro`、`description` | 封面导语、网页摘要 |
| `models` | 数组，每条含 `id, date, title, url`。日期 YYYY-MM-DD，标题包含名称、变化和用途。无更新用空数组 |
| `quick` | 5 项，每项为 `["目标id","分类","一句话速览"]`，目标无需 #，分类建议 2～5 个字 |
| `note`、`more` | 新闻栏的日期说明，及可选的折叠部分主题提示。折叠数量自动计算 |
| `news` | 至少 12 项，每项含 `id, tag, date, title, body, value, links`。date 用简短日期，body 讲事件，value 讲影响 |
| `articles` | 至少 3 项，每项含 `by, title, body, value, links`。by 写作者和平台，value 写阅读收获 |
| `tools` | 至少 5 项，每项含 `id, tag, title, license, question, body, links`。title 为项目名，question 写使用场景 |
| `topic` | 对象，含 `label, blocks, links`。label 是简短的栏目说明 |
| `questions` | 1～2 项，每项为 `["问题","参考观点"]` |
| `knowledge` | 对象，含 `label, title, blocks, links` |
| `trends` | 2～3 项，每项含 `title, body, value, links`。value 写后续观察方向 |
| `community_label` | 平台和讨论数的短说明 |
| `community` | 2～3 项，每项含 `by, title, views, value, links`。by 写出处、日期和有证据的热度，views 是 `["背景","观点一","观点二"]`，value 写编辑看法 |

- `id` 全文唯一，用小写英文字母开头，可含数字、短横线和下划线。栏目已有 `s1` 至 `s8`，可从速览直接引用。文章、趋势和社区条目需要跳转时也可加 id。
- `links` 是来源列表，例如 `[["来源名称","https://example.org/article"]]`，每项内容至少给出一个来源。短标签利于手机阅读。每行卡片保留相同的信息层次，多个来源放在同一块里。
- `blocks` 是有序的段落数组，如 `[["lead","导语或例子"],["h4","小标题"],["p","正文"]]`。段落可用 `[相关报道](#news-id)` 或 `[上期](YYYY-MM-DD.html#s5)`。每个栏目正文独立成文。

## 发布前检查

渲染器自动核对栏目数量、来源链接格式、重复和失效的页内锚点。发现问题后修正文稿并重新生成。核实内容、来源有效性、日期、期号、上期链接与索引一致。

具备 Node、playwright-core 和 Chromium 时，可在临时目录运行浏览器检查。检查只打开离线 HTML，不向外发送正文。

```sh
node template/check-layout.cjs report.html
```

核对深浅两种外观、手机单栏、并排卡片、来源换行、窄屏导航和页脚。没有浏览器时，检查 HTML 与模板结构并如实说明未做浏览器实测。不要为了对齐设置固定高度、截断正文、添加空段落或给某一张卡片单独加边距。临时稿、检查截图和脚本不随每日任务提交。
