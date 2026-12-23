"""Offline MV3 tests. Build dist/chromium, then run python -B tests/test_chromium.py."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from playwright.sync_api import sync_playwright
from fixtures import SITES, results

EXTENSION = Path(__file__).resolve().parents[1] / 'dist' / 'chromium'
ENGINES = ('bing', 'google', 'baidu')


def search_url(site):
    path = '/s?wd=test' if site == 'baidu' else '/search?q=test'
    return 'https://' + SITES[site][0] + path


class ExtensionCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if not (EXTENSION / 'manifest.json').is_file():
            raise FileNotFoundError('Build dist/chromium before running extension tests.')
        cls.api = sync_playwright().start()
        cls.addClassCleanup(cls.api.stop)

    def setUp(self):
        # Chromium reads real extension files. Only the websites are simulated.
        profile = TemporaryDirectory()
        self.addCleanup(profile.cleanup)
        self.context = self.api.chromium.launch_persistent_context(
            profile.name, channel='chromium', headless=True,
            args=[f'--disable-extensions-except={EXTENSION}', f'--load-extension={EXTENSION}'],
            viewport={'width': 1600, 'height': 820},
        )
        self.addCleanup(self.context.close)
        self.context.set_default_timeout(5000)
        self.pages = {search_url(site): results(site, more=None) for site in ENGINES}
        self.requests = []
        self.context.route('https://**/*', self.respond)

    def respond(self, route):
        url = route.request.url
        self.requests.append(url)
        if url in self.pages:
            route.fulfill(content_type='text/html; charset=utf-8', body=self.pages[url])
        else:
            route.abort()

    def start(self, site):
        page = self.context.new_page()
        page.goto(search_url(site))
        page.locator('#ac-float-btn button').wait_for()
        return page

    def columns(self, page, count):
        page.wait_for_function("""n => {
            const cards = [...document.querySelectorAll('[data-ac-card]')];
            return cards.length >= 8 &&
                new Set(cards.map(el => Math.round(el.getBoundingClientRect().x))).size === n;
        }""", arg=count)
        self.assertTrue(page.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'))

    def extension_page(self):
        page = self.context.new_page()
        page.goto('chrome://extensions/')
        ext = page.locator('extensions-item').filter(has_text='Panora').first.get_attribute('id')
        return page, 'chrome-extension://' + ext + '/'


class ChromiumExtension(ExtensionCase):
    def test_toolbar(self):
        # Keep the search tab active, just as it is when a toolbar popup opens.
        popup, base = self.extension_page()
        page = self.start('bing')
        page.bring_to_front()
        popup.goto(base+'popup.html')
        popup.locator('[data-mode="4"]').click()
        self.columns(page, 3)
        popup.locator('#paging').click()
        popup.wait_for_function("""async () => {
          const {ACSearchLocalConfig:config} = await chrome.storage.local.get('ACSearchLocalConfig');
          return config && JSON.parse(config).isAutopage === false;
        }""")
        self.assertEqual(popup.locator('#options').count(),0)
        popup.locator('#settings').click()
        page.get_by_role('dialog').wait_for()
        self.assertEqual(page.url,search_url('bing'))
        self.assertFalse(any(tab.url.startswith(base+'options.html') for tab in self.context.pages))
        page.keyboard.press('Escape')
        page.reload()
        self.columns(page, 3)

    def test_popup_settings_without_search(self):
        popup, base = self.extension_page()
        blank = self.context.new_page()
        blank.bring_to_front()
        popup.goto(base+'popup.html')
        tabs = len(self.context.pages)
        popup.locator('#settings').click()
        frame = popup.frame_locator('iframe')
        frame.get_by_role('dialog').wait_for()
        self.assertTrue(frame.get_by_role('dialog').locator('section').evaluate(
            'n => n.scrollHeight <= n.clientHeight + 1 && n.scrollWidth <= n.clientWidth + 1'))
        frame.get_by_role('link',name='百度').click()
        frame.get_by_role('dialog').locator('nav').get_by_text('内容模块').click()
        frame.get_by_role('group',name='下载 / 辅助工具条').get_by_text('显示').click()
        self.assertEqual(tabs,len(self.context.pages))
        self.assertEqual(blank.url,'about:blank')
        popup.get_by_role('button',name='返回快捷设置').click()
        popup.locator('#welcome').wait_for()

    def test_baidu_toolbar_from_popup(self):
        popup, base = self.extension_page()
        url = search_url('baidu')
        bar = """<aside id="tools" style="position:fixed;right:22px;bottom:48px;width:44px;height:132px">
            <a title="下载百度 App">下载</a><button aria-label="辅助功能">辅助</button></aside>"""
        self.pages[url] = results('baidu',count=50,more=None).replace('<body>', '<body>'+bar)
        page = self.start('baidu')
        page.set_viewport_size({'width':1080,'height':1920})
        page.locator('#tools').wait_for(state='hidden')
        page.evaluate('scrollTo(0,500)')
        page.locator('#ac-top-btn').wait_for()
        before = page.locator('#ac-float-btn').bounding_box()
        page.bring_to_front()
        popup.goto(base+'popup.html')
        popup.locator('#settings').click()
        dialog = page.get_by_role('dialog')
        dialog.locator('nav').get_by_text('内容模块').click()
        group = dialog.get_by_role('group',name='下载 / 辅助工具条')
        group.get_by_text('显示').click()
        page.locator('#tools').wait_for()
        self.assertLess(page.locator('#ac-float-btn').bounding_box()['y'],before['y'])
        page.reload()
        page.locator('#ac-float-btn button').click()
        dialog.locator('nav').get_by_text('内容模块').click()
        self.assertEqual(group.get_by_text('显示').get_attribute('aria-pressed'),'true')
        group.get_by_text('隐藏').click()
        page.locator('#tools').wait_for(state='hidden')
        self.assertEqual(page.locator('#ac-float-btn').bounding_box()['y'],before['y'])

    def test_pause_restore(self):
        popup, base = self.extension_page()
        page = self.start('bing')
        page.bring_to_front()
        popup.goto(base+'popup.html')
        with page.expect_navigation():
            popup.locator('#pause').click()
        self.assertEqual(page.locator('#ac-float-btn,[data-ac-grid]').count(),0)
        popup = self.context.new_page()
        page.bring_to_front()
        popup.goto(base+'popup.html')
        with page.expect_navigation():
            popup.get_by_text('恢复并刷新').click()
        self.columns(page, 2)

    def test_standalone_settings_and_backup(self):
        options, base = self.extension_page()
        options.goto(base+'options.html?engine=google')
        dialog = options.get_by_role('dialog')
        dialog.get_by_label('设置范围').select_option('site')
        dialog.locator('[data-mode="2"]').click()
        dialog.locator('nav').get_by_text('数据管理').click()
        with options.expect_download() as exported:
            dialog.get_by_text('导出备份').click()
        data = json.loads(exported.value.path().read_text(encoding='utf8'))
        self.assertEqual(data['format'],'PanoraSearch/1')
        self.assertEqual(data['settings']['engineSettings']['google']['values']['adsStyleMode'],2)
        data['settings']['adsStyleMode'] = 4
        data['blocks'] = ['*.example.org']
        options.once('dialog',lambda d:d.accept())
        dialog.locator('input[type=file]').set_input_files(dict(
            name='panora.json',mimeType='application/json',buffer=json.dumps(data).encode()))
        dialog.get_by_text('已恢复备份',exact=False).wait_for()
        self.columns(self.start('bing'),3)
        self.columns(self.start('google'),1)
        self.assertEqual(options.evaluate("""async () =>
            JSON.parse((await chrome.storage.local.get('ACSearchLocalBlocks')).ACSearchLocalBlocks)"""),data['blocks'])

    def test_standalone_no_custom_css_leak(self):
        options, base = self.extension_page()
        options.goto(base+'options.html')
        dialog = options.get_by_role('dialog')
        dialog.locator('nav').get_by_text('自定义样式').click()
        dialog.locator('textarea').first.fill('body { --panora-custom-test: applied; }')
        dialog.get_by_role('switch').first.click()
        options.wait_for_function("""async () =>
            JSON.parse((await chrome.storage.local.get('ACSearchLocalConfig')).ACSearchLocalConfig || '{}').commonStyleEnable""")
        self.assertEqual(options.locator('#ac-common-custom').count(),0)
        page = self.start('bing')
        self.assertEqual(page.locator('body').evaluate(
            "el=>getComputedStyle(el).getPropertyValue('--panora-custom-test').trim()"),'applied')

    def test_only_search_pages(self):
        # Even if the HTML mirrors a result list, the URL must be in scope.
        page = self.context.new_page()
        for site, url in [
            ('bing', 'https://www.bing.com/'),
            ('google', 'https://www.google.com/maps/search?q=test'),
            ('google', 'https://www.google.com/searchbox?q=test'),
            ('baidu', 'https://www.baidu.com/sugrec?q=test'),
            ('google', 'https://example.org/search?q=test'),
        ]:
            with self.subTest(url=url):
                self.pages[url] = results(site, more=None)
                page.goto(url)
                page.wait_for_load_state('networkidle')
                self.assertEqual(page.locator('[data-ac-layout], #ac-float-btn, #ac-site-main').count(), 0)

    def test_layout_and_portrait(self):
        for site in ENGINES:
            with self.subTest(site=site):
                page = self.start(site)
                self.columns(page, 2)
                page.set_viewport_size({'width': 1080, 'height': 1920})
                self.columns(page, 2)
                page.set_viewport_size({'width': 675, 'height': 1200})
                self.columns(page, 1)
                page.close()

    def test_portrait_after_paging(self):
        for site in ENGINES:
            with self.subTest(site=site):
                url = search_url(site)
                self.pages[url] = results(site, count=30).replace(
                    '?q=test&amp;', '?wd=test&amp;' if site == 'baidu' else '?q=test&amp;')
                self.pages[url + '&page=2'] = results(site, first=30, count=40, more=None)
                p = self.start(site)
                p.evaluate('scrollTo(0, document.documentElement.scrollHeight)')
                p.locator('[data-ac-page="2"][data-ac-card]').last.wait_for()
                title = p.locator('[data-ac-page="2"] :is(h2,h3)').nth(10)
                title.evaluate('el => el.scrollIntoView({block:"center"})')
                p.wait_for_timeout(220)
                for width, height, columns in [(1080,1920,2), (675,1200,1), (1920,1080,2)]:
                    p.set_viewport_size(dict(width=width, height=height))
                    self.columns(p, columns)
                    p.wait_for_timeout(200)
                    self.assertAlmostEqual(title.bounding_box()['y'], height / 2, delta=height * .2,
                                           msg=(site, width, height))
                    self.assertEqual(p.locator('[data-ac-card]').count(), 70)
                p.close()

    def test_settings_sync_and_navigation(self):
        bing = self.start('bing')
        google = self.start('google')
        self.columns(google, 2)
        bing.bring_to_front()
        bing.locator('#ac-float-btn button').click()
        panel = bing.get_by_role('dialog')
        panel.locator('[data-mode="4"]').click()
        self.columns(bing, 3)
        self.columns(google, 3)
        panel.get_by_label('设置范围').select_option('site')
        panel.locator('[data-mode="2"]').click()
        self.columns(bing, 1)
        bing.reload()
        self.columns(bing, 1)
        self.columns(google, 3)
        bing.goto(search_url('baidu'))
        self.columns(bing, 3)

    def test_preload_portrait_and_duplicate_jump(self):
        url = search_url('bing')
        self.pages[url] = results('bing',count=48)
        self.pages[url+'&page=2'] = results('bing',count=48,more=3)
        self.pages[url+'&page=3'] = results('bing',first=48,count=24,more=None)
        page = self.start('bing')
        page.set_viewport_size(dict(width=1080,height=1920))
        page.locator('#ac-float-btn button').click()
        panel = page.get_by_role('dialog')
        panel.locator('nav').get_by_text('自动翻页').click()
        for width,height in ((675,1200), (1080,1920)):
            page.set_viewport_size(dict(width=width,height=height))
            self.assertTrue(panel.locator('section').evaluate(
                'el=>el.scrollWidth<=el.clientWidth && el.scrollHeight<=el.clientHeight'))
        for label in ('智能预加载','返回时恢复阅读位置','显示页码导航'):
            switch = panel.get_by_role('switch',name=label)
            self.assertFalse(switch.is_checked())
            switch.click()
        page.keyboard.press('Escape')
        page.wait_for_timeout(180)
        with page.expect_response(url+'&page=2'):
            page.evaluate('scrollTo(0,document.documentElement.scrollHeight-innerHeight-700)')
        page.wait_for_timeout(230)
        self.assertEqual(page.locator('.ac-pager-status,[data-ac-page]').count(),0)
        page.evaluate('scrollTo(0,document.documentElement.scrollHeight)')
        page.get_by_role('button',name='跳过此页').click()
        page.locator('[data-ac-page="3"]').last.wait_for()
        self.assertEqual(self.requests.count(url+'&page=2'),1)
        self.assertEqual(self.requests.count(url+'&page=3'),1)
        self.assertEqual(page.locator('[data-ac-card]').count(),72)
        self.assertEqual(page.locator('.ac-page-nav option').last.get_attribute('value'),'3')
        self.columns(page,2)
        page.set_viewport_size(dict(width=675,height=1200))
        self.columns(page,1)

    def test_autopage_dedup(self):
        for site in ENGINES:
            with self.subTest(site=site):
                url = search_url(site)
                next_url = url + '&page=2'
                html = results(site, count=20)
                self.pages[url] = html.replace('?q=test&amp;', '?wd=test&amp;') if site == 'baidu' else html
                self.pages[next_url] = results(site, first=19, count=5, more=None)
                page = self.start(site)
                page.evaluate('scrollTo(0, document.documentElement.scrollHeight)')
                page.locator('[data-ac-page="2"]').last.wait_for()
                self.assertEqual(self.requests.count(next_url), 1)
                self.assertEqual(page.locator('[data-ac-card]').count(), 24)
                self.assertEqual(page.locator('[data-ac-page="2"]').count(), 4)
                self.assertEqual(page.locator('.ac-sp-separator').count(), 1)
                self.columns(page, 2)
                page.close()

    def test_layout_changes_while_bing_streams(self):
        # Keep the parser open while the user moves the tab between monitors
        # and edits preferences in another tab.
        options, base = self.extension_page()
        options.goto(base+'options.html')
        options.evaluate("""() => chrome.storage.local.set({
          ACSearchLocalConfig:JSON.stringify({rememberLayout:true,windowLayouts:{wide:4,portrait:2}}),
          ACSearchLocalBlocks:JSON.stringify(['site0.example'])
        })""")
        page = self.context.new_page()
        gate = []
        page.route('**/hold.js', lambda route: gate.append(route))
        self.pages[search_url('bing')] = results('bing', count=18, more=None).replace(
            '<ol id="b_results">', '<div id="b_topw"><div id="GenAIOverviewCard">AI Overview</div></div>'
            '<ol id="b_results">'
        ) + '<script src="/hold.js"></script>'
        try:
            page.goto(search_url('bing'), wait_until='commit')
            self.columns(page, 3)
            page.set_viewport_size({'width': 1080, 'height': 1920})
            self.columns(page, 1)
            self.assertEqual(page.locator('#b_topw').bounding_box()['width'], 800)
            page.locator('#GenAIOverviewCard').evaluate("""node => {
              for (let i=0;i<10;i++) node.insertAdjacentHTML('beforeend','<p>AI response</p>');
            }""")
            options.evaluate("""() => chrome.storage.local.set({
              ACSearchLocalConfig:JSON.stringify({adsStyleMode:3}),
              ACSearchLocalBlocks:JSON.stringify(['site1.example']),
              acSearchBtnPos:JSON.stringify({right:120,bottom:240})
            })""")
            self.columns(page, 2)
            self.assertEqual(page.evaluate('document.readyState'), 'loading')
            self.assertEqual(len(gate), 1)
        finally:
            for pending in gate:
                pending.fulfill(content_type='application/javascript', body='')
        page.wait_for_load_state('domcontentloaded')
        page.locator('#ac-float-btn button').wait_for()
        self.assertEqual(page.locator('#ac-float-btn').evaluate('el=>el.style.bottom'), '240px')
        self.assertTrue(page.locator('h2 a[href*="site0.example"]').is_visible())
        self.assertFalse(page.locator('h2 a[href*="site1.example"]').is_visible())
        self.assertEqual(page.locator('#ac-site-main').count(), 1)

    def test_bing_before_dom_ready(self):
        # A parser-blocking external script delays DOMContentLoaded, as when an
        # answer is streamed. The first batch of results must already be laid out.
        page = self.context.new_page()
        gate = []
        page.route('**/hold.js', lambda route: gate.append(route))
        self.pages[search_url('bing')] = results('bing', more=None).replace(
            '<ol id="b_results">', '<div id="b_topw"><div id="GenAIOverviewCard">AI Overview</div></div>'
            '<ol id="b_results">'
        ) + '<script src="/hold.js"></script>'
        try:
            page.goto(search_url('bing'), wait_until='commit')
            self.columns(page, 2)
            self.assertEqual(page.evaluate('document.readyState'), 'loading')
            self.assertEqual(len(gate), 1)
            x = page.locator('#b_topw').bounding_box()['x']
            self.assertAlmostEqual(x, (page.evaluate('document.documentElement.clientWidth') - 1280) / 2, delta=1)
            page.locator('#GenAIOverviewCard').evaluate("el => el.append(' streaming...')")
        finally:
            for pending in gate:
                pending.fulfill(content_type='application/javascript', body='')
        page.wait_for_load_state('domcontentloaded')
        self.columns(page, 2)
        self.assertEqual(page.locator('#b_topw').bounding_box()['x'], x)
        self.assertEqual(page.locator('#ac-site-main').count(), 1)


if __name__ == '__main__':
    unittest.main(verbosity=2)
