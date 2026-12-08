"""Builds the site's pages from src/*.html and site.json.

    python build.py

Business details (name, phone, address, opening hours, navigation) live in site.json.
Each page in src/ starts with two comment lines:
    <!--title: Page title-->
    <!--desc: Meta description-->
and may use these placeholders: <!--HEADER--> <!--FOOTER--> <!--STATUS--> <!--PHONE-->
"""
import json, os, re, html

ROOT = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(ROOT, "site.json"), encoding="utf-8"))
E = html.escape
DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]


def status():
    return ('<p class="status" data-status><span class="status-dot" aria-hidden="true"></span>'
            '<span class="status-label">Opening hours</span> <span class="status-detail"></span></p>')


def phone_link(cls="", label=None):
    if not S.get("phone"):
        return E(S.get("no_phone_text", "in person"))
    return f'<a class="{cls}" href="tel:{S["phone"]}">{E(label or S["phone_display"])}</a>'


def header(page):
    links = []
    for name, href in S["nav"]:
        cur = ' aria-current="page"' if href == page else ""
        links.append(f'<li><a href="{href}"{cur}>{E(name)}</a></li>')
    cta_text, cta_href = S["cta"]
    return f"""<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="container header-row">
    <a class="brand" href="index.html" aria-label="{E(S['name'])}, home">{S['logo_html']}</a>
    <nav id="site-nav" class="site-nav" aria-label="Main">
      <ul>{''.join(links)}</ul>
      <div class="nav-extra">{status()}{phone_link('nav-phone') if S.get('phone') else ''}</div>
    </nav>
    <div class="header-actions">
      {phone_link('header-phone') if S.get('phone') else ''}
      <a class="btn btn-primary btn-sm" href="{cta_href}">{E(cta_text)}</a>
      <button class="nav-toggle" aria-expanded="false" aria-controls="site-nav"><span class="sr">Menu</span><i></i><i></i></button>
    </div>
  </div>
</header>"""


def footer():
    nav = "".join(f'<li><a href="{h}">{E(n)}</a></li>' for n, h in S["nav"])
    return f"""<footer class="site-footer">
  <div class="container footer-grid">
    <div class="footer-brand">
      <a class="brand brand-footer" href="index.html">{S['logo_html']}</a>
      <p>{E(S['footer_line'])}</p>
    </div>
    <div>
      <h2 class="footer-h">Visit</h2>
      <address>{E(S['address'])}<br>{E(S['postcode'])}</address>
      <p>{phone_link() if S.get('phone') else E(S.get('no_phone_footer', ''))}</p>
      <p><a href="{S['maps_url']}" target="_blank" rel="noopener">Get directions</a></p>
    </div>
    <div>
      <h2 class="footer-h">Opening hours</h2>
      <ul class="hours-compact" data-hours-compact></ul>
    </div>
    <div>
      <h2 class="footer-h">Pages</h2>
      <ul class="footer-links">{nav}<li><a href="privacy.html">Privacy</a></li></ul>
    </div>
  </div>
  <div class="container footer-base">
    <p>&copy; <span data-year></span> {E(S['legal_name'])}. {E(S['address'])}, {E(S['postcode'])}.</p>
    <p>{E(S.get('footer_small', ''))}</p>
  </div>
</footer>"""


def jsonld():
    spec = []
    for d in range(7):
        h = S["hours"].get(str(d))
        if h:
            spec.append({"@type": "OpeningHoursSpecification", "dayOfWeek": DAYS[d], "opens": h[0], "closes": h[1]})
    data = {
        "@context": "https://schema.org", "@type": S["schema_type"], "name": S["name"],
        "telephone": S["phone"], "url": S["url"], "image": S["url"].rstrip("/") + "/" + S["og_image"],
        "address": {"@type": "PostalAddress", "streetAddress": S["street"], "addressLocality": "London",
                    "postalCode": S["postcode"], "addressCountry": "GB"},
        "geo": {"@type": "GeoCoordinates", "latitude": S["lat"], "longitude": S["lng"]},
        "openingHoursSpecification": spec,
    }
    if S.get("phone") is None:
        data.pop("telephone")
    return '<script type="application/ld+json">' + json.dumps(data) + "</script>"


def head(title, desc, page):
    full = title if S["name"] in title else f"{title} | {S['name']}"
    canon = S["url"].rstrip("/") + "/" + ("" if page == "index.html" else page.replace(".html", ""))
    return f"""<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(full)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{canon}">
<meta name="theme-color" content="{S['theme_color']}">
<meta property="og:type" content="website">
<meta property="og:title" content="{E(full)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:image" content="{S['url'].rstrip('/')}/{S['og_image']}">
<meta property="og:locale" content="en_GB">
<link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="assets/fonts/fonts.css">
<link rel="stylesheet" href="assets/css/core.css">
<link rel="stylesheet" href="assets/css/site.css">
{jsonld() if page == 'index.html' else ''}"""


def main():
    # opening hours and contact details for the browser
    data = {"name": S["name"], "phone": S["phone"], "phoneDisplay": S["phone_display"],
            "hours": {k: v for k, v in S["hours"].items()}}
    with open(os.path.join(ROOT, "assets/js/site-data.js"), "w", encoding="utf-8", newline="\n") as f:
        f.write("/* Written by build.py from site.json: edit site.json, then run python build.py */\n")
        f.write("window.SITE = " + json.dumps(data, indent=2) + ";\n")
    src = os.path.join(ROOT, "src")
    for name in sorted(os.listdir(src)):
        if not name.endswith(".html"):
            continue
        text = open(os.path.join(src, name), encoding="utf-8").read()
        text = text.replace("<!--NAME-->", S["name"])
        title = re.search(r"<!--title:(.*?)-->", text).group(1).strip()
        desc = re.search(r"<!--desc:(.*?)-->", text).group(1).strip()
        body = re.sub(r"<!--(title|desc):.*?-->\n?", "", text)
        body = (body.replace("<!--HEADER-->", header(name)).replace("<!--FOOTER-->", footer())
                    .replace("<!--STATUS-->", status()).replace("<!--PHONE-->", phone_link())
                    .replace("<!--NAME-->", E(S["name"])).replace("<!--ADDRESS-->", E(S["address"] + ", " + S["postcode"])))
        page_class = name.replace(".html", "")
        out = f"""<!DOCTYPE html>
<html lang="en-GB">
<head>
{head(title, desc, name)}
</head>
<body class="page-{page_class}">
{body.strip()}
<script src="assets/js/site-data.js"></script>
<script src="assets/js/core.js" defer></script>
{'<script src="assets/js/site.js" defer></script>' if os.path.exists(os.path.join(ROOT, 'assets/js/site.js')) else ''}
</body>
</html>
"""
        with open(os.path.join(ROOT, name), "w", encoding="utf-8", newline="\n") as f:
            f.write(out)
        print("built", name)


if __name__ == "__main__":
    main()
