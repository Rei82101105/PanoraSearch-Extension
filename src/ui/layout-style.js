  function layoutCSS(mode) {
    if (!mode) return '';
    const cols = mode - 1;
    const width = [0, 800, 1280, 1640, 2000][cols];
    const grid = 'html body [data-ac-grid]';
    const card = 'html body [data-ac-card]';
    const framed = currentSite === 'bing' ? ':is([data-ac-card],[data-ac-wide][data-ac-bing])' : '[data-ac-card]';
    return `
      html[data-ac-layout],html[data-ac-layout] body {min-width:0!important}
      html[data-ac-layout] {
        --ac-width:${width}px;
        /* 搜索框和结果网格分别计算宽度。两侧等量留白，避免账号区改变输入框中轴。 */
        --ac-edge:24px; --ac-rail:clamp(154px, 20%, 224px); --ac-head-height:76px; --ac-brand-y:38px; --ac-search-offset:0px;
        --ac-search-width:min(clamp(800px, 56%, 1040px), 100% - 2 * var(--ac-rail));
      }
      @media(max-width:950px) {
        html[data-ac-layout] {--ac-edge:16px}
      }
      @media(max-width:620px) {
        html[data-ac-layout] {--ac-edge:10px; --ac-rail:10px; --ac-head-height:106px; --ac-brand-y:22px; --ac-search-offset:40px}
      }
      ${currentSite === 'bing' ? BING_LAYOUT : ''}
      ${currentSite === 'baidu' ? BAIDU_LAYOUT : ''}
      @media(max-width:1200px) {
        html[data-ac-layout] :is(#head,#head .s_form,#head .s_form_wrapper,#head .fm,#head .s_ipt_wr,
          #searchform,#tsf,#header_wrapper,#header_wrapper #header,.header__search-wrap) {
          box-sizing:border-box!important;min-width:0!important;max-width:100%!important;
        }
        html[data-ac-layout] :is(#head .s_form_wrapper,#head .fm,#tsf,.header__search-wrap) {
          margin-inline: auto!important;
        }
        html[data-ac-layout] :is(#kw,#tsf input,#tsf textarea,.header__search-wrap input) {
          box-sizing:border-box!important;min-width:0!important;max-width:100%!important;
        }
        html[data-ac-layout] :is(#s_tab,#top_nav,#appbar,#page,.search-filters-wrap) {
          min-width:0!important;max-width:100%!important;overflow-x:auto!important;overflow-y:hidden!important;
          scrollbar-width:none!important;-ms-overflow-style:none!important;
        }
        html[data-ac-layout] :is(#s_tab,#top_nav,#appbar,#page,.search-filters-wrap)::-webkit-scrollbar {
          display:none!important;width:0!important;height:0!important;
        }
      }
      ${currentSite === 'google' ? `
      ${GOOGLE_LAYOUT}
      /* 只展开当前搜索框所在的祖先链，避免原生缩进、弹性占位和裁剪叠加。 */
      html[data-ac-layout] :is(#searchform,#tsf) [data-ac-gwrap],
      html[data-ac-layout] body :is(#searchform,#tsf)[data-ac-gwrap],
      html[data-ac-layout] body [data-ac-gwrap] {
        display:block!important;box-sizing:border-box!important;width:100%!important;max-width:none!important;min-width:0!important;
        margin:0!important;padding:0!important;left:0!important;right:auto!important;float:none!important;
        transform:none!important;translate:none!important;overflow:visible!important;transition:none!important;
      }
      html[data-ac-layout] [data-ac-gwrap]:not(:has(#top_nav,#hdtb)) {
        height:var(--ac-head-height)!important;min-height:0!important;max-height:none!important;
      }
      html[data-ac-layout] [data-ac-gwrap]:has(> [data-ac-gtools]) {position:relative}
      html[data-ac-layout] body [data-ac-gwrap] > [data-ac-gtools] {
        position:absolute!important;left:auto!important;right:var(--ac-edge)!important;top:var(--ac-brand-y)!important;
        bottom:auto!important;transform:translateY(-50%)!important;translate:none!important;margin:0!important;
        max-width:200px!important;min-width:0!important;z-index:5;
      }
      html[data-ac-layout] body [data-ac-gtools]:not(a,button),
      html[data-ac-layout] body [data-ac-gtools] #gb:not(a,button) {padding-right:0!important}
      html[data-ac-layout] :is(#searchform,#tsf) [data-ac-head],
      html[data-ac-layout] body [data-ac-head] {
        ${SEARCH_GRID}
        inset:auto!important;transform:none!important;translate:none!important;transition:none!important;
      }
      html[data-ac-layout] [data-ac-head] > * {min-width:0!important}
      html[data-ac-layout] [data-ac-head] :is(input,textarea) {max-width:100%!important}
      html[data-ac-layout] [data-ac-head] :where(:has(.RNNXgb)):not(.RNNXgb):not(.A8SBwf):not([data-ac-head]):not(:has([data-ac-gbrand], .UUbT9)) {display:contents!important}
      html[data-ac-layout] :is(#tsf,[data-ac-head]) :has([data-ac-gbrand]):not(:has(.RNNXgb,input,textarea,.UUbT9)) {display:contents!important}
      /* 中等宽度的吸顶栏也使用完整标志，换行只由共用的页头变量控制。 */
      html[data-ac-layout] :is(#tsf,[data-ac-head]) [data-ac-gmini] {display:none!important}
      html[data-ac-layout] :is(#tsf,[data-ac-head]) [data-ac-gbrand] {
        position:absolute!important;left:var(--ac-edge)!important;top:var(--ac-brand-y)!important;right:auto!important;bottom:auto!important;
        display:block!important;width:92px!important;height:30px!important;visibility:visible!important;opacity:1!important;
        pointer-events:auto!important;transition:none!important;scale:none!important;
        margin:0!important;padding:0!important;transform:translateY(-50%)!important;translate:none!important;
      }
      html[data-ac-layout] :is(#tsf,[data-ac-head]) :is(#logo[data-ac-gbrand],[data-ac-gbrand]) :is(img,svg) {
        display:block!important;width:92px!important;height:30px!important;max-width:none!important;
        visibility:visible!important;opacity:1!important;transform:none!important;scale:none!important;
      }
      html[data-ac-layout] [data-ac-head] .ac-google-home {
        font:600 27px/30px Arial,sans-serif!important;letter-spacing:-1.5px;text-decoration:none!important;
        text-align:center;color:#4285f4;
      }
      html[data-ac-layout] [data-ac-head] .RNNXgb,
      html[data-ac-layout] [data-ac-head]:not(:has(.RNNXgb)) > :is(input,textarea):not([type="hidden"]) {
        grid-area:2/1!important;justify-self:center!important;box-sizing:border-box!important;
        width:var(--ac-search-width)!important;min-width:0!important;max-width:none!important;
        margin:0!important;left:auto!important;right:auto!important;translate:none!important;transform:none!important;
        transition-property:box-shadow,background-color,border-color!important;
      }
      html[data-ac-layout] [data-ac-head] .RNNXgb > .SDkEP {min-width:0!important}
      html[data-ac-layout] [data-ac-head] > .UUbT9,
      html[data-ac-layout] [data-ac-head] > :has(.UUbT9):not(:has(.RNNXgb,input,textarea)) {
        grid-area:2/1/3/2!important;position:absolute!important;top:100%!important;left:0!important;right:0!important;
        box-sizing:border-box!important;width:var(--ac-search-width)!important;min-width:0!important;max-width:none!important;
        margin:0 auto!important;z-index:990!important;translate:none!important;transform:none!important;
      }
      html[data-ac-layout] [data-ac-head] > :has(.UUbT9):not(:has(.RNNXgb,input,textarea)) {
        height:auto!important;padding:0!important;display:block!important;
      }
      html[data-ac-layout] [data-ac-head] > :not(.RNNXgb) .UUbT9 {
        position:absolute!important;top:0!important;left:0!important;right:auto!important;box-sizing:border-box!important;
        width:100%!important;margin:0!important;z-index:auto!important;translate:none!important;transform:none!important;
      }
      html[data-ac-layout] body :is(#top_nav,#hdtb:not(#top_nav *)) {
        --center-abs-margin:0px;--center-width:100%;
        width:var(--ac-search-width)!important;box-sizing:border-box!important;margin:2px auto 0!important;
        max-width:none!important;min-width:0!important;padding:0!important;min-height:38px!important;
        align-content:center!important;left:auto!important;
      }
      html[data-ac-layout] body :is(#top_nav,#hdtb) :is(#hdtb,#hdtb-msb,.MUFPAc,[role="navigation"]) {
        box-sizing:border-box!important;margin:0!important;padding:0!important;min-width:0!important;max-width:100%!important;
        left:auto!important;transform:none!important;translate:none!important;
      }
      ` : ''}
      html body [data-ac-shell] {
        display:block!important; box-sizing:border-box!important; float:none!important;
        width:100%!important; min-width:0!important; max-width:none!important;
        margin-inline:0!important; padding-inline:0!important; left:auto!important;
      }
      ${site.side ? `html[data-ac-layout] body :is(${site.side}) {display:none!important}` : ''}
      ${grid} {
        --ac-cols:${cols};
        display:grid!important; grid-template-columns:repeat(var(--ac-cols),minmax(0,1fr))!important;
        grid-template-areas:none!important; grid-auto-flow:row!important; align-items:stretch!important;
        gap:14px 16px!important; list-style:none!important; box-sizing:border-box!important;
        width:calc(100% - 32px)!important; min-width:0!important; max-width:var(--ac-width)!important;
        margin-inline:auto!important;
        padding:12px 0!important; float:none!important; clear:both!important;
      }
      ${grid}::before, ${grid}::after {content:none!important}
      html[data-ac-layout] body #content_left[data-ac-grid] {
        margin-inline:auto!important;
        padding-left:0!important; padding-right:0!important;
      }
      ${grid} [data-ac-group] {display:contents!important}
      ${grid} [data-ac-wide] {
        grid-column:1/-1!important; box-sizing:border-box!important;
        width:100%!important; min-width:0!important; max-width:100%!important;
        margin-inline:0!important; float:none!important;
        overflow-x:auto!important; overflow-y:hidden!important; overflow-wrap:anywhere;
      }
      html[data-ac-layout] [data-ac-wide] :is(img,video,iframe,table,pre,canvas) {max-width:100%!important}
      html[data-ac-layout] [data-ac-empty] {display:none!important}
      html[data-ac-layout] [data-ac-panel] {
        box-sizing:border-box!important; width:calc(100% - 32px)!important; min-width:0!important;
        max-width:var(--ac-width)!important; margin-inline:auto!important;
        padding-inline:0!important; float:none!important;
        overflow-x:auto!important; overflow-y:hidden!important; overflow-wrap:anywhere;
      }
      html[data-ac-layout] [data-ac-panel] :is(img,video,iframe,table,pre,canvas) {max-width:100%!important}
      html[data-ac-layout] :is([data-ac-panel],[data-ac-wide],[data-ac-card] :is(.b_deep,.carousel,.c-table,pre)) {
        scrollbar-width:none!important; -ms-overflow-style:none!important;
      }
      html[data-ac-layout] :is([data-ac-panel],[data-ac-wide],[data-ac-card] :is(.b_deep,.carousel,.c-table,pre))::-webkit-scrollbar {
        display:none!important; width:0!important; height:0!important;
      }
      ${grid} ${framed} {
        grid-column:auto!important; grid-row:auto!important; box-sizing:border-box!important;
        width:100%!important; min-width:0!important; max-width:100%!important; float:none!important;
        margin:0!important; padding:18px 20px!important; border:1px solid rgba(119,136,157,.25)!important;
        border-radius:14px!important; overflow-wrap:anywhere; list-style:none!important;
        box-shadow:0 2px 5px rgba(30,51,79,.035);
      }
      ${grid} ${framed}:hover {border-color:#799dce!important;box-shadow:0 4px 16px #21477d10}
      /* 在读取 Bing 广告图标后再标记卡片时，避免整批新结果同时播放阴影动画。 */
      @media (hover:hover) and (prefers-reduced-motion:no-preference) {
        ${grid} ${framed}:hover {transition:border-color .15s,box-shadow .15s}
      }
      ${card} :is(.A6K0A,.vt6azd,.MjjYud,.b_caption,.b_title,.b_imgcap_main,.c-row,.c-span-last,h2,h3,article,p) {
        max-width:100%!important; min-width:0!important; box-sizing:border-box!important; overflow-wrap:anywhere;
      }
      ${card} :is(.A6K0A,.vt6azd,.MjjYud,.b_caption,.b_title) {width:auto!important;margin-inline:0!important}
      ${card} :is(h2,h3) {margin-top:0!important;${currentSite === 'baidu' ? '' : 'line-height:1.45!important;'}white-space:normal!important}
      ${card} :is(img,video,table,pre) {max-width:100%!important}
      ${card} .b_imgcap_altitle {display:flex!important;align-items:center;gap:12px}
      ${card} .b_imgcap_img {flex-shrink:0}
      ${card} :is(.b_deep,.carousel,.c-table,pre) {overflow-x:auto}
      @media(max-width:1399px){ ${grid}{--ac-cols:${Math.min(3,cols)}} }
      @media(max-width:1060px), (max-aspect-ratio: 4/5) and (max-width:1200px) {
        ${grid}{--ac-cols:${Math.min(2,cols)}}
      }
      @media(max-width:950px){
        ${grid}{margin-inline:auto!important; gap:12px!important}
        html[data-ac-layout] body #content_left[data-ac-grid]{margin-inline:auto!important}
        ${grid} ${framed}{padding:15px!important}
        ${grid} [data-ac-card] :is(h2,h3,h2 a,h3 a){font-size:17px!important;line-height:1.5!important}
      }
      @media(max-width:710px){
        ${grid}{--ac-cols:1;width:calc(100% - 20px)!important;margin-inline:auto!important}
        html[data-ac-layout] body #content_left[data-ac-grid]{width:calc(100% - 20px)!important;margin-inline:auto!important}
        ${grid} ${framed}{padding:14px!important} }
    `;
  }
