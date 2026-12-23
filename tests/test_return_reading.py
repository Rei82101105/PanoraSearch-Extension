"""Offline result-link and browser Back tests with a real Chromium extension."""
import unittest

from test_chromium import ExtensionCase, ENGINES, results, search_url


class ReturnReading(ExtensionCase):
    def setUp(self):
        super().setUp()
        self.options, base = self.extension_page()
        self.options.goto(base + 'options.html')
        self.configure(restoreReading=True)

    def configure(self, **config):
        self.options.evaluate("""cfg => chrome.storage.local.set({
            ACSearchLocalConfig:JSON.stringify(cfg)
        })""", config)

    def visit_result(self, site):
        url = search_url(site)
        for n in range(1, 5):
            html = results(site, first=(n - 1) * 32, count=32, more=n + 1 if n < 4 else None)
            key = url if n == 1 else url + '&page=' + str(n)
            self.pages[key] = html.replace('?q=test&amp;', '?wd=test&amp;') if site == 'baidu' else html
        page = self.start(site)
        page.set_viewport_size(dict(width=1080, height=1920))
        for n in (2, 3):
            page.evaluate('scrollTo(0,document.documentElement.scrollHeight)')
            page.locator(f'[data-ac-page="{n}"]').last.wait_for()
        destination = 'https://site76.example/doc'
        self.pages[destination] = '<p>Example destination</p>'
        title = page.locator('[data-ac-page="3"] :is(h2,h3)').nth(12)
        title.evaluate('el => el.scrollIntoView({block:"center"})')
        y = title.bounding_box()['y']
        page.locator(f'a[href="{destination}"]').first.click()
        page.wait_for_url(destination)
        return page, title, y

    def test_portrait_return(self):
        for site in ENGINES:
            with self.subTest(site=site):
                page, title, y = self.visit_result(site)
                page.go_back()
                title.wait_for()
                page.wait_for_timeout(260)
                self.assertAlmostEqual(title.bounding_box()['y'], y, delta=8)
                self.columns(page, 2)
                self.assertEqual(page.locator('[data-ac-card]').count(), 96)
                self.assertIsNone(page.evaluate("sessionStorage.getItem('PanoraSearch.return')"))
                page.close()

    def test_manual_mode_stops_restore(self):
        page, _, _ = self.visit_result('google')
        self.configure(restoreReading=True, pageMode='manual')
        page.go_back()
        page.locator('.ac-page-manual').wait_for()
        page.wait_for_timeout(260)
        self.assertEqual(page.locator('[data-ac-page]').count(), 0)

    def test_page_limit_on_return(self):
        page, _, _ = self.visit_result('baidu')
        self.configure(restoreReading=True, pageLimit=2)
        page.go_back()
        page.locator('.ac-page-manual').wait_for()
        page.wait_for_timeout(200)
        self.assertEqual(page.locator('[data-ac-card]').count(), 64)
        self.assertEqual(self.requests.count(search_url('baidu') + '&page=3'), 1)

    def test_repeated_page_stops_restore(self):
        page, _, _ = self.visit_result('google')
        url = search_url('google')
        self.pages[url + '&page=2'] = results('google', first=0, count=32, more=3)
        page.go_back()
        page.locator('.ac-repeat').wait_for()
        self.assertEqual(self.requests.count(url + '&page=3'), 1)
        self.assertEqual(page.locator('[data-ac-card]').count(), 32)

    def test_interrupt_return(self):
        page, _, _ = self.visit_result('bing')
        held = []
        second = search_url('bing') + '&page=2'
        page.route(second, lambda route: held.append(route))
        page.go_back()
        try:
            page.wait_for_timeout(300)
            self.assertEqual(len(held), 1)
            page.keyboard.press('Home')
        finally:
            for route in held:
                route.fulfill(content_type='text/html', body=self.pages[second])
        page.wait_for_timeout(350)
        self.assertEqual(page.locator('[data-ac-page="3"]').count(), 0)
        self.assertLess(page.evaluate('scrollY'), 10)


if __name__ == '__main__':
    unittest.main(verbosity=2)
