  // 焦点始终落在原站标题链接上，Enter 和新标签页行为交给浏览器处理。
  function initResultKeys() {
    if (!primaryEngine) return;
    const controls = 'input,textarea,select,button,video,audio,dialog,[role="dialog"],[role="menu"],' +
      '[role="textbox"],[role="searchbox"],[role="combobox"],[role="listbox"],[role="button"],[role="slider"]';
    function candidate(item) {
      if (!item.isConnected || item.closest('[data-ac-folded],[data-ac-hidden],[data-ac-module-hidden]')) return;
      const link = titleLink(item);
      if (!link || link.closest('[hidden],[inert],[aria-hidden="true"]')) return;
      const rect = link.getBoundingClientRect();
      if (rect.width && rect.height && getComputedStyle(link).visibility === 'visible') return {link,rect};
    }

    document.addEventListener('keydown', event => {
      if (!config.keyboardNavigation || !pager?.items?.length || !pager.root?.isConnected ||
          event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
          event.ctrlKey || event.altKey || event.shiftKey || event.metaKey ||
          panel || activeActions) return;
      const key = event.key?.toLowerCase();
      if (key !== 'j' && key !== 'k') return;
      if (event.composedPath().some(el => el.isContentEditable || el.matches?.(controls)) ||
          document.querySelector('dialog[open],[aria-modal="true"]:not([hidden],[aria-hidden="true"])')) return;

      const step = key === 'j' ? 1 : -1;
      const items = pager.items;
      let top = 0;
      for (const el of document.elementsFromPoint(innerWidth / 2, 1)) {
        if (['fixed','sticky'].includes(getComputedStyle(el).position))
          top = Math.max(top, Math.min(el.getBoundingClientRect().bottom, innerHeight / 2));
      }
      const onscreen = rect => rect.bottom > top && rect.top < innerHeight;
      const focus = document.activeElement;
      const current = pager.root.contains(focus) ? items.findIndex(item => item.contains(focus)) : -1;
      let next;
      if (current >= 0 && titleLink(items[current]) === focus && onscreen(focus.getBoundingClientRect())) {
        for (let i = current + step; items[i]; i += step) {
          next = candidate(items[i]);
          if (next) break;
        }
      } else {
        // 手动滚远后，从当前屏的首个或末个标题重新开始。常规布局只测量可见卡片。
        const start = step > 0 ? 0 : items.length - 1;
        for (let i = start; items[i]; i += step) {
          if (!visibleCards.has(items[i])) continue;
          const option = candidate(items[i]);
          if (option && onscreen(option.rect)) { next = option; break; }
        }
        // 原站布局、刚跳页或满屏 AI 回答时，观察器可能没有可用的标题。
        if (!next) {
          for (let i = start; items[i]; i += step) {
            const option = candidate(items[i]);
            if (option && (step > 0 ? option.rect.bottom > top : option.rect.top < innerHeight)) {
              next = option;
              break;
            }
          }
        }
      }
      if (!next) return;
      const {link,rect} = next;
      link.focus({preventScroll:true});
      if (document.activeElement !== link) return;
      event.preventDefault();
      link.setAttribute('data-ac-key-link','');
      link.addEventListener('blur', () => link.removeAttribute('data-ac-key-link'), {once:true});
      if (rect.top < top + 8 || rect.bottom > innerHeight - 20)
        link.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    });
  }
