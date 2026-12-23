"""Bing streamed answers and knowledge images using the unpacked extension."""
import unittest

from test_chromium import ExtensionCase, results, search_url


class BingCards(ExtensionCase):
    def test_streamed_answer_overflow(self):
        html = results('bing', more=None).replace('<ol id="b_results">', """
          <div id="b_topw"><div id="GenAIOverviewCard">
            <div class="l_genaidescovr"><div class="l_wptnewdescov">Answer</div></div>
          </div></div>
          <ol id="b_results"><li class="b_ans" id="answer"><div class="cht_root">
            <div class="cht_txt_obs" style="overflow:hidden">
              <div class="cht_mdroot" style="min-width:820px">Answer</div>
            </div>
            <div class="cht_cit_list" style="min-width:950px">
              <div class="cht_cit"><a href="#source" style="white-space:nowrap">Source</a></div>
            </div>
          </div></li>""")
        self.pages[search_url('bing')] = html
        page = self.start('bing')
        page.locator('.cht_cit a').evaluate("a=>a.textContent='SourceName'.repeat(30)")
        page.locator('.cht_mdroot,.l_wptnewdescov').evaluate_all("""nodes => {
          for (const el of nodes) el.insertAdjacentHTML('beforeend',
            '<pre style="width:950px;padding:14px"><code>'+ 'abc'.repeat(200) +'</code></pre>' +
            '<table style="min-width:950px"><tr><td style="white-space:nowrap">'+ 'abc'.repeat(200) +
            '</td></tr></table><table hidden><tr><td>hidden</td></tr></table>');
        }""")
        for w,h in ((390,844),(675,1200),(1080,1920),(1600,900)):
            with self.subTest(width=w):
                page.set_viewport_size(dict(width=w,height=h))
                self.columns(page, 1 if w < 711 else 2)
                self.assertAlmostEqual(page.locator('#answer').bounding_box()['width'],
                                       page.locator('#b_results').bounding_box()['width'],delta=1)
                self.assertTrue(page.locator('#answer,#b_topw,.cht_txt_obs,.cht_cit a').evaluate_all(
                    'els => els.every(el => el.scrollWidth <= el.clientWidth+1)'))
                self.assertEqual(page.locator('table[hidden]:visible').count(), 0)
                self.assertEqual(page.locator('table:visible,pre').evaluate_all("""els => els.filter(el=>{
                    el.scrollLeft=80;
                    return el.scrollLeft>0 && getComputedStyle(el).overflowX==='auto';
                }).length"""), 4)
        page.locator('.cht_cit a').click()
        self.assertEqual(page.evaluate('location.hash'), '#source')

    def test_overview_spans_grid_and_restores(self):
        settings, base = self.extension_page()
        settings.goto(base+'options.html')
        def mode(n):
            settings.evaluate("""n => chrome.storage.local.set({
                ACSearchLocalConfig:JSON.stringify({adsStyleMode:n})
            })""", n)
        mode(5)
        self.pages[search_url('bing')] = results('bing', more=None).replace('<ol id="b_results">', """
          <ol id="b_results"><li class="b_ans" id="GenAIOverviewCard">
            <div class="l_genaidescovr">
              <pre style="min-width:900px">Example</pre>
              <details><summary>Show answer</summary><p>Expanded</p></details>
            </div>
          </li>""")
        page = self.start('bing')
        answer = page.locator('#GenAIOverviewCard')
        page.locator('summary').click()
        for width,height,columns in ((1600,900,4),(1080,1920,2),(390,844,1)):
            page.set_viewport_size(dict(width=width,height=height))
            self.columns(page,columns)
            self.assertAlmostEqual(answer.bounding_box()['width'],
                                   page.locator('#b_results').bounding_box()['width'],delta=1)
            self.assertTrue(page.locator('details p').is_visible())
        mode(0)
        page.locator('[data-ac-grid]').wait_for(state='detached')
        self.assertEqual(page.locator('pre').bounding_box()['width'],900)
        self.assertTrue(page.locator('details p').is_visible())

    def test_knowledge_image_ratio(self):
        self.pages[search_url('bing')] = results('bing', more=None).replace('<ol id="b_results">', """
          <ol id="b_results"><li class="b_ans"><div class="b_gwaHeroWrapper">
            <div class="b_gwaBody"><div><img width="480" height="270" alt="cover"
              src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='480' height='270'/%3E"></div>
              <div class="b_gwaText">Knowledge</div></div>
          </div></li>""")
        page = self.start('bing')
        for width in (390,675,1080,1600):
            with self.subTest(width=width):
                page.set_viewport_size(dict(width=width,height=1200))
                image = page.locator('img[alt=cover]').bounding_box()
                self.assertAlmostEqual(image['width']/image['height'],16/9,delta=.01)
                self.assertLessEqual(image['x']+image['width'],page.locator('.b_gwaText').bounding_box()['x'])


if __name__ == '__main__':
    unittest.main(verbosity=2)
