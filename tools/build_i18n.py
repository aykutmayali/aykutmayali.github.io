#!/usr/bin/env python3
"""Build static Turkish pages (/tr/...) and sitemap.xml from the English sources.

English pages are the source of truth. Every element with data-en / data-tr
attributes is rendered with its Turkish text into /tr/<path>/index.html, so
search engines and AI crawlers get real Turkish HTML at its own URL instead of
a JavaScript swap. Run after editing any page:  python3 tools/build_i18n.py
(.github/workflows/i18n.yml also runs it on every push to main).
"""
import json, re, subprocess, datetime
from pathlib import Path
from urllib.parse import urljoin
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://aykutmayali.com/"
# English pages with a Turkish twin (path relative to site root; "" = home)
PAGES = ["", "ai-shopping-kit/", "ls-exit/", "retrace-exit/", "is-audit-workspace/",
         "trade-tax-agent-env/", "etsy-beauty-trackers/", "cnc-quote-workbook/", "cnc-hourly-rate-calculator/", "leftoff/", "leftoff/handoff/", "products/", "whatsapp-asistani/", "claude-code-setup/", "gbp-appeal/", "agentshop-eval/", "tiktok-canli-yayin-oyunlari/", "games/pace/", "games/", "games/dual-n-back/", "games/mental-math/", "games/tracking/", "games/instruments/", "games/schulte/", "games/stroop/"]
# English-only pages that still belong in the sitemap
EXTRA = ["leftoff/privacy/", "leftoff/alternatives/", "guides/", "guides/chatgpt-maximum-length-conversation/", "guides/how-to-quote-cnc-machining/", "guides/machine-shop-hourly-rate/", "guides/google-business-profile-suspended-before-appeal/", "guides/gbp-appeal-documents-checklist/", "guides/gbp-appeal-rejected-additional-review/", "guides/service-area-vs-storefront-gbp-suspension/", "guides/virtual-office-signage-llc-gbp-suspension/", "readiness/", "readiness/method.html", "readiness/about.html", "readiness/terms.html"]
# External pages served on this domain from other repos (no local source file)
EXTRA_STATIC = ["launch-audit/"]
META = json.loads((ROOT / "tools/i18n_meta.json").read_text(encoding="utf-8"))
ALT_RE = re.compile(r'(?:<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n?)+')


def src_file(path):
    return ROOT / (path + "index.html" if path == "" or path.endswith("/") else path)


def alternates(path):
    return (f'<link rel="alternate" hreflang="en" href="{BASE}{path}">\n'
            f'<link rel="alternate" hreflang="tr" href="{BASE}tr/{path}">\n'
            f'<link rel="alternate" hreflang="x-default" href="{BASE}{path}">\n')


def fix_english(path):
    f = src_file(path)
    s = f.read_text(encoding="utf-8")
    new = ALT_RE.sub(lambda m: alternates(path), s, count=1)
    if 'hreflang="tr"' not in new:  # no alternates yet: add after canonical
        new = re.sub(r'(<link rel="canonical"[^>]*>\n)', lambda m: m.group(1) + alternates(path), new, count=1)
    if new != s:
        f.write_text(new, encoding="utf-8")


def localize_url(url, page_url):
    """Make a relative/root URL absolute-path and point site pages to their /tr/ twin."""
    if not url or url.startswith(("#", "mailto:", "tel:", "data:", "javascript:")):
        return url
    absu = urljoin(page_url, url)
    if not absu.startswith(BASE):
        return url
    rest = absu[len(BASE):]
    pth, sep, frag = rest.partition("#")
    pth = re.sub(r"[?&]lang=(en|tr)", "", pth)
    if pth in PAGES or pth == "index.html":
        pth = "" if pth == "index.html" else pth
        return "/tr/" + pth + (sep + frag if sep else "")
    return "/" + pth + (sep + frag if sep else "")


def build_tr(path):
    en_url = BASE + path
    tr_url = BASE + "tr/" + path
    soup = BeautifulSoup(src_file(path).read_text(encoding="utf-8"), "html.parser")
    soup.html["lang"] = "tr"
    if soup.body:
        cls = [c for c in soup.body.get("class", []) if c != "lang-en"] + ["lang-tr"]
        soup.body["class"] = cls
    for el in soup.select("[data-en]"):
        tr = el.get("data-tr")
        if tr is None:
            continue
        el.clear()
        el.append(BeautifulSoup(tr, "html.parser"))
    m = META.get(path, {})
    if m.get("title"):
        soup.title.string = m["title"]
        for sel in ('meta[property="og:title"]', 'meta[name="twitter:title"]'):
            for t in soup.select(sel):
                t["content"] = m["title"]
    if m.get("description"):
        for sel in ('meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]'):
            for t in soup.select(sel):
                t["content"] = m["description"]
    for t in soup.select('link[rel="canonical"]'):
        t["href"] = tr_url
    for t in soup.select('meta[property="og:url"]'):
        t["content"] = tr_url
    og = soup.select_one('meta[property="og:type"]')
    if og and not soup.select_one('meta[property="og:locale"]'):
        loc = soup.new_tag("meta", attrs={"property": "og:locale", "content": "tr_TR"})
        og.insert_after(loc)
    for tag, attr in (("a", "href"), ("link", "href"), ("script", "src"), ("img", "src")):
        for el in soup.find_all(tag):
            if el.get(attr) and not (tag == "link" and el.get("rel") in (["canonical"], ["alternate"])):
                el[attr] = localize_url(el[attr], en_url)
    # FAQPage schema must match the visible (Turkish) questions
    for sc in soup.select('script[type="application/ld+json"]'):
        data = json.loads(sc.string)
        nodes = data if isinstance(data, list) else data.get("@graph", [data])
        faq_nodes = [n for n in nodes if n.get("@type") == "FAQPage"]
        if faq_nodes:
            qa = [(c.find("h3").get_text(" ", strip=True), c.find("p").get_text(" ", strip=True))
                  for c in soup.select("#faq .card") if c.find("h3") and c.find("p")]
            if not qa:
                qa = [(d.find("summary").get_text(" ", strip=True), d.find("p").get_text(" ", strip=True))
                      for d in soup.select("details") if d.find("summary") and d.find("p")]
            faq_nodes[0]["mainEntity"] = [{"@type": "Question", "name": q,
                                           "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in qa]
            faq_nodes[0]["inLanguage"] = "tr"
            sc.string = json.dumps(data, ensure_ascii=False)
    out = ROOT / "tr" / path / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    html = str(soup)
    banner = "<!-- Generated by tools/build_i18n.py from /" + path + " - do not edit by hand. -->\n"
    html = re.sub(r"^<!doctype html>\s*", "<!doctype html>\n" + banner, html, count=1, flags=re.I)
    out.write_text(html, encoding="utf-8")


def lastmod(f):
    try:
        d = subprocess.check_output(["git", "log", "-1", "--format=%cs", "--", str(f)], cwd=ROOT, text=True).strip()
    except Exception:
        d = ""
    return d or datetime.date.today().isoformat()


def sitemap():
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" '
             'xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">']
    for path in PAGES:
        lm = lastmod(src_file(path))
        alts = (f'    <xhtml:link rel="alternate" hreflang="en" href="{BASE}{path}"/>\n'
                f'    <xhtml:link rel="alternate" hreflang="tr" href="{BASE}tr/{path}"/>\n'
                f'    <xhtml:link rel="alternate" hreflang="x-default" href="{BASE}{path}"/>')
        img = ""
        if path == "ai-shopping-kit/":
            img = f'\n    <image:image><image:loc>{BASE}assets/img/ai-shopping-kit.png</image:loc></image:image>'
        for loc in (BASE + path, BASE + "tr/" + path):
            lines.append(f"  <url><loc>{loc}</loc><lastmod>{lm}</lastmod>\n{alts}{img}\n  </url>")
    for path in EXTRA:
        lines.append(f"  <url><loc>{BASE}{path}</loc><lastmod>{lastmod(src_file(path))}</lastmod></url>")
    for path in EXTRA_STATIC:
        lines.append(f"  <url><loc>{BASE}{path}</loc><lastmod>{datetime.date.today().isoformat()}</lastmod></url>")
    lines.append("</urlset>\n")
    (ROOT / "sitemap.xml").write_text("\n".join(lines), encoding="utf-8")


if __name__ == "__main__":
    for p in PAGES:
        fix_english(p)
        build_tr(p)
    sitemap()
    print("built", len(PAGES), "Turkish pages + sitemap.xml")
