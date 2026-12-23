  // 隐藏分隔线时以该页首个可见结果为准，跳页和当前位置共用同一锚点。
  function pageAnchor(separator) {
    let el = separator;
    while (el && !el.getClientRects().length) el = el.nextElementSibling;
    return el;
  }

  let navFrame;
  function schedulePageNavigator() {
    if (!pager?.navigator || navFrame) return;
    navFrame = requestAnimationFrame(() => {
      navFrame = 0;
      const select = pager?.navigator;
      if (!select?.isConnected) return;
      const separators = pager.navSeparators;
      // 只测量二分查找用到的页首。最后一页很短时滚到底也能选中。
      let low = 0, high = separators.length;
      if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 1) low = high;
      while (low < high) {
        const mid = (low + high) >> 1;
        const anchor = pageAnchor(separators[mid]);
        if (scrollY > 0 && anchor && anchor.getBoundingClientRect().top <= 110) low = mid + 1;
        else high = mid;
      }
      const label = select.options[low+1].textContent + ' · ' + pager.navRange;
      if (select.firstChild.textContent !== label) {
        select.firstChild.textContent = label;
        positionNavigator();
      }
    });
  }

  function syncPageNavigator(state, separators) {
    if (!config.isAutopage || !config.showPageNavigator || !separators?.length) {
      state.navigator?.remove();
      state.navigator = state.navSeparators = null;
      return;
    }
    let select = state.navigator;
    if (!select?.isConnected) {
      select = state.navigator = element('select','ac-page-nav');
      select.setAttribute('aria-label','跳到已加载页');
      const hint = element('option','','跳至页码');
      hint.value = '跳至页码';
      hint.disabled = true;
      select.append(hint);
      select.onchange = () => {
        const index = select.selectedIndex - 2;
        select.selectedIndex = 0;
        if (!currentPage(state)) return;
        if (index < 0) return scrollTo(0,0);
        const target = pageAnchor(state.navSeparators[index]);
        if (target) scrollTo(0,scrollY + target.getBoundingClientRect().top - 100);
      };
      document.body.append(select);
    }
    state.navSeparators = separators;
    const first = initialPage();
    const pages = [first, ...Array.from(separators,(el,i) => Number(el.dataset.acNumber) || first+i+1)];
    const last = pages.at(-1);
    state.navRange = last-first+1 === pages.length ? first+'–'+last : '已载 '+pages.length+' 页';
    // 新页到达时复用下拉框和既有选项，保留焦点，跳过重复页后沿用真实页码。
    for (const [i,page] of pages.entries()) {
      const option = select.options[i+1] || element('option');
      if (option.value !== String(page)) {
        option.value = String(page);
        option.textContent = '第 ' + page + ' 页';
        if (!option.parentNode) select.append(option);
      }
    }
    while (select.options.length > pages.length+1) select.lastChild.remove();
    select.selectedIndex = 0;
    schedulePageNavigator();
  }
