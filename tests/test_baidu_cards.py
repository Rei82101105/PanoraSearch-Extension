"""Baidu result templates in a real unpacked extension with local fixtures."""
import unittest
from test_chromium import ExtensionCase, results, search_url


class BaiduCards(ExtensionCase):
    def test_baidu_answer_and_knowledge_portrait(self):
        extra = """
          <style>.native-hidden{display:none}</style>
          <div class="result-op" tpl="ai_answer">
            <div class="cosc-card" style="width:1320px;min-width:1320px;padding:15px">
              <div class="cosc-card-content" style="width:1280px;min-width:1280px">
                <h3><a href="https://ref.example/">引用来源</a></h3>
                <details><summary>展开回答</summary><pre style="width:1200px"><code></code></pre></details>
              </div>
            </div>
          </div>
          <div tpl="knowledge_graph">
            <div class="c-border" style="width:1200px;min-width:1200px;padding:12px">
              <table style="width:1200px;min-width:1200px"><tr>
                <td style="min-width:650px">第一列</td><td style="min-width:650px">第二列</td>
              </tr></table>
              <table class="native-hidden"><tr><td>隐藏内容</td></tr></table>
              <button onclick="this.textContent='已切换'">切换</button>
            </div>
          </div>"""
        self.pages[search_url('baidu')] = results('baidu', more=None).replace(
            '<div id="content_left">', '<div id="content_left">' + extra)
        p = self.start('baidu')
        p.locator('summary').click()
        p.locator('pre code').evaluate("el=>el.textContent='long_code_line'.repeat(120)")
        self.assertTrue(p.locator('pre').is_visible())
        self.assertEqual(p.locator('[data-ac-card]').count(), 8)
        self.assertEqual(p.locator('[tpl] .ac-block-btn').count(), 0)
        for width, height, columns in [(1080, 1920, 2), (675, 1200, 1), (390, 844, 1)]:
            p.set_viewport_size(dict(width=width, height=height))
            self.columns(p, columns)
            self.assertTrue(p.locator('[tpl]').evaluate_all("""els=>els.every(el=>
                el.hasAttribute('data-ac-wide') && el.scrollWidth <= el.clientWidth + 1)"""))
            self.assertFalse(p.locator('.native-hidden').is_visible())
            for tag in ('pre', 'table:visible'):
                self.assertTrue(p.locator(tag).evaluate("""el=>{
                    el.scrollLeft=125;
                    return el.scrollLeft===125;
                }"""))
        p.get_by_role('button', name='切换').click()
        self.assertTrue(p.get_by_role('button', name='已切换').is_visible())
        p.locator('summary').click()
        self.assertFalse(p.locator('pre').is_visible())

    def test_baidu_media_and_native_layout(self):
        media = """
          <div tpl="image_normal"><div class="c-row" style="width:1200px;min-width:1200px">
            <img width="1200" height="675" alt="图片"
                 src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='675'/%3E">
          </div></div>
          <div tpl="video_list"><div class="cosc-card" style="width:1200px;min-width:1200px">
            <video width="1200" height="675" controls></video>
          </div></div>"""
        self.pages[search_url('baidu')] = results('baidu', more=None).replace(
            '<div id="content_left">', '<div id="content_left">' + media)
        p = self.start('baidu')
        for width, height, columns in [(675, 1200, 1), (1080, 1920, 2), (1600, 900, 2)]:
            p.set_viewport_size(dict(width=width, height=height))
            self.columns(p, columns)
            for tag in ('img', 'video'):
                box = p.locator('[tpl] '+tag).bounding_box()
                self.assertLessEqual(box['x'] + box['width'], width)
                self.assertAlmostEqual(box['width'] / box['height'], 16/9, delta=.01)
        self.assertTrue(p.locator('video').evaluate('el=>el.controls'))
        p.set_viewport_size(dict(width=675, height=1200))
        p.locator('#ac-float-btn button').click()
        p.get_by_role('dialog').locator('[data-mode="0"]').click()
        self.assertEqual(p.locator('[tpl] .c-row').bounding_box()['width'], 1200)


if __name__ == '__main__':
    unittest.main(verbosity=2)
