  let pageObserver, updateTimer, headerTimer, deferredUpdate, resizeTimer, deferredStyle;
  function pauseUpdates() {
    return config.pauseWhenHidden && document.hidden && pager?.search === location.href &&
      pager.root?.isConnected;
  }

  function clearUpdates() {
    clearTimeout(updateTimer);
    clearTimeout(headerTimer);
    clearTimeout(resizeTimer);
    updateTimer = headerTimer = resizeTimer = null;
  }

  function deferUpdate() {
    clearUpdates();
    deferredUpdate = true;
  }

  // 媒体查询负责换列。窗口缩放不需要重新清理链接和建立翻页索引。
  function scheduleViewportUpdate() {
    if (pauseUpdates()) return deferUpdate();
    if (resizeTimer || updateTimer) return;
    resizeTimer = setTimeout(() => {
      resizeTimer = null;
      if (pauseUpdates()) return deferUpdate();
      const root = resultRoot();
      if (pager?.search !== location.href || root !== pager.root) return refresh();
      if (root && config.adsStyleMode && currentSite === 'baidu') {
        fitBaiduSidebar(root);
        markBaiduHeader(true);
      }
      panel?.updateHint();
      schedulePageNavigator();
      checkFill();
    }, 80);
  }
  function scheduleHeaderUpdate() {
    if (updateTimer || headerTimer) return;
    headerTimer = setTimeout(() => {
      headerTimer = null;
      if (pauseUpdates()) return deferUpdate();
      markBaiduHeader(layoutMarks.size > 0);
    }, 80);
  }
  function scheduleUpdate() {
    if (pauseUpdates()) return deferUpdate();
    if (updateTimer) return;
    clearTimeout(headerTimer);
    headerTimer = null;
    updateTimer = setTimeout(() => { updateTimer = null; refresh(); }, 80);
  }

  function refresh() {
    if (standalone) return;
    if (pauseUpdates()) return deferUpdate();
    clearUpdates();
    if (deferredStyle) {
      applyStyles();
      deferredStyle = false;
    }
    if (deferredUpdate) {
      // 休眠期间占位模块可能已填充，先重新允许测量。
      for (const [node,type] of layoutMarks) if (type === 'empty') node.removeAttribute('data-ac-empty');
      if (currentSite === 'baidu') scannedBaiduRoot = null;
      deferredUpdate = false;
    }
    const root = resultRoot();
    if (pager?.root !== root || pager?.search !== location.href) resetPager(root);
    syncBaiduTools();
    settingsButton.box.hidden = !config.showSettingsButton;
    updateTopButton();
    if (root && config.isAdsEnable) AD_REMOVERS[currentSite]?.();
    const items = results(root);
    // 有些页面先放入带标题的来源，再给外层添加 AI 或知识模块标记。
    // 清理已转为来源的卡片，避免保留序号、拦截操作或隐藏状态。
    if (pager.items) {
      const current = new Set(items);
      for (const old of pager.items) {
        if (old.isConnected && !current.has(old)) clearResultUI(old);
      }
    }
    pager.items = items;
    syncSiteFilters(root);
    markLayout(root, items);
    if (syncModules(root, items)) markLayout(root, items);
    updateBingHeader();
    arrangeButtons();
    panel?.updateHint();
    pager.first = items[0];
    pager.keys = new Set();
    if (activeActions && (!activeActions.trigger.isConnected || !config.showResultActions ||
        activeActions.search !== location.href || activeActions.href !== destination(activeActions.item)?.href)) {
      activeActions.close();
    }
    syncRedirects(items);
    processResults(items, false);
    if (!items.length) return;
    if (pager.nativeCount != null && items.length !== pager.nativeCount) {
      clearTimeout(pager.timeout);
      pager.pending = pager.failed = false;
      pager.nativeCount = null;
      clearStatus(pager);
    }
    updatePaging(pager);
    checkFill();
  }

  function processResults(items, append) {
    const staleTargets = append ? null : new Set(originalTargets.keys());
    const rules = domainRules();
    let number = append ? pager.visibleCount : 0;
    for (const item of items) {
      const link = titleLink(item);
      const url = destination(item, link);
      if (!link || !url) continue;
      if (config.isAutopage) pager.keys.add(resultKey(url));
      cleanLink(item, link, url);
      const domain = domainFor(item, url);
      const blocked = filterResult(item, domain, rules, url.href);
      if (config.openResultsInNewTab && !link.hasAttribute('download')) staleTargets?.delete(link);
      updateResultActions(item, link, blocked);
      updateCounter(item, blocked || item.closest('[data-ac-module-hidden]') ? 0 : ++number);
    }
    staleTargets?.forEach(restoreResultTarget);
    pager.visibleCount = number;
    pager.last = items.at(-1);
  }

  // 只在结果尾部追加，保留已建立的去重索引、序号和链接原始打开方式。
  // 模块折叠或原站同时更新时，需要重新核对整页的结果顺序和可见性。
  function canAppend(state, tail) {
    return primaryEngine && !updateTimer && !deferredUpdate && state.last?.isConnected &&
      (!tail || !!(state.last.compareDocumentPosition(tail) & Node.DOCUMENT_POSITION_FOLLOWING)) &&
      (!config.adsStyleMode || layoutMarks.get(state.root) === 'grid');
  }

  function refreshAppended(state, items) {
    if (hasWatchedModule(items) || (config.isAdsEnable && mayContainAds(items))) return refresh();
    appendLayout(items);
    pager.items.push(...items);
    processResults(items, true);
    updatePaging(state, true);
    checkFill();
    // 仅消化本次同步插入、链接清理和分页控件产生的记录。其他脚本随后产生的变更仍会通知。
    pageObserver.takeRecords();
  }

  // 以最靠近视口中线的一行标题为阅读锚点。只在重排时校正，不干扰普通滚动。
  let reading, readingTimer;
  const visibleCards = new Set();
  const readingObserver = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (isIntersecting && layoutMarks.get(target) === 'card') visibleCards.add(target);
      else visibleCards.delete(target);
    }
  });
  function captureReading() {
    if (scrollY < 100 || !pager?.root) return null;
    let best, distance = Infinity;
    // 滚动停止后仅测量可见标题。刚跳页时观察器可能还没更新，再回退到完整列表。
    function measure(item) {
      const title = item.querySelector('h2,h3') || item;
      const rect = title.getBoundingClientRect();
      if (!rect.height || rect.bottom < 0 || rect.top > innerHeight) return;
      const d = Math.abs(rect.top + rect.height/2 - innerHeight/2);
      if (d < distance) {
        best = {title, y:rect.top, height:innerHeight, url:location.href};
        distance = d;
      }
    }
    visibleCards.forEach(measure);
    if (!best) pager.root.querySelectorAll('[data-ac-card]').forEach(measure);
    return best;
  }
  function preserveReading(anchor) {
    if (!anchor?.title.isConnected || anchor.url !== location.href) return;
    const rect = anchor.title.getBoundingClientRect();
    // 横竖屏切换时让正在读的标题保持在视口中的相对位置。
    const target = anchor.y * innerHeight / Math.max(1,anchor.height);
    if (rect.height && Math.abs(rect.top-target) > 1)
      window.scrollBy({top:rect.top-target,behavior:'instant'});
  }
  function rememberReading() {
    clearTimeout(readingTimer);
    readingTimer = setTimeout(() => { reading = captureReading(); },100);
  }

  function chooseLayout(mode) {
    if (config.rememberLayout) {
      const source = ownProfile() ? preferences.engineSettings[currentSite].values : preferences;
      applyConfig({...config,windowLayouts:{...source.windowLayouts,[windowClass()]:mode}});
    } else applyConfig({...config,adsStyleMode:mode});
  }

  function applyConfig(next, save = true) {
    activeActions?.close();
    const anchor = pauseUpdates() ? null : captureReading();
    const wasAuto = config.isAutopage;
    if (save) {
      const patch = Object.fromEntries(Object.entries(next).filter(([key,value]) => config[key] !== value));
      saveChanges(patch);
    } else preferences = next;
    config = activeConfig();
    if (standalone) return;
    if (wasAuto !== config.isAutopage) resetPager(resultRoot());
    if (!config.isRedirectEnable && pendingLinks.size) syncRedirects([]);
    deferredStyle = true;
    if (pauseUpdates()) return deferUpdate();
    refresh();
    resumePageRequest();
    preserveReading(anchor);
    rememberReading();
  }
