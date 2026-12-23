  const $ = {
    safeRemoveAd(selector) {
      document.querySelectorAll(selector).forEach(el => el.remove());
    },
    safeRemoveXpath(path) {
      const matches = document.evaluate(path, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
      for (let i = 0; i < matches.snapshotLength; i++) matches.snapshotItem(i).remove();
    },
  };
  function removeBaiduAd() {
    $.safeRemoveXpath('id("content_right")/div[./a[starts-with(text(),"广告")]]');
    $.safeRemoveXpath('id("content_left")/div[./span[contains(@class,"tuiguang") or contains(@class,"brand")][contains(text(),"广告")]]');
    $.safeRemoveXpath('id("content_left")/div[./a[text()="广告"]]');
    $.safeRemoveXpath('id("content_right")/br');
    $.safeRemoveXpath('id("content_left")/div[contains(@class,"_rs")]');
  }

  function removeGoogleAd() {
    $.safeRemoveAd('#bottomads');
    $.safeRemoveAd('div[aria-label="广告"]');
    $.safeRemoveAd('div[aria-label="Ads"]');
  }

  function removeBingAd() {
    $.safeRemoveAd('.b_ad');
    $.safeRemoveXpath('id("b_results")/li[./div[@class="ad_fls"]]');
    const adList = [...document.querySelectorAll('#b_results p')].filter(bingAdParagraph);
    adList.forEach(p => p.closest('li')?.remove());
  }

  function bingAdParagraph(p) {
    // 部分 Bing 广告只在 ::before 中提供图标标记。
    const checkUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADoAAAALCAYAAAAunZ4gAAAAAXNSR0IArs4c6QAAAl5JREFUSEvlVrtuE0EUPXdW8lqWgA8A8QHJByBBTZDShiiUSMmu3FhRSB9IPgAKd7t2T2SgjAw9rz5AD/kBQLLWtnYOuquZ1cTYMpQGV+ur2fs459wzK/hPfuLnTJJkS0ReBHOfZln2YJVw6HQ6V4uiOAPwLM/zl2Hv1aDtdvu6tfYdyUd6IPjfz/P8ZFWGXTpomqa3RGRAcjvLso/hYDo0ySHJ1wAOAXwHcE/P+cQicsfH4zj+MplMzkheANjRXCTvK4BaB4DmuRbm8cACuAngqzHmtntP634DsK4xkrskj11/teLSNH2utUTknKTWezKXUX0xSZIjEamSkHzsmQyaeK9S1nMANprN5uZ4PM70vIur9J8qCCR7InIx7zzJz5rb1VuL4zh1cnvj45pfRPYUFJKVqnS1ABxoXa3pJarPWleBsNbecO/sLhzUsxiiq0xEUfTBMbqnLDr2e8q+iPSstdU+eOZFZJ/kibXWN75ljDloNBqbRVHcdT5QqyJQzKX8xpiHZVm+8usUEhH6iH9WUJdKd94OesSNMYfW2iGAuhEAPQDbypxffAfQ0BizX5al7nU9qGei2+3+CNVD8q1jbjCbP4qieYOuzRqkk22lqqWDOsft+93zzRhjVBZ9Z1ReQkfGmA1laJF0HdO/MarnSQ5UAVpTmW61Wjuj0eg0UECVn6SXbmWQYY/eBxRMa+2nv5Kul4Yus0hlxtWyBw78U0TW/8SMZnau3q3pdHpFQXOmc0m+Qbw2o/Am8OADOA7707g3IwDnzmMWm9GiK2T26lmVq2a2z/qD4V8f9BciyTQqHtmLjAAAAABJRU5ErkJggg==';
    return getComputedStyle(p, '::before').getPropertyValue('content').includes(checkUrl);
  }

  // 新页只检查即将插入的结果。命中广告时沿用整页清理规则。
  function mayContainAds(items) {
    const selector = {
      bing: '.b_ad,div.ad_fls',
      baidu: 'div[class*="_rs"],span[class*="tuiguang"],span[class*="brand"]',
      google: '#bottomads,div[aria-label="广告"],div[aria-label="Ads"]',
    }[currentSite];
    return items.some(item => item.matches(selector) || item.querySelector(selector) ||
      currentSite === 'baidu' && [...item.querySelectorAll(':scope > a')].some(a => a.textContent === '广告') ||
      currentSite === 'bing' && [...item.querySelectorAll('p')].some(bingAdParagraph));
  }

  const AD_REMOVERS = {
    baidu: removeBaiduAd, google: removeGoogleAd, bing: removeBingAd,
    duck: () => $.safeRemoveAd('#react-layout [data-layout="ad"], .js-sidebar-ads'),
  };

  // 布局、拦截和分页共用同一套结果边界，避免把列表的内部链接当成独立结果。
  const SITES = {
    baidu: {
      name: '百度', root: '#content_left', item: '.c-container, .result',
      shell: '#wrapper_wrapper, #wrapper, #container', side: '#content_right',
      next: '#page a', navigation: '#page',
    },
    google: {
      name: 'Google', root: '#rso, [data-micp-id="rso"]',
      item: '.MjjYud, .g, .A6K0A, .vt6azd, .Ww4FFb, [data-sokoban-container]',
      shell: '#main, #cnt, #rcnt, #center_col, #search, #rso, #ires, .col, .srg',
      side: '#rhs', next: 'a#pnnext, a[rel="next"], a[aria-label="Next page"], a[aria-label="下一页"]',
      navigation: '#navcnt, #botstuff [role="navigation"]',
    },
    bing: {
      name: 'Bing', root: '#b_results', item: 'li.b_algo',
      shell: '#b_content, #b_content > main', side: '#b_context, #b_content > aside',
      next: 'a.sb_pagN, .b_pag a[rel=next]', navigation: 'li.b_pag',
    },
    duck: {
      name: 'DuckDuckGo', root: '#react-layout .react-results--main:has(li h2), #react-layout ol:has(> li h2), #links',
      item: 'li:has(h2), .result:not(.result--more)',
      shell: '#web_content_wrapper, .cw, #react-layout, .react-results--main, section[data-area="main"]',
      side: '.results--sidebar, section[data-area="sidebar"]',
      next: '.result--more a, a.result--more, #links a[rel=next]',
      more: '#more-results, button[data-testid="more-results"], button.result--more, .result--more button, #react-layout button:has([data-testid="more-results"])',
    },
    baidu_xueshu: {
      name: '百度学术', root: '#content_left', item: '.result',
      shell: '#container, #wrapper', side: '#content_right', next: '#page a', navigation: '#page',
    },
    google_scholar: {
      name: 'Google 学术', root: '#gs_res_ccl_mid', item: '.gs_r',
      shell: '#gs_bdy, #gs_bdy_ccl, #gs_res_ccl', next: 'a:has(.gs_ico_nav_next)', navigation: '#gs_n',
    },
  };
  const host = location.hostname;
  const standalone = !!platform.optionsEngine;
  const currentSite = platform.optionsEngine || (host === 'xueshu.baidu.com' ? 'baidu_xueshu'
    : host.startsWith('scholar.google.') ? 'google_scholar'
    : host.endsWith('.baidu.com') ? 'baidu'
    : host.endsWith('.bing.com') ? 'bing'
    : host === 'duckduckgo.com' ? 'duck'
    : host.includes('.google.') ? 'google' : '');
  const site = SITES[currentSite];
  if (!site) return;
  if (!standalone && currentSite === 'google') {
    const params = new URLSearchParams(location.search);
    if (['isch','vid'].includes(params.get('tbm')) || ['2','7'].includes(params.get('udm'))) return;
  }

  const pauseKey = 'PanoraSearch.pauseOnce';
  try {
    if (sessionStorage.getItem(pauseKey) === '1') {
      sessionStorage.removeItem(pauseKey);
      if (performance.getEntriesByType('navigation')[0]?.type === 'reload') {
        platform.registerMenu?.('重新启用 Panora', () => location.reload());
        platform.onAction?.(action => {
          if (action === 'pause') setTimeout(() => location.reload(),0);
          return {engine:site.name,paused:true};
        });
        return;
      }
    }
  } catch { /* 拒绝会话存储时仍可使用普通搜索功能。 */ }
