  // 每个标签页只保留最近一次离开的结果位置。不保存搜索词、链接或网页内容。
  let returningToResult;
  const returnKey = 'PanoraSearch.return';
  function stopReturnReading() {
    if (!returningToResult) return;
    const {events,frame,timer} = returningToResult;
    returningToResult = null;
    if (pager?.job?.restoring) cancelPageRequest(pager);
    events.abort();
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  }

  function initReturnReading() {
    if (!primaryEngine || !window.navigation?.currentEntry) return;
    const allowed = () => config.restoreReading && config.isAutopage && config.pageMode === 'auto';
    const entryKey = () => window.navigation.currentEntry?.key;
    let clicked;
    document.addEventListener('click', event => {
      clicked = null;
      if (!allowed() || !event.isTrusted || event.button || event.ctrlKey || event.metaKey ||
          event.shiftKey || event.altKey || !pager?.root || !currentPage(pager)) return;
      const link = event.target.closest?.('a[href]');
      if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
      // 首屏由浏览器自身恢复，后续页才需要重新读取。
      const item = link.closest('[data-ac-page]');
      const page = Number(item?.dataset.acPage);
      if (item?.parentElement !== pager.root || !Number.isSafeInteger(page)) return;
      const index = [...pager.root.querySelectorAll(':scope > [data-ac-page="' + page + '"]')].indexOf(item);
      const title = item.querySelector('h2,h3') || item;
      const y = title.getBoundingClientRect().top / innerHeight;
      clicked = {entry:entryKey(),time:Date.now(),page,index,y:Math.min(1,Math.max(0,y))};
    },true);
    window.addEventListener('pagehide', event => {
      stopReturnReading();
      try {
        if (!event.persisted && allowed() && clicked && Date.now() - clicked.time < 15000)
          sessionStorage.setItem(returnKey, JSON.stringify(clicked));
      } catch { /* 会话存储被禁用时沿用浏览器行为。 */ }
      clicked = null;
    });

    let mark;
    try {
      const raw = sessionStorage.getItem(returnKey);
      if (!raw) return;
      sessionStorage.removeItem(returnKey);
      mark = JSON.parse(raw);
    } catch { return; }
    const first = initialPage();
    if (!allowed() || performance.getEntriesByType('navigation')[0]?.type !== 'back_forward' ||
        !mark?.entry || mark.entry !== entryKey() || !Number.isFinite(mark.time) ||
        Date.now() < mark.time || Date.now() - mark.time > 30 * 60000 ||
        !Number.isSafeInteger(mark.page) || mark.page <= first || mark.page > first + 4 ||
        !Number.isSafeInteger(mark.index) || mark.index < 0 || mark.index > 999 ||
        !Number.isFinite(mark.y) || mark.y < 0 || mark.y > 1) return;
    const events = new AbortController();
    returningToResult = {mark,events,url:location.href,timer:setTimeout(stopReturnReading,20000)};
    for (const type of ['pointerdown','wheel','keydown','touchstart']) {
      window.addEventListener(type, stopReturnReading, {signal:events.signal,capture:true,passive:true});
    }
  }

  // 在每次排版完成后接续，沿用当前搜索页提供的页脚、去重、错误与请求锁。
  function resumeReading() {
    const task = returningToResult;
    if (!task) return false;
    if (!task.frame) task.frame = requestAnimationFrame(() => {
      task.frame = 0;
      const {mark,url} = task;
      task.pager ??= pager;
      if (!config.restoreReading || pager !== task.pager || !currentPage(pager) || location.href !== url ||
          mark.entry !== window.navigation.currentEntry?.key || config.pageMode !== 'auto' ||
          pager.failed || document.hidden) return stopReturnReading();
      if (pager.pending) return;
      if (pager.number < mark.page) {
        if (pager.ended || pager.pages >= 5 || manualOnly(pager) || !findNext(document,url))
          return stopReturnReading();
        loadPage();
        return;
      }
      const cards = pager.root.querySelectorAll(':scope > [data-ac-page="' + mark.page + '"]');
      const item = cards[mark.index];
      if (item) preserveReading({title:item.querySelector('h2,h3') || item,
        y:mark.y * innerHeight,height:innerHeight,url});
      // 定位触发的 scroll 不应继续追加页面。
      task.frame = requestAnimationFrame(stopReturnReading);
    });
    return true;
  }
