  const BAIDU_WIDE = 'html[data-ac-layout] body #content_left > [data-ac-wide]:is(' +
    [BAIDU_SPECIAL.ai,BAIDU_SPECIAL.knowledge,BAIDU_SPECIAL.images,BAIDU_SPECIAL.videos].join(',') + ')';
  const BAIDU_LAYOUT = `
    /* 让百度定宽正文服从所在网格，长代码和表格只在自身内部滚动。 */
    ${BAIDU_WIDE} > :is(div,section,article):not([role="dialog"],[aria-modal="true"]),
    ${BAIDU_WIDE} :is(.cosc-card,.cosc-card-content,.cosc-card-content-border,.c-border,.c-row,.c-group-wrapper,pre,table) {
      box-sizing:border-box!important;min-width:0!important;max-width:100%!important;
    }
    ${BAIDU_WIDE} :is(pre,table) {
      overflow-x:auto!important;overscroll-behavior-inline:contain;
    }
    :where(${BAIDU_WIDE} table:not([hidden],[aria-hidden="true"])) {display:block}
    /* 元数据尚未返回时按原宽高占位，加载完成后优先采用媒体自身比例。 */
    ${BAIDU_WIDE} :is(img,video)[width][height] {
      height:auto!important;aspect-ratio:auto attr(width type(<number>)) / attr(height type(<number>));
    }
    html[data-ac-layout] body #head,
    html[data-ac-layout] body #head :is(#head_wrapper,.head_wrapper):has([data-ac-bpart="head"]) {
      box-sizing:border-box!important; width:100%!important; max-width:none!important; min-width:0!important;
      padding:0!important; margin:0!important;
    }
    html[data-ac-layout] body #head:has([data-ac-bpart="head"]) {height:var(--ac-head-height)!important}
    html[data-ac-layout] body #head [data-ac-bpart="head"] {
      box-sizing:border-box!important; display:flex!important; align-items:center!important; flex-wrap:nowrap!important;
      position:relative!important; width:100%!important; max-width:none!important; min-width:0!important;
      height:var(--ac-head-height)!important; min-height:0!important; justify-content:center!important;
      margin:0!important; padding:var(--ac-search-offset) 0 0!important; float:none!important;
    }
    html[data-ac-layout] body #head :is([data-ac-bpart="head"],[data-ac-bpart="row"],[data-ac-bpart="wrap"])::before,
    html[data-ac-layout] body #head :is([data-ac-bpart="head"],[data-ac-bpart="row"],[data-ac-bpart="wrap"])::after {content:none!important}
    html[data-ac-layout] body #head [data-ac-bpart="row"],
    html[data-ac-layout] body #head [data-ac-bpart="wrap"] {
      display:flex!important; align-items:center!important; flex:1 1 0%!important;
      position:static!important; justify-content:center!important;
      width:auto!important; max-width:100%!important; min-width:0!important; height:auto!important;
      margin:0!important; padding:0!important; float:none!important;
    }
    html[data-ac-layout] body #head [data-ac-bpart="logo"] {
      float:none!important; flex:0 0 auto!important; display:flex!important; align-items:center!important;
      position:absolute!important; left:var(--ac-edge)!important; top:var(--ac-brand-y)!important;
      transform:translateY(-50%)!important; height:auto!important;
      margin:0!important; padding:0!important; width:101px!important; max-width:101px!important;
    }
    html[data-ac-layout] body #head [data-ac-bpart="logo"] img {
      width:101px!important; height:33px!important; max-width:100%!important;
    }
    html[data-ac-layout] body #head [data-ac-bpart="fm"] {
      float:none!important; display:flex!important; align-items:center!important;
      box-sizing:border-box!important; flex:none!important; width:var(--ac-search-width)!important; min-width:0!important;
      margin:0!important; padding:0!important;
    }
    html[data-ac-layout] body #head [data-ac-bpart="fm"] .s_ipt_wr {
      float:none!important; display:flex!important; align-items:center!important;
      flex:1 1 auto!important; width:auto!important; max-width:100%!important; min-width:0!important;
      margin:0!important;
    }
    html[data-ac-layout] body #head [data-ac-bpart="fm"] #kw,
    html[data-ac-layout] body #head [data-ac-bpart="fm"] .s_ipt {
      box-sizing:border-box!important; flex:1 1 auto!important;
      width:100%!important; min-width:0!important; max-width:100%!important;
    }
    html[data-ac-layout] body #head [data-ac-bpart="fm"] .s_btn_wr {
      float:none!important; flex:0 0 auto!important; width:auto!important; margin-left:0!important;
    }
    html[data-ac-layout] body #head [data-ac-bpart="fm"] .bdsug-new,
    html[data-ac-layout] body #head [data-ac-bpart="fm"] .bdsug {
      box-sizing:border-box!important; width:100%!important; max-width:100%!important; min-width:0!important;
    }
    /* 只约束当前输入框的祖先链。边框与内容是兄弟节点，需要同一个定位上下文。 */
    html[data-ac-layout] body #head :is([data-ac-bpart="main"],[data-ac-bpart="layer"]) {
      box-sizing:border-box!important; position:relative!important; inset:auto!important;
      width:auto!important; min-width:0!important; max-width:100%!important;
      margin:0!important; padding:0!important; float:none!important;
    }
    html[data-ac-layout] body #head [data-ac-bpart="main"] {
      flex:none!important; width:var(--ac-search-width)!important; align-self:center!important;
    }
    html[data-ac-layout] body #head .chat-input-anchor[data-ac-bpart="layer"] {height:auto!important}
    /* 单行组件只按折叠高度居中，展开联想面板时向下生长。 */
    html[data-ac-layout] body #head [data-ac-bpart="main"]:is(.one-line-input,:has(.one-line-input)) {
      height:46px!important;
    }
    html[data-ac-layout] body #head [data-ac-bpart="main"] :is(#chat-input-main,#ci-main),
    html[data-ac-layout] body #head [data-ac-bpart="main"]:is(#chat-input-main,#ci-main) {
      box-sizing:border-box!important; position:relative!important; inset:auto!important;
      width:100%!important; min-width:0!important; max-width:100%!important; margin:0!important;
    }
    html[data-ac-layout] body #head [data-ac-bpart="main"] :is(input,textarea,[contenteditable="true"]) {
      box-sizing:border-box!important; min-width:0!important; max-width:100%!important;
    }
    html[data-ac-layout] body [data-ac-bpart="dup"] {display:none!important}
    html[data-ac-layout] body #head .virtual-form {display:none!important}
    /* 按钮在标题链接之外，仍与标题同行。给按钮留出空间，且不被整行链接盖住。 */
    html[data-ac-layout] body [data-ac-card] :is(h2,h3):has(> .ac-card-meta) {
      display:flex!important; align-items:center!important; justify-content:flex-start!important;
    }
    html[data-ac-layout] body [data-ac-card] :is(h2,h3):has(> .ac-card-meta) > a {
      flex:0 1 auto!important; min-width:0!important; width:auto!important;
      overflow:hidden!important; text-overflow:ellipsis!important;
    }
    html[data-ac-layout] body [data-ac-card] a:has(> :is(h2,h3)):has(+ .ac-card-meta) {
      display:inline-block!important; max-width:calc(100% - 72px)!important; vertical-align:middle;
    }
    html[data-ac-layout] body [data-ac-card] a:has(+ .ac-card-meta) > :is(h2,h3) {margin-bottom:0!important}
    html[data-ac-layout] body .ac-card-meta {
      display:inline-flex!important; align-items:center!important; flex:none!important; gap:6px;
      margin:0 0 0 6px!important; position:relative; z-index:2; vertical-align:middle; white-space:nowrap;
    }
    html[data-ac-layout] body .ac-card-meta :is(.ac-counter,.ac-block-btn) {
      margin:0!important; width:auto!important; height:auto!important; white-space:nowrap!important;
    }
    html[data-ac-layout] body #s_tab {
      box-sizing:content-box!important; float:none!important;
      width:var(--ac-search-width)!important; max-width:none!important; min-width:0!important;
      margin-inline:auto!important;
      padding-top:calc(var(--ac-head-height) + 2px)!important; padding-left:0!important; padding-right:0!important;
      overflow-x:auto!important; overflow-y:hidden!important;
      scrollbar-width:none!important; -ms-overflow-style:none!important;
    }
    html[data-ac-layout] body #s_tab.s-tab-fixed {
      top:var(--ac-head-height)!important; left:0!important; right:0!important; padding-top:0!important;
    }
    html[data-ac-layout] body #s_tab .s_tab_inner .s-new-tag {
      width:100%!important; max-width:100%!important; min-width:0!important;
      justify-content:space-between!important;
    }
    html[data-ac-layout] body #s_tab::-webkit-scrollbar {display:none!important;width:0!important;height:0!important}
    html[data-ac-layout] body #s_tab .s_tab_inner {
      box-sizing:border-box!important; display:flex!important; align-items:center!important;
      justify-content:space-between!important; flex-wrap:nowrap!important;
      width:min(100%, var(--left-container-width,608px))!important;
      max-width:100%!important; min-width:0!important;
      padding-left:0!important; padding-right:0!important;
      margin-left:0!important; margin-right:0!important; float:none!important;
    }
    html[data-ac-layout] body #u > a.lb {margin:0!important}
    html[data-ac-layout] body #u {
      position:absolute!important; top:var(--ac-brand-y)!important; right:var(--ac-edge)!important; left:auto!important;
      transform:translateY(-50%)!important; height:auto!important; margin:0!important; padding:0!important;
      display:flex!important; align-items:center!important; z-index:303!important;
    }
    html[data-ac-layout] body #u > a:not(#user):not(.username):not(.lb):not(:has(img)),
    html[data-ac-layout] body #u .s-top-username,
    html[data-ac-layout] body #u .s-msg-count {
      display:none!important;
    }
    html[data-ac-layout] body #u .username {
      display:flex!important; align-items:center!important;
      height:auto!important; margin:0!important; padding:0!important;
    }
    html[data-ac-layout] body [data-ac-card] :is(.c-border,.c-group-wrapper,.cosc-card,.cosc-card-shadow,.cu-border,.c-result,.c-result-content,.c-row,[class*="_aladdin_"],[class*="_result_"]) {
      box-sizing:border-box!important; max-width:100%!important; min-width:0!important;
    }
    /* 只处理两栏行，保留百度的多图列表与独立模块。 */
    html[data-ac-layout] body [data-ac-card] .c-row:has(> :is([class^="c-span"],[class*=" c-span"]):first-child + .c-span-last:last-child) {
      display:flex!important; flex-wrap:nowrap!important; width:auto!important; margin-inline:0!important;
    }
    html[data-ac-layout] body [data-ac-card] .c-row > :is([class^="c-span"],[class*=" c-span"]):first-child + .c-span-last:last-child {
      flex:1 1 0%!important; width:auto!important; min-width:0!important;
    }
    /* 首条后紧接整行摘要时扩展首条，跳过隐藏结果及空占位，不把后续排名提到前面。 */
    html[data-ac-layout] #content_left:has(> [data-ac-wide]:not(.ac-sp-separator):nth-child(2 of [data-ac-card]:not([data-ac-hidden]),[data-ac-wide]))
      > [data-ac-card]:nth-child(1 of [data-ac-card]:not([data-ac-hidden]),[data-ac-wide]) {
      grid-column:1/-1!important;
    }
    html[data-ac-layout] body #content_left :is([data-ac-forum-intro],[data-ac-forum-topic]) {
      display:flex!important; align-items:flex-start!important; gap:4px 12px!important;
      width:auto!important; margin-inline:0!important; height:auto!important;
    }
    html[data-ac-layout] body #content_left [data-ac-forum-topic] {flex-wrap:wrap!important}
    html[data-ac-layout] body #content_left :is([data-ac-forum-intro],[data-ac-forum-topic]) > * {
      min-width:0!important; max-width:100%!important; margin-inline:0!important; box-sizing:border-box!important;
    }
    html[data-ac-layout] body #content_left [data-ac-forum-intro] > :first-child {max-width:32%!important}
    html[data-ac-layout] body #content_left [data-ac-forum-intro] > :last-child {
      flex:1 1 0%!important; width:auto!important;
    }
    html[data-ac-layout] body #content_left [data-ac-forum-topic] > :first-child {
      flex:1 1 12em!important; width:auto!important;
    }
    html[data-ac-layout] body #content_left [data-ac-forum-topic] > :not(:first-child) {
      flex:0 1 auto!important; width:auto!important;
    }
    @media(max-width:950px) {
      html[data-ac-layout] body #content_left[data-ac-grid][data-ac-sidebar] {
        margin-inline:var(--ac-sidebar) 10px!important; width:calc(100% - var(--ac-sidebar) - 10px)!important;
      }
    }
    html[data-ac-layout] body [data-ac-card] .c-border {width:auto!important}
    html[data-ac-layout] body [data-ac-card] .c-group-wrapper {margin-left:0!important;margin-right:0!important}
    html[data-ac-layout] body [data-ac-card] .c-group-wrapper .result-op {
      width:auto!important; max-width:100%!important;
    }
    html[data-ac-layout] body [data-ac-card] :is(img,video,canvas,iframe,svg) {max-width:100%!important}
    @media(max-width:620px){
      html[data-ac-layout] body #u > a.lb {width:46px!important}
      html[data-ac-layout] body #head [data-ac-bpart="logo"] {width:78px!important;max-width:78px!important;margin-right:10px!important}
      html[data-ac-layout] body #head [data-ac-bpart="logo"] img {width:78px!important;height:26px!important}
      html[data-ac-layout] body #head [data-ac-bpart="fm"] .s_btn_wr,
      html[data-ac-layout] body #head [data-ac-bpart="fm"] .s_btn,
      html[data-ac-layout] body #head [data-ac-bpart="main"] :is(#chat-submit-button,#ci-submit-button) {width:84px!important}
      html[data-ac-layout] body #head [data-ac-bpart="fm"] .s_btn,
      html[data-ac-layout] body #head [data-ac-bpart="main"] :is(#chat-submit-button,#ci-submit-button) {font-size:14px!important}
    }
  `;
