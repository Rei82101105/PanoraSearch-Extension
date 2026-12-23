"""Exercise the packaged extension against mixed, late and paginated result blocks."""
import unittest

from test_chromium import ENGINES, ExtensionCase, results, search_url


class SpecialResults(ExtensionCase):
    def setUp(self):
        super().setUp()
        self.settings, base = self.extension_page()
        self.settings.goto(base + 'options.html')
        self.configure()

    def configure(self, **extra):
        self.settings.evaluate("""opts => chrome.storage.local.set({
            ACSearchLocalConfig: JSON.stringify({isCounterEnable:true, ...opts})
        })""", extra)

    def test_answer_sources_do_not_consume_results(self):
        for site, wrapper, root in zip(ENGINES, [
                '<li id="GenAIOverviewCard">{}</li>',
                '<div class="MjjYud" aria-label="AI Overview"><div class="g">{}</div></div>',
                '<div class="result" tpl="ai_answer">{}</div>'],
                ['<ol id="b_results">', '<div id="rso">', '<div id="content_left">']):
            with self.subTest(site=site):
                url = search_url(site)
                source = '<h3><a id="citation" href="https://site24.example/doc">Source</a></h3>'
                first = results(site, count=24).replace(root, root+wrapper.format(source))
                self.pages[url] = first.replace('?q=test&amp;', '?wd=test&amp;') if site == 'baidu' else first
                second = results(site, first=24, count=10, more=None)
                self.pages[url+'&page=2'] = second.replace(root, root+wrapper.format(
                    source.replace('site24', 'extra')))
                page = self.start(site)
                self.assertEqual(page.locator('[data-ac-card]').count(), 24)
                self.assertEqual(page.locator('.ac-counter').first.text_content(), '1')
                self.assertTrue(page.locator('#citation').evaluate(
                    "el=>!!el.closest('[data-ac-wide]') && !el.closest('[data-ac-card]')"))
                self.assertEqual(page.locator('[data-ac-wide] .ac-block-btn').count(), 0)
                page.evaluate('scrollTo(0, document.documentElement.scrollHeight)')
                page.locator('[data-ac-page="2"]').last.wait_for()
                self.assertEqual(page.locator('[data-ac-page="2"]').count(), 10)
                self.assertEqual(page.locator('[data-ac-page="2"] a[href*="site24.example"]').count(), 1)
                self.assertEqual(page.locator('#citation').count(), 1)
                self.assertEqual(page.locator('.ac-counter').last.text_content(), '34')
                page.close()

    def test_google_mixed_group_and_collapsible_overview(self):
        self.configure(moduleModes={'google': {'ai': 'fold'}})
        answer = """<div id="answer" data-attrid="AIOverview">
          <div class="g"><a href="https://cite.example/"><h3>Reference</h3></a></div>
          <button onclick="this.textContent='Opened'">Show more</button></div>"""
        self.pages[search_url('google')] = results('google', count=20, more=None).replace(
            '<div class="MjjYud">', '<div class="MjjYud">'+answer, 1)
        page = self.start('google')
        self.assertFalse(page.locator('#answer').is_visible())
        self.assertEqual(page.locator('[data-ac-card]').count(), 20)
        page.locator('.ac-module-row button').click()
        page.locator('#answer button').click()
        self.assertEqual(page.locator('#answer button').text_content(), 'Opened')
        self.assertEqual(page.locator('#answer .ac-counter, #answer .ac-block-btn').count(), 0)
        self.assertEqual(page.locator('.ac-counter').first.text_content(), '1')
        self.columns(page, 2)

    def test_late_identity_cleans_up_result_actions(self):
        self.configure(openResultsInNewTab=True, dimVisitedLinks=True)
        for site, attr, value in [('baidu','tpl','ai_abstract'), ('google','data-attrid','AIOverview')]:
            with self.subTest(site=site):
                self.pages[search_url(site)] = results(site,count=20,more=None)
                page = self.start(site)
                first = page.locator('[data-ac-card]').first
                first.locator('.ac-counter').wait_for()
                first.evaluate("(el, pair)=>{el.id='late-card'; el.setAttribute(...pair)}",[attr,value])
                late = page.locator('#late-card[data-ac-wide]')
                late.wait_for()
                self.assertEqual(late.locator('.ac-counter,.ac-block-btn,[data-ac-title],[target="_blank"]').count(),0)
                self.assertEqual(page.locator('.ac-counter').first.inner_text(),'1')
                late.evaluate('(el,key)=>el.removeAttribute(key)',attr)
                page.locator('#late-card[data-ac-card] .ac-counter').wait_for()
                self.assertEqual(page.locator('.ac-counter').count(),20)
                page.close()

    def test_google_knowledge_and_media(self):
        content = """<div class="knowledge-panel" style="min-width:1400px">
          <h3><a href="/knowledge">Knowledge</a></h3>
          <img width="1200" height="675" alt="poster"
               src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='675'/%3E">
          </div><div data-attrid="videos"><h3><a href="/videos">Videos</a></h3>
          <video controls width="1200" height="675"></video></div>
          <div class="MjjYud"><div id="iur"><a href="/photo"><h3>Images</h3></a></div></div>"""
        self.pages[search_url('google')] = results('google',count=16,more=None).replace(
            '<div id="rso">','<div id="rso">'+content)
        page = self.start('google')
        self.assertEqual(page.locator('[data-ac-card]').count(),16)
        self.assertEqual(page.locator('[data-ac-wide]').count(),3)
        for width,height,cols in [(390,844,1),(675,1200,1),(1080,1920,2),(1600,900,2)]:
            page.set_viewport_size(dict(width=width,height=height))
            self.columns(page,cols)
            for tag in ('img[alt=poster]', 'video'):
                rect = page.locator(tag).bounding_box()
                self.assertAlmostEqual(rect['width']/rect['height'],16/9,delta=.01)
                self.assertLessEqual(rect['x']+rect['width'],width)
        self.configure(moduleModes={'google':{'images':'hide','videos':'fold'}})
        page.locator('.ac-module-row').wait_for()
        self.assertFalse(page.locator('#iur').is_visible())
        self.assertFalse(page.locator('video').is_visible())
        page.locator('.ac-module-row button').click()
        self.assertTrue(page.locator('video').is_visible())

    def test_google_answer_before_results(self):
        page = self.context.new_page()
        page.set_viewport_size(dict(width=675,height=1200))
        gate = []
        page.route('**/hold.js', lambda route: gate.append(route))
        self.pages[search_url('google')] = results('google',count=20,more=None).replace(
            '<div id="rso">', """<section aria-label="AI Overview" id="early" style="width:1280px">
              <header>Overview</header><p>First paragraph</p></section>
              <script src="/hold.js"></script><div id="rso">""")
        try:
            page.goto(search_url('google'),wait_until='commit')
            early = page.locator('#early[data-ac-panel]')
            early.wait_for()
            before = early.bounding_box()
            self.assertLessEqual(before['width'],675)
            self.assertEqual(page.evaluate('document.readyState'),'loading')
            self.assertEqual(len(gate),1)
        finally:
            for route in gate:
                route.fulfill(content_type='application/javascript',body='')
        self.columns(page,1)
        self.assertAlmostEqual(early.bounding_box()['x'],before['x'],delta=1)
        self.assertAlmostEqual(early.bounding_box()['width'],before['width'],delta=1)

    def test_google_late_panel_and_tables(self):
        self.pages[search_url('google')] = results('google', count=24, more=None)
        page = self.start('google')
        page.set_viewport_size(dict(width=675, height=1200))
        answer = """<section id="late" style="width:1440px;min-width:1440px">
          <div aria-label="AI 概览" style="width:1140px;min-width:1140px">
          <header>Answer</header><p id="prose">{0}</p>
          <pre>{0}</pre><table><tbody><tr><td style="min-width:1150px">Data</td></tr></tbody></table>
          <button>More</button></div></section>""".format('wide' * 100)
        page.locator('#rso').evaluate("(el,html)=>el.insertAdjacentHTML('beforebegin',html)", answer)
        page.locator('#late[data-ac-panel]').wait_for()
        for width, height, cols in [(675,1200,1), (1080,1920,2), (390,844,1), (1920,1080,2)]:
            page.set_viewport_size(dict(width=width, height=height))
            self.columns(page,cols)
            self.assertTrue(page.locator('#late').evaluate("""el=>{
                const box=el.getBoundingClientRect(), grid=document.querySelector('#rso').getBoundingClientRect();
                return Math.abs(box.left-grid.left)<2 && Math.abs(box.width-grid.width)<2 &&
                    [el, el.firstElementChild, el.querySelector('p')].every(n=>n.scrollWidth<=n.clientWidth+1);
            }"""))
            for tag in ('pre','table'):
                self.assertTrue(page.locator('#late '+tag).evaluate(
                    "el=>el.scrollWidth>el.clientWidth && getComputedStyle(el).overflowX==='auto'"))
        self.configure(adsStyleMode=0)
        page.locator('#late[data-ac-panel]').wait_for(state='detached')
        self.assertEqual(page.locator('#late').bounding_box()['width'],1440)


if __name__ == '__main__':
    unittest.main(verbosity=2)
