"""Check a trusted previous unpacked build and a new local zip in one disposable profile."""
import argparse
from contextlib import contextmanager
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from test_chromium import ENGINES, results, search_url, sync_playwright


@contextmanager
def browser(api, profile, install):
    ctx = api.chromium.launch_persistent_context(profile,channel='chromium',headless=True,
        args=[f'--disable-extensions-except={install}', f'--load-extension={install}'])
    try:
        ctx.set_default_timeout(6000)
        tab = ctx.new_page()
        tab.goto('chrome://extensions/')
        extension = tab.locator('extensions-item').filter(has_text='Panora').first.get_attribute('id')
        tab.goto('chrome-extension://' + extension + '/options.html')
        tab.get_by_role('dialog').wait_for()
        yield ctx, tab, extension
    finally:
        ctx.close()


def check(previous, package):
    with TemporaryDirectory() as tmp, sync_playwright() as api:
        profile = Path(tmp)/'profile'
        install = Path(tmp)/'Panora'
        shutil.copytree(previous,install)
        with browser(api,profile,install) as (_,tab,extension):
            old = tab.evaluate('chrome.runtime.getManifest()')
            dialog = tab.get_by_role('dialog')
            dialog.locator('[data-mode="4"]').click()
            dialog.get_by_label('设置范围').select_option('site')
            dialog.locator('[data-mode="2"]').click()
            dialog.locator('nav').get_by_text('域名拦截').click()
            dialog.get_by_label('要拦截的域名').fill('site1.example')
            dialog.get_by_text('添加',exact=True).click()
            tab.wait_for_function("""async () => {
                const values=await chrome.storage.local.get(null);
                return JSON.parse(values.ACSearchLocalBlocks || '[]').includes('site1.example') &&
                    JSON.parse(values.ACSearchLocalConfig || '{}').engineSettings?.bing?.values.adsStyleMode===2;
            }""")
            tab.evaluate("""chrome.storage.local.set({acSearchBtnPos:'{"right":42,"bottom":92}',
                acSearchTopBtnPos:'{"right":42,"bottom":154}'})""")
            saved = tab.evaluate('chrome.storage.local.get(null)')
        # Install the archive into the same directory, leaving no old files behind.
        install.rename(Path(tmp)/'old')
        with ZipFile(package) as archive:
            archive.extractall(install)
        with browser(api,profile,install) as (ctx,tab,current):
            new = tab.evaluate('chrome.runtime.getManifest()')
            assert current == extension, 'Extension ID changed'
            assert tuple(map(int,old['version'].split('.'))) < tuple(map(int,new['version'].split('.')))
            assert new['permissions']==old['permissions']
            assert new['content_scripts'][0]['matches']==old['content_scripts'][0]['matches']
            assert tab.evaluate('chrome.storage.local.get(null)') == saved
            for site in ENGINES:
                page = ctx.new_page()
                page.route('**/*',lambda req:req.fulfill(body=results(site,count=20,more=None),
                    content_type='text/html; charset=utf-8') if req.request.url==search_url(site) else req.abort())
                page.goto(search_url(site))
                page.locator('.ac-block-show').wait_for()
                for w,h,cols in [(1600,900,3),(1080,1920,2),(675,1200,1),(390,844,1)]:
                    page.set_viewport_size(dict(width=w,height=h))
                    page.wait_for_function("""cols=>{
                        const cards=[...document.querySelectorAll('[data-ac-card]')];
                        return cards.length===20 && new Set(cards.map(n=>Math.round(n.getBoundingClientRect().x))).size===cols
                            && document.documentElement.scrollWidth<=innerWidth+1;
                    }""",arg=1 if site=='bing' else cols)
                page.close()
            assert tab.evaluate('chrome.storage.local.get(null)') == saved
            print(old['version_name'],'->',new['version_name'],'OK: ID, permissions, settings, blocks, positions, layouts')


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('previous',type=Path)
    parser.add_argument('package',type=Path)
    args=parser.parse_args()
    check(args.previous,args.package)
