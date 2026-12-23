"""Beta checks for settings recovery, supported pages and compact windows."""
import json
import unittest

from test_chromium import ExtensionCase, results, search_url


class Beta(ExtensionCase):
    def test_non_web_and_verification(self):
        page = self.context.new_page()
        page.set_viewport_size({'width':675, 'height':1200})
        for suffix in ['&tbm=isch', '&udm=2', '&udm=7', '&tbm=vid']:
            url = search_url('google') + suffix
            self.pages[url] = results('google', more=None)
            page.goto(url)
            page.wait_for_timeout(170)
            self.assertEqual(page.locator('#ac-float-btn,[data-ac-layout],#ac-site-main').count(),0)
        for site,markup in [('bing','<div id="b_content"><div id="b_captcha"></div></div>'),
                            ('google','<form id="captcha-form"></form>'),
                            ('baidu','<title>百度安全验证</title>')]:
            url = search_url(site)
            self.pages[url] = '<!doctype html><meta charset=utf-8>'+markup+'<button>Continue</button>'
            page.goto(url)
            page.wait_for_timeout(170)
            self.assertEqual(page.locator('#ac-float-btn,[data-ac-layout],#ac-site-main').count(),0,site)
            self.assertTrue(page.locator('button').is_visible())
        url = search_url('google') + '&udm=14'
        self.pages[url] = results('google',more=None)
        page.goto(url)
        self.columns(page,1)

    def test_restore_rejected_then_retry(self):
        options, base = self.extension_page()
        options.goto(base+'options.html')
        dialog = options.get_by_role('dialog')
        dialog.locator('nav').get_by_text('数据管理').click()
        with options.expect_download() as exported:
            dialog.get_by_text('导出备份').click()
        data = json.loads(exported.value.path().read_text(encoding='utf8'))
        data['settings']['adsStyleMode'] = 4
        data['positions'] = [dict(right=42,bottom=120),None]
        data['blocks'] = ['example.com']
        before = options.evaluate("chrome.storage.local.get(null)")
        options.evaluate("""() => {
            const area = chrome.storage.local;
            const save = area.set.bind(area);
            window.batches=[];
            area.set = async values => {
                batches.push(Object.keys(values));
                if (batches.length === 1) throw new Error('simulated quota failure');
                return save(values);
            };
        }""")
        options.on('dialog',lambda d:d.accept())
        for message in ['未能保存备份','已恢复备份']:
            dialog.locator('input[type=file]').set_input_files(dict(
                name='test.json',mimeType='application/json',buffer=json.dumps(data).encode()))
            dialog.get_by_text(message,exact=False).wait_for()
            if message == '未能保存备份':
                self.assertEqual(options.evaluate("chrome.storage.local.get(null)"),before)
                with options.expect_download() as saved:
                    dialog.get_by_text('导出备份').click()
                previous=json.loads(saved.value.path().read_text(encoding='utf8'))
                self.assertEqual(previous['settings']['adsStyleMode'],3)
                self.assertEqual(previous['blocks'],[])
                self.assertEqual(previous['positions'],[None,None])
        self.assertEqual(options.evaluate('batches.map(b=>b.length)'),[4,4])
        self.columns(self.start('bing'),3)

    def test_read_failure_does_not_write_defaults(self):
        options, base = self.extension_page()
        options.goto(base+'options.html')
        options.evaluate("""chrome.storage.local.set({ACSearchLocalConfig:'{"adsStyleMode":4}'})""")
        options.add_init_script("""if (location.protocol==='chrome-extension:') {
            chrome.storage.local.get = async () => {throw new Error('simulated read failure')};
        }""")
        options.reload()
        options.get_by_role('alert').wait_for()
        self.assertEqual(options.get_by_role('dialog').count(),0)
        self.columns(self.start('google'),3)

    def test_settings_layout_and_module_scroll(self):
        page = self.start('bing')
        page.locator('#ac-float-btn button').click()
        dialog = page.get_by_role('dialog')
        for width, height, scheme in [(1280, 720, 'light'), (1080, 1920, 'dark'),
                                      (675, 1200, 'light'), (390, 844, 'dark')]:
            page.set_viewport_size(dict(width=width, height=height))
            page.emulate_media(color_scheme=scheme)
            for name in ['外观布局', '自动翻页', '内容模块']:
                dialog.locator('nav').get_by_text(name, exact=True).click()
                box = dialog.bounding_box()
                self.assertTrue(box['width'] <= width and box['height'] <= height)
                if width >= 1000:
                    self.assertGreater(box['width'], 850)
                    self.assertTrue(dialog.locator('section').evaluate(
                        'e => e.scrollHeight <= e.clientHeight + 1'), name)
                self.assertTrue(dialog.evaluate("""d=>[d,...d.querySelectorAll('section,.group,.row,footer')]
                    .every(n=>n.scrollWidth<=n.clientWidth+1)"""), (name, width))
        engines = dialog.get_by_role('group', name='选择搜索引擎')
        engines.get_by_text('百度').click()
        dialog.locator('section').evaluate('s=>s.scrollTop=s.scrollHeight')
        self.assertTrue(engines.evaluate("""el => {
            const section = el.closest('section').getBoundingClientRect();
            return el.getBoundingClientRect().top >= section.top - 1;
        }"""))
        engines.get_by_text('Bing').click()
        self.assertTrue(dialog.get_by_role('group', name='AI 摘要').is_visible())

    def test_narrow_options_and_long_results(self):
        options, base = self.extension_page()
        options.goto(base+'options.html?engine=baidu')
        for width,height in [(390,844),(675,1200),(1080,1920)]:
            options.set_viewport_size(dict(width=width,height=height))
            dialog=options.get_by_role('dialog')
            for tab in dialog.locator('nav button').all():
                tab.click()
                self.assertTrue(dialog.evaluate("""d=>[d,d.querySelector('section'),d.querySelector('footer')].every(
                    n=>n.scrollWidth<=n.clientWidth+1) && document.documentElement.scrollWidth<=innerWidth+1"""),
                    (width,tab.inner_text()))
        for site in ['bing','google','baidu']:
            self.pages[search_url(site)] = results(site,count=16,more=None).replace('网页搜索指南','W'*200)
            page=self.start(site)
            page.set_viewport_size(dict(width=390,height=844))
            self.columns(page,1)
            self.assertTrue(page.locator('[data-ac-card]').evaluate_all(
                'items=>items.every(n=>n.scrollWidth<=n.clientWidth+1)'),site)
            page.close()


if __name__ == '__main__':
    unittest.main(verbosity=2)
