"""Portrait paging navigation in an actual unpacked extension, with local fixtures."""
import unittest

from test_chromium import ExtensionCase, ENGINES, results, search_url


class PageNavigation(ExtensionCase):
    def test_portrait_range_and_jumps(self):
        settings, base = self.extension_page()
        settings.goto(base + 'options.html')
        settings.evaluate("""() => chrome.storage.local.set({
          ACSearchLocalConfig:JSON.stringify({
            pageMode:'manual',showPageNavigator:true,showPageSeparators:false,
            settingsPlacement:'left-bottom',topPlacement:'left-bottom'
          })
        })""")
        for site, offset in zip(ENGINES, ['first=21', 'start=20', 'pn=20']):
            with self.subTest(site=site):
                url = search_url(site)
                start = url + '&' + offset
                for num in (3, 4, 5):
                    body = results(site, first=20*num, count=20, more=num+1 if num < 5 else None)
                    if site == 'baidu':
                        body = body.replace('?q=test&amp;', '?wd=test&amp;')
                    self.pages[start if num == 3 else url+'&page='+str(num)] = body

                p = self.context.new_page()
                p.set_viewport_size(dict(width=675, height=1200))
                p.goto(start)
                load = p.locator('.ac-page-manual button')
                load.click()
                nav = p.get_by_role('combobox', name='跳到已加载页')
                nav.evaluate("el=>window.firstNav=el")
                load.click()
                nav.locator('option').nth(3).wait_for(state='attached')
                self.assertTrue(nav.evaluate("el=>el===firstNav"))
                self.assertEqual(nav.evaluate("el=>[...el.options].map(o=>o.value)"),
                                 ['跳至页码', '3', '4', '5'])
                nav.select_option('4')
                p.wait_for_function("firstNav.options[0].textContent.includes('第 4 页')")
                self.assertAlmostEqual(p.locator('[data-ac-page="4"]').first.bounding_box()['y'], 100, delta=2)
                self.assertIn('3–5', nav.locator('option').first.text_content())
                # Stable single-column layout and no overlap with left-hand controls.
                self.columns(p, 1)
                self.assertTrue(nav.evaluate("""el => {
                    const box=el.getBoundingClientRect();
                    return box.left>=0 && box.right<=innerWidth && box.top>0 &&
                        [...document.querySelectorAll('.ac-float:not([hidden])')].every(
                            btn=>btn.getBoundingClientRect().top>=box.bottom);
                }"""))
                p.evaluate('scrollTo(0, document.documentElement.scrollHeight)')
                p.wait_for_function("firstNav.options[0].textContent.includes('第 5 页')")
                p.set_viewport_size(dict(width=1080, height=1920))
                self.columns(p, 2)
                nav.select_option('3')
                p.wait_for_function("scrollY===0 && firstNav.options[0].textContent.includes('第 3 页')")
                p.close()


if __name__ == '__main__':
    unittest.main(verbosity=2)
