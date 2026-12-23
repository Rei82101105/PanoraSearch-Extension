"""Exercise real focus and native keyboard behavior in the unpacked extension."""
import unittest

from test_chromium import ExtensionCase, ENGINES, results, search_url


class ResultKeys(ExtensionCase):
    def configure(self, **extra):
        settings, base = self.extension_page()
        settings.goto(base + 'options.html')
        settings.evaluate("""extra => chrome.storage.local.set({
            ACSearchLocalConfig:JSON.stringify({keyboardNavigation:true, ...extra}),
            ACSearchLocalBlocks:JSON.stringify(['site1.example'])
        })""", extra)
        settings.close()

    def test_portrait_navigation_and_enter(self):
        self.configure()
        for site in ENGINES:
            with self.subTest(site=site):
                self.pages[search_url(site)] = results(site, count=35, more=None)
                page = self.start(site)
                page.set_viewport_size(dict(width=675, height=1200))
                self.columns(page, 1)
                page.locator('[data-ac-folded]').wait_for()
                page.evaluate("""() => {
                    document.querySelectorAll('[data-ac-card]')[2].style.display='none';
                    document.addEventListener('click', e=>{
                        e.preventDefault();
                        window.clicked = e.target.closest('a').hostname;
                    }, true);
                }""")
                for key, index in [('j',0), ('j',3), ('k',0)]:
                    page.keyboard.press(key)
                    self.assertEqual(page.evaluate('document.activeElement.hostname'), f'site{index}.example')
                    self.assertEqual(page.locator('a[data-ac-key-link]:focus').count(), 1)
                page.keyboard.press('Enter')
                self.assertEqual(page.evaluate('window.clicked'), 'site0.example')
                page.evaluate('scrollTo(0,document.documentElement.scrollHeight)')
                page.keyboard.press('k')
                self.assertEqual(page.evaluate('document.activeElement.hostname'), 'site34.example')
                page.evaluate("""() => document.body.insertAdjacentHTML('afterbegin',
                    '<header style="position:fixed;top:0;width:100%;height:94px;z-index:100">Search</header>')""")
                for _ in range(12):
                    page.keyboard.press('k')
                self.assertEqual(page.evaluate('document.activeElement.hostname'), 'site22.example')
                self.assertGreaterEqual(page.locator('a:focus').bounding_box()['y'], 94)
                page.close()

    def test_editors_modifiers_and_dialog(self):
        page = self.start('bing')
        page.keyboard.press('j')
        self.assertEqual(page.locator('a:focus').count(), 0)
        self.configure(showResultActions=True)
        page.locator('.ac-result-trigger').first.wait_for()
        page.evaluate("""() => document.body.insertAdjacentHTML('afterbegin',
            '<input><div contenteditable="true"></div><dialog>Dialog</dialog>')""")
        for selector in ('input', '[contenteditable]'):
            page.locator(selector).focus()
            page.keyboard.type('jk')
            self.assertTrue(page.locator(selector).evaluate('el => (el.value || el.textContent)==="jk"'))
        page.evaluate('document.activeElement.blur()')
        page.keyboard.press('Shift+J')
        page.evaluate("""() => document.body.dispatchEvent(new KeyboardEvent('keydown',
            {key:'j',isComposing:true,bubbles:true}))""")
        self.assertEqual(page.locator('a:focus').count(), 0)
        page.evaluate("document.querySelector('dialog').showModal()")
        page.keyboard.press('j')
        self.assertEqual(page.locator('a:focus').count(), 0)
        page.evaluate("document.querySelector('dialog').close()")
        page.locator('.ac-result-trigger').first.click()
        page.keyboard.press('k')
        self.assertTrue(page.locator('.ac-result-actions').is_visible())
        page.keyboard.press('Escape')
        page.evaluate('document.activeElement.blur()')
        page.keyboard.press('j')
        self.assertEqual(page.evaluate('document.activeElement.hostname'), 'site0.example')

    def test_native_layout_and_appended_page(self):
        self.configure(adsStyleMode=0)
        url = search_url('bing')
        self.pages[url] = results('bing', count=18)
        self.pages[url + '&page=2'] = results('bing', first=18, count=12, more=None)
        page = self.start('bing')
        page.set_viewport_size(dict(width=1080,height=1920))
        page.evaluate('scrollTo(0,document.documentElement.scrollHeight)')
        page.locator('[data-ac-page="2"]').last.wait_for()
        page.locator('a[href*="site17.example"]').focus()
        page.keyboard.press('j')
        self.assertEqual(page.evaluate('document.activeElement.hostname'), 'site18.example')


if __name__ == '__main__':
    unittest.main(verbosity=2)
