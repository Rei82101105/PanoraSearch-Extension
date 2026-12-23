"""Per-search site filters in the packaged Chromium extension."""
import unittest

from test_chromium import ENGINES, ExtensionCase, results, search_url


class SiteFilter(ExtensionCase):
    def setUp(self):
        super().setUp()
        self.settings, base = self.extension_page()
        self.settings.goto(base + 'options.html')
        self.configure()

    def configure(self, **options):
        self.settings.evaluate("""opts => chrome.storage.local.set({
            ACSearchLocalConfig: JSON.stringify({showResultActions:true,isCounterEnable:true,...opts})
        })""", options)

    def hide_first(self, page):
        page.locator('.ac-result-trigger:visible').first.click()
        page.get_by_role('button', name='本次隐藏该站').click()

    def test_filter_survives_paging_and_resize(self):
        for site in ENGINES:
            with self.subTest(engine=site):
                url = search_url(site)
                first = results(site,count=24).replace('site1.example/', 'site0.example/other/').replace(
                    'site2.example/', 'sub.site0.example/')
                if site == 'baidu':
                    first = first.replace('?q=test&amp;', '?wd=test&amp;')
                self.pages[url] = first
                self.pages[url+'&page=2'] = results(site,first=24,count=10,more=None).replace(
                    'site24.example/', 'site0.example/next/')
                page = self.start(site)
                page.set_viewport_size(dict(width=675,height=1200))
                self.columns(page,1)
                self.hide_first(page)
                self.assertEqual(page.locator('[data-ac-hidden]').count(),2)
                self.assertEqual(page.locator('.ac-counter').first.text_content(),'1')
                self.assertTrue(page.locator('a[href*="sub.site0.example"]').first.is_visible())
                page.set_viewport_size(dict(width=1080,height=1920))
                page.evaluate('scrollTo(0,document.documentElement.scrollHeight)')
                page.locator('[data-ac-page="2"]:visible').first.wait_for()
                self.assertEqual(page.locator('[data-ac-page="2"][data-ac-hidden]').count(),1)
                self.assertEqual(page.locator('.ac-counter').last.text_content(),'31')
                page.locator('.ac-filter-row button').first.click()
                self.assertEqual(page.locator('[data-ac-hidden],.ac-filter-row').count(),0)
                self.assertEqual(page.locator('.ac-counter').last.text_content(),'34')
                page.close()

    def test_tab_scope_undo_and_new_query(self):
        page = self.start('bing')
        before = self.settings.evaluate('chrome.storage.local.get(null)')
        self.hide_first(page)
        page.locator('.ac-undo button').click()
        self.assertEqual(page.locator('[data-ac-hidden],.ac-filter-row').count(),0)
        self.hide_first(page)
        self.hide_first(page)
        self.assertEqual(page.locator('[data-ac-hidden]').count(),2)
        self.assertEqual(self.settings.evaluate('chrome.storage.local.get(null)'),before)
        other = self.start('bing')
        self.assertEqual(other.locator('[data-ac-hidden],.ac-filter-row').count(),0)
        other.close()
        page.bring_to_front()
        page.locator('.ac-undo button').click()
        self.assertEqual(page.locator('[data-ac-hidden]').count(),1)
        page.evaluate("""() => {
            history.pushState({},'', '?q=fresh');
            dispatchEvent(new PopStateEvent('popstate'));
        }""")
        page.locator('.ac-filter-row').wait_for(state='detached')
        self.assertEqual(page.locator('[data-ac-hidden],.ac-undo').count(),0)

    def test_all_hidden_and_long_domain(self):
        name = 'abc'*19+'.'+'def'*19+'.example'
        html = results('google',count=8,more=None)
        for i in range(8):
            html = html.replace(f'site{i}.example/', name+f'/{i}/')
        self.pages[search_url('google')] = html
        page = self.start('google')
        page.set_viewport_size(dict(width=390,height=844))
        self.columns(page,1)
        self.hide_first(page)
        self.assertEqual(page.locator('[data-ac-card]:visible').count(),0)
        self.assertTrue(page.evaluate("""() => ['.ac-filter-row','.ac-filter-row button','.ac-undo'].every(s=>{
          const r=document.querySelector(s).getBoundingClientRect();
          return r.left>=0 && r.right<=innerWidth;
        }) && document.documentElement.scrollWidth<=innerWidth"""))
        self.configure(showResultActions=False,adsStyleMode=0)
        page.locator('[data-ac-grid]').wait_for(state='detached')
        page.locator('.ac-filter-row button').first.click()
        self.assertEqual(page.locator('h3:visible').count(),8)

    def test_permanent_rule_independent(self):
        self.settings.evaluate("""chrome.storage.local.set({ACSearchLocalBlocks:'["*.site0.example"]'})""")
        self.pages[search_url('bing')] = results('bing',more=None).replace(
            'site1.example/', 'shop.site0.example/').replace('site2.example/', 'othersite0.example/')
        page = self.start('bing')
        self.assertEqual(page.locator('[data-ac-folded]').count(),1)
        self.hide_first(page)
        self.assertEqual(page.locator('[data-ac-hidden]').count(),1)
        page.locator('.ac-undo button').click()
        self.assertEqual(page.locator('[data-ac-folded]').count(),1)
        self.assertTrue(page.locator('a[href*="othersite0.example"]').is_visible())
        page.get_by_text('显示一次').click()
        page.locator('h2 a').nth(1).evaluate("a=>a.href='https://next.site0.example/link'")
        page.locator('[data-ac-folded]').wait_for()
        self.assertIn('next.site0.example', page.locator('.ac-block-show').inner_text())
        page.get_by_text('显示一次').click()
        page.locator('h2 a').nth(1).evaluate("a=>a.href='https://next.site0.example/other'")
        page.locator('[data-ac-folded]').wait_for()


if __name__ == '__main__':
    unittest.main(verbosity=2)
