  function markLayout(root, items, preview = false) {
    const marks = new Map();
    const bing = currentSite === 'bing';
    const top = bing && document.getElementById('b_topw');
    // Bing 可能先返回整个 AI 区域，数秒后才提供第一条普通结果。
    const shell = bing && location.pathname === '/search' && document.getElementById('b_content');
    const google = currentSite === 'google';
    const center = google && !root && config.adsStyleMode && document.getElementById('center_col');
    if (center) {
      for (const child of center.children) {
        if (googlePanel(child)) marks.set(child, 'panel');
      }
      if (marks.size) {
        for (let el = center; el && el !== document.body; el = el.parentElement) marks.set(el,'shell');
        markGoogleHeader(null,marks);
      }
    }
    const active = config.adsStyleMode && (items.length || (primaryEngine && root) || top || shell);
    if (active && root) {
      marks.set(root, 'grid');
      // 每个祖先都可能设有固定宽度或居中盒，统一放开才能让网格相对视口居中。
      for (let el = root.parentElement; el && el !== document.body; el = el.parentElement) marks.set(el, 'shell');
      markCards(items, marks);
      for (const item of items) {
        for (let el = item.parentElement; el && el !== root; el = el.parentElement) marks.set(el, 'group');
      }
      // 网格内的非卡片块占整行；零高度占位会让多列排布在这里断掉。
      const layers = [root, ...[...marks].filter(([, type]) => type === 'group').map(([node]) => node)];
      for (const layer of layers) {
        for (const child of layer.children) {
          if (marks.has(child) || child.matches(IGNORED_TAGS)) continue;
          if (!preview && !child.hasAttribute('data-ac-empty') && getComputedStyle(child).display === 'none') continue;
          // 流式返回的占位节点没有尺寸，过早标空会把稍后填入的内容也隐藏。
          marks.set(child, preview || !items.length || hasVisibleContent(child) ? 'wide' : 'empty');
        }
      }
      // Google 的影视、知识面板等常与结果网格同级，需要收进列宽并对齐。
      let branch = root;
      for (let anc = root.parentElement; anc && anc !== document.body; anc = anc.parentElement) {
        for (const sib of anc.children) {
          if (sib === branch || marks.has(sib) || sib.matches(IGNORED_TAGS)) continue;
          // Bing 顶部影视/实体杂志块内部有标签导航，不能按普通面板的控件过滤掉。
          if (currentSite === 'bing' && (sib.id === 'b_topw' || sib.classList.contains('b_results_eml'))) {
            if (preview || getComputedStyle(sib).display !== 'none' && hasVisibleContent(sib)) marks.set(sib, 'panel');
            continue;
          }
          // 百度标签栏已按搜索框计算边距，外层再套 panel 会重复缩进。
          if (currentSite === 'baidu' && (sib.matches('#s_tab') || sib.querySelector('#s_tab'))) continue;
          if ((google && googlePanel(sib)) || (!preview && isPanelBlock(sib))) marks.set(sib, 'panel');
        }
        branch = anc;
      }
      if (currentSite === 'google') markGoogleHeader(root, marks);
    }
    if (bing) {
      if (active) {
        if (!root) {
          if (shell) marks.set(shell,'shell');
          for (let el = top?.parentElement; el && el !== document.body; el = el.parentElement) marks.set(el,'shell');
        }
        if (top && !top.contains(root) && !root?.contains(top)) marks.set(top,'panel');
        markBingEdition(marks);
      }
      if (!preview) {
        markBingRelated(root, items, marks);
        markBingFeatures(marks);
      } else {
        for (const [node,type] of marks) {
          if (type === 'wide' && node.querySelector('.cht_root')) node.dataset.acBing = 'cht';
        }
      }
    }
    const earlyHeader = preview && config.adsStyleMode && (bing && location.pathname === '/search' ||
      currentSite === 'baidu' && location.pathname === '/s' && document.getElementById('head') ||
      currentSite === 'google' && location.pathname === '/search' && document.getElementById('tsf'));
    if (earlyHeader && !root && google && !marks.size) markGoogleHeader(null,marks);
    document.documentElement.toggleAttribute('data-ac-layout', !!marks.size || !!earlyHeader);
    for (const [node, type] of layoutMarks) {
      if (marks.get(node) === type) continue;
      node.removeAttribute('data-ac-' + type);
      if (type === 'card') {
        readingObserver.unobserve(node);
        visibleCards.delete(node);
      }
      if (type === 'gbrand' && node.classList.contains('ac-google-home')) node.remove();
      if (type === 'grid' && node.hasAttribute('data-ac-sidebar')) {
        node.removeAttribute('data-ac-sidebar');
        node.style.removeProperty('--ac-sidebar');
      }
    }
    applyMarks(marks);
    if (currentSite === 'baidu' && root && marks.size) fitBaiduSidebar(root);
    layoutMarks = marks;
    markBaiduHeader(!!marks.size || !!earlyHeader);
  }
  let layoutMarks = new Map();

  function markCards(items, marks) {
    for (const item of items) {
      marks.set(item, 'card');
      if (currentSite === 'baidu') markBaiduForum(item, marks);
    }
  }

  function applyMarks(marks) {
    for (const [node, type] of marks) {
      node.toggleAttribute('data-ac-' + type, true);
      if (type === 'card' && layoutMarks.get(node) !== type) readingObserver.observe(node);
    }
  }

  function appendLayout(items) {
    if (!config.adsStyleMode) return;
    const marks = new Map();
    markCards(items, marks);
    if (currentSite === 'bing') markBingFeatures(marks, true);
    applyMarks(marks);
    for (const [node,type] of marks) layoutMarks.set(node,type);
  }

  // 旧版本的「站点 CSS」实际全站共享，保留为未单独修改过的引擎的初始值。
  function siteStyle() {
    return config.siteStyles[currentSite] || { enabled: config.customStyleEnable, css: config.customStyleLess };
  }

  function applyStyles() {
    if (standalone) return;
    style('visited', config.dimVisitedLinks ? `
      html body a[data-ac-title]:visited, html body a[data-ac-title]:visited :is(h2,h3,span,em,strong) {
        color:#75727e!important;
      }
      @media(prefers-color-scheme:dark) {
        html body a[data-ac-title]:visited, html body a[data-ac-title]:visited :is(h2,h3,span,em,strong) {
          color:#aaa6b6!important;
        }
      }
    ` : '');
    pager?.status?.classList.toggle('ac-dark', config.isDarkModeEnable && systemDark.matches);
    style('site-main', layoutCSS(config.adsStyleMode));
    const density = {compact:[8,12,10,14,17,13],relaxed:[22,24,24,26,21,15]}[config.density];
    style('density', density && config.adsStyleMode ? `
      html[data-ac-layout] body [data-ac-grid]{gap:${density[0]}px ${density[1]}px!important}
      html[data-ac-layout] body [data-ac-grid] [data-ac-card]{
        padding:${density[2]}px ${density[3]}px!important}
      html[data-ac-layout] body [data-ac-card] :is(h2,h3,.t) {font-size:${density[4]}px!important}
      html[data-ac-layout] body [data-ac-card] :is(.VwiC3b,.b_caption p,.c-abstract,.content-right_8Zs40,p){
        font-size:${density[5]}px!important;line-height:1.55!important}
    ` : '');
    style('noline', config.isALineDisable ? 'a,a em{text-decoration:none!important}' : '');
    style('dark', config.isDarkModeEnable && systemDark.matches && config.adsStyleMode ? `
      html[data-ac-layout] {--ac-bing-bar:#15191f}
      html[data-ac-layout] body, html body [data-ac-shell], html body [data-ac-grid] {background:#15191f!important}
      html [data-ac-grid] [data-ac-card]{background:#20262f!important;color:#dce2ec!important}
      [data-ac-card] :is(p,span,div,cite) {color:#c6ceda!important}
      [data-ac-card] :is(a,a *,h2,h3) {color:#92beff!important}
      [data-ac-card] a:visited {color:#c9abfa!important}
    ` : '');
    style('common-custom', config.commonStyleEnable && config.commonStyleLess);
    const local = siteStyle();
    style('site-custom', local.enabled && local.css);
  }
