  // 百度会异步插入或重建右下角工具条。只标记符合位置和双标签的窄浮层。
  let baiduToolBar, scannedBaiduRoot;
  function showBaiduTools() {
    return config.moduleModes?.baidu?.tools === 'show';
  }

  function syncBaiduTools(records) {
    if (currentSite !== 'baidu' || standalone || !document.body) return;
    const root = document.getElementById('content_left');
    if (showBaiduTools() || !root) {
      baiduToolBar?.removeAttribute('data-ac-baidu-tools');
      scannedBaiduRoot = baiduToolBar = null;
      return;
    }
    if (baiduToolBar?.isConnected) return;
    // 同一页只在首次加载、占位补齐或工具条重建时查找，避免随翻页重扫长列表。
    if (!records && scannedBaiduRoot === root && !baiduToolBar) return;
    if (records && !records.some(r => !r.target.closest?.('#content_left,#head,#ac-settings-mount') &&
          [...r.addedNodes].some(node => /辅助|下载/.test(node.textContent) ||
            node.matches?.('[aria-label*="辅助"],[title*="辅助"]') ||
            node.querySelector?.('[aria-label*="辅助"],[title*="辅助"]')))) return;
    if (baiduReady) scannedBaiduRoot = root;
    baiduToolBar = null;

    // 从辅助入口向上找到固定容器，避开普通结果、下载链接和其他扩展的悬浮按钮。
    const hits = document.evaluate(
      './/text()[contains(.,"辅助") and string-length(.) < 100] | .//*[@aria-label[contains(.,"辅助")] or @title[contains(.,"辅助")]]',
      document.body,null,XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,null);
    for (let i=0; i<hits.snapshotLength; i++) {
      const hit = hits.snapshotItem(i);
      let el = hit.nodeType === Node.TEXT_NODE ? hit.parentElement : hit;
      if (el.closest('#content_left,#head,script,style,template,dialog,[role="dialog"]')) continue;
      for (; el && el !== document.body; el = el.parentElement) {
        if (getComputedStyle(el).position !== 'fixed') continue;
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height || rect.width > 140 || rect.height > 340 ||
            innerWidth - rect.right > 110 || innerHeight - rect.bottom > 200) continue;
        if (!el.textContent.includes('下载') && !el.querySelector('[aria-label*="下载"],[title*="下载"]')) continue;
        baiduToolBar = el;
        el.setAttribute('data-ac-baidu-tools','');
        return;
      }
    }
  }

  let baiduHeadMarks = new Map();
  let baiduReady = document.readyState === 'complete';
  function markBaiduHeader(active) {
    const next = new Map();
    if (active && currentSite === 'baidu') {
      const head = document.getElementById('head');
      if (head) {
        const controlSelector = 'input#kw, input[name="wd"], input.s_ipt, input[type="search"], textarea, [contenteditable="true"]';
        const shown = el => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          return r.width > 1 && r.height > 1 && cs.display !== 'none' && cs.visibility !== 'hidden';
        };
        const visible = [...head.querySelectorAll(controlSelector)].filter(shown);
        const control = visible.find(el => el.id === 'chat-textarea') ||
          visible.find(el => el.matches('textarea,[contenteditable="true"]')) ||
          visible.sort((a, b) => b.clientWidth - a.clientWidth)[0];
        if (control) {
          const legacyInput = control.matches('input#kw, input[name="wd"], input.s_ipt');
          const legacyForm = legacyInput ? control.closest('form.fm, form#form, form, .fm') : null;
          const container = control.closest('.s_form, .s_form_fresh');
          if (container && head.contains(container)) {
            next.set(container, 'head');
            const logo = container.querySelector('#result_logo, .result_logo') ||
              head.querySelector('#result_logo, .result_logo') ||
              container.querySelector('#lg');
            if (logo) {
              next.set(logo, 'logo');
              const imgs = [...logo.querySelectorAll('img')];
              const primaryImg = imgs.find(img => img.getAttribute('data-ac-bpart') !== 'dup' && shown(img)) ||
                imgs.find(img => img.getAttribute('data-ac-bpart') !== 'dup') || imgs[0];
              for (const img of imgs) if (img !== primaryImg) next.set(img, 'dup');
              for (const other of head.querySelectorAll('#result_logo, .result_logo, #lg')) {
                if (other === logo || logo.contains(other) || other.contains(logo)) continue;
                next.set(other, 'dup');
                for (const img of other.querySelectorAll('img')) next.set(img, 'dup');
              }
            }
            // 新版 .ai-input 内部也可能同时放 Logo 和 .ci-root，不能把整个组件当作输入框。
            const box = legacyForm || control.closest('#chat-input-main, #ci-main, .chat-input-anchor, .ai-input, #main-wrapper');
            if (box && box !== container && container.contains(box)) {
              let wrap = box.parentElement;
              if (logo && container.contains(logo)) {
                while (wrap !== container && !wrap.contains(logo)) wrap = wrap.parentElement;
              }
              if (wrap !== container) {
                next.set(wrap, 'wrap');
                for (let el = wrap.parentElement; el !== container; el = el.parentElement) next.set(el, 'row');
              }
              if (legacyForm) next.set(legacyForm, 'fm');
              else {
                let branch = box;
                while (branch.parentElement !== wrap) {
                  branch = branch.parentElement;
                  next.set(branch, 'layer');
                }
                next.set(branch, 'main');
              }
            }
          }
          for (const other of head.querySelectorAll('.s_form, form.fm, form#form, form.virtual-form, #main-wrapper, #chat-input-main, .chat-input-anchor, .ci-root, #ci-main')) {
            if (next.has(other)) continue;
            if (other.contains(control)) continue;
            if (!other.querySelector(controlSelector)) continue;
            next.set(other, 'dup');
          }
        }
      }
    }
    for (const [node, part] of baiduHeadMarks) {
      if (next.get(node) !== part) node.removeAttribute('data-ac-bpart');
    }
    for (const [node, part] of next) {
      if (node.dataset.acBpart !== part) node.setAttribute('data-ac-bpart', part);
    }
    baiduHeadMarks = next;
  }

  // 贴吧卡片也有不带 c-span 的版本。只标记能够识别的图文行与帖子统计行。
  function markBaiduForum(item, marks) {
    if (!item.matches('[tpl*="tieba" i],[mu*="tieba.baidu.com"]') &&
        !item.querySelector('h3,h2')?.textContent.includes('百度贴吧')) return;
    for (const img of item.querySelectorAll('img')) {
      for (let row = img.parentElement; row && row !== item; row = row.parentElement) {
        if (row.childElementCount !== 2 || !row.firstElementChild.contains(img)) continue;
        if (!/关注用户|累计发[贴帖]/.test(row.lastElementChild.textContent) || row.querySelector('h2,h3')) continue;
        marks.set(row, 'forum-intro');
        break;
      }
    }
    for (const link of item.querySelectorAll('a[href]')) {
      for (let row = link.parentElement; row && row !== item; row = row.parentElement) {
        if (row.childElementCount < 2 || row.childElementCount > 3 || !row.firstElementChild.contains(link)) continue;
        const stats = row.firstElementChild.nextElementSibling;
        if (!/回复/.test(stats.textContent) || !/点击/.test(row.lastElementChild.textContent)) continue;
        if (!row.querySelector('h2,h3') && !stats.querySelector('a')) marks.set(row, 'forum-topic');
        break;
      }
    }
  }

  function fitBaiduSidebar(root) {
    let inset = 0;
    if (innerWidth <= 950) {
      for (const bar of document.querySelectorAll('#search-switcher,.search-switcher,search-switcher')) {
        const rect = bar.getBoundingClientRect();
        if (rect.left > 16 || rect.right <= 0 || rect.right > 100 || rect.height < 80) continue;
        const style = getComputedStyle(bar);
        if (style.position === 'fixed' && style.visibility === 'visible' && style.opacity !== '0') {
          inset = Math.max(inset, Math.ceil(rect.right) + 8);
        }
      }
    }
    root.toggleAttribute('data-ac-sidebar', !!inset);
    if (inset) root.style.setProperty('--ac-sidebar', inset + 'px');
    else root.style.removeProperty('--ac-sidebar');
  }
