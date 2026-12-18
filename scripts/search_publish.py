"""Publish the India-first search foundation while the catalogue is on hold."""
import argparse
from html import escape
from pathlib import Path
import json
import re
from xml.etree.ElementTree import Element, SubElement, tostring

ORIGIN = "https://bcfstore.in"
BRAND = "Bro Code Fashion"
TITLE = "Oversized Graphic T-Shirts & Streetwear | Bro Code Fashion"
DESCRIPTION = (
    "Bro Code Fashion is an independent Bengaluru streetwear label focused on oversized graphic T-shirts. "
    "Online catalogue coming soon."
)
PAGES = {
    "index.html": ("", TITLE, DESCRIPTION),
    "shipping-returns.html": ("shipping-returns.html", "Shipping & Returns | Bro Code Fashion",
                              "How Bro Code Fashion confirms delivery, charges, and returns for your pincode before payment."),
    "terms.html": ("terms.html", "Ordering Terms | Bro Code Fashion",
                   "How orders, payments, prices and availability are confirmed by Bro Code Fashion."),
    "privacy.html": ("privacy.html", "Privacy Policy | Bro Code Fashion",
                     "Read how Bro Code Fashion handles information for website and WhatsApp orders."),
}
QUESTIONS = (
    ("What is Bro Code Fashion?", "Bro Code Fashion is an independent streetwear label based in Bengaluru, India, focused on oversized graphic T-shirts and limited drops."),
    ("Can I buy a T-shirt now?", "The online catalogue is not open for orders yet. Check back for the first drop."),
    ("Will you deliver across India?", "We are preparing for delivery across India. Serviceability, cost and timing will depend on your PIN code once ordering opens."),
    ("Where can I find sizing details?", "Size options and measurements will be shown with each product when the catalogue opens."),
)
STYLE = """
.bcf-launch-art { position:absolute; inset:0; z-index:-1; background:radial-gradient(ellipse at 70% 30%, #522b17, #0a0605 72%); }
.bcf-discovery { margin-block: 3rem; }
.bcf-discovery a { text-decoration: underline; text-underline-offset: .2em; }
.bcf-discovery summary { cursor: pointer; }
"""


def h(value):
    return escape(str(value), quote=True)


def clean(value, limit):
    return " ".join(str(value or "").split())[:limit].strip()


def ld(value):
    # A database-sourced value must not be able to close the script element.
    return '<script type="application/ld+json">' + json.dumps(value, ensure_ascii=False).replace("<", "\\u003c") + "</script>"


def put(root, rel, value):
    path = root / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(value, encoding="utf-8")


def metadata(path, title, desc, image=None):
    canonical = ORIGIN + "/" + path
    tags = [f'<title>{h(title)}</title>', f'<link rel="canonical" href="{canonical}">',
            f'<meta name="description" content="{h(desc)}">']
    for key, value in {
        "og:type": "website", "og:site_name": BRAND, "og:locale": "en_IN", "og:title": title,
        "og:description": desc, "og:url": canonical, "og:image": image or ORIGIN + "/icon-512.png",
    }.items():
        tags.append(f'<meta property="{key}" content="{h(value)}">')
    for key, value in {"twitter:card": "summary", "twitter:title": title,
                      "twitter:description": desc, "twitter:image": image or ORIGIN + "/icon-512.png"}.items():
        tags.append(f'<meta name="{key}" content="{h(value)}">')
    return "\n".join(tags)


def clean_head(page, path, title, desc):
    old_head, body = page.split("</head>", 1)
    old_head = re.sub(r"<!-- bcf-search-head -->.*?<!-- /bcf-search-head -->\n?", "", old_head, flags=re.S)
    old_head = re.sub(r"<title>[^<]*</title>", "", old_head, flags=re.I)
    old_head = re.sub(r'<link\b[^>]*\brel="canonical"[^>]*>', "", old_head, flags=re.I)
    old_head = re.sub(r'<meta\b[^>]*\b(?:name|property)="(?:description|og:[^"]+|twitter:[^"]+)"[^>]*>', "", old_head, flags=re.I)
    return old_head.rstrip() + "\n<!-- bcf-search-head -->\n" + metadata(path, title, desc) + "\n<!-- /bcf-search-head -->\n</head>" + body


def build(root):
    put(root, "assets/css/search.css", STYLE)
    for rel, (slug, title, desc) in PAGES.items():
        page = (root / rel).read_text(encoding="utf-8")
        page = clean_head(page, slug, title, desc)
        if rel == "index.html":
            page = re.sub(r'<script type="application/ld\+json">[^<]*</script>[^\S\n]*\n?', "", page)
            page = page.replace('<link rel="stylesheet" href="assets/css/search.css">\n', '')
            schema = {"@context": "https://schema.org", "@type": "OnlineStore", "@id": ORIGIN + "/#store",
                      "name": BRAND, "url": ORIGIN + "/", "description": DESCRIPTION, "logo": ORIGIN + "/icon-512.png",
                      "sameAs": ["https://www.facebook.com/profile.php?id=61597966731286"],
                      "areaServed": {"@type": "Country", "name": "India"}}
            page = page.replace("<!-- /bcf-search-head -->", ld(schema) + '\n<link rel="stylesheet" href="assets/css/search.css">\n<!-- /bcf-search-head -->', 1)
            page = page.replace('<html lang="en-IN">', '<html lang="en-IN" data-catalogue-paused>', 1)
            questions = "".join(f'<details><summary>{h(q)}</summary><p>{h(a)}</p></details>' for q, a in QUESTIONS)
            shop = ('<section id="shop" class="sec w bcf-discovery"><p class="k">The drop</p>'
                    '<h2>Online catalogue coming soon</h2><p>Ordering is not open yet. Check back for the first drop.</p></section>')
            faq = ('<section id="faq" class="sec w faq bcf-discovery"><div><p class="k">Questions</p>'
                   '<h2>Good to know.</h2></div><div class="qa">' + questions + '</div></section>')
            for section, replacement in (("shop", shop), ("faq", faq), ("how", ""), ("collections", ""), ("roadmap", "")):
                page = re.sub(rf'<section id="{section}"[^>]*>.*?</section>\s*', replacement + "\n" if replacement else "", page, flags=re.S)
            page = re.sub(r'<a\b[^>]*href="(?:index\.html)?#(?:how|collections)"[^>]*>.*?</a>', "", page)
            page = re.sub(r'<button\b[^>]*\bdata-bag\b[^>]*>.*?</button>', "", page)
            page = re.sub(r'<div class="rows"[^>]*>\s*<div class="trk"[^>]*>.*?</div><div class="trk rev"[^>]*>.*?</div>\s*</div>', "", page, flags=re.S)
            page = re.sub(r'<section class="feat"[^>]*>.*?</section>', "", page, flags=re.S)
            page = re.sub(r'<picture class="poster">.*?</picture>\s*<video id="hv"[^>]*>.*?</video>',
                          '<div class="bcf-launch-art" aria-hidden="true"></div>', page, flags=re.S)
            page = page.replace("Women's ethnic wear", "Independent streetwear")
            page = page.replace("Choose online, confirm on WhatsApp, and talk to a real person about size, delivery and payment.",
                                "Get in touch on WhatsApp if you have questions about the launch.")
            page = page.replace('Graphic tees and casual wear for men, and we are building towards traditional ethnic wear for women, an online store and more locations.', 'Independent graphic streetwear with an India-wide online launch in preparation.')
            page = page.replace("Shop the drop", "See launch status").replace("Skip to the shop", "Skip to the catalogue")
            page = page.replace("Graphic tees from Bengaluru. Pick your tee, confirm your order and send it on WhatsApp.",
                                "Independent streetwear from Bengaluru. Our online catalogue is coming soon.")
            page = page.replace("Men's casual wear from Bengaluru. Order anytime on WhatsApp. We reply 9 AM to 9 PM.",
                                "Independent streetwear from Bengaluru, India.")
            page = page.replace("Questions about sizes, availability or an order? Message or call us.",
                                "Questions about Bro Code Fashion or the forthcoming drop? Message or call us.")
            page = re.sub(r'<script src="https://cdn\.jsdelivr\.net/npm/@supabase/supabase-js@[^"]+"[^>]*></script>\s*', "", page)
            page = page.replace('<script src="assets/js/config.js">', '<script src="assets/js/config.js" defer>')
        page = page.replace("Men's casual wear from Bengaluru. Order anytime on WhatsApp. We reply 9 AM to 9 PM.",
                            "Independent streetwear from Bengaluru, India.")
        page = page.replace("You can place an order at any time.", "The online catalogue is not open for orders yet.")
        put(root, rel, page)
    urls = [p[0] for p in PAGES.values()]
    sitemap = Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
    for path in urls:
        SubElement(SubElement(sitemap, "url"), "loc").text = ORIGIN + "/" + path
    put(root, "sitemap.xml", tostring(sitemap, encoding="unicode", xml_declaration=True) + "\n")
    put(root, "robots.txt", f"User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: {ORIGIN}/sitemap.xml\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path("website"))
    args = parser.parse_args()
    build(args.root)
    print(f"Search build: {len(PAGES)} indexable core pages; catalogue on hold.")


if __name__ == "__main__":
    main()
