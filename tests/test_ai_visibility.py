"""Regression cases for the extension's AI module settings."""
from test_chromium import ExtensionCase, results, search_url


# Bing can render the whole answer before #b_results, including a separate header.
TOP = """<ol id="b_topw" class="b_results_eml"><li class="b_ans">
  <div id="copans_container" class="copans_container">
    <div id="ca_main" class="ca_main ca_wbrand">
      <div class="ca_top_sec ca_header_loading">
        <div role="heading" class="copans_ttl"><a>AI Overview</a></div></div>
      <div class="answer_container"><div class="cht_root" id="cht_root.5492">
        <div class="cht_ans_root">作品简介</div></div></div>
    </div></div><div></div></li></ol>"""


class AIVisibility(ExtensionCase):
    def setUp(self):
        super().setUp()
        self.settings, base = self.extension_page()
        self.settings.goto(base + 'options.html')

    def configure(self, site, mode, layout=5):
        self.settings.evaluate("""opts => chrome.storage.local.set({
            ACSearchLocalConfig: JSON.stringify({isCounterEnable:true, ...opts})
        })""", dict(moduleModes={site: {'ai': mode}}, adsStyleMode=layout))

    def bing(self, top):
        self.pages[search_url('bing')] = results('bing', more=None).replace(
            '<ol id="b_results">', top + '<ol id="b_results">').replace('网页搜索指南', 'AI Overview')
        return self.start('bing')

    def test_bing_top_answer_from_settings(self):
        p = self.bing(TOP)
        p.locator('#ac-float-btn button').click()
        p.get_by_role('button', name='内容模块').click()
        p.get_by_role('group', name='AI 摘要').get_by_role('button', name='隐藏').click()
        p.keyboard.press('Escape')
        self.assertFalse(p.locator('.copans_ttl').is_visible())
        p.reload()
        p.locator('#ac-float-btn button').wait_for()
        self.assertFalse(p.locator('.cht_ans_root').is_visible())
        self.assertEqual(p.locator('.b_algo:visible').count(), 8)
        self.configure('bing', 'fold')
        p.locator('.ac-module-row button').click()
        self.assertTrue(p.locator('.copans_ttl').is_visible())
        p.locator('.cht_ans_root').evaluate("el => el.insertAdjacentHTML('beforeend','<p>更新</p>')")
        p.get_by_role('button', name='收起AI 摘要').click()
        self.assertFalse(p.locator('.cht_ans_root').is_visible())
        self.configure('bing', 'show')
        p.locator('.copans_ttl').wait_for()
        self.assertEqual(p.locator('.ac-module-row').count(), 0)

    def test_stream_before_first_result(self):
        self.configure('bing', 'hide')
        p = self.context.new_page()
        p.set_viewport_size(dict(width=675, height=1200))
        gate = []
        p.route('**/hold.js', lambda route: gate.append(route))
        self.pages[search_url('bing')] = results('bing', more=None).replace(
            '<ol id="b_results">', TOP + '<script src="/hold.js"></script><ol id="b_results">')
        try:
            p.goto(search_url('bing'), wait_until='commit')
            p.locator('#b_topw [data-ac-module-hidden]').wait_for(state='attached')
            self.assertEqual(p.evaluate('document.readyState'), 'loading')
            self.assertEqual(p.locator('#b_results').count(), 0)
            p.locator('.cht_ans_root').evaluate("n => n.insertAdjacentHTML('beforeend', '<p>引用</p>')")
            self.assertFalse(p.locator('.copans_ttl').is_visible())
            self.assertFalse(p.locator('.cht_ans_root').is_visible())
        finally:
            for pending in gate:
                pending.fulfill(content_type='application/javascript', body='')
        p.wait_for_load_state('domcontentloaded')
        self.assertFalse(p.locator('.cht_ans_root').is_visible())
        self.assertEqual(p.locator('.b_algo:visible').count(), 8)

    def test_bing_wide_entity_preserves_media(self):
        self.configure('bing', 'hide')
        p = self.bing("""<ol id="b_topw"><li class="b_ans"><div class="mgrid mrf_6_3_3">
            <div class="slide zonea colSpan6">视频</div>
            <div class="slide zoneb"><div id="GenAIOverviewCard">概述</div></div>
            <div class="slide zonec">评分</div></div></li></ol>""")
        for w, h in [(2048, 1152), (1080, 1920), (675, 1200)]:
            with self.subTest(width=w):
                p.set_viewport_size(dict(width=w, height=h))
                self.assertFalse(p.locator('#GenAIOverviewCard').is_visible())
                self.assertFalse(p.locator('.zoneb').is_visible())
                self.assertTrue(p.locator('.zonea').is_visible())
                self.assertTrue(p.locator('.zonec').is_visible())

    def test_bing_late_class_native_layout(self):
        self.configure('bing', 'hide', 0)
        p = self.bing('<ol id="b_topw"><li class="b_ans"><div id="late">摘要</div></li></ol>')
        p.locator('#late').evaluate("n => n.className = 'cht_root'")
        p.locator('#late').wait_for(state='hidden', timeout=1200)
        p.locator('#late').evaluate("n => n.className = 'ordinary'")
        p.locator('#late').wait_for()

    def test_nested_and_late_google_baidu(self):
        for site, root, attr, value in [('google', 'rso', 'data-attrid', 'SGE'),
                                       ('baidu', 'content_left', 'data-tpl', 'ai_answer')]:
            with self.subTest(site=site):
                self.configure(site, 'hide')
                branch = f'<div id="{root}">'
                self.pages[search_url(site)] = results(site, more=None).replace(branch, branch + """
                    <div><div id="answer"><div class="g">
                    <h3><a href="https://cite.example/">来源</a></h3></div></div></div>""")
                p = self.start(site)
                p.set_viewport_size(dict(width=675, height=1200))
                answer = p.locator('#answer')
                answer.evaluate("(n, args)=>n.setAttribute(...args)", [attr, value])
                answer.wait_for(state='hidden', timeout=1200)
                self.assertEqual(p.locator('[data-ac-card]:visible').count(), 8)
                self.assertEqual(p.locator('.ac-counter').first.inner_text(), '1')
                self.configure(site, 'fold')
                p.locator('.ac-module-row button').click()
                self.assertTrue(answer.is_visible())
                self.assertEqual(answer.locator('.ac-counter').count(), 0)
                p.close()

    def test_baidu_generated_summary(self):
        self.configure('baidu', 'hide')
        root = '<div id="content_left">'
        self.pages[search_url('baidu')] = results('baidu', more=None).replace(root, root + """
          <div class="result-op c-container new-pmd" tpl="new_baikan_index">
            <div class="cosc-card dqa-layout_2cgIE">AI总结7篇结果生成
            <h3><a href="https://source.example/">来源</a></h3></div></div>
          <div id="ordinary" tpl="ordinary">AI总结</div>""")
        p = self.start('baidu')
        self.assertFalse(p.locator('.cosc-card').is_visible())
        self.assertTrue(p.locator('#ordinary').is_visible())
        # Baidu result actions are installed after window.load, independently of the AI filter.
        p.locator('.ac-counter').first.wait_for()
        self.assertEqual(p.locator('.ac-counter').count(), 8)
        self.configure('baidu', 'show')
        p.locator('.cosc-card').wait_for()
        self.assertEqual(p.locator('.ac-counter').count(), 8)

    def test_google_heading_and_mixed_group(self):
        self.configure('google', 'hide')
        root = '<div id="rso">'
        self.pages[search_url('google')] = results('google', more=None).replace(root, root + """
          <div data-mcpr id="organic"><h1>AI Overview 搜索指南</h1></div>
          <div data-mcpr id="summary"><h1>AI 概览</h1><p>摘要</p></div>
          <div id="m-x-content"><h1>AI Overview</h1><div data-attrid="SGE">Answer</div></div>""")
        p = self.start('google')
        self.assertTrue(p.locator('#organic').is_visible())
        self.assertFalse(p.locator('#summary').is_visible())
        self.assertFalse(p.locator('#m-x-content').is_visible())
        self.assertEqual(p.locator('[data-ac-card]:visible').count(), 8)
        self.configure('google', 'fold')
        p.locator('.ac-module-row button').first.wait_for()
        self.assertEqual(p.locator('.ac-module-row').count(), 2)
