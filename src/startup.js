  function newBingPanel(root) {
    const top = currentSite === 'bing' && document.getElementById('b_topw');
    return top && !layoutMarks.has(top) && !root?.contains(top) && !top.contains(root);
  }

  // 已就位的回答可以直接换行，不必为每个段落和引用重排历史结果。
  const answerSelector = {
    bing: BING_AI,
    google: GOOGLE_SPECIAL.ai,
    baidu: BAIDU_SPECIAL.ai,
  }[currentSite];
  function streamingText(records) {
    return answerSelector && records?.length && records.every(r => {
      if (r.type !== 'childList') return false;
      const answer = r.target.closest?.(answerSelector);
      // 折叠中的回答在展开时会重新测量，内部也可能没有布局标记。
      if (answer?.closest('[data-ac-module-hidden]')) return true;
      if (!answer || r.target.closest('[data-ac-empty]')) return false;
      return answer?.closest('[data-ac-wide],[data-ac-panel]') &&
        (!watchModules || [...r.addedNodes,...r.removedNodes].every(n =>
          n.nodeType === Node.TEXT_NODE || (!n.childElementCount && n.matches?.('p,span,em,strong,code,br'))));
    });
  }

  // Bing 可能先放入占位元素，随后只修改 class/id。忽略无关动画和 Panora 自身的样式变化。
  const featureAttributes = {
    bing:['class','id'], google:['data-attrid','aria-label'], baidu:['tpl','data-tpl'],
  }[currentSite] || [];
  function relevantChanges(records) {
    if (currentSite !== 'bing') return records;
    return records.filter(r => {
      if (r.type !== 'attributes' || r.attributeName === 'href') return true;
      if (r.attributeName === 'id') return (r.oldValue === 'GenAIOverviewCard') !== (r.target.id === 'GenAIOverviewCard');
      const before = /(?:^|\s)(?:cht_root|cht_ans_root|copans_ttl)(?:\s|$)/.test(r.oldValue);
      return before !== r.target.matches('.cht_root,.cht_ans_root,.copans_ttl');
    });
  }

  function newFeature(records) {
    const selector = currentSite === 'google' ? googleBlocks :
      currentSite === 'baidu' ? BAIDU_SPECIAL.ai + ',' + richSelector.baidu :
      currentSite === 'bing' ? BING_AI + ',.copans_ttl' : answerSelector;
    return selector && records?.some(r => {
      if (r.type === 'attributes') {
        if (r.attributeName === 'href') return false;
        if (currentSite === 'bing') return true; // 已经由 relevantChanges 过滤
        if (currentSite === 'baidu') return !!r.target.closest('#content_left,#content_top');
        return currentSite === 'google' && r.target.closest('#search,#center_col,#rso,[data-micp-id="rso"]') &&
          (r.target.matches(googleBlocks) || r.attributeName === 'data-attrid');
      }
      if (currentSite === 'google' && !r.target.closest?.('#search,#center_col,#rso,[data-micp-id="rso"]')) return false;
      return [...r.addedNodes].some(n => n.matches?.(selector) || n.querySelector?.(selector));
    });
  }

  function init() {
    if (!standalone) style('global', GLOBAL_CSS);
    settingsButton = floating('ac-float-btn',panoraLogo(26),'Panora 设置','acSearchBtnPos','settingsPlacement',openSettings);
    topButton = floating('ac-top-btn',icon('up',20),'回到顶部','acSearchTopBtnPos','topPlacement',
      () => scrollTo({top:0, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'}));
    platform.registerMenu?.('Panora 设置', openSettings);
    platform.registerMenu?.('Panora 恢复默认设置', resetSettings);
    platform.onAction?.((action,value) => {
      if (action === 'settings') openSettings();
      else if (action === 'pause') {
        sessionStorage.setItem(pauseKey,'1');
        setTimeout(() => location.reload(),0);
      } else if (action === 'layout' && layoutModes.has(value)) {
        chooseLayout(value);
        panel?.render();
      } else if (action === 'paging' && typeof value === 'boolean') {
        applyConfig({...config,isAutopage:value});
        panel?.render();
      } else if (action !== 'state') return;
      const grid = document.querySelector('[data-ac-grid]');
      const columns = grid ? Number(getComputedStyle(grid).getPropertyValue('--ac-cols')) : 0;
      return {engine:site.name,mode:config.adsStyleMode,columns,paging:config.isAutopage,
        local:!!ownProfile(),paused:false};
    });
    platform.addChangeListener(STORAGE_KEY, (key, old, value, remote) => {
      if (!remote) return;
      applyConfig(parseConfig(value), false);
      panel?.render();
    });
    platform.addChangeListener(BLOCK_KEY, (key, old, value, remote) => {
      if (!remote) return;
      blockList = parseBlocks(value);
      revealed = new WeakMap();
      refresh();
      panel?.renderBlocks();
    });
    if (standalone) {
      openSettings();
      return;
    }
    applyStyles();
    if (currentSite === 'baidu' && document.readyState === 'complete') baiduReady = true;
    if (currentSite === 'baidu' && !baiduReady) {
      window.addEventListener('load', () => { baiduReady = true; scheduleUpdate(); }, {once:true});
    }
    initResultKeys();
    initReturnReading();
    initPageRequests();
    refresh();
    systemDark.addEventListener('change', applyStyles);
    window.addEventListener('scroll', onScroll, {passive:true});
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && config.pauseWhenHidden && (updateTimer || headerTimer || resizeTimer)) deferUpdate();
      if (!document.hidden && deferredUpdate) refresh();
      if (!document.hidden) resumePageRequest();
      if (!config.pauseWhenHidden || document.hidden || !pager?.root || !config.isAutopage) return;
      checkFill();
      checkThreshold();
    });
    window.addEventListener('resize', () => {
      // 滚回顶部后，resize 可能早于 scroll 事件送达，不能再定位到之前读过的卡片。
      if (scrollY < 100) reading = null;
      const modeChanged = config.rememberLayout && activeConfig().adsStyleMode !== config.adsStyleMode;
      if (modeChanged) {
        config = activeConfig();
        deferredStyle = true;
        refresh();
        panel?.render();
      }
      preserveReading(reading);
      rememberReading();
      settingsButton.restore();
      topButton.restore();
      arrangeButtons();
      if (!modeChanged) scheduleViewportUpdate();
    });
    window.addEventListener('popstate', scheduleUpdate);
    window.addEventListener('pageshow', event => { if (event.persisted) scheduleUpdate(); });
    const headerParts = currentSite === 'google' ? '#searchform,#tsf,.A8SBwf,.RNNXgb,#gb,#gbwa,[data-ac-head],[data-ac-gtools]' :
      currentSite === 'bing' ? '#b_header,#est_switch,[data-ac-edition],[data-ac-edition-option]' : '';
    function headerChanged(record) {
      if (record.type !== 'childList') return false;
      const insideGoogle = currentSite === 'google' && record.target.closest?.('[data-ac-head]');
      if (insideGoogle && record.target.closest('.UUbT9')) return false;
      // 吸顶时 Google 可能只替换输入框左侧图标，表单本身没有变化。
      const parts = insideGoogle ? headerParts + ',' + GOOGLE_MINI + ',[data-ac-gmini],[data-ac-gbrand]' : headerParts;
      return [...record.addedNodes, ...record.removedNodes].some(node =>
        node.nodeType === 1 && (node.matches(parts) || node.querySelector(parts)));
    }
    pageObserver = new MutationObserver(records => {
      records = relevantChanges(records);
      if (!records.length) return;
      if (pager?.search === location.href && streamingText(records)) return;
      if (records.every(r => r.target === document.body && r.type === 'childList' &&
          [...r.addedNodes,...r.removedNodes].every(n => n.matches?.('.ac-pager-status,.ac-page-nav,.ac-result-actions,.ac-undo,#ac-settings-mount')))) return;
      if (pauseUpdates()) return deferUpdate();
      // 忽略由编号和操作按钮自身造成的插入，原站移除或替换标题仍会触发更新。
      if (records.every(r => r.type === 'childList' && (r.target.matches?.('.ac-counter') ||
          (!r.removedNodes.length && [...r.addedNodes].every(n => n.matches?.(
            '.ac-counter,.ac-block-btn,.ac-result-trigger,.ac-block-show,.ac-card-meta')))))) return;
      if (currentSite === 'baidu') syncBaiduTools(records);
      // 重新测量被标为空的占位块。否则 display:none 会让后续内容永远测得零高。
      let filled = false;
      for (const record of records) {
        if (!record.addedNodes.length) continue;
        const slot = record.target.closest?.('[data-ac-empty]');
        if (slot && layoutMarks.get(slot) === 'empty') {
          slot.removeAttribute('data-ac-empty');
          filled = true;
        }
      }
      // 异步挂载结果区时，在浏览器绘制这一批节点前接管，后续零碎更新仍合并处理。
      if (primaryEngine && (config.adsStyleMode || watchModules) && newFeature(records)) {
        refresh();
        return;
      }
      if (primaryEngine && config.adsStyleMode) {
        const root = resultRoot();
        const addedBingCard = currentSite === 'bing' && root && records.some(r =>
          r.target === root && [...r.addedNodes].some(n => n.matches?.('li.b_algo,li.b_ans') && !layoutMarks.has(n)));
        if (filled || root !== pager?.root || newBingPanel(root) || addedBingCard ||
            (root && !pager.first && results(root).length)) {
          refresh();
          return;
        }
      }
      // 相关搜索会插在已有结果之间，不能等普通的 80ms 合并刷新后才收起原模块。
      if (bingRelated && records.some(r => r.target === bingRelated.root &&
          [...r.addedNodes].some(bingRelatedBlock))) {
        refresh();
        return;
      }
      if (records.some(r => r.target === document.body || pager?.root?.contains(r.target) ||
        (watchModules && (r.target.closest?.(moduleAreas[currentSite]) ||
          [...r.addedNodes,...r.removedNodes].some(n => n.matches?.(moduleAreas[currentSite])))) ||
        (currentSite === 'bing' && layoutMarks.size && (r.target.closest?.('#b_context,#b_content > aside') ||
          [...r.addedNodes].some(n => n.matches?.('#b_context,#b_content > aside')))) ||
        !pager?.root?.isConnected || pager.search !== location.href ||
        (r.target instanceof Element && (r.target.matches(site.next) ||
          r.target.closest(site.navigation || '#react-layout'))))) {
        scheduleUpdate();
      } else if (headerParts && layoutMarks.size && records.some(headerChanged)) {
        // 只在搜索组件被替换时重建标记，普通联想列表更新无需扫描结果。
        scheduleUpdate();
      } else if (currentSite === 'baidu' && layoutMarks.size && records.some(r =>
        r.type === 'childList' && (r.target.closest?.('#head') ||
          [...r.addedNodes].some(node => node.id === 'head')))) {
        // 搜索联想和工具栏重绘不需要遍历所有已翻页的卡片。
        scheduleHeaderUpdate();
      }
    });
    pageObserver.observe(document.body, {childList:true, subtree:true, attributes:true,
      attributeFilter:['href',...featureAttributes], attributeOldValue:currentSite === 'bing'});
  }

  function challengePage() {
    const challenge = document.querySelector('#b_captcha,#b_captchaContainer,#captcha-form,form[action*="/sorry/"]') ||
      /安全验证|人机验证|verify you are human/i.test(document.title);
    return challenge && !results(resultRoot()).length;
  }

  // 页面还在接收 HTML 时先加载样式并标出布局。广告清理、链接处理和翻页仍等解析完成。
  function start() {
    const loading = document.readyState === 'loading';
    if (standalone || !primaryEngine) {
      if (!loading) return init();
      document.addEventListener('DOMContentLoaded',init,{once:true});
      return;
    }
    if (!loading && !platform.startup?.details) {
      if (!platform.startup?.failed && !challengePage()) init();
      return;
    }
    let styled = false, frame = 0, firstCard;
    function preview() {
      frame = 0;
      if (!document.body) return;
      const root = resultRoot();
      const items = results(root);
      firstCard = items[0];
      if (config.adsStyleMode || layoutMarks.size || document.documentElement.hasAttribute('data-ac-layout'))
        markLayout(root,items,true);
      if (config.moduleModes?.[currentSite] || moduleMarks.size) syncModules(root,items);
    }
    function prepare(records) {
      if (records) {
        records = relevantChanges(records);
        if (!records.length) return;
      }
      if (!styled && document.head) {
        styled = true;
        style('global',GLOBAL_CSS);
        applyStyles();
        if (currentSite === 'bing' && config.adsStyleMode && location.pathname === '/search')
          document.documentElement.toggleAttribute('data-ac-layout',true);
      }
      if (!styled || !document.body) return;
      if (records?.every(r => r.target === document.head || r.target.matches?.('style[id^="ac-"]'))) return;
      if (currentSite === 'baidu') syncBaiduTools(records);
      if (!(config.adsStyleMode || config.moduleModes?.[currentSite])) return;
      if (streamingText(records)) return;
      const root = resultRoot();
      // 首次出现结果区或 AI 面板时直接标记，避免此前已排队的绘制回调读到原站布局。
      if (newFeature(records) || (config.adsStyleMode && ((root && !layoutMarks.has(root)) || newBingPanel(root) ||
          (root && !firstCard?.isConnected && root.querySelector(site.item))))) {
        cancelAnimationFrame(frame);
        preview();
        return;
      }
      if (!frame) frame = requestAnimationFrame(preview);
    }
    // Bing 等待 AI 输出时可能长时间停在 loading。此时跨屏移动和其他标签页的
    // 设置变更也要及时生效，不等 DOMContentLoaded 才开始监听。
    function updatePreview() {
      config = activeConfig();
      if (!styled) return;
      applyStyles();
      cancelAnimationFrame(frame);
      preview();
    }
    function resizePreview() {
      if (config.rememberLayout && activeConfig().adsStyleMode !== config.adsStyleMode) updatePreview();
    }
    const initialBlocks = platform.startup && platform.getValue(BLOCK_KEY);
    const unsubscribe = platform.startup && platform.addChangeListener(STORAGE_KEY, (key,old,value) => {
      preferences = parseConfig(value);
      updatePreview();
    });
    window.addEventListener('resize',resizePreview);
    const parsing = new MutationObserver(prepare);
    parsing.observe(document,{childList:true,subtree:true,attributeFilter:featureAttributes,
      attributeOldValue:currentSite === 'bing'});
    async function finish() {
      if (platform.startup?.details) await platform.startup.details;
      if (platform.startup) {
        const blocks = platform.getValue(BLOCK_KEY);
        if (blocks !== initialBlocks) blockList = parseBlocks(blocks);
        unsubscribe();
      }
      parsing.disconnect();
      window.removeEventListener('resize',resizePreview);
      cancelAnimationFrame(frame);
      // 验证页可能沿用普通搜索地址。撤销首屏预览，保留原站的验证表单。
      if (platform.startup?.failed || challengePage()) {
        config = {...config,adsStyleMode:0,moduleModes:{}};
        syncModules(null,[]);
        markLayout(null,[]);
        for (const name of ['global','site-main','visited','density','noline','dark','common-custom','site-custom'])
          style(name,'');
        baiduToolBar?.removeAttribute('data-ac-baidu-tools');
        return;
      }
      init();
    }
    prepare();
    if (loading) document.addEventListener('DOMContentLoaded',finish,{once:true});
    else finish();
  }
  start();
