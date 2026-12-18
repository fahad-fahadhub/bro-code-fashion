import json
import re
import shutil
import tempfile
import unittest
from pathlib import Path
from xml.etree import ElementTree

from scripts.search_publish import ORIGIN, build

WEBSITE = Path(__file__).resolve().parents[1] / "website"


class SearchBuild(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        for name in ("index", "privacy", "terms", "shipping-returns"):
            shutil.copy(WEBSITE / (name + ".html"), self.root / (name + ".html"))

    def read(self, path):
        return (self.root / path).read_text()

    def test_sitemap_contains_real_canonical_core_pages_only(self):
        build(self.root)
        root = ElementTree.parse(self.root / "sitemap.xml")
        urls = {el.text for el in root.findall(".//{http://www.sitemaps.org/schemas/sitemap/0.9}loc")}
        self.assertEqual(urls, {ORIGIN + "/" + p for p in ("", "terms.html", "privacy.html", "shipping-returns.html")})
        for url in urls:
            page = self.read(url.removeprefix(ORIGIN + "/") or "index.html")
            self.assertEqual(page.count('rel="canonical"'), 1)
            self.assertIn(f'rel="canonical" href="{url}"', page)
        self.assertIn(f"Sitemap: {ORIGIN}/sitemap.xml", self.read("robots.txt"))
        self.assertFalse((self.root / "products").exists())

    def test_no_product_or_order_promises(self):
        build(self.root)
        home = self.read("index.html")
        self.assertIn("data-catalogue-paused", home)
        self.assertIn("Online catalogue coming soon", home)
        self.assertIn("not open for orders yet", home)
        self.assertNotIn("data-open=", home)
        self.assertNotIn("data-bag", home)
        self.assertNotIn("cdn.jsdelivr.net/npm/@supabase", home)
        self.assertNotRegex(home, r'assets/img/(?:p-|a-)')
        self.assertNotIn('ready to order', home)
        self.assertNotIn("ItemList", home)
        schema = [json.loads(x) for x in re.findall(r'<script type="application/ld\+json">(.*?)</script>', home)]
        self.assertEqual([x["@type"] for x in schema], ["OnlineStore"])
        self.assertEqual(schema[0]["areaServed"]["name"], "India")

    def test_idempotent_and_keeps_checkout_markup_for_future(self):
        build(self.root)
        once = self.read("index.html")
        build(self.root)
        self.assertEqual(once, self.read("index.html"))
        self.assertIn('id="co"', once)
        self.assertIn('id="contact"', once)
