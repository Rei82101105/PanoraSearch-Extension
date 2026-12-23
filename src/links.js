  function webURL(value, base = location.href) {
    if (!value || value.startsWith('#')) return null;
    try {
      const url = new URL(value, base);
      return /^https?:$/.test(url.protocol) ? url : null;
    } catch { return null; }
  }

  function destination(item, link = titleLink(item)) {
    if (!link) return null;
    const direct = item.getAttribute('mu') || link.dataset.mdurl;
    if (/^https?:\/\//i.test(direct) && !direct.includes('nourl')) return webURL(direct);
    const url = webURL(link.href);
    if (!url || url.hostname !== host) return url;
    const params = url.searchParams;
    if (url.pathname === '/url') return webURL(params.get('url') || params.get('q')) || url;
    if (currentSite === 'duck') return webURL(params.get('uddg')) || url;
    if (currentSite === 'baidu_xueshu') return webURL(params.get('sc_vurl')) || url;
    if (currentSite === 'bing' && url.pathname === '/ck/a' && params.get('u')?.startsWith('a1')) {
      try {
        const raw = atob(params.get('u').slice(2).replace(/-/g,'+').replace(/_/g,'/'));
        return webURL(new TextDecoder().decode(Uint8Array.from(raw, c => c.charCodeAt(0)))) || url;
      } catch { return url; }
    }
    return url;
  }

  // 百度的 /link 只在接近视口时解析。已完成的缓存不持有结果节点。
  const redirects = new Map();
  const pendingLinks = new Map();
  const redirectQueue = new Set();
  const redirectJobs = new Map();
  let redirectSearch, redirectSuspended = false;
  const nearView = currentSite === 'baidu' && !standalone ? new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (isIntersecting && pendingLinks.has(target)) redirectQueue.add(target);
      else redirectQueue.delete(target);
    }
    resolveLinks();
  }, {rootMargin:'500px'}) : null;

  function forgetRedirect(link) {
    nearView.unobserve(link);
    redirectQueue.delete(link);
    pendingLinks.delete(link);
  }

  function syncRedirects(items) {
    if (!nearView) return;
    const reset = redirectSuspended || !config.isRedirectEnable || redirectSearch !== location.href;
    if (reset) {
      nearView.disconnect();
      redirectQueue.clear();
      pendingLinks.clear();
      redirects.clear();
      redirectSearch = location.href;
    } else if (pendingLinks.size) {
      const active = new Set(items);
      for (const [link,{item,href}] of pendingLinks) {
        if (!active.has(item) || !item.contains(link) || link.href !== href || titleLink(item) !== link)
          forgetRedirect(link);
      }
    }
    for (const [href,job] of redirectJobs) {
      for (const link of job.links) if (!pendingLinks.has(link)) job.links.delete(link);
      if (job.links.size) continue;
      // 先摘除任务。油猴可能同步触发 onabort，也可能在取消后才回传旧结果。
      redirectJobs.delete(href);
      job.request?.abort?.();
    }
    if (!reset) resolveLinks();
  }

  if (nearView) {
    window.addEventListener('pagehide', () => {
      redirectSuspended = true;
      syncRedirects([]);
    });
    window.addEventListener('pageshow', () => { redirectSuspended = false; });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) resolveLinks(); });
  }

  function applyRedirect(link, href, target) {
    const entry = pendingLinks.get(link);
    if (entry?.href !== href) return;
    forgetRedirect(link);
    if (!target || !config.isRedirectEnable || redirectSearch !== location.href ||
        !link.isConnected || link.href !== href || !entry.item.contains(link) ||
        titleLink(entry.item) !== link || destination(entry.item,link)?.href !== href) return;
    link.href = target;
    scheduleUpdate();
  }

  function startRedirect(href, link) {
    const job = {links:new Set([link])};
    redirectJobs.set(href,job);
    function finish(resp) {
      if (redirectJobs.get(href) !== job) return;
      redirectJobs.delete(href);
      const url = resp && !(resp.status >= 400) &&
        webURL(resp.responseText?.match(/URL=['"](https?:\/\/[^'"]+)/i)?.[1] || resp.finalUrl);
      const target = url && url.hostname !== host ? url.href : null;
      // 失败不主动重试。冷却结束后，下次刷新结果或重新启用时才可重试。
      redirects.set(href,{target,until:target ? Infinity : Date.now()+30000});
      if (redirects.size > 300) redirects.delete(redirects.keys().next().value);
      for (const member of job.links) applyRedirect(member,href,target);
      job.links.clear();
      queueMicrotask(resolveLinks);
    }
    const fail = () => finish(null);
    try {
      job.request = platform.xhr({url:href, method:'GET', timeout:8000, onerror:fail,
        onabort:fail, ontimeout:fail, onload:finish});
    } catch { fail(); }
  }

  function resolveLinks() {
    if (!config.isRedirectEnable || redirectSuspended || redirectSearch !== location.href ||
        (config.pauseWhenHidden && document.hidden)) return;
    for (const link of redirectQueue) {
      const href = pendingLinks.get(link)?.href;
      if (!href || !link.isConnected || link.href !== href) {
        forgetRedirect(link);
        continue;
      }
      const job = redirectJobs.get(href);
      const cached = redirects.get(href);
      if (!job && !cached && redirectJobs.size >= 4) continue;
      redirectQueue.delete(link);
      nearView.unobserve(link);
      if (cached) applyRedirect(link,href,cached.target);
      else if (job) job.links.add(link);
      else startRedirect(href,link);
    }
  }

  function cleanLink(item, link, url) {
    if (currentSite === 'duck' && config.duck_optimizeDuck) link.target = '_blank';
    if (!config.isRedirectEnable) return;
    if (url.href !== link.href && url.hostname !== host) link.href = url.href;
    if (currentSite === 'google') link.removeAttribute('onmousedown');
    if (!nearView || redirectSuspended || url.origin !== location.origin || url.pathname !== '/link' ||
        pendingLinks.has(link)) return;
    const cached = redirects.get(url.href);
    if (cached && !cached.target) {
      if (cached.until > Date.now()) return;
      redirects.delete(url.href);
    }
    pendingLinks.set(link,{item,href:url.href});
    nearView.observe(link);
  }

  function domainFor(item, url) {
    if (url.hostname !== host) return url.hostname;
    const cite = item.querySelector('cite,.result__url__domain,.c-showurl');
    const match = cite?.textContent.match(/(?:[\w-]+\.)+[a-z]{2,}/i);
    return match ? match[0].toLowerCase() : '';
  }

  function normalizeDomain(value) {
    const input = value.trim().toLowerCase().replace(/\.$/, '');
    const domain = input.replace(/^\*\./,'');
    const url = webURL(/^https?:\/\//.test(domain) ? domain : 'https://' + domain);
    if (!url || url.username || url.password || !/^(?:[a-z0-9-]+\.)+[a-z0-9-]+$/.test(url.hostname)) return '';
    return (input.startsWith('*.') ? '*.' : '') + url.hostname;
  }

  function saveBlocks(list) {
    blockList = [...new Set(list)];
    platform.setValue(BLOCK_KEY, JSON.stringify(blockList));
    revealed = new WeakMap();
    refresh();
    panel?.renderBlocks();
  }

  let undoNotice, undoTimer;
  function blockDomain(domain) {
    if (blockList.includes(domain)) return;
    saveBlocks([...blockList, domain]);
    showUndo('已拦截 ' + domain, () => {
      if (blockList.includes(domain)) saveBlocks(blockList.filter(d => d !== domain));
    });
  }

  function showUndo(message, undo) {
    clearTimeout(undoTimer);
    undoNotice?.remove();
    const notice = undoNotice = element('div','ac-undo');
    notice.setAttribute('role','status');
    notice.append(element('span','',message), button('撤销', () => {
      notice.remove();
      undo();
    }));
    document.body.append(notice);
    undoTimer = setTimeout(() => notice.remove(), 8000);
  }

  function siteSearchURL(domain) {
    const params = new URLSearchParams(location.search);
    const query = params.get('wd') || params.get('word') || params.get('q') || '';
    const baidu = currentSite === 'baidu';
    const url = new URL(baidu ? '/s' : '/search', location.origin);
    const words = query.replace(/(^|\s)-?site:\S+/gi, '$1').trim();
    url.searchParams.set(baidu ? 'wd' : 'q', ('site:' + domain + ' ' + words).trim());
    return url.href;
  }

  let activeActions;
  function openResultActions(trigger, item) {
    if (activeActions?.trigger === trigger) return activeActions.close();
    activeActions?.close();
    const url = destination(item);
    if (!url) return;
    const domain = domainFor(item, url);
    const menu = element('div','ac-result-actions');
    const events = new AbortController();
    const close = () => {
      events.abort();
      menu.remove();
      trigger.setAttribute('aria-expanded','false');
      activeActions = null;
    };
    activeActions = { trigger, close, item, href:url.href, search:location.href };
    trigger.setAttribute('aria-expanded','true');
    const copy = button('复制真实链接', async () => {
      try {
        await navigator.clipboard.writeText(url.href);
        copy.textContent = '已复制';
      } catch {
        const field = element('input');
        field.readOnly = true;
        field.value = url.href;
        field.setAttribute('aria-label','请手动复制链接');
        copy.replaceWith(field);
        field.select();
      }
    });
    if (['/url','/link','/ck/a'].includes(url.pathname) &&
        (url.hostname === host || /\.(?:baidu|bing)\.com$/.test(url.hostname))) {
      copy.disabled = true;
      copy.textContent = '尚未解析真实链接';
    }
    if (domain) menu.append(element('div','ac-action-domain',domain));
    menu.append(copy);
    if (domain) {
      const search = element('a','','搜索该站点');
      search.href = siteSearchURL(domain);
      search.title = domain;
      if (config.openResultsInNewTab) { search.target = '_blank'; search.rel = 'noopener'; }
      search.onclick = close;
      menu.append(search);
      if (primaryEngine) {
        menu.append(button('本次隐藏该站', () => { close(); changeFilter(domain,true); }));
        if (mutedSites.size) menu.append(button('恢复本次隐藏的站点', () => { close(); changeFilter(null,false); }));
      }
      if (config.isBlockEnable && config.isBlockBtnDisplay) {
        menu.append(button('拦截该域名', () => { close(); blockDomain(domain); }));
      }
    }
    document.body.append(menu);
    const rect = trigger.getBoundingClientRect();
    menu.style.left = Math.max(6, Math.min(rect.left, innerWidth - menu.offsetWidth - 6)) + 'px';
    const top = rect.bottom + menu.offsetHeight + 10 < innerHeight ? rect.bottom + 4 : rect.top - menu.offsetHeight - 4;
    menu.style.top = Math.max(6, Math.min(top,innerHeight - menu.offsetHeight - 6)) + 'px';
    const options = {signal: events.signal, capture:true};
    const outside = e => { if (!menu.contains(e.target) && !trigger.contains(e.target)) close(); };
    document.addEventListener('pointerdown', outside, options);
    document.addEventListener('focusin', outside, options);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { close(); trigger.focus({preventScroll:true}); }
    }, options);
    window.addEventListener('resize', close, options);
    window.addEventListener('scroll', e => { if (e.target === window || !menu.contains(e.target)) close(); }, options);
    menu.querySelector('button:enabled,a')?.focus({preventScroll:true});
  }

  const originalTargets = new Map();
  function restoreResultTarget(link) {
    const target = originalTargets.get(link);
    if (link.target === '_blank') {
      if (target == null) link.removeAttribute('target');
      else link.target = target;
    }
    originalTargets.delete(link);
  }

  function updateResultActions(item, link, blocked) {
    link.toggleAttribute('data-ac-title', config.dimVisitedLinks);
    if (config.openResultsInNewTab && link.target !== '_blank' && !link.hasAttribute('download')) {
      originalTargets.set(link,link.getAttribute('target'));
      link.target = '_blank';
    }
    const old = item.querySelector('.ac-result-trigger');
    if (!config.showResultActions || blocked || currentSite === 'baidu' && !baiduReady) {
      old?.remove();
      return;
    }
    if (old) return;
    const trigger = button('•••', e => {
      e.preventDefault();
      e.stopPropagation();
      openResultActions(trigger,item);
    }, 'ac-action ac-result-trigger');
    trigger.setAttribute('aria-label','结果操作');
    trigger.setAttribute('aria-expanded','false');
    trigger.title = '结果操作';
    if (currentSite === 'baidu') baiduMeta(item).append(trigger);
    else if (link.closest('h2,h3')) link.after(trigger);
    else (link.closest('.yuRUbf,.b8lM7') || link).after(trigger);
  }

  function clearResultUI(item) {
    item.removeAttribute('data-ac-hidden');
    item.removeAttribute('data-ac-folded');
    item.querySelectorAll('.ac-counter,.ac-block-btn,.ac-result-trigger,.ac-card-meta,.ac-block-show')
      .forEach(el => el.remove());
    item.querySelectorAll('[data-ac-title]').forEach(el => el.removeAttribute('data-ac-title'));
  }

  function resultHeading(item) {
    const rich = richSelector[currentSite];
    const headings = [...item.querySelectorAll('h2,h3')].filter(el => !rich || !el.closest(rich));
    return headings.find(el => !el.matches('.bNg8Rb,.Uo8X3b')) || headings[0];
  }

  function findBaiduMeta(item) {
    const metas = [...item.querySelectorAll('.ac-card-meta')];
    for (const extra of metas.slice(1)) extra.remove();
    return metas[0] || null;
  }
  function baiduMeta(item) {
    let meta = findBaiduMeta(item);
    if (meta) return meta;
    meta = element('span', 'ac-card-meta');
    const heading = resultHeading(item);
    const anchor = heading?.closest('a');
    if (anchor && item.contains(anchor) && anchor !== item) anchor.after(meta);
    else if (heading && !anchor) heading.append(meta);
    else item.prepend(meta);
    return meta;
  }
  let revealed = new WeakMap();
  function filterResult(item, domain, rules, href) {
    const muted = mutedSites.has(domain);
    const blocked = muted || !!(config.isBlockEnable && domain && revealed.get(item) !== href &&
      matchesDomain(rules,domain));
    const folded = blocked && !muted && !config.isBlockResultDisplay;
    item.toggleAttribute('data-ac-hidden',blocked && !folded);
    item.toggleAttribute('data-ac-folded',folded);
    if (currentSite === 'baidu' && !baiduReady) return !!blocked;
    const note = item.querySelector(':scope > .ac-block-show');
    if (folded) {
      if (note?.dataset.domain !== domain) {
        note?.remove();
        const row = element('div', 'ac-block-show', '已拦截 ' + domain);
        row.dataset.domain = domain;
        row.append(button('显示一次', () => { revealed.set(item,destination(item)?.href); refresh(); }, 'ac-action'));
        item.prepend(row);
      }
    } else note?.remove();
    const old = item.querySelector('.ac-block-btn');
    if (!domain || !config.isBlockEnable || !config.isBlockBtnDisplay || config.showResultActions || blocked) {
      old?.remove();
    } else if (old?.dataset.domain !== domain) {
      old?.remove();
      const btn = button('拦截', e => {
        e.preventDefault();
        e.stopPropagation();
        blockDomain(domain);
      }, 'ac-action ac-block-btn');
      btn.dataset.domain = domain;
      btn.title = '拦截 ' + domain;
      if (currentSite === 'baidu') {
        baiduMeta(item).prepend(btn);
      } else {
        const heading = resultHeading(item);
        const anchor = heading?.closest('a');
        const titleWrap = anchor?.closest('.V9tjod');
        const titleBlock = titleWrap && (titleWrap.closest('.yuRUbf') || titleWrap.closest('.b8lM7') || titleWrap);
        if (anchor?.contains(heading)) heading.append(btn);
        else if (titleBlock) titleBlock.after(btn);
        else if (anchor) anchor.after(btn);
        else (heading || item).append(btn);
      }
    }
    return !!blocked;
  }
