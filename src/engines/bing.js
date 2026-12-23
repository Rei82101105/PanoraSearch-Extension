  // Bing 的普通网页结果也可能附带整组展开项。保留原有 card/wide 标记和点击事件。
  function markBingSections(item, parts) {
    const toggles = item.querySelectorAll('details,[aria-expanded]:not([aria-haspopup],.b_attribution *,.ac-result-trigger),.b_expando,.b_accordion');
    let group = item.querySelector('[class*="accordion" i],[class*="accordian" i]');
    if (toggles.length >= 2) {
      group = toggles[0].parentElement;
      while (group !== item && !group.contains(toggles[toggles.length-1])) group = group.parentElement;
    } else if (!group) {
      // 无障碍属性缺失的模板，查找「继续阅读」所在的多节内容块。
      const more = /^(继续阅读|阅读全文|Continue reading)\s*[→›>]?$/i;
      const link = [...item.querySelectorAll('a,button,span,[role="button"]')].find(a => more.test(a.textContent.trim()));
      group = link?.parentElement;
      while (group && group !== item && (group.childElementCount < 3 || group.textContent.trim().length < 60)) group = group.parentElement;
      if (!group || group === item || group.querySelector('h2 a')) return;
    }
    parts.set(item, 'expanded');
    if (group !== item) parts.set(group, 'sections');
    else for (const toggle of toggles) parts.set(toggle, 'sections');
    // 独立定位的右侧小图不会给摘要留位置。正常文档流中的缩略图沿用原布局。
    for (const img of item.querySelectorAll('img')) {
      if (img.width < 60 && img.height < 60) continue;
      for (let box = img; box !== item && !box.querySelector('h2,h3'); box = box.parentElement) {
        if (getComputedStyle(box).position !== 'absolute') continue;
        parts.set(box, 'thumb');
        break;
      }
    }
  }

  function markBingVideo(item, parts) {
    const watch = [...item.querySelectorAll('a,button,[role="button"]')]
      .find(el => /^(立即观看|立即播放|在线观看|Watch now)$/i.test(el.textContent.trim()));
    const poster = [...item.querySelectorAll('img,[style*="background-image"]')].find(el => {
      const height = el.height || el.offsetHeight;
      return height >= 130 && (el.width || el.offsetWidth) < height;
    });
    if (!poster) return;
    // 从海报向上找到左右图文两栏，避免把播放图标、角标或选集也算作正文。
    for (let cover = poster; cover.parentElement !== item; cover = cover.parentElement) {
      const row = cover.parentElement;
      const peers = [...row.children].filter(el => el !== cover && !el.matches(IGNORED_TAGS));
      const info = peers.find(el => watch ? el.contains(watch) : el.textContent.trim().length > 24);
      if (!info || (!watch && info.querySelectorAll('img').length > 2)) continue;
      parts.set(item, 'video');
      parts.set(row, 'intro');
      parts.set(cover, 'cover');
      parts.set(info, 'description');
      if (poster !== cover) parts.set(poster, 'poster');
      break;
    }
    if (!parts.has(item)) return;
    for (const el of item.querySelectorAll('a,li,button,[role="button"],span,div')) {
      if (!/^\d{1,4}$/.test(el.textContent.trim())) continue;
      const list = el.parentElement;
      if (parts.has(list) || list.childElementCount < 3) continue;
      const digits = [...list.children].filter(n => /^\d{1,4}$/.test(n.textContent.trim()));
      if (digits.length >= 3 && digits.length >= list.childElementCount - 2) parts.set(list, 'episodes');
    }
  }

  // 只拦截图片格内触发原生放大预览的悬停事件。点击、拖动、触屏和轮播控件沿用原站行为。
  if (currentSite === 'bing') {
    const skipPreview = event => {
      if (event.buttons || (event.pointerType && event.pointerType !== 'mouse')) return;
      if (event.target.closest?.('#b_results [data-ac-bing="tile"]')) event.stopPropagation();
    };
    for (const name of ['mouseover','mouseenter','pointerover','pointerenter']) {
      window.addEventListener(name, skipPreview, true);
    }
  }

  function markBingImages(item, parts, inline) {
    // 一个详情链接只算一格，异步加入的识图图标和预览层不能改变分行。
    const photos = new Map();
    for (const img of item.querySelectorAll('img:not([hidden],.b_attribution *,.tilk *)')) {
      if (img.style.display === 'none') continue;
      const link = img.closest('a.iusc,a[href*="/images/search" i]') || img.closest('.imgpt') || img.closest('.mimg');
      // 用原始尺寸区分主图和角标，避免上一轮布局改过的显示尺寸影响下一轮识别。
      const size = Math.max(Number(img.getAttribute('width')) || 0, Number(img.getAttribute('height')) || 0);
      if (inline && size && size < 48) continue;
      if (!link && Math.max(size,img.width,img.height) < 60) continue;
      // 预览层也可能是与原链接并排的第二个链接，已有格子仍以主图排版。
      const key = img.closest('[data-ac-bing="tile"]') || link || img;
      const priority = img.dataset.acBing === 'photo' ? 3 : size && size < 48 ? 0 : img.closest('.mimg') ? 2 : 1;
      if (!photos.has(key) || photos.get(key).priority < priority) photos.set(key, {img, priority});
    }
    // 记录每个分支的唯一主图，含多格的分支用 null 标识，避免合并不同轮播页。
    const branches = new Map();
    for (const [key, {img}] of photos) {
      for (let el = key; el && el !== item; el = el.parentElement)
        branches.set(el, branches.has(el) ? null : img);
    }
    for (const [row, photo] of branches) {
      if (photo) continue;
      const tiles = [...row.children].filter(el => branches.has(el));
      if (tiles.length < 2 || tiles.some(el => !branches.get(el))) continue;
      if (inline && row.querySelector('h2,h3')) continue;
      parts.set(item, inline ? 'thumbnails' : 'images');
      parts.set(row, 'image-row');
      for (const el of tiles) {
        parts.set(el, 'tile');
        const img = branches.get(el);
        if (img !== el) parts.set(img, 'photo');
      }
    }
  }

  // 侧栏和结果流的相关搜索常在不同时间出现。只展示一份，保留原节点以便切回原站。
  const relatedLabel = /相关搜索|相關搜尋|相關搜索|related searches/i;
  const relatedSelector = '.b_rs,#brsv3,.b_rrsr';
  function bingRelatedBlock(child) {
    if (!child.matches?.('li,div,section') || child.matches('.b_algo,.b_pag,.ac-bing-related,.ac-sp-separator') ||
        child.querySelector('li.b_algo')) return null;
    const heading = child.querySelector('h2,h3,[role="heading"]');
    if (child.matches(relatedSelector) || relatedLabel.test(heading?.textContent || child.textContent.trim().slice(0,50))) return child;
    return !heading && child.querySelector(relatedSelector);
  }

  let bingRelated;
  function markBingRelated(root, items, marks) {
    const query = queryKey(location.href);
    if (!items.length || !marks.size || bingRelated?.root !== root || bingRelated?.query !== query) {
      bingRelated?.card?.remove();
      bingRelated = null;
    }
    if (!items.length || !marks.size) return;
    const initial = !bingRelated;
    const state = bingRelated ||= {root, query};
    const suggestions = new Map();
    function collect(block) {
      const links = [...block.querySelectorAll('a[href]')].filter(a => {
        const url = webURL(a.href);
        return a.textContent.trim() && url && /(^|\.)bing\.com$/i.test(url.hostname) &&
          ((url.pathname === '/search' && url.searchParams.has('q')) || url.pathname === '/ck/a');
      });
      if (links.length < 2) return false;
      for (const a of links) {
        const text = a.textContent.trim();
        if (!suggestions.has(text)) suggestions.set(text, a);
      }
      return true;
    }
    for (const sidebar of document.querySelectorAll('#b_context,#b_content > aside')) {
      for (const block of sidebar.querySelectorAll(relatedSelector)) collect(block);
      for (const heading of sidebar.querySelectorAll('h2,h3,[role="heading"],.b_hPanel')) {
        if (!relatedLabel.test(heading.textContent) || heading.closest(relatedSelector)) continue;
        for (let block = heading.parentElement; block; block = block.parentElement) {
          if (collect(block) || block === sidebar || block.matches('li.b_ans')) break;
        }
      }
    }
    for (const child of root.children) {
      const block = bingRelatedBlock(child);
      if (block && collect(block)) marks.set(child, 'empty');
    }
    if (state.closed || !suggestions.size) {
      state.card?.remove();
      state.card = null;
      return;
    }
    if (!state.card) {
      const card = state.card = element('li','ac-bing-related');
      state.signature = null;
      const title = document.documentElement.lang.startsWith('en') ? 'Related searches' : '相关搜索';
      const close = button('×', () => { state.closed = true; card.remove(); });
      close.setAttribute('aria-label', title === '相关搜索' ? '关闭相关搜索' : 'Close related searches');
      card.append(element('h2','',title), close, element('div'));
    }
    const card = state.card;
    if (card.parentElement !== root) {
      // 首屏直接参与排版。只有延迟返回的数据放到第一页末尾，不移动已显示的结果。
      let first = items[0];
      while (first.parentElement !== root) first = first.parentElement;
      const tail = root.querySelector(':scope > :is(.b_pag,.ac-sp-separator)');
      root.insertBefore(card, initial ? first.nextSibling : tail);
    }
    const entries = [...suggestions];
    const signature = JSON.stringify(entries.map(([text,a]) => [text,a.href,a.target]));
    if (state.signature !== signature) {
      state.signature = signature;
      card.lastElementChild.replaceChildren(...entries.map(([text,a]) => {
        const link = element('a','',text);
        link.href = a.href;
        if (a.target === '_blank') link.target = '_blank';
        return link;
      }));
    }
    marks.set(card, 'card');
  }

  function markBingFeatures(marks, append = false) {
    const parts = new Map();
    for (const [item, type] of marks) {
      if (type !== 'card' && type !== 'wide') continue;
      if (item.matches('.b_pag,.ac-sp-separator,.ac-bing-related')) continue;
      const text = item.textContent;
      // 百科聚合卡和维基大卡自带固定尺寸子卡，通用展开/视频识别会套用错误的内部排版。
      if (item.querySelector('.b_rcGbMod')) parts.set(item, 'richcard');
      else if (item.matches('.cht_root,#GenAIOverviewCard') || item.querySelector('.cht_root,#GenAIOverviewCard'))
        parts.set(item, 'cht');
      else if (item.matches('.b_algoBigWiki') || item.querySelector('.b_wikiGbMod,.acf-accordion__list')) {
        // 折叠面板的内容可能放在延迟模板里，模板已有内容时先实例化再静态展开。
        for (const tpl of item.querySelectorAll('template.b_gbSdlDeferred'))
          if (tpl.content.childElementCount) tpl.replaceWith(tpl.content.cloneNode(true));
        // 模板仍为空时保留原生折叠交互，避免展开出一排空白卡（模板内容不在 DOM 树里，只有链接文字不算）。
        let filled = false;
        for (const panel of item.querySelectorAll('.acf-accordion-item__panel')) {
          const open = !!(panel.querySelector('acf-text,p,.b_caption')?.textContent || '').trim();
          panel.toggleAttribute('data-ac-open', open);
          filled ||= open;
        }
        parts.set(item, filled ? 'bigwiki' : 'expanded');
      } else {
        if (item.matches('.b_vidAns') || item.querySelector('a[href*="/videos/search"]') ||
            /立即观看|立即播放/.test(text) || (type === 'wide' && /的视频/.test(text))) markBingVideo(item, parts);
        if (!parts.has(item) && (item.querySelector('a.iusc,a[href*="/images/search?view="],.imgpt') ||
            (type === 'card' && item.querySelector('.b_imgcap_img img,.b_imgcap_altitle img')) ||
            /查看所有图[像片]|See all images/i.test(text) || (type === 'wide' && /的图片/.test(text)))) {
          markBingImages(item, parts, type === 'card');
        }
        if (!parts.has(item) && item.matches('.b_algo,.b_ans')) markBingSections(item, parts);
      }
    }
    // 轮播脚本可能复制已经标记的节点，切回原站时也要清理这些副本。
    if (!append) {
      for (const el of document.querySelectorAll('#b_results [data-ac-bing]')) {
        if (!parts.has(el)) el.removeAttribute('data-ac-bing');
      }
    }
    for (const [el, part] of parts) if (el.dataset.acBing !== part) el.dataset.acBing = part;
  }
