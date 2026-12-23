  const GLOBAL_CSS = `
    html body [data-ac-baidu-tools]{display:none!important}
    /* 分层的 important 优先于普通布局规则，包括宽屏卡片的 display:flex。 */
    @layer panora-visibility {
      html body [data-ac-module-hidden] {display:none!important}
    }
    body .ac-module-row {list-style:none;grid-column:1/-1;min-width:0;padding:4px 0}
    body .ac-module-row button {cursor:pointer;font:13px/1.6 system-ui;color:#1967d2;
      border:1px solid #799dce66;border-radius:8px;background:#f0f5ff;padding:5px 12px}
    @media(prefers-color-scheme:dark){
      body .ac-module-row button{background:#253854;color:#a8c7fa}
    }
    body .ac-module-row button::before {content:"▸";margin-right:6px}
    body .ac-module-row button[aria-expanded=true]::before {content:"▾"}
    html body [data-ac-hidden], html body [data-ac-folded] > :not(.ac-block-show) {display:none!important}
    html body [data-ac-folded] {min-height:0!important;height:auto!important}
    .ac-block-show {font:13px/1.6 system-ui;color:#71829b;overflow-wrap:anywhere}
    body button.ac-action {background:transparent;border:0;color:#48719a;font:12px/1.6 system-ui;
      cursor:pointer;padding:2px 6px;border-radius:5px;margin-inline-start:6px;vertical-align:middle}
    body button.ac-action:hover,body button.ac-action:focus-visible {background:#e0edff;color:#134aa8}
    body .ac-block-btn {opacity:.65}
    body button.ac-result-trigger {font-weight:bold;letter-spacing:1px;position:relative;z-index:2;white-space:nowrap}
    body .ac-result-actions,body .ac-undo {
      position:fixed;z-index:2147483646;background:#fff;color:#27344a;font:14px/1.5 system-ui;
      box-shadow:0 3px 18px #16264130;border:1px solid #80808045;border-radius:10px;padding:5px;
      max-width:calc(100vw - 16px);box-sizing:border-box;
    }
    html body a[data-ac-key-link]:focus {outline:2px solid #4285f4!important;outline-offset:3px!important;border-radius:3px}
    body .ac-result-actions {display:grid;gap:2px;min-width:156px;width:max-content;
      max-width:min(250px,calc(100vw - 16px));max-height:calc(100dvh - 16px);overflow:auto;overscroll-behavior:contain}
    body .ac-result-actions .ac-action-domain {padding:5px 12px 8px;font-size:12px;opacity:.78;
      border-bottom:1px solid #80808040;overflow-wrap:anywhere;min-width:0}
    body .ac-result-actions input {min-width:0;max-width:100%;box-sizing:border-box}
    html body :is(#b_results,#rso,#content_left,[data-ac-grid]) > .ac-filter-row {
      display:flex!important;flex-wrap:wrap;align-items:center;gap:6px;grid-column:1/-1!important;
      font:13px/1.5 system-ui;list-style:none;min-width:0;max-width:100%;box-sizing:border-box;padding:4px 0;
    }
    body .ac-filter-row span {opacity:.78;margin-inline-end:3px}
    body .ac-filter-row button {font:inherit;cursor:pointer;min-width:0;max-width:100%;overflow-wrap:anywhere;
      box-sizing:border-box;color:#185abc;background:#edf4ff;border:1px solid #799dce50;
      border-radius:16px;padding:4px 11px;white-space:normal}
    body .ac-filter-row button:not(.ac-restore-sites)::after {content:' ×';font-size:15px}
    body .ac-filter-row button.ac-restore-sites {border-color:transparent;background:none}
    body .ac-filter-row button:hover {background:#b6d3ff55;border-color:#699ce4}
    @media(prefers-color-scheme:dark) {
      body .ac-filter-row button {background:#253854;color:#a8c7fa}
    }
    body :is(.ac-result-actions,.ac-undo) :is(button,a) {
      font:inherit;color:inherit;background:transparent;border:0;cursor:pointer;border-radius:6px;
      text-align:start;padding:7px 12px;text-decoration:none;
    }
    body .ac-result-actions button:disabled {opacity:.65;cursor:default}
    body .ac-result-actions :is(button:enabled,a):hover,body .ac-undo button:hover {background:#80808025}
    body .ac-undo {display:flex;align-items:center;gap:12px;left:50%;bottom:60px;transform:translateX(-50%);
      width:max-content;padding-inline-start:14px;overflow-wrap:anywhere}
    body .ac-undo span {min-width:0;white-space:normal}
    body .ac-undo button {flex:none;font-weight:600;color:#1966d2}
    @media(prefers-color-scheme:dark) {
      body .ac-result-actions,body .ac-undo {background:#28292c;color:#f1f3f4}
      body .ac-undo button {color:#a8c7fa}
    }
    body .ac-counter {display:inline-block;color:#537298!important;font:600 13px/1.6 system-ui;
      margin-right:8px;font-variant-numeric:tabular-nums;vertical-align:middle}
    body .ac-pager-status {
      --ac-accent:#1666d9;--ac-warning:#b5490c;--ac-line:#dfe4ec;
      position:fixed;z-index:2147483645;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));
      transform:translateX(-50%);display:flex;align-items:center;gap:7px;box-sizing:border-box;
      background:#fff;color:#3c4043;border:1px solid var(--ac-line);border-radius:20px;
      padding:5px 12px;font:12px/18px "Segoe UI",system-ui,"Microsoft YaHei UI",sans-serif;
      box-shadow:0 2px 6px #16264118;white-space:nowrap;pointer-events:none;
    }
    body .ac-pager-status.ac-dark {--ac-accent:#a8c7fa;--ac-warning:#ffb785;--ac-line:#474b52;background:#292a2d;color:#e8eaed}
    body .ac-pager-status::before {content:'';width:13px;height:13px;box-sizing:border-box;border-radius:50%;
      border:2px solid var(--ac-line);border-top-color:var(--ac-accent);border-right-color:var(--ac-accent)}
    @media(prefers-reduced-motion:no-preference){
      body .ac-pager-status:not(.ac-failed)::before {animation:ac-pager-spin .8s linear infinite}
    }
    @keyframes ac-pager-spin {to{transform:rotate(360deg)}}
    body .ac-pager-status.ac-end::before {display:none}
    body .ac-pager-status.ac-failed {padding:2px 4px 2px 11px;gap:6px;pointer-events:auto;
      max-width:calc(100vw - 20px);flex-wrap:wrap;justify-content:center}
    body .ac-pager-status.ac-failed:not(.ac-repeat) {width:max-content}
    body .ac-pager-status.ac-failed::before {content:'!';border:1.5px solid currentColor;color:var(--ac-warning);
      display:grid;place-content:center;font:700 10px/1 system-ui}
    body .ac-pager-status button.ac-retry {all:unset;cursor:pointer;font-weight:600;color:var(--ac-accent);
      border-radius:14px;padding:4px 9px}
    body .ac-pager-status button.ac-retry:hover {background:color-mix(in srgb,currentColor 9%,transparent)}
    body .ac-pager-status button.ac-retry:focus-visible {outline:2px solid currentColor}
    body .ac-pager-status .ac-native {color:var(--ac-accent);font-size:12px;margin-inline:4px}
    body .ac-pager-status.ac-repeat {left:auto;right:14px;transform:none;display:grid;
      grid-template-columns:auto 1fr auto auto auto;gap:2px 6px;border-radius:12px;padding:8px 10px 11px 14px;
      max-width:calc(100vw - 28px);white-space:normal;font-size:13px;font-weight:600}
    body .ac-pager-status.ac-repeat::before{color:var(--ac-accent)}
    body .ac-pager-status .ac-repeat-hint {grid-column:1/-1;color:inherit;font:400 12px/18px "Segoe UI",system-ui,sans-serif}
    body .ac-pager-status button.ac-collapse{all:unset;cursor:pointer;display:grid;place-items:center;width:26px;height:26px;border-radius:50%}
    body .ac-pager-status button.ac-collapse:hover {background:color-mix(in srgb,currentColor 9%,transparent)}
    body .ac-pager-status button.ac-collapse:focus-visible {outline:2px solid currentColor}
    body .ac-sp-separator {display:flex!important;align-items:center;gap:16px;grid-column:1/-1!important;
      font:13px/1.5 system-ui;list-style:none;padding:8px 0!important;clear:both}
    body .ac-sp-separator::before,body .ac-sp-separator::after {content:"";height:1px;background:#8896b24d;flex:1}
    body .ac-sp-separator a {color:#627b9f;text-decoration:none}
    html body .ac-sp-separator[hidden] {display:none!important}
    body .ac-page-manual {grid-column:1/-1!important;text-align:center;list-style:none;padding:12px 0}
    body .ac-page-manual button,body select.ac-page-nav {background:#fff;color:#0b57d0;border:1px solid #ccd6e5;
      padding:7px 14px;border-radius:18px;cursor:pointer;font:13px/18px system-ui}
    body .ac-page-manual button:disabled {opacity:.6;cursor:wait}
    body select.ac-page-nav {position:fixed;left:14px;bottom:16px;z-index:2147483642;padding:6px 8px}
    @media(prefers-color-scheme:dark) {
      body .ac-page-manual button,body select.ac-page-nav {background:#292a2d;color:#a8c7fa;border-color:#53575d}
    }
    body .ac-float {position:fixed!important;z-index:2147483644;right:22px;bottom:22px}
    body .ac-float[data-ac-drag] button {touch-action:none;cursor:grab}
    body .ac-float[data-ac-drag] button:active {cursor:grabbing}
    body .ac-float[hidden] {display:none!important}
    body .ac-float button {all:initial;box-sizing:border-box;display:grid;place-items:center;cursor:pointer;
      width:44px;height:44px;background:#fff;color:#3c4043;box-shadow:0 2px 7px #20212424;
      border:1px solid #dadce0;border-radius:50%;touch-action:manipulation;user-select:none}
    body .ac-float button:hover {background:#f2f6fc}
    body .ac-float button:focus-visible {outline:2px solid #1967ed;outline-offset:2px}
    body .ac-float button svg {pointer-events:none;display:block}
    @media(prefers-color-scheme:dark){
      body .ac-float button {background:#292a2d;color:#e8eaed;border-color:#53575d}
      body .ac-float button:hover {background:#383b40}
    }
  `;

  // 本地矢量标识与 Panora.svg、脚本管理器图标保持一致。
  function panoraLogo(size) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox','0 0 32 32');
    svg.setAttribute('width',size);
    svg.setAttribute('height',size);
    svg.setAttribute('aria-hidden','true');
    for (const [fill,d] of [
      ['#1967ed','M3 12.5 4.6 6A4 4 0 0 1 8.5 3H21a8.5 8.5 0 0 1 8.3 10.5A12 12 0 0 1 17.7 23H13l1.8-7H19a4.4 4.4 0 0 0 4.1-3.4A2.6 2.6 0 0 0 20.5 9.5H10Z'],
      ['#00b8b4','m3 29 3-12a3.5 3.5 0 0 1 2-2.4l6.1-2.6-3.5 14a4 4 0 0 1-3.9 3Z'],
    ]) {
      const path = document.createElementNS(ns,'path');
      path.setAttribute('fill',fill);
      path.setAttribute('d',d);
      svg.append(path);
    }
    return svg;
  }

  const icons = {
    paging:'M6 3h12v13H6zM3 8v12h12M9 7h6M9 11h4M19 18v4m-2-2 2 2 2-2',
    data:'M4 4h16v6H4zM4 14h16v6H4zM7 7h1M7 17h1',
    modules:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    up:'M5 12l7-7 7 7M12 5v15',
    floating:'M5 3h14a2 2 0 0 1 2 2v7M12 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M22 18a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    layout:'M3 4h18v16H3zM3 9h18M10 9v11',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
    block:'M12 3l8 3v6q0 6-8 9-8-3-8-9V6zM8.5 12h7',
    code:'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
    close:'M6 6l12 12M6 18L18 6',
    check:'M5 12l4 4L19 6',
    reset:'M4 4v6h6M4 10a8 8 0 1 1 1 7',
  };
  function icon(name, size = 18) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const path = document.createElementNS(ns, 'path');
    for (const [attr, value] of Object.entries({
      viewBox:'0 0 24 24', width:size, height:size, fill:'none', stroke:'currentColor',
      'stroke-width':1.8, 'stroke-linecap':'round', 'stroke-linejoin':'round', 'aria-hidden':true,
    })) svg.setAttribute(attr, value);
    path.setAttribute('d', icons[name]);
    svg.append(path);
    return svg;
  }

  const anchors = new Map([
    ['right-bottom','右下角'], ['right-middle','右侧居中'], ['right-top','右上角'],
    ['left-bottom','左下角'], ['left-middle','左侧居中'], ['left-top','左上角'],
  ]);
  const buttonDefaults = {
    showSettingsButton:true, showBackToTop:true,
    settingsPlacement:'right-bottom', topPlacement:'right-bottom',
  };
  const floatSize = 44;
  const clampOffset = (value, length) => Math.max(0, Math.min(length - floatSize, value));

  function floating(id, symbol, label, key, placement, action) {
    const box = element('div', 'ac-float');
    box.id = id;
    let drag, moved = false;
    const btn = button('', e => { if (!moved || !e.detail) action(); });
    btn.title = label;
    btn.setAttribute('aria-label', label);
    btn.append(symbol);
    box.append(btn);
    if (!standalone) document.body.append(box);

    const item = {box, key, placement, saved:null, mode, restore, position, remember, dragging:() => !!drag};
    function remember() {
      item.saved = {right:parseFloat(box.style.right), bottom:parseFloat(box.style.bottom)};
      platform.setValue(key, JSON.stringify(item.saved));
    }
    function restore(value = platform.getValue(key)) {
      const pos = read(value, {});
      item.saved = Number.isFinite(pos.right) && Number.isFinite(pos.bottom) ? pos : null;
    }
    function mode() {
      const value = config[placement];
      if (anchors.has(value) || value === 'drag' || (value === 'saved' && item.saved)) return value;
      // 旧版只保存坐标。升级后延续用户之前的拖动位置和操作方式。
      return item.saved ? 'drag' : 'right-bottom';
    }
    function position(right, bottom) {
      box.style.right = clampOffset(right, innerWidth) + 'px';
      box.style.bottom = clampOffset(bottom, innerHeight) + 'px';
    }
    restore();
    platform.addChangeListener(key, (k, old, value, remote) => {
      if (!remote) return;
      restore(value);
      arrangeButtons();
      panel?.renderButtonsIfOpen();
    });
    btn.onpointerdown = e => {
      if (e.button !== 0 || !e.isPrimary) return;
      moved = false;
      if (mode() !== 'drag') return;
      drag = { id:e.pointerId, x:e.clientX, y:e.clientY, rect:box.getBoundingClientRect() };
      btn.setPointerCapture(e.pointerId);
    };
    btn.onpointermove = e => {
      if (drag?.id !== e.pointerId) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!moved && Math.hypot(dx,dy) < 5) return;
      moved = true;
      position(innerWidth - drag.rect.right - dx, innerHeight - drag.rect.bottom - dy);
    };
    btn.onpointercancel = () => { drag = null; arrangeButtons(); };
    btn.onlostpointercapture = e => {
      if (drag?.id !== e.pointerId) return;
      drag = null;
      if (!moved) return;
      if (mode() === 'drag') remember();
      arrangeButtons();
    };
    return item;
  }

  let settingsButton, topButton;
  function arrangeButtons() {
    // 仅调整显示坐标。窗口缩小、按钮重合和百度工具栏避让都不覆盖原来的位置。
    const maxRight = innerWidth - floatSize, maxBottom = innerHeight - floatSize;
    const edge = innerWidth < 480 ? 14 : 22;
    const baiduTools = currentSite === 'baidu' && showBaiduTools() && layoutMarks.size && innerHeight >= 480;
    let first;
    for (const item of [settingsButton,topButton]) {
      const {box,saved} = item;
      const mode = item.mode();
      box.toggleAttribute('data-ac-drag', mode === 'drag');
      if (item.dragging()) continue;
      const custom = saved && (mode === 'saved' || mode === 'drag');
      const right = clampOffset(custom ? saved.right : mode.startsWith('left-') ? maxRight-edge : edge, innerWidth);
      const minBottom = baiduTools && right < 76 ? 194 : 0;
      let bottom = custom ? saved.bottom : mode.endsWith('-top') ? maxBottom-edge :
        mode.endsWith('-middle') ? maxBottom/2 : edge;
      bottom = clampOffset(Math.max(bottom,minBottom),innerHeight);
      const gap = floatSize + 12;
      if (first && Math.abs(first.right-right) < floatSize+8 && Math.abs(first.bottom-bottom) < gap) {
        bottom = first.bottom + gap <= maxBottom ? first.bottom + gap : first.bottom - gap;
      }
      item.position(right,bottom);
      if (!box.hidden) first = {right,bottom};
    }
    if (pager?.navigator) positionNavigator();
    else positionPagerNotice();
  }

  function updateTopButton() {
    const hidden = !config.showBackToTop || scrollY < 400;
    if (topButton.box.hidden !== hidden) {
      topButton.box.hidden = hidden;
      arrangeButtons();
    }
  }

  function clearButtonPositions() {
    for (const item of [settingsButton,topButton]) {
      item.saved = null;
      platform.setValue(item.key,'');
    }
  }
