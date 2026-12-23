"""Offline Panora paging benchmark. Run python -B tests/benchmark_chromium.py.

Results are JSON. Each checkpoint averages renderer task time per append over
the preceding ten pages (nine at page 10). This includes scripts, layout and
test instrumentation, not idle time. Compare repeated runs on the same machine.
"""
import argparse
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright
from test_chromium import ENGINES, EXTENSION, results, search_url


def fixture(site, page):
    html = results(site, first=(page - 1) * 10, count=10, more=page + 1 if page < 50 else None)
    if site == 'baidu':
        html = html.replace('?q=test&amp;', '?wd=test&amp;')
    # Force a scrollable first page even in portrait, avoiding timed auto-fill.
    return html.replace('<p>', '<p style="min-height:390px">')


def measure(context, site, prefetch=False, repeat_styles=False):
    url = search_url(site)
    pages = {url if n == 1 else f'{url}&page={n}': fixture(site, n) for n in range(1, 51)}
    if repeat_styles:
        # Simulate a result template sent again on pages 2–50, distinct from the first page.
        css = '<style>' + ''.join(f'.sample{i} {{ padding-left:{i}px }}' for i in range(100)) + '</style>'
        for link in pages:
            if link != url:
                pages[link] = pages[link].replace('<body>', css + '<body>')
    page = context.new_page()
    requests = []
    page.on('request', lambda r: requests.append(r.url) if r.url in pages else None)
    page.route('**/*', lambda r: r.fulfill(content_type='text/html; charset=utf-8',
                                          body=pages[r.request.url])
               if r.request.url in pages else r.abort())
    cdp = context.new_cdp_session(page)
    cdp.send('Performance.enable')

    def metrics():
        return {m['name']: m['value'] for m in cdp.send('Performance.getMetrics')['metrics']}

    # Capture first DOM layout marker independently of Playwright polling.
    page.add_init_script("""
        const watcher = new MutationObserver(() => {
            if (!document.querySelector('[data-ac-card]')) return;
            window.firstCardAt = performance.now();
            watcher.disconnect();
        });
        watcher.observe(document, {subtree:true, childList:true,
            attributes:true, attributeFilter:['data-ac-card']});
    """)
    page.goto(url)
    page.wait_for_function('window.firstCardAt !== undefined && !!document.querySelector("#ac-float-btn")')
    page.wait_for_timeout(160)
    result = page.evaluate("""() => ({
        first_card_ms: firstCardAt,
        fcp_ms: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null
    })""")
    result['checkpoints'] = []
    start, previous = metrics(), 1
    for n in range(2, 51):
        if prefetch:
            # Stop above the normal threshold. A response must not change the page yet.
            with page.expect_response(f'{url}&page={n}'):
                page.evaluate('scrollTo(0, document.documentElement.scrollHeight - innerHeight - 550)')
            page.wait_for_timeout(45)
            if page.locator('[data-ac-card]').count() != (n - 1) * 10:
                raise RuntimeError((site, n, 'results inserted too early'))
        page.evaluate('window.scrollTo(0, document.documentElement.scrollHeight)')
        page.wait_for_function('n => !!document.querySelector(`[data-ac-page="${n}"][data-ac-card]`)', arg=n)
        # Include delayed mutation handling (80 ms) and scroll anchoring (100 ms).
        page.wait_for_timeout(135)
        if n % 10:
            continue
        finish = metrics()
        elapsed = finish['TaskDuration'] - start['TaskDuration']
        recalcs = finish['RecalcStyleCount'] - start['RecalcStyleCount']
        snapshot = page.evaluate("""() => ({
            cards: document.querySelectorAll('[data-ac-card]').length,
            elements: document.getElementsByTagName('*').length,
            columns: new Set([...document.querySelectorAll('[data-ac-card]')]
                .map(card => Math.round(card.getBoundingClientRect().x))).size,
            overflow: document.documentElement.scrollWidth > innerWidth
        })""")
        if snapshot['cards'] != n * 10 or snapshot['overflow'] or snapshot['columns'] != 2:
            raise RuntimeError((site, n, snapshot))
        if n in (10, 30, 50):
            result['checkpoints'].append(dict(snapshot, page=n,
                style_recalcs_per_page=round(recalcs / (n - previous), 1),
                js_heap_mib=round(finish['JSHeapUsedSize'] / 1048576, 2),
                task_ms_per_page=round(elapsed * 1000 / (n - previous), 2)))
        start, previous = metrics(), n
    if len(requests) != len(pages) or set(requests) != set(pages):
        raise RuntimeError((site, 'duplicate or missing page request', requests))
    result['requests'] = len(requests)
    if repeat_styles:
        result['imported_css'] = page.evaluate("""() => {
            const styles=[...document.querySelectorAll('style[data-ac-appended]')];
            return {sheets:styles.length, rules:styles.reduce((n,el)=>n+el.sheet.cssRules.length,0),
                characters:styles.reduce((n,el)=>n+el.textContent.length,0)};
        }""")
        cdp.send('HeapProfiler.collectGarbage')
        result['retained_js_mib'] = round(metrics()['JSHeapUsedSize'] / 1048576, 2)
    if prefetch:
        page.locator('.ac-page-nav').select_option('26')
        page.wait_for_function("document.querySelector('.ac-page-nav option').textContent.includes('26')")
    page.close()
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--extension', type=Path, default=EXTENSION)
    parser.add_argument('--landscape', action='store_true')
    parser.add_argument('--site', choices=ENGINES)
    parser.add_argument('--prefetch', action='store_true', help='Check prefetch timing and page navigation')
    parser.add_argument('--repeat-styles', action='store_true', help='Repeat a 100-rule stylesheet on pages 2–50')
    args = parser.parse_args()
    extension = args.extension.resolve()
    version = json.loads((extension / 'manifest.json').read_text(encoding='utf-8'))['version']
    width, height = (1920, 1080) if args.landscape else (1080, 1920)
    viewport = dict(width=width, height=height)
    with TemporaryDirectory() as profile, sync_playwright() as api:
        context = api.chromium.launch_persistent_context(
            profile, channel='chromium', headless=True, viewport=viewport,
            args=[f'--disable-extensions-except={extension}', f'--load-extension={extension}'])
        context.set_default_timeout(5000)
        try:
            if args.prefetch:
                settings = context.new_page()
                settings.goto('chrome://extensions/')
                ext = settings.locator('extensions-item').filter(has_text='Panora').first.get_attribute('id')
                settings.goto(f'chrome-extension://{ext}/options.html')
                settings.evaluate("""chrome.storage.local.set({ACSearchLocalConfig:JSON.stringify({
                    prefetchNext:true, restoreReading:true, showPageNavigator:true
                })})""")
                settings.close()
            data = {site: measure(context, site, args.prefetch, args.repeat_styles) for site in ([args.site] if args.site else ENGINES)}
            print(json.dumps(dict(version=version, viewport=viewport, prefetch=args.prefetch, engines=data), indent=2))
        finally:
            context.close()


if __name__ == '__main__':
    main()
