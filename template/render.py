"""Render one offline report from UTF-8 JSON. No network or third-party dependencies."""
from datetime import date, datetime
from html import escape
from pathlib import Path
from string import Template
from urllib.parse import urlsplit
import json
import re
import sys

HERE = Path(__file__).resolve().parent
DOCS = HERE.parent / "docs"
ARROW = '<svg class="icon ahead" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"/></svg>'
# Icons distinguish the five reading shortcuts, independently of their subject.
ICONS = (
    "M3 4h18v16H3zM7 8h4v4H7zM15 8h2m-2 4h2M7 16h10",
    "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M12 7v5l4 2",
    "M5 4h14v16l-7-4-7 4z",
    "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16",
    "M4 4h16v13H10l-5 4v-4H4ZM8 9h8m-8 4h5",
)


def text(value):
    if not isinstance(value, str) or not value.strip():
        raise ValueError("需要非空文本")
    return escape(value.strip())


def url(value):
    parsed = urlsplit(value)
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or re.search(r"[\s\\]", value):
        raise ValueError(f"无效的来源链接 {value!r}")
    return text(value)


def links(rows):
    if not rows:
        raise ValueError("缺少来源")
    items = (f'<a class="source" href="{url(href)}" target="_blank" rel="noopener noreferrer">{text(label)}</a>'
             for label, href in rows)
    return '<div class="links">' + ''.join(items) + '</div>'


def anchor(name):
    if not re.fullmatch(r"[a-z][a-z0-9_-]*", name):
        raise ValueError(f"无效的锚点 {name!r}")
    return name


def shortcut(item, icon):
    key, label, description = item
    return (f'<a href="#{anchor(key)}"><span class="topic"><svg class="icon" viewBox="0 0 24 24" '
            f'aria-hidden="true"><path d="{icon}"/></svg><b>{text(label)}</b></span>'
            f'<span class="desc">{text(description)}</span>{ARROW}</a>')


def model(item):
    day = date.fromisoformat(item["date"])
    return (f'<a id="{anchor(item["id"])}" target="_blank" rel="noopener noreferrer" href="{url(item["url"])}">'
            f'<time datetime="{day}">{day:%m.%d}</time><span>{text(item["title"])}</span>{ARROW}</a>')


def card(kind, item):
    # Keep each content block a single direct child so adjacent CSS grid rows line up.
    ident = f' id="{anchor(item["id"])}"' if "id" in item else ""
    style = ' class="think"' if kind == "community" else ""
    meta = ""
    prefix = ""
    if kind == "news":
        meta = (f'<div class="row"><span class="badge">{text(item["tag"])}</span>'
                f'<span class="by">{text(item["date"])}</span></div>')
    elif kind == "trends":
        prefix = "<b>接着看</b>"
    else:
        meta = f'<span class="by">{text(item["by"])}</span>'
    if kind == "community":
        intro, left, right = item["views"]
        body = f'<div class="views"><p>{text(intro)}</p><p>{text(left)}</p><p>{text(right)}</p></div>'
        prefix = "<b>编辑看法</b>"
    else:
        body = f'<p>{text(item["body"])}</p>'
    return (f'<article{ident}{style}>{meta}<h3>{text(item["title"])}</h3>{body}'
            f'<p class="value">{prefix}{text(item["value"])}</p>{links(item["links"])}</article>')


def tool(item):
    return (f'<article id="{anchor(item["id"])}"><div><span class="badge">{text(item["tag"])}</span>'
            f'<h3>{text(item["title"])}</h3><small>{text(item["license"])}</small></div>'
            f'<div><b>{text(item["question"])}</b><p>{text(item["body"])}</p>{links(item["links"])}</div></article>')


def prose(item):
    blocks = []
    for tag, value in item["blocks"]:
        # Only local issue/section references are allowed inside paragraphs.
        value = re.sub(r'\[([^\[\]\n]+)\]\(((?:\d{4}-\d{2}-\d{2}\.html)?#[a-z][a-z0-9_-]*)\)',
                       r'<a href="\2">\1</a>', text(value))
        start, end = {"lead": ('p class="lead"', "p"), "p": ("p", "p"), "h4": ("h4", "h4")}[tag]
        blocks.append(f'<{start}>{value}</{end}>')
    if not blocks:
        raise ValueError("正文不能为空")
    return "\n".join(blocks + [links(item["links"])])


def render(data):
    for key, minimum, maximum in (("quick", 5, 5), ("news", 12, None), ("articles", 3, None),
                                  ("tools", 5, None), ("questions", 1, 2), ("trends", 2, 3), ("community", 2, 3)):
        n = len(data[key])
        if n < minimum or (maximum and n > maximum):
            raise ValueError(f"{key} 数量有误，收到 {n} 条")
    day = date.fromisoformat(data["date"])
    clock = datetime.strptime(data["time"], "%H:%M").strftime("%H:%M")
    first, second = map(text, data["headline"])
    news, articles, tools = len(data["news"]), len(data["articles"]), len(data["tools"])
    topic, knowledge = data["topic"], data["knowledge"]
    previous = ""
    if data.get("previous"):
        when, label = data["previous"]
        if date.fromisoformat(when) >= day:
            raise ValueError("上期日期必须早于当期")
        previous = f'<a rel="prev" href="{text(when)}.html">上一期 · {text(label)}</a>'
    revision = ' · ' + text(data['revision']) + ' 修订' if data.get('revision') else ''
    weekday = "一二三四五六日"[day.weekday()]
    layout = Template((HERE / "layout.html").read_text(encoding="utf-8"))
    html = layout.substitute(
        css=(DOCS / "style.css").read_text(encoding="utf-8"),
        theme=(DOCS / "theme.js").read_text(encoding="utf-8"),
        cover=(DOCS / "cover.svg").read_text(encoding="utf-8").strip(),
        reader=(HERE / "reader.js").read_text(encoding="utf-8"),
        date=str(day), time=clock, dotted_date=day.strftime("%Y.%m.%d"), revision=revision,
        calendar=f"{day:%Y 年 %m 月 %d 日}　星期{weekday}", volume=f'{int(data["volume"]):03d}',
        title=first+second, first=first, second=second, previous=previous, minutes=int(data["minutes"]),
        intro=text(data["intro"]), description=text(data["description"]),
        stats=f'{news} 条新闻 · {articles} 篇文章 · {tools} 个项目',
        ticker="\n".join(map(model, data["models"])),
        quick="\n".join(map(shortcut, data["quick"], ICONS)),
        news_count=news, note=text(data["note"]),
        news="\n".join(card("news", item) for item in data["news"][:6]),
        fold_title=f'继续阅读其余 {news-6} 条新闻' + (' · '+text(data["more"]) if data.get("more") else ""),
        more="\n".join(card("news", item) for item in data["news"][6:]),
        article_count=articles, articles="\n".join(card("articles", item) for item in data["articles"]),
        tool_count=tools, tools="\n".join(map(tool, data["tools"])),
        topic_label=text(topic["label"]), topic=prose(topic),
        questions="\n".join(f'<details><summary>{text(q)}</summary><p>{text(a)}</p></details>'
                            for q, a in data["questions"]),
        knowledge_label=text(knowledge["label"]), knowledge_title=text(knowledge["title"]),
        knowledge=prose(knowledge), trends="\n".join(card("trends", item) for item in data["trends"]),
        community_label=text(data["community_label"]),
        community="\n".join(card("community", item) for item in data["community"]),
    )
    if not data["models"]:
        html = re.sub(r'<aside class="bulletin".*?</aside>\n', '', html, flags=re.S)
    ids = re.findall(r'<[^>]+\sid="([^"]+)"', html)
    missing = set(re.findall(r'<a href="#([^"]+)"', html)) - set(ids)
    if len(ids) != len(set(ids)) or missing:
        raise ValueError(f"有重复或找不到的锚点 {sorted(missing)}")
    return html


if __name__ == "__main__":
    data = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    sys.stdout.buffer.write(render(data).encode("utf-8"))
