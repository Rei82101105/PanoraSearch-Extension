  // 一次搜索只允许一个分页请求。翻页游标只在结果插入成功后前进。
  let pager;
  let fillTimer;

  function queryKey(href) {
    const url = new URL(href);
    const params = url.searchParams;
    return JSON.stringify([url.pathname, ...['q','wd','word','tbm','udm','ia','tbs','filters','gpc','first','start','pn'].map(k => params.get(k))]);
  }

  function initialPage() {
    const params = new URL(location.href).searchParams;
    const offset = currentSite === 'bing' ? Number(params.get('first')) - 1 :
      Number(params.get(currentSite === 'baidu' ? 'pn' : 'start'));
    const size = Number(params.get(currentSite === 'bing' ? 'count' : currentSite === 'baidu' ? 'rn' : 'num'));
    return Number.isSafeInteger(offset) && offset > 0 ?
      1 + Math.floor(offset / (Number.isSafeInteger(size) && size > 0 ? size : 10)) : 1;
  }

  function resetPager(root) {
    const previous = pager;
    if (previous && queryKey(previous.search) !== queryKey(location.href)) {
      clearSearchFilters();
      revealed = new WeakMap();
    }
    if (previous?.root === root && root && queryKey(previous.search) !== queryKey(location.href)) {
      root.querySelectorAll('[data-ac-appended],.ac-sp-separator').forEach(el => el.remove());
    }
    const separators = root?.querySelectorAll(':scope > .ac-sp-separator');
    pager = {
      root, search: location.href, seen: new Set([location.href.split('#')[0]]),
      number: Number(separators?.[separators.length-1]?.dataset.acNumber) || initialPage() + (separators?.length || 0),
      fills: 0, pending: false, ended: false, failed: false,
    };
    clearTimeout(previous?.timeout);
    previous?.manual?.remove();
    previous?.navigator?.remove();
    if (previous) clearStatus(previous);
    cancelPageRequest(previous);
  }

  function currentPage(state) {
    return state === pager && config.isAutopage && state.root?.isConnected &&
      state.search === location.href && resultRoot() === state.root;
  }

  function findNext(doc, base) {
    const candidates = [...doc.querySelectorAll(site.next)];
    const link = currentSite.startsWith('baidu') ?
      candidates.find(a => /下一页|下页|next/i.test(a.textContent + a.title + (a.ariaLabel || ''))) :
      candidates[0];
    const url = webURL(link?.getAttribute('href'), base);
    if (!url || url.origin !== location.origin || url.username || url.password) return null;
    if (primaryEngine && !['/search','/s'].includes(url.pathname)) return null;
    // 单页应用有时先替换搜索词，稍后才更新页脚链接。
    const current = new URL(location.href).searchParams;
    for (const key of ['tbs','tbm','udm','filters','gpc']) {
      if (current.has(key) && current.get(key) !== url.searchParams.get(key)) return null;
    }
    for (const key of ['q','wd','word']) {
      if (current.has(key) && url.searchParams.has(key) && current.get(key) !== url.searchParams.get(key)) return null;
    }
    url.hash = '';
    return { link, url: url.href };
  }

  function clearStatus(state) {
    clearTimeout(state.statusTimer);
    clearTimeout(state.hintTimer);
    state.status?.remove();
    state.status = null;
  }

  function showStatus(state, message) {
    const bar = element('div','ac-pager-status',message);
    bar.setAttribute('role','status');
    bar.classList.toggle('ac-dark', config.isDarkModeEnable && systemDark.matches);
    if (state.failed) {
      bar.classList.add('ac-failed');
      bar.append(button('重试', () => {
        if (!currentPage(state)) return clearStatus(state);
        loadPage(true);
      }, 'ac-retry'));
      const next = findNext(document, state.search);
      if (next && state.skip?.from === next.url) {
        const {from,to} = state.skip;
        bar.append(button('跳过此页', () => {
          if (!currentPage(state) || state.status !== bar || findNext(document,state.search)?.url !== from) return;
          state.seen.add(from);
          state.skipped = (state.skipped || 0) + 1;
          next.link.href = to;
          loadPage(true);
        }, 'ac-retry'));
      } else if (next) {
        const native = element('a','ac-native','原站下一页');
        native.href = next.url;
        bar.append(native);
      }
    }
    document.body.append(bar);
    state.status = bar;
    positionPagerNotice();
  }

  function positionPagerNotice() {
    const bar = pager?.status;
    if (!bar) return;
    // 浮层不占用结果网格，按真实宽度避开同一侧的按钮和页码菜单。
    const repeat = bar.classList.contains('ac-repeat');
    const {height,left,right} = bar.getBoundingClientRect();
    let bottom = repeat ? 20 : 14;
    if (currentSite === 'baidu' && showBaiduTools() && innerHeight >= 480 && right > innerWidth-90) bottom = 194;
    const boxes = [settingsButton.box,topButton.box,pager.navigator].filter(el => el && !el.hidden)
      .map(el => el.getBoundingClientRect()).sort((a,b) => b.bottom-a.bottom);
    for (const rect of boxes) {
      if (rect.right > left-10 && rect.left < right+10 && innerHeight-rect.bottom < bottom+height+10 &&
          innerHeight-rect.top+10 > bottom) bottom = innerHeight-rect.top+12;
    }
    bar.style.bottom = Math.max(4, Math.min(innerHeight-height-8, bottom)) + 'px';
  }

  function showRepeatNotice(state) {
    const bar = state.status;
    bar.classList.add('ac-repeat');
    const hint = element('span','ac-repeat-hint','暂时没找到新结果，换个关键词试试。');
    const collapse = () => {
      clearTimeout(state.hintTimer);
      bar.classList.remove('ac-repeat');
      hint.remove();
      close.remove();
      positionPagerNotice();
    };
    const close = button('',collapse,'ac-collapse');
    close.setAttribute('aria-label','收起提示');
    close.append(icon('close',16));
    bar.append(close,hint);
    positionPagerNotice();
    state.hintTimer = setTimeout(collapse,8000);
  }

  function startLoading(state) {
    clearStatus(state);
    state.failed = false;
    state.skip = state.offline = state.noPrefetch = null;
    state.pending = true;
    if (state.manual) state.manual.firstChild.disabled = true;
    // 等待稍久才提示，避免缓存命中或连续补页时反复闪现。
    state.statusTimer = setTimeout(() => {
      if (state.pending && currentPage(state)) showStatus(state, '加载下一页');
    }, 180);
  }

  function failPage(state, message = '加载失败') {
    if (state === pager) stopReturnReading();
    clearStatus(state);
    if (!currentPage(state)) return;
    state.pending = false;
    state.failed = true;
    showStatus(state, message);
  }

  function imageDataURL(value) {
    return /^data:image\/(?:png|jpe?g|gif|webp|avif);base64,[A-Za-z0-9+/=\s]+$/i.test(value)
      ? value.replace(/\s+/g, '') : null;
  }

  function decodeJsString(value) {
    return value.replace(/\\(u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|.)/g, (m, e) => {
      if (e[0] === 'u' || e[0] === 'x') return String.fromCharCode(parseInt(e.slice(1), 16));
      return { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v' }[e] ?? e;
    });
  }

  // 只提取图片地址映射，不执行或复制响应中的脚本。
  function sourceImageMap(doc, base) {
    const images = new Map();
    const put = (id, value) => {
      if (!id || !/^[A-Za-z0-9_-]+$/.test(id) || !value) return;
      const data = imageDataURL(value);
      if (data) { images.set(id, data); return; }
      const url = webURL(value, base);
      if (url) images.set(id, url.href);
    };
    for (const script of doc.querySelectorAll('script')) {
      const text = script.textContent || '';
      if (!text) continue;
      if (/google\.(?:ldi|iir)\s*=/.test(text) || /["']dimg_[A-Za-z0-9_-]+["']\s*:\s*["']/.test(text)) {
        for (const m of text.matchAll(/["']([A-Za-z0-9_-]+)["']\s*:\s*"((?:[^"\\]|\\.)*)"/g)) {
          try { put(m[1], JSON.parse('"' + m[2] + '"')); } catch {}
        }
      }
      if (/_setImagesSrc/.test(text)) {
        const vars = new Map();
        for (const m of text.matchAll(/(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*(\[[^\]]*\]|'[^']*'|"[^"]*")/g)) {
          vars.set(m[1], m[2]);
        }
        for (const m of text.matchAll(/_setImagesSrc\s*\(\s*(\[[^\]]*\]|'[^']*'|"[^"]*"|[A-Za-z_$][\w$]*)\s*,\s*('[^']*'|"[^"]*"|[A-Za-z_$][\w$]*)\s*\)/g)) {
          const value = decodeJsString((vars.get(m[2]) || m[2]).replace(/^['"]|['"]$/g, ''));
          const data = imageDataURL(value);
          if (!data) continue;
          for (const id of (vars.get(m[1]) || m[1]).match(/['"][A-Za-z0-9_-]+['"]/g) || []) {
            put(id.slice(1, -1), data);
          }
        }
      }
    }
    return images;
  }

  function srcsetURL(value, base) {
    if (!value) return null;
    let best = null, score = -1;
    for (const part of value.split(/\s*,\s*/)) {
      const bits = part.trim().split(/\s+/);
      if (!bits[0]) continue;
      const url = /^data:image\//i.test(bits[0]) ? imageDataURL(bits[0]) : webURL(bits[0], base)?.href;
      if (!url) continue;
      const desc = bits[1] || '';
      const weight = /^(\d+(?:\.\d+)?)w$/i.test(desc) ? parseFloat(desc) :
        /^(\d+(?:\.\d+)?)x$/i.test(desc) ? parseFloat(desc) : 1;
      if (weight > score) { best = url; score = weight; }
    }
    return best;
  }

  // 仅导入结果节点。去除可执行内容，解析相对于响应地址的链接和延迟加载图片。
  function prepareItem(item, base, sources) {
    const srcsets = new Map();
    for (const el of [item, ...item.querySelectorAll('img,picture source')]) {
      const value = el.getAttribute('srcset') || el.getAttribute('data-srcset');
      if (value) srcsets.set(el, value);
    }
    item.querySelectorAll('script,style,link,iframe,object,embed,base,meta,template,form,svg foreignObject').forEach(el => el.remove());
    for (const el of [item, ...item.querySelectorAll('*')]) {
      for (const attr of [...el.attributes]) {
        if (/^on|^srcdoc$|^srcset$|^formaction$|^xlink:href$/i.test(attr.name)) el.removeAttribute(attr.name);
      }
      for (const attr of ['href','src']) {
        const value = el.getAttribute(attr);
        if (value == null || (attr === 'src' && /^data:image\//i.test(value))) continue;
        const url = webURL(value, base);
        if (url) el.setAttribute(attr, url.href);
        else el.removeAttribute(attr);
      }
    }
    item.querySelectorAll('img[data-src],.rms_iac[data-src]').forEach(node => {
      const url = webURL(node.dataset.src, base);
      if (!url) return;
      const img = node.tagName === 'IMG' ? node : element('img', node.dataset.class);
      img.src = url.href;
      img.loading = 'lazy';
      if (img !== node) node.replaceWith(img);
    });
    for (const img of item.querySelectorAll('img')) {
      const src = (img.getAttribute('src') || '').trim();
      const placeholder = !src || img.hasAttribute('data-deferred') ||
        /^data:image\/(?:gif|svg\+xml)[;,]|^about:blank|\/images\/cleardot\.gif/i.test(src);
      if (!placeholder) continue;
      const mapped = sources?.get(img.id) || (img.dataset.iid && sources?.get(img.dataset.iid));
      if (mapped) {
        img.src = mapped;
        img.removeAttribute('data-deferred');
        img.loading = 'lazy';
        continue;
      }
      const url = srcsetURL(srcsets.get(img) || img.getAttribute('data-srcset'), base);
      if (url) {
        img.src = url;
        img.removeAttribute('data-deferred');
        img.loading = 'lazy';
      }
    }
    item.setAttribute('data-ac-appended','');
    return item;
  }

  // 结果模板的 CSS 可能内联在结果区、页头或页面级样式块中，翻页导入时需要一并补上，否则个别卡片会错位。
  function importedStyles(state, doc, page) {
    const known = new Set();
    function add(css, media) {
      const key = media + '\0' + css;
      if (!css || known.has(key)) return false;
      known.add(key);
      return true;
    }
    for (const el of document.querySelectorAll('style:not([data-ac-appended])'))
      add(el.textContent.trim(),el.media);
    const sources = [];
    for (const el of doc.querySelectorAll('style')) {
      if (el.closest('noscript,template')) continue;
      const css = el.textContent.trim();
      if (add(css,el.media)) sources.push({css,media:el.media});
    }
    // 仅保留上一批的原文作精确比较。媒体条件与级联顺序必须完全一致。
    const last = state.styleGroup;
    if (last && last.sources.length === sources.length &&
        sources.every(({css,media},i) => last.sources[i].css === css && last.sources[i].media === media &&
          last.nodes[i].parentElement === state.root)) {
      return {id:last.id,nodes:[]};
    }
    const styles = [];
    for (const {css,media} of sources) {
      const copy = element('style');
      // 只让随页引入的样式命中这批卡片，避免翻页后重新排版前面的结果。
      const target = '[data-ac-style-group="' + page + '"]';
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      function restrict(rules) {
        for (const rule of rules) {
          if (rule instanceof CSSStyleRule) {
            rule.selectorText = ':where(' + target + ',' + target + ' *):is(' + rule.selectorText + ')';
          } else if (rule.cssRules) restrict(rule.cssRules);
        }
      }
      restrict(sheet.cssRules);
      copy.textContent = [...sheet.cssRules].filter(r => r instanceof CSSStyleRule || r instanceof CSSMediaRule || r instanceof CSSSupportsRule)
        .map(r => r.cssText).join(' ');
      if (media) copy.media = media;
      styles.push(copy);
    }
    state.styleGroup = styles.length ? {id:page,sources,nodes:styles} : null;
    return {id:state.styleGroup?.id,nodes:styles};
  }

  function resultKey(url) {
    if (!url) return null;
    const href = url.href.split('#')[0];
    if (!config.smartDedup) return href;
    // 仅删除已知跟踪参数。业务参数的顺序、编码、重复值和前端路由均保留。
    const hash = /^#(?:!|\/)/.test(url.hash) ? url.hash : '';
    if (!url.search) return href + hash;
    const params = url.search.slice(1).split('&').filter(p =>
      !/^(?:utm_(?:source|medium|campaign|term|content|id|source_platform|creative_format|marketing_tactic)|gclid|dclid|fbclid|msclkid|gbraid|wbraid|mc_cid|mc_eid)=/i.test(p));
    return href.slice(0,href.indexOf('?')) + (params.length ? '?' + params.join('&') : '') + hash;
  }

  function insertPage(state, next, response) {
    const base = response.finalUrl || next.url;
    const final = webURL(base);
    if (!final || final.origin !== location.origin) return failPage(state,'访问受限');
    if (response.status === 429) return failPage(state, '请求过于频繁');
    if (response.status === 403) return failPage(state, '访问受限');
    if (response.status >= 500) return failPage(state, '服务暂不可用');
    if (response.status === 204) return endPaging(state);
    if (response.status < 200 || response.status >= 300 || !response.responseText) return failPage(state);
    const requested = new URL(next.url);
    for (const key of ['q','wd','word','tbs','tbm','udm','filters','gpc']) {
      if (requested.searchParams.has(key) && final.searchParams.has(key) &&
          requested.searchParams.get(key) !== final.searchParams.get(key))
        return failPage(state,'搜索条件已变更');
    }
    const doc = new DOMParser().parseFromString(response.responseText, 'text/html');
    if (doc.querySelector('#captcha-form,#b_captcha,#b_captchaContainer,form[action*="/sorry/"]') ||
        /安全验证|人机验证|verify you are human/i.test(doc.title) || /\/sorry\//.test(final.pathname))
      return failPage(state,'需要验证');
    const sourceRoot = resultRoot(doc);
    const incoming = results(sourceRoot);
    if (!incoming.length) {
      if (doc.querySelector('.g-recaptcha') || /captcha/i.test(doc.title)) return failPage(state,'需要验证');
      if (doc.querySelector('#b_results > .b_no,#content_left > .nors') ||
          /没有找到相关结果|找不到和您查询|did not match any documents/i.test(doc.body.innerText))
        return endPaging(state);
      return failPage(state,'未识别到结果');
    }

    // 已显示结果的键在刷新布局时一并记录。只需在新的一页内额外判重。
    const keys = new Set();
    const fresh = incoming.filter(item => {
      const key = resultKey(destination(item));
      if (!key || state.keys.has(key) || keys.has(key)) return false;
      keys.add(key);
      return true;
    });
    const more = findNext(doc, base);
    if (!fresh.length) {
      if (primaryEngine && more && !state.seen.has(more.url) && more.url !== next.url && more.url !== base)
        state.skip = {from:next.url, to:more.url};
      failPage(state, '结果重复');
      if (state.status) showRepeatNotice(state);
      return;
    }

    const page = state.number + 1 + (state.skipped || 0);
    const styles = importedStyles(state, doc, page);
    const imageSources = sourceImageMap(doc, base);
    const fragment = document.createDocumentFragment();
    for (const st of styles.nodes) { st.setAttribute('data-ac-appended',''); fragment.append(st); }
    const sep = element(state.root.matches('ol,ul') ? 'li' : 'div', 'ac-sp-separator');
    sep.dataset.acNumber = String(page);
    const pageLink = element('a', '', '第 ' + page + ' 页');
    pageLink.href = next.url;
    sep.hidden = !config.showPageSeparators;
    sep.append(pageLink);
    fragment.append(sep);
    for (const item of fresh) {
      item.dataset.acPage = String(page);
      if (styles.id) item.dataset.acStyleGroup = String(styles.id);
      fragment.append(prepareItem(item, base, imageSources));
    }

    const tail = state.manual?.parentElement === state.root ? state.manual : pageTail(state, next.link);
    // 若有原站变更尚未送达，下面改走整页刷新，不能把这些记录当作自己的更新丢掉。
    const append = canAppend(state, tail) && !pageObserver.takeRecords().length;
    state.root.insertBefore(fragment, tail);
    state.seen.add(next.url);
    state.seen.add(base.split('#')[0]);
    state.number = page;
    state.skipped = 0;
    state.ended = !more || state.seen.has(more.url);
    if (state.ended) next.link.remove();
    else next.link.href = more.url;
    state.pending = false;
    clearStatus(state);
    if (append) refreshAppended(state, fresh);
    else refresh();
  }

  function endPaging(state) {
    stopReturnReading();
    clearStatus(state);
    state.pending = false;
    state.ended = true;
    state.manual?.remove();
    state.manual = null;
    showStatus(state, '已到最后一页');
    state.status.classList.add('ac-end');
    state.statusTimer = setTimeout(() => clearStatus(state), 2000);
  }

  function pageTail(state, link) {
    while (link && link.parentElement !== state.root) link = link.parentElement;
    return link;
  }

  function manualOnly(state) {
    return config.pageMode === 'manual' || (config.pageLimit > 0 && state.pages >= config.pageLimit);
  }

  function loadPage(retry = false, prefetch = false) {
    const state = pager;
    if (!state || !currentPage(state) || state.pending || (state.failed && !retry) || state.ended) return;
    if (!retry && (manualOnly(state) || (config.pauseWhenHidden && document.hidden))) return;
    if (prefetch && (!canPrefetch(state) || state.job)) return;
    const next = findNext(document, state.search);
    if (!next) {
      if (prefetch) return;
      // DuckDuckGo 的 React 页面由原生按钮加载，结果数变化后才允许再次触发。
      const more = site.more && document.querySelector(site.more);
      if (!more || !more.getClientRects().length || more.matches(':disabled,[aria-disabled=true]')) return;
      const count = results(state.root).length;
      if (!count || (!retry && count === state.nativeCount)) return;
      state.nativeCount = count;
      startLoading(state);
      state.timeout = setTimeout(() => failPage(state, '加载超时'), 12000);
      more.click();
      return;
    }
    if (state.seen.has(next.url)) { state.ended = true; return; }
    requestPage(state, next, prefetch);
  }

  function positionNavigator() {
    const select = pager?.navigator;
    if (!select) return;
    const boxes = [settingsButton,topButton].filter(item => !item.box.hidden)
      .map(item => item.box.getBoundingClientRect()).sort((a,b) => b.bottom-a.bottom);
    let bottom = 16;
    for (const rect of boxes) {
      if (rect.left < select.offsetWidth + 26 && innerHeight - rect.bottom < bottom + select.offsetHeight + 10 &&
          innerHeight - rect.top + 10 > bottom) bottom = innerHeight - rect.top + 12;
    }
    select.style.bottom = bottom + 'px';
    positionPagerNotice();
  }

  function updatePaging(state, append = false) {
    const separators = !append || config.showPageNavigator ?
      state.root.querySelectorAll(':scope > .ac-sp-separator') : null;
    if (!append) {
      for (const sep of separators) sep.toggleAttribute('hidden', !config.showPageSeparators);
    }
    // 页数从当前搜索页算起，即使用户从原站第十页开始浏览。
    state.pages = append ? state.pages + 1 : separators.length + 1;
    syncPageRequest(state);
    const next = config.isAutopage && manualOnly(state) && !state.ended && !state.failed &&
      findNext(document, state.search);
    if (!next || state.seen.has(next.url)) {
      state.manual?.remove();
      state.manual = null;
    } else if (!state.manual?.isConnected) {
      const row = element(state.root.matches('ol,ul') ? 'li' : 'div','ac-page-manual');
      const load = button('加载下一页', () => { if (currentPage(state)) loadPage(true); });
      load.disabled = state.pending;
      row.append(load);
      state.root.insertBefore(row, pageTail(state,next.link));
      state.manual = row;
    } else state.manual.firstChild.disabled = state.pending;

    syncPageNavigator(state,separators);
  }

  function checkFill() {
    clearTimeout(fillTimer);
    if (resumeReading()) return;
    if (!config.isAutopage || !pager?.root || pager.pending || pager.ended || pager.failed || manualOnly(pager)) return;
    fillTimer = setTimeout(() => {
      if (pager.fills >= 4 || document.documentElement.scrollHeight > innerHeight + 2) return;
      loadPage();
      if (pager.pending) pager.fills++;
    }, 250);
  }

  let previousY = scrollY, previousScrollTime = 0;
  function updateBingHeader() {
    if (currentSite === 'bing') document.documentElement.toggleAttribute('data-ac-bing-scrolled',
      !!layoutMarks.size && scrollY > 48);
  }
  function onScroll() {
    if (scrollY < 100) reading = null;
    rememberReading();
    updateBingHeader();
    updateTopButton();
    schedulePageNavigator();
    const down = scrollY - previousY;
    const now = performance.now();
    const elapsed = now - previousScrollTime;
    previousY = scrollY;
    previousScrollTime = now;
    if (down <= 0 || !config.isAutopage || !pager?.root || pager.pending || pager.ended || pager.failed || manualOnly(pager)) return;
    checkThreshold(elapsed > 0 && elapsed < 250 ? down / elapsed : 0);
  }

  function checkThreshold(speed = 0) {
    if (returningToResult || !pager || scrollY <= 0) return;
    const distance = config.pageThreshold > 0 ? innerHeight * config.pageThreshold : 420;
    const remaining = document.documentElement.scrollHeight - innerHeight - scrollY;
    if (remaining <= distance) {
      pager.fills = 0;
      loadPage();
    } else if (config.prefetchNext && !pager.job) {
      // 依据下滚速度和上一页响应时间预留 1/3 至 1.5 屏，缓慢阅读时少请求。
      const latency = pager.latency || navigator.connection?.rtt || 350;
      const lead = Math.min(innerHeight * 1.5, Math.max(innerHeight / 3, speed * latency));
      if (remaining <= distance + lead) loadPage(false, true);
    }
  }
