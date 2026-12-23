"""Opt-in public search test with a real unpacked extension and an isolated profile."""
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeout

EXTENSION = Path(__file__).resolve().parents[1] / 'dist' / 'chromium'
URLS = {
    'bing':'https://www.bing.com/search?q=css+grid',
    'google':'https://www.google.com/search?q=css+grid',
    'baidu':'https://www.baidu.com/s?wd=css%20grid',
}


def check(context, site):
    page = context.new_page()
    try:
        page.goto(URLS[site],wait_until='commit',timeout=20000)
        page.wait_for_function("""() => performance.now() > 3000 &&
            document.querySelector('[data-ac-card]')""",timeout=12000)
        for width,height,expected in [(1080,1920,2),(675,1200,1),(1600,900,2)]:
            page.set_viewport_size(dict(width=width,height=height))
            page.wait_for_timeout(500)
            # Bing may reload when the viewport switches between phone and desktop widths.
            # Wait for the new document and check the same tab after navigation.
            page.wait_for_function("""() => document.readyState !== 'loading' &&
                !!document.querySelector('[data-ac-card]')""", timeout=10000)
            info = page.evaluate("""() => {
                const cards=[...document.querySelectorAll('[data-ac-card]')].filter(n=>n.getClientRects().length);
                const columns = new Set(cards.map(el=>Math.round(el.getBoundingClientRect().left))).size;
                return {cards:cards.length, columns, overflow:document.documentElement.scrollWidth-innerWidth};
            }""")
            print(site,width,height,info,flush=True)
            if info['columns'] != expected or info['overflow'] > 1:
                return False
        return True
    except PlaywrightTimeout:
        print(site,'no results, verification page or timeout',page.url.split('?')[0],flush=True)
        return False
    except Exception as error:
        print(site,str(error)[:180],flush=True)
        return False
    finally:
        page.close()


if __name__ == '__main__':
    selected = sys.argv[1:] or ['bing']
    if any(site not in URLS for site in selected):
        sys.exit('Select bing, google or baidu.')
    if not (EXTENSION / 'manifest.json').is_file():
        sys.exit('Run node tools/build.mjs first.')
    with TemporaryDirectory() as profile, sync_playwright() as pw:
        context = pw.chromium.launch_persistent_context(
            profile,channel='chromium',headless=True,viewport={'width':1080,'height':1920},
            args=[f'--disable-extensions-except={EXTENSION}',f'--load-extension={EXTENSION}'])
        try:
            failed = [site for site in selected if not check(context,site)]
        finally:
            context.close()
    if failed:
        sys.exit(f'Failed or unavailable: {failed}')
