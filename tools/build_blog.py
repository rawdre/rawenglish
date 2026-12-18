"""Raw English blog builder — no dependencies.

Write posts as Markdown in blog/_posts/<slug>.md with a front-matter block:

    ---
    title: Como perder o medo de falar inglês
    description: 150-160 chars for Google
    date: 2026-12-17
    keyword: perder o medo de falar inglês
    ---
    Markdown body (## h2, ### h3, - lists, 1. lists, **bold**, *italic*, [link](url), > quote)

A section "## Perguntas frequentes" with "### question" headings becomes FAQPage schema.

Run:  python tools/build_blog.py
Outputs blog/index.html, blog/<slug>/index.html and rewrites sitemap.xml.
"""
from __future__ import annotations

import html
import json
import re
from dataclasses import dataclass, field
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
POSTS_DIR = ROOT / "blog" / "_posts"
SITE = "https://rawenglish.com.br"
CSS_VERSION = "1.0.0"
WA_LINK = "https://wa.me/5561998229223?text=" + "Oi%20André!%20Li%20o%20blog%20e%20quero%20saber%20sobre%20as%20aulas."
STATIC_PAGES = [
    ("/", "weekly", "1.0"),
    ("/test/", None, "0.8"),
    ("/blog/", "weekly", "0.8"),
    ("/books/", None, "0.6"),
    ("/app/", None, "0.5"),
    ("/proposta.html", None, "0.6"),
]


@dataclass(frozen=True)
class Post:
    slug: str
    title: str
    description: str
    published: str
    keyword: str
    body_html: str
    faqs: tuple = field(default_factory=tuple)
    words: int = 0


# ---------- markdown (small subset) ----------
def inline(text: str) -> str:
    out = html.escape(text, quote=False)
    out = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", out)
    out = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<em>\1</em>", out)
    out = re.sub(r"`(.+?)`", r"<code>\1</code>", out)

    def link(m: re.Match) -> str:
        label, url = m.group(1), m.group(2)
        external = url.startswith("http") and "rawenglish.com.br" not in url
        extra = ' target="_blank" rel="noopener"' if external else ""
        return f'<a href="{html.escape(url)}"{extra}>{label}</a>'

    return re.sub(r"\[(.+?)\]\((.+?)\)", link, out)


def slugify(text: str) -> str:
    import unicodedata
    t = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")


def markdown(md: str) -> str:
    blocks, para, items, list_tag = [], [], [], None

    def flush_para():
        if para:
            blocks.append(f"<p>{inline(' '.join(para))}</p>")
            para.clear()

    def flush_list():
        nonlocal list_tag
        if items:
            lis = "".join(f"<li>{inline(i)}</li>" for i in items)
            blocks.append(f"<{list_tag}>{lis}</{list_tag}>")
            items.clear()
        list_tag = None

    for raw in md.splitlines():
        line = raw.rstrip()
        if not line.strip():
            flush_para(); flush_list(); continue
        h = re.match(r"^(#{2,3})\s+(.*)", line)
        ul = re.match(r"^\s*[-*]\s+(.*)", line)
        ol = re.match(r"^\s*\d+\.\s+(.*)", line)
        if h:
            flush_para(); flush_list()
            lvl, txt = len(h.group(1)), h.group(2)
            blocks.append(f'<h{lvl} id="{slugify(txt)}">{inline(txt)}</h{lvl}>')
        elif line.startswith(">"):
            flush_para(); flush_list()
            blocks.append(f"<blockquote>{inline(line.lstrip('> '))}</blockquote>")
        elif ul or ol:
            flush_para()
            tag = "ul" if ul else "ol"
            if list_tag and list_tag != tag:
                flush_list()
            list_tag = tag
            items.append((ul or ol).group(1))
        else:
            flush_list(); para.append(line.strip())
    flush_para(); flush_list()
    return "\n".join(blocks)


def extract_faqs(md: str) -> tuple:
    m = re.search(r"^## Perguntas frequentes\s*$(.*?)(?=^## |\Z)", md, re.M | re.S)
    if not m:
        return ()
    faqs = []
    for q, a in re.findall(r"^### (.+?)\s*$\n(.*?)(?=^### |\Z)", m.group(1), re.M | re.S):
        answer = " ".join(l.strip() for l in a.strip().splitlines() if l.strip())
        answer = re.sub(r"\[(.+?)\]\(.+?\)", r"\1", answer).replace("**", "")
        faqs.append((q.strip(), answer))
    return tuple(faqs)


def load_post(path: Path) -> Post:
    text = path.read_text(encoding="utf-8")
    m = re.match(r"^---\s*\n(.*?)\n---\s*\n(.*)$", text, re.S)
    if not m:
        raise ValueError(f"{path.name}: missing front matter")
    meta = dict(
        (k.strip(), v.strip()) for k, v in (l.split(":", 1) for l in m.group(1).splitlines() if ":" in l)
    )
    for key in ("title", "description", "date", "keyword"):
        if not meta.get(key):
            raise ValueError(f"{path.name}: front matter needs '{key}'")
    body = m.group(2)
    return Post(
        slug=path.stem, title=meta["title"], description=meta["description"], published=meta["date"],
        keyword=meta["keyword"], body_html=markdown(body), faqs=extract_faqs(body),
        words=len(re.findall(r"\w+", body)),
    )


# ---------- templates ----------
def head(title: str, description: str, url: str, schema: list, og_type: str = "article") -> str:
    ld = "\n".join(
        f'  <script type="application/ld+json">{json.dumps(s, ensure_ascii=False)}</script>' for s in schema
    )
    return f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>{html.escape(title)}</title>
  <meta name="description" content="{html.escape(description)}">
  <meta name="theme-color" content="#0b1626">
  <link rel="canonical" href="{url}">
  <meta property="og:type" content="{og_type}">
  <meta property="og:title" content="{html.escape(title)}">
  <meta property="og:description" content="{html.escape(description)}">
  <meta property="og:image" content="{SITE}/assets/og-image.jpg">
  <meta property="og:url" content="{url}">
  <meta property="og:locale" content="pt_BR">
  <link rel="icon" href="/assets/icons/icon-192.png" type="image/png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,700&family=Instrument+Serif:ital@1&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/blog/blog.css?v={CSS_VERSION}">
{ld}
</head>
<body>
<header class="b-head">
  <div class="b-wrap b-nav">
    <a class="b-brand" href="/"><img src="/assets/logo-raw.png" alt="" width="54" height="36"><span>Raw English</span></a>
    <nav aria-label="Menu"><a href="/blog/">Blog</a><a href="/test/">Teste grátis</a><a class="b-btn" href="/#agendar">Agendar aula</a></nav>
  </div>
</header>
"""


FOOT = f"""<footer class="b-foot">
  <div class="b-wrap">
    <p><a href="/">Raw English</a> · aulas de inglês com André Raw · Sobradinho, Brasília-DF e online ·
    <a href="/blog/">Blog</a> · <a href="/test/">Teste de nível</a> · <a href="https://instagram.com/rawenglishconsultant" target="_blank" rel="noopener">Instagram</a></p>
  </div>
</footer>
</body>
</html>
"""

AUTHOR = {"@type": "Person", "name": "André Raw", "url": f"{SITE}/#andre"}
PUBLISHER = {"@type": "Organization", "name": "Raw English", "logo": {"@type": "ImageObject", "url": f"{SITE}/assets/logo-raw.png"}}


def fmt_date(iso: str) -> str:
    months = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
    y, m, d = iso.split("-")
    return f"{int(d)} {months[int(m) - 1]} {y}"


def cta_box() -> str:
    return f"""<aside class="b-cta">
  <p class="b-cta-t">Quer destravar de vez?</p>
  <p>Faça o <a href="/test/">teste de nível grátis</a> (uns 5 minutos) ou agende uma aula experimental com o André, ao vivo, em Sobradinho ou online.</p>
  <div class="b-cta-row"><a class="b-btn" href="/test/">Fazer o teste grátis</a><a class="b-btn b-btn-ghost" href="{WA_LINK}" target="_blank" rel="noopener">Falar no WhatsApp</a></div>
</aside>"""


def render_post(post: Post, others: list) -> str:
    url = f"{SITE}/blog/{post.slug}/"
    schema = [
        {"@context": "https://schema.org", "@type": "BlogPosting", "headline": post.title,
         "description": post.description, "datePublished": post.published, "dateModified": post.published,
         "inLanguage": "pt-BR", "mainEntityOfPage": url, "image": f"{SITE}/assets/og-image.jpg",
         "author": AUTHOR, "publisher": PUBLISHER, "keywords": post.keyword, "wordCount": post.words},
        {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Início", "item": f"{SITE}/"},
            {"@type": "ListItem", "position": 2, "name": "Blog", "item": f"{SITE}/blog/"},
            {"@type": "ListItem", "position": 3, "name": post.title, "item": url}]},
    ]
    if post.faqs:
        schema.append({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in post.faqs]})
    minutes = max(2, round(post.words / 200))
    related = "".join(
        f'<li><a href="/blog/{o.slug}/">{html.escape(o.title)}</a></li>' for o in others[:3]
    )
    return head(f"{post.title} | Blog Raw English", post.description, url, schema) + f"""<main class="b-wrap b-post">
  <nav class="b-crumbs" aria-label="Trilha"><a href="/">Início</a> › <a href="/blog/">Blog</a></nav>
  <article>
    <h1>{html.escape(post.title)}</h1>
    <p class="b-meta">Por <a href="/#andre">André Raw</a>, professor de inglês desde 2000 · {fmt_date(post.published)} · {minutes} min de leitura</p>
    <div class="b-body">
{post.body_html}
    </div>
  </article>
  {cta_box()}
  <section class="b-related"><h2>Leia também</h2><ul>{related}</ul></section>
</main>
""" + FOOT


def render_index(posts: list) -> str:
    url = f"{SITE}/blog/"
    schema = [{"@context": "https://schema.org", "@type": "Blog", "name": "Blog Raw English", "url": url,
               "inLanguage": "pt-BR", "publisher": PUBLISHER,
               "blogPost": [{"@type": "BlogPosting", "headline": p.title, "url": f"{SITE}/blog/{p.slug}/",
                             "datePublished": p.published} for p in posts]}]
    cards = "".join(
        f"""<a class="b-card" href="/blog/{p.slug}/"><span class="b-card-d">{fmt_date(p.published)}</span>
  <h2>{html.escape(p.title)}</h2><p>{html.escape(p.description)}</p><span class="b-card-go">Ler artigo →</span></a>"""
        for p in posts
    )
    return head("Blog Raw English — dicas para aprender e falar inglês de verdade",
                "Dicas práticas de inglês do professor André Raw: conversação, pronúncia, inglês para trabalho e viagem, erros comuns de brasileiros e como estudar sozinho.",
                url, schema, og_type="website") + f"""<main class="b-wrap">
  <section class="b-hero">
    <p class="b-eyebrow">Blog</p>
    <h1>Inglês pra <em>falar</em>, não só pra entender.</h1>
    <p>Dicas práticas do André Raw, professor desde 2000, 18 anos morando nos EUA. Sem enrolação.</p>
  </section>
  <div class="b-grid">{cards}</div>
  {cta_box()}
</main>
""" + FOOT


def write_sitemap(posts: list) -> None:
    today = date.today().isoformat()
    rows = []
    for path, freq, prio in STATIC_PAGES:
        f = f"<changefreq>{freq}</changefreq>" if freq else ""
        rows.append(f"  <url><loc>{SITE}{path}</loc><lastmod>{today}</lastmod>{f}<priority>{prio}</priority></url>")
    for p in posts:
        rows.append(f"  <url><loc>{SITE}/blog/{p.slug}/</loc><lastmod>{p.published}</lastmod><priority>0.7</priority></url>")
    xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    (ROOT / "sitemap.xml").write_text(xml + "\n".join(rows) + "\n</urlset>\n", encoding="utf-8")


def main() -> None:
    posts = sorted((load_post(p) for p in POSTS_DIR.glob("*.md")), key=lambda p: (p.published, p.slug), reverse=True)
    if not posts:
        raise SystemExit("no posts in blog/_posts")
    for post in posts:
        out = ROOT / "blog" / post.slug / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(render_post(post, [o for o in posts if o.slug != post.slug]), encoding="utf-8")
    (ROOT / "blog" / "index.html").write_text(render_index(posts), encoding="utf-8")
    write_sitemap(posts)
    print(f"built {len(posts)} posts + index + sitemap")
    for p in posts:
        print(f"  {p.published}  {p.words:>5}w  faq={len(p.faqs)}  /blog/{p.slug}/")


if __name__ == "__main__":
    main()
