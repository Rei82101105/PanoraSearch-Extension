  const IGNORED_TAGS = 'script,style,link,template,noscript,meta,base,title';
  function hasVisibleContent(el) {
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return false;
    if ((el.innerText || '').trim()) return true;
    return [...el.querySelectorAll('img,video,canvas,iframe,table,input,button,select,textarea,object')]
      .some(n => { const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
  }
  function isPanelBlock(el) {
    const css = getComputedStyle(el);
    if (css.display === 'none' || css.display === 'inline' || css.display === 'contents' || css.position === 'fixed') return false;
    if (el.matches('header,footer,nav,aside,form,[id^="ac-"],.ac-float,.ac-panel,#b_tween')) return false;
    if (site.side && el.matches(site.side)) return false;
    if (el.matches('footer,[role="contentinfo"],#footcnt,#fbar,#fbarcnt,#sfooter,.f6F9Be') ||
        el.querySelector('footer,[role="contentinfo"],#footcnt,#fbar,#fbarcnt,#sfooter,.f6F9Be')) return false;
    if (el.querySelector('header,footer,nav,aside,form,input,textarea,select')) return false;
    return hasVisibleContent(el);
  }
