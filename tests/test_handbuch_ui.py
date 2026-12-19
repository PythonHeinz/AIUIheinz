"""Handbuch in der App (tools/handbuch/): list, reading view, check mark and note, checklist, Hub entry."""
import json, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright


class HandbuchUiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.server.stop()

    def page(self, w=426, h=803):
        ctx = self.browser.new_context(viewport={"width": w, "height": h}, permissions=["clipboard-read", "clipboard-write"])
        page = ctx.new_page()
        self.errors = []
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        return ctx, page

    def test_back_returns_to_list_not_hub(self):
        ctx, page = self.page()
        page.goto(self.server.base + "/tools/handbuch/index.html")
        page.wait_for_selector("html[data-hb=ready]")
        for how in ("header", "device", "button"):
            page.click(".hb-row[data-id=A4]")
            page.wait_for_selector("#doc h1")
            if how == "header":
                page.click("#app-header a.ib")
            elif how == "device":
                page.go_back()
            else:
                page.click("#back-btn")
            page.wait_for_selector("#list-view:not([hidden])")
            self.assertIn("/tools/handbuch/", page.url, how)
            self.assertTrue(page.locator("#read-view").is_hidden(), how)
        page.click("#app-header a.ib")          # in the list the arrow leaves for the Hub
        page.wait_for_url("**/")
        ctx.close()

    def test_list_read_check_note_and_checklist(self):
        ctx, page = self.page()
        page.goto(self.server.base + "/tools/handbuch/index.html")
        page.wait_for_selector("html[data-hb=ready]")
        self.assertGreaterEqual(page.locator(".hb-row").count(), 20)
        page.click(".hb-row[data-id=A4]")
        page.wait_for_selector("#doc h1")
        self.assertIn("Begriffe", page.inner_text("#doc h1"))
        self.assertGreaterEqual(page.locator("#doc table").count(), 1)
        self.assertNotIn("voraussetzungen:", page.inner_text("#doc"))   # head data is stripped
        page.click("#done-btn")
        page.fill("#note", "Weg stimmt nicht")
        page.click("#back-btn")
        self.assertIn("ok", page.get_attribute(".hb-row[data-id=A4]", "class"))
        page.click("#copy-btn")
        txt = page.evaluate("navigator.clipboard.readText()")
        self.assertIn("A4", txt)
        self.assertIn("Weg stimmt nicht", txt)
        page.reload()
        page.wait_for_selector("html[data-hb=ready]")
        self.assertIn("ok", page.get_attribute(".hb-row[data-id=A4]", "class"))   # survives a reload
        self.assertEqual(self.errors, [])
        ctx.close()

    def test_tool_view_groups_chapters_by_tool_and_deep_link_shows_one_tool(self):
        ctx, page = self.page()
        page.goto(self.server.base + "/tools/handbuch/index.html")
        page.wait_for_selector("html[data-hb=ready]")
        page.click("#sicht [data-sicht=tool]")
        heads = [h.lower() for h in page.locator(".hb-h").all_inner_texts()]   # the page is English by default; CSS shows capitals
        self.assertIn("scene workshop", heads)
        self.assertIn("companions", heads)
        self.assertEqual(heads.index("companions") < heads.index("scene workshop"), True)
        self.assertGreaterEqual(page.locator(".hb-row[data-id=C41]").count(), 1)
        page.click("#sicht [data-sicht=part]")
        self.assertIn("a · understand", [h.lower() for h in page.locator(".hb-h").all_inner_texts()])
        page.goto(self.server.base + "/tools/handbuch/index.html?w=szenenwerkstatt")
        page.wait_for_selector("html[data-hb=ready]")
        self.assertEqual([h.lower() for h in page.locator(".hb-h").all_inner_texts()], ["scene workshop"])
        self.assertEqual(page.locator(".hb-row").count(), 4)
        page.click("#sicht [data-sicht=all]")
        self.assertGreater(page.locator(".hb-row").count(), 20)
        ctx.close()

    def test_chapter_ids_in_the_text_are_links(self):
        ctx, page = self.page()
        page.goto(self.server.base + "/tools/handbuch/index.html?k=A3")
        page.wait_for_selector("#doc h1")
        page.click("#doc .hb-ref[data-ref=A2]")
        page.wait_for_function("document.querySelector('#doc h1') && document.querySelector('#doc h1').innerText.indexOf('zusammen') >= 0")
        self.assertEqual(self.errors, [])
        ctx.close()

    def test_back_from_a_linked_chapter_returns_to_the_page_before(self):
        ctx, page = self.page()
        page.goto(self.server.base + "/tools/avprompt/index.html")
        page.wait_for_selector("#app-header header", state="attached")
        page.evaluate("location.href = '/tools/handbuch/index.html?k=A3'")   # a link from another tool page into one chapter
        page.wait_for_selector("#doc h1")
        page.go_back()
        page.wait_for_selector("#app-header header", state="attached")
        self.assertIn("/tools/avprompt/", page.url)
        # the "List" button still leads to the chapter list
        page.evaluate("location.href = '/tools/handbuch/index.html?k=A3'"); page.wait_for_selector("#doc h1")
        page.click("#back-btn"); page.wait_for_selector(".hb-row")
        self.assertTrue(page.is_visible(".hb-row"))
        # a chapter opened from the list returns to the list with the back key
        page.click(".hb-row"); page.wait_for_selector("#doc h1")
        page.go_back(); page.wait_for_selector(".hb-row")
        self.assertIn("/tools/handbuch/", page.url)
        ctx.close()

    def test_small_viewport_and_language(self):
        ctx, page = self.page(426, 400)
        page.goto(self.server.base + "/tools/handbuch/index.html?k=C1")
        page.wait_for_selector("#doc h1")
        self.assertFalse(page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"))
        self.assertEqual(self.errors, [])
        ctx.close()

    def test_hub_shows_the_manual_under_setup(self):
        ctx, page = self.page()
        page.goto(self.server.base + "/")
        page.wait_for_selector("[data-area]")
        page.click("[data-area=setup]")
        page.wait_for_selector("text=Manual")
        ctx.close()


if __name__ == "__main__":
    unittest.main()
