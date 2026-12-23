  // 仅当概述是该列的唯一内容时回收整列。折叠按钮和其他卡片保留原位置。
  const emptyOverviewColumn = '.slide.zoneb:has(> #GenAIOverviewCard[data-ac-module-hidden]:only-child,' +
    '> .b_wpt_bl:only-child > #GenAIOverviewCard[data-ac-module-hidden]:only-child)';
  const BING_LAYOUT = `
    html[data-ac-layout] #b_tween {
      box-sizing:border-box;width:calc(100% - 32px);max-width:var(--ac-width);
      margin-inline:auto;padding-inline:0;
    }
    #b_results [data-ac-card] :is(.tilk,.tptxt,.tpmeta,.b_attribution,.tptt,.b_attribution cite) {
      min-width:0!important;max-width:100%!important;
    }
    #b_results [data-ac-card] :is(.tptt,.b_attribution cite) {
      display:block!important;white-space:nowrap!important;text-overflow:ellipsis;overflow:hidden;
    }
    html[data-ac-layout] #b_header {
      position:sticky!important;top:0!important;z-index:1000!important;overflow:visible!important;
      transform:none!important;translate:none!important;box-sizing:border-box!important;min-width:0!important;width:100%!important;
      height:auto!important;min-height:0!important;padding:0 0 8px!important;
    }
    /* 保留导航原来的占位，收起后允许点击下方的搜索结果。 */
    html[data-ac-bing-scrolled] #b_header {
      background:transparent!important;border-color:transparent!important;box-shadow:none!important;pointer-events:none!important;
    }
    html[data-ac-bing-scrolled] #b_header .b_scopebar {visibility:hidden!important}
    html[data-ac-bing-scrolled] #b_header :is(#sb_form,#id_h,[data-ac-edition],#sw_as) {pointer-events:auto!important}
    html[data-ac-bing-scrolled] #b_header #sb_form {
      background:var(--ac-bing-bar,#fff)!important;box-shadow:0 2px 9px #13213b1c!important;z-index:1!important;
    }
    /* 原生滚动态可能收起账号栏。只展开账号的外壳，保留菜单自身的开关状态。 */
    html[data-ac-bing-scrolled] #b_header :has(> #id_h:only-child):not(#sb_form,.b_scopebar) {
      display:contents!important;
    }
    html[data-ac-bing-scrolled] #b_header #id_h {
      display:flex!important;align-items:center!important;visibility:visible!important;opacity:1!important;
      translate:none!important;transition:none!important;overflow:visible!important;
    }
    html[data-ac-layout] #b_header #sb_form {
      ${SEARCH_GRID}
      inset:auto!important;transform:none!important;translate:none!important;
    }
    html[data-ac-layout] #b_header :has(#sb_form) {
      margin:0!important;padding:0!important;min-width:0!important;width:100%!important;box-sizing:border-box!important;
    }
    html[data-ac-layout] #b_header #sb_form .b_logoArea {
      position:absolute!important;left:var(--ac-edge)!important;top:var(--ac-brand-y)!important;
      transform:translateY(-50%)!important;margin:0!important;
    }
    html[data-ac-layout] #b_header #sb_form .b_searchboxForm {
      grid-area:2/1!important;justify-self:center!important;display:flex!important;align-items:center!important;position:relative!important;
      box-sizing:border-box!important;width:var(--ac-search-width)!important;min-width:0!important;max-width:none!important;
      margin:0!important;float:none!important;
    }
    html[data-ac-layout] #b_header .b_searchboxForm > :has(#sb_form_q),
    html[data-ac-layout] #b_header #sb_form_q {flex:1 1 0%!important;min-width:0!important;width:100%!important;box-sizing:border-box!important}
    /* 中文版可能另外预留一行。固定表单和导航所在的行，不依赖占位层的高度。 */
    html[data-ac-layout] #b_header:has([data-ac-edition]) {
      display:grid!important;grid-template-columns:minmax(0,1fr)!important;
      grid-template-rows:var(--ac-head-height) auto!important;grid-auto-rows:0!important;gap:0!important;
    }
    html[data-ac-layout] #b_header:has([data-ac-edition]) :has(#sb_form,.b_scopebar):not(#sb_form),
    html[data-ac-layout] #b_header [data-ac-edition-wrap] {display:contents!important}
    html[data-ac-layout] #b_header:has([data-ac-edition]) #sb_form {grid-area:1/1!important}
    html[data-ac-layout] #b_header:has([data-ac-edition]) .b_scopebar {grid-area:2/1!important}
    html[data-ac-layout] #b_header [data-ac-edition] {
      position:absolute!important;left:calc(var(--ac-edge) + 46px)!important;top:var(--ac-brand-y)!important;
      transform:translateY(-50%)!important;translate:none!important;right:auto!important;bottom:auto!important;z-index:3;
      display:flex!important;align-items:center!important;gap:4px!important;white-space:nowrap!important;
      margin:0!important;padding:0!important;width:max-content!important;height:auto!important;overflow:visible!important;
    }
    /* 只重排两个原生入口及其文字层，装饰用的滑块不参与布局。 */
    html[data-ac-layout] #b_header [data-ac-edition-option] {
      position:relative!important;inset:auto!important;transform:none!important;translate:none!important;float:none!important;
      display:block!important;box-sizing:border-box!important;width:auto!important;min-width:0!important;height:auto!important;
      margin:0!important;padding:0!important;line-height:26px!important;font-size:13px!important;text-align:center!important;
      white-space:nowrap!important;overflow:visible!important;z-index:1!important;
    }
    html[data-ac-layout] #b_header [data-ac-edition] > [data-ac-edition-option] {
      min-width:56px!important;border-radius:14px!important;
    }
    html[data-ac-layout] #b_header [data-ac-edition] > :empty:not([data-ac-edition-option]) {
      position:absolute!important;pointer-events:none!important;z-index:0!important;
    }
    @media(max-width:1100px) {
      html[data-ac-layout] #b_header [data-ac-edition-option] {font-size:12px!important}
      html[data-ac-layout] #b_header [data-ac-edition] > [data-ac-edition-option] {min-width:39px!important}
    }
    html[data-ac-layout] #b_header #sw_as {
      position:absolute!important;top:100%!important;left:0!important;width:100%!important;box-sizing:border-box!important;
    }
    html[data-ac-layout] #b_header #sb_form > #sw_as {
      grid-area:2/1/3/2!important;width:var(--ac-search-width)!important;right:0!important;margin-inline:auto!important;
    }
    html[data-ac-layout] #b_header .b_scopebar {
      position:static!important;height:auto!important;min-height:39px!important;box-sizing:border-box!important;
      width:var(--ac-search-width)!important;max-width:none!important;min-width:0!important;
      margin:2px auto 0!important;padding-inline:0!important;overflow-x:auto;scrollbar-width:none;
    }
    html[data-ac-layout] #b_header #id_h {
      position:absolute!important;top:var(--ac-brand-y)!important;right:var(--ac-edge)!important;left:auto!important;
      transform:translateY(-50%)!important;margin:0!important;z-index:30!important;white-space:nowrap;
    }
    @media(max-width:1120px) {
      html[data-ac-layout] #b_header #id_rh_w {display:none!important}
    }
    @media(max-width:620px) {
      html[data-ac-layout] #b_header #vkeyIcon {display:none!important}
      #b_results .b_pag {overflow-x:auto}
    }
    html[data-ac-layout] #b_topw {container:ac-topw / inline-size}
    html[data-ac-layout] #b_topw :is(#copans_container,.copans_container,#ca_main,.ca_main,.answer_container,#b_wpt_container,.b_wpt_container,.b_wpt_magazine_container,.b_wpt_header,.utilAns,.lite-mag-card,.l_mcrd_blk,.entmaghdr,.acf-tabs) {
      box-sizing:border-box!important;width:100%!important;max-width:100%!important;min-width:0!important;
      margin-inline:0!important;float:none!important;left:auto!important;right:auto!important;
    }
    html[data-ac-layout] #b_topw :is(#copans_container,.copans_container,#ca_main,.ca_main,.answer_container,#b_wpt_container,.b_wpt_container,.b_wpt_magazine_container) {height:auto!important;min-height:0!important}
    html[data-ac-layout] #b_topw :is(.b_wpt_bl,.slide,.b_tpcn,.b_acf_card,.b_gwaHeroWrapper,.b_gwaBody) {
      box-sizing:border-box!important;max-width:100%!important;min-width:0!important;
    }
    html[data-ac-layout] #b_topw .mgrid {
      display:grid!important;grid-template-columns:minmax(0,1fr)!important;grid-auto-flow:row!important;
      gap:12px!important;align-items:stretch!important;box-sizing:border-box!important;
      width:100%!important;max-width:100%!important;min-width:0!important;margin-inline:0!important;padding-inline:0!important;
    }
    /* 杂志网格按原生 colSpan 比例排布：宽屏视频+概述各半且等高，图片+评分整行内再对半。 */
    /* 具名查询：封面链深处另有 ac-bing-cover 容器，匿名查询会错认最近容器。 */
    @container ac-topw (min-width:700px) {
      html[data-ac-layout] #b_topw .mgrid {grid-template-columns:repeat(6,minmax(0,1fr))!important}
      html[data-ac-layout] #b_topw .mgrid.mrf_6_6 > .slide {grid-column:1/-1!important}
      html[data-ac-layout] #b_topw .mgrid.mrf_6_3_3 > .slide {grid-column:1/-1!important}
      html[data-ac-layout] #b_topw .slide:has(> .b_wpt_bl ~ .b_wpt_bl) {
        display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;align-items:stretch!important;
        grid-template-rows:none!important;grid-auto-rows:auto!important;
      }
      html[data-ac-layout] #b_topw .slide:has(> .b_wpt_bl ~ .b_wpt_bl) > .b_wpt_bl {
        grid-column:auto!important;grid-row:auto!important;
      }
    }
    html[data-ac-layout] #b_topw .mgrid.mrf_6_3_3 > ${emptyOverviewColumn} {display:none!important}
    @container ac-topw (min-width:1000px) {
      html[data-ac-layout] #b_topw .mgrid.mrf_6_3_3 > ${emptyOverviewColumn} + .slide.zonec {grid-column:span 6!important}
      html[data-ac-layout] #b_topw .mgrid {grid-template-columns:repeat(12,minmax(0,1fr))!important}
      html[data-ac-layout] #b_topw .mgrid.mrf_6_3_3 > .slide.colSpan6 {grid-column:span 6!important}
      html[data-ac-layout] #b_topw .mgrid.mrf_6_3_3 > .slide.zoneb {grid-column:span 3!important}
      html[data-ac-layout] #b_topw .mgrid.mrf_6_3_3 > .slide.zonec {grid-column:span 3!important}
      html[data-ac-layout] #b_topw .mgrid.mrf_6_6 > .slide {grid-column:span 6!important}
      /* 多列沿用原生格局：视频半行，概述与「图片+评分」各四分之一，图片与评分上下堆叠。 */
      html[data-ac-layout] #b_topw .slide:has(> .b_wpt_bl ~ .b_wpt_bl) {
        display:flex!important;grid-template-columns:none!important;
      }
      /* 原生百分比高度链在此结构里不生效，改用 flex 伸展：以封面比例为下限填满行高。 */
      html[data-ac-layout] #b_topw .mgrid.mrf_6_3_3 > .slide.zonea > .b_wpt_bl {
        display:flex!important;flex-direction:column!important;height:100%!important;
      }
      html[data-ac-layout] #b_topw .mgrid.mrf_6_3_3 > .slide.zonea > .b_wpt_bl > div,
      html[data-ac-layout] #b_topw .mgrid.mrf_6_3_3 > .slide.zonea :is(.mc_vtvc,.mc_vtvc_link,.mc_vtvc_con_rc,.mc_vtvc_th) {
        display:flex!important;flex-direction:column!important;flex:1 0 auto!important;min-height:0!important;
      }
      html[data-ac-layout] #b_topw .mgrid.mrf_6_3_3 > .slide.zonea .mc_vtvc_th .cico {
        flex:1 0 auto!important;min-height:0!important;
      }
      html[data-ac-layout] #b_topw .mgrid.mrf_6_3_3 > .slide.zonea .mc_vtvc_th img {
        width:100%!important;height:100%!important;object-fit:cover!important;
      }
      html[data-ac-layout] #b_topw .mgrid.mrf_6_3_3 > .slide.zoneb > .b_wpt_bl {height:100%!important}
      html[data-ac-layout] #b_topw .mgrid.mrf_6_3_3 > .slide.zoneb #GenAIOverviewCard {
        height:100%!important;display:flex!important;flex-direction:column!important;overflow:hidden!important;
      }
      html[data-ac-layout] #b_topw .mgrid.mrf_6_3_3 > .slide.zoneb #GenAIOverviewCard .l_genaidescovr {
        height:100%!important;min-height:0!important;
      }
      html[data-ac-layout] #b_topw .mgrid.mrf_6_3_3 > .slide.zoneb #GenAIOverviewCard .l_genai_citprev {
        margin-top:auto!important;padding-top:10px!important;
      }
    }
    html[data-ac-layout] #b_topw .slide {
      display:flex!important;flex-direction:column!important;gap:12px!important;
      grid-column:auto!important;grid-row:auto!important;width:100%!important;max-width:100%!important;
      min-width:0!important;height:auto!important;min-height:0!important;margin:0!important;float:none!important;
    }
    html[data-ac-layout] #b_topw .b_wpt_bl {
      width:100%!important;max-width:100%!important;min-width:0!important;height:auto!important;min-height:0!important;
      margin:0!important;float:none!important;position:relative!important;overflow:hidden;
    }
    html[data-ac-layout] #b_topw :is(.l_mcrd_blk > .b_acf_card,#GenAIOverviewCard,#ratingsacfcard,#kcacfcarousel,.b_tpcn) {
      width:100%!important;max-width:100%!important;min-width:0!important;height:auto!important;box-sizing:border-box!important;
    }
    html[data-ac-layout] #b_topw .mgrid :is(img,video,iframe,table,pre,canvas,svg) {max-width:100%!important}
    html[data-ac-layout] #b_topw .mgrid img {height:auto!important}
    html[data-ac-layout] #b_topw :is(.mc_vtvc_th,.mc_vtvc_con_rc,.mc_vtvc_th .cico,.mimg) {width:100%!important;height:auto!important;min-height:0!important}
    html[data-ac-layout] #b_topw :is(.mc_vtvc_th img,.mimg img) {width:100%!important;height:auto!important;object-fit:cover}
    /* 顶部影视卡用第二张倒置封面衬托标题。高度自适应时只让主封面占位。 */
    html[data-ac-layout] #b_topw .mgrid .mc_vtvc_th > .cico + .cico {display:none!important}
    html[data-ac-layout] #b_topw .mgrid .mc_vtvc_con_rc:has(.mc_vtvc_th > .cico + .cico) {
      container:ac-bing-cover / inline-size;
    }
    @container ac-bing-cover (max-width:560px) {
      html[data-ac-layout] #b_topw .mc_vtvc_meta {
        height:auto!important;min-height:0!important;padding:8px 12px!important;
      }
    }
    @container ac-bing-cover (max-width:360px) {
      html[data-ac-layout] #b_topw .mc_vtvc_meta {
        position:static!important;background:#202124!important;color:white!important;
      }
    }
    html[data-ac-layout] #b_topw .entmaghdr,html[data-ac-layout] #b_topw .acf-tabs {
      display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:8px 12px!important;
    }
    html[data-ac-layout] #b_topw :is(.acf-tabs_heading,.acf-tabs_title-cont) {min-width:0!important;max-width:100%!important}
    html[data-ac-layout] #b_topw .acf-tabs_tabs {
      display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:4px 16px!important;
      width:auto!important;max-width:100%!important;min-width:0!important;overflow:visible!important;
      white-space:normal!important;margin:0!important;
    }
    html[data-ac-layout] #b_topw .acf-tab {white-space:nowrap!important}
    html[data-ac-layout] #b_topw :is(.copans_sc_feedback_row,.copans_bottom_sec,.copans_sc,.sc_line1,.sc_items,.b_slideexp,.b_slidesContainer,.b_viewport,.b_slidebar,.copans_bot_acts) {
      box-sizing:border-box!important;max-width:100%!important;min-width:0!important;
    }
    html[data-ac-layout] #b_topw .copans_sc_feedback_row {width:100%!important;margin-inline:0!important;overflow:hidden!important;height:auto!important;min-height:0!important}
    html[data-ac-layout] #b_topw .copans_bot_acts {display:flex!important;flex-wrap:wrap!important;gap:8px!important}
    html[data-ac-layout] #b_topw :is(.b_viewport,.b_slidebar,.b_scroller,#kcacfcarousel) {
      max-width:100%!important;overflow-x:auto!important;overflow-y:hidden!important;
      scrollbar-width:none!important;-ms-overflow-style:none!important;
    }
    html[data-ac-layout] #b_topw :is(.b_viewport,.b_slidebar,.b_scroller,#kcacfcarousel)::-webkit-scrollbar {display:none!important;width:0!important;height:0!important}
    html[data-ac-layout] #b_results [data-ac-wide] {
      overflow-x:auto!important;overflow-y:hidden!important;scrollbar-width:none!important;-ms-overflow-style:none!important;
    }
    html[data-ac-layout] #b_results [data-ac-wide]::-webkit-scrollbar {display:none!important;width:0!important;height:0!important}
    html[data-ac-layout] #b_results [data-ac-wide] :is(.b_entityTP,.b_entityTL,.b_imgcap_main,.b_slideexp,.b_scroller,.b_slidebar,.b_viewport,.b_rs) {
      box-sizing:border-box!important;max-width:100%!important;min-width:0!important;
    }
    html[data-ac-layout] #b_results [data-ac-wide] :is(.b_viewport,.b_scroller,.b_slidebar) {
      overflow-x:auto!important;overflow-y:hidden!important;scrollbar-width:none!important;-ms-overflow-style:none!important;
    }
    html[data-ac-layout] #b_results [data-ac-wide] :is(.b_viewport,.b_scroller,.b_slidebar)::-webkit-scrollbar {display:none!important;width:0!important;height:0!important}
    /* 为 AI 回答、展开式百科、剧集、图片模块分配整行。用卡片的内容宽度决定内部排版。 */
    html[data-ac-layout] #b_results :is([data-ac-card],[data-ac-wide])[data-ac-bing]:not([data-ac-bing="thumbnails"]) {
      grid-column:1/-1!important;container-type:inline-size;position:relative!important;
      height:auto!important;min-height:0!important;
    }
    #b_results [data-ac-bing="expanded"] :is(div,section,ul,li,details,summary,p,table),
    #b_results [data-ac-bing="video"] :is(div,section,ul,li,p) {
      box-sizing:border-box!important;min-width:0!important;max-width:100%!important;overflow-wrap:anywhere;
    }
    #b_results [data-ac-bing="sections"],
    #b_results [data-ac-bing="expanded"] :has([data-ac-bing="sections"]) {
      width:100%!important;margin-inline:0!important;clear:both!important;
    }
    #b_results [data-ac-bing="expanded"]:has([data-ac-bing="thumb"]) {
      --ac-thumb:clamp(76px,14vw,108px);
    }
    #b_results [data-ac-bing="thumb"] {
      inset:16px 16px auto auto!important;margin:0!important;width:var(--ac-thumb)!important;height:var(--ac-thumb)!important;
    }
    #b_results [data-ac-bing="thumb"] img {width:100%!important;height:100%!important;object-fit:cover}
    #b_results [data-ac-bing="expanded"]:has([data-ac-bing="thumb"]) > :not([data-ac-bing]):not(:has([data-ac-bing])) {
      max-width:calc(100% - var(--ac-thumb) - 12px)!important;
    }
    /* 摘要较短时让折叠栏也从缩略图下方开始。 */
    #b_results [data-ac-bing="expanded"]:has([data-ac-bing="thumb"])::before {
      content:"";float:right;width:1px;height:calc(var(--ac-thumb) + 12px);
    }
    #b_results [data-ac-bing="video"] :is([data-ac-bing="intro"],[data-ac-bing="episodes"]),
    #b_results [data-ac-bing="video"] :has([data-ac-bing="intro"],[data-ac-bing="episodes"]) {
      width:100%!important;height:auto!important;margin-inline:0!important;
    }
    #b_results [data-ac-bing="intro"] {
      display:grid!important;grid-template-columns:clamp(140px,30%,195px) minmax(0,1fr)!important;
      align-items:start!important;gap:16px!important;
    }
    #b_results [data-ac-bing="intro"] > [data-ac-bing="cover"] {
      position:relative!important;display:block!important;width:100%!important;height:auto!important;aspect-ratio:3/4;
      margin:0!important;float:none!important;border-radius:10px;overflow:hidden;object-fit:cover;
    }
    #b_results [data-ac-bing="cover"] :is([data-ac-bing="poster"],:has([data-ac-bing="poster"])) {
      display:block!important;width:100%!important;height:100%!important;object-fit:cover!important;
    }
    #b_results :is([data-ac-bing="cover"],[data-ac-bing="poster"]) {
      background-size:cover!important;background-position:center!important;
    }
    #b_results [data-ac-bing="intro"] > [data-ac-bing="description"] {
      min-width:0!important;width:auto!important;margin:0!important;height:auto!important;float:none!important;
    }
    #b_results [data-ac-bing="episodes"] {
      display:grid!important;grid-template-columns:repeat(8,minmax(0,1fr))!important;gap:8px!important;padding-inline:0!important;
    }
    #b_results [data-ac-bing="episodes"] > * {
      width:auto!important;min-width:0!important;margin:0!important;box-sizing:border-box!important;text-align:center;
    }
    @container (max-width:560px) {
      #b_results [data-ac-bing="episodes"] {grid-template-columns:repeat(4,minmax(0,1fr))!important}
    }
    @container (max-width:430px) {
      #b_results [data-ac-bing="intro"] {grid-template-columns:minmax(0,1fr)!important}
      #b_results [data-ac-bing="intro"] > [data-ac-bing="cover"] {max-width:160px!important;justify-self:center}
    }
    /* 普通网页结果的多图预览放在文字下方，保留当前网格的一格。 */
    #b_results [data-ac-bing="thumbnails"] {container-type:inline-size}
    #b_results [data-ac-bing="thumbnails"]:not([data-ac-hidden],[data-ac-folded]),
    #b_results [data-ac-bing="thumbnails"] :has(h2,h3,.b_caption):has([data-ac-bing="image-row"]) {
      display:flex!important;flex-direction:column!important;align-items:stretch!important;gap:0!important;
    }
    #b_results [data-ac-bing="thumbnails"] :is(.b_imgcap_main,.b_caption,h2,h3,:has(h2,h3)) {
      box-sizing:border-box!important;flex:none!important;width:100%!important;min-width:0!important;
      max-width:100%!important;margin-inline:0!important;float:none!important;
    }
    #b_results [data-ac-bing="thumbnails"] :is([data-ac-bing="image-row"],:has([data-ac-bing="image-row"])):not(:has(h2,h3,.b_caption)) {
      order:1!important;flex:none!important;float:none!important;inset:auto!important;
    }
    #b_results [data-ac-bing="thumbnails"] [data-ac-bing="image-row"] {margin-top:10px!important}
    #b_results [data-ac-bing="thumbnails"] [data-ac-bing="image-row"] > [data-ac-bing="tile"] {
      flex-basis:min(84px,100%)!important;height:clamp(64px,19cqi,144px)!important;
    }
    /* 轮播初始化会回写高度并绝对定位图片层。让每行重新撑开视口，保留轨道的横向位移。 */
    #b_results [data-ac-bing="images"] {max-height:none!important}
    #b_results :is([data-ac-bing="images"],[data-ac-bing="thumbnails"]) :has([data-ac-bing="image-row"]),
    #b_results [data-ac-bing="image-row"] {
      width:100%!important;min-width:0!important;max-width:100%!important;box-sizing:border-box!important;
      position:relative!important;inset-block:auto!important;margin-inline:0!important;
      height:auto!important;min-height:min-content!important;max-height:none!important;
    }
    /* 每组缩略图占一屏，保留轨道的平移和滚动行为。 */
    #b_results [data-ac-bing="images"] :is(.b_slidebar,.b_slidesContainer):has(> .slide ~ .slide) {
      display:flex!important;flex-wrap:nowrap!important;overflow:visible!important;
    }
    #b_results [data-ac-bing="images"] :is(.b_slidebar,.b_slidesContainer) > .slide {
      flex:0 0 100%!important;
    }
    #b_results [data-ac-bing="image-row"] {
      display:flex!important;flex-wrap:wrap!important;gap:10px!important;padding:0!important;
    }
    #b_results [data-ac-bing="image-row"] + [data-ac-bing="image-row"] {margin-top:10px!important}
    #b_results [data-ac-bing="image-row"] > [data-ac-bing="tile"] {
      flex:1 1 min(105px,100%)!important;position:relative!important;inset:auto!important;
      width:auto!important;min-width:0!important;max-width:none!important;transform:none!important;
      height:clamp(110px,19cqi,190px)!important;min-height:0!important;max-height:none!important;
      padding:0!important;margin:0!important;overflow:hidden!important;contain:layout paint;border-radius:10px;object-fit:cover!important;
    }
    #b_results [data-ac-bing="tile"],
    #b_results [data-ac-bing="tile"] :is([data-ac-bing="photo"],:has([data-ac-bing="photo"])) {
      scale:none!important;translate:none!important;zoom:1!important;transition:none!important;animation:none!important;
    }
    #b_results [data-ac-bing="tile"] :is([data-ac-bing="photo"],:has([data-ac-bing="photo"])) {
      position:relative!important;inset:auto!important;transform:none!important;min-height:0!important;max-height:none!important;
      width:100%!important;height:100%!important;min-width:0!important;max-width:100%!important;
      display:block!important;object-fit:cover!important;margin:0!important;box-sizing:border-box!important;
    }
    #b_results [data-ac-bing="images"] :is(.b_slidebtnright,.b_next,.b_scrollRight,.b_slidebtn.right) {right:4px!important}
    #b_results [data-ac-bing="images"] :is(.b_slidebtnleft,.b_prev,.b_scrollLeft,.b_slidebtn.left) {left:4px!important}
    #b_results [data-ac-folded][data-ac-bing] > :not(.ac-block-show) {display:none!important}
    #b_results .ac-bing-related {position:relative!important}
    #b_results .ac-bing-related h2 {font:600 17px/1.5 system-ui;margin:0 32px 12px 0!important}
    #b_results .ac-bing-related button {
      position:absolute;top:14px;right:14px;width:30px;height:30px;background:transparent;
      cursor:pointer;font:20px/1 system-ui;color:inherit;border:0;border-radius:50%;
    }
    #b_results .ac-bing-related div {
      display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:8px;
    }
    #b_results .ac-bing-related a {
      display:flex;align-items:center;min-width:0;min-height:40px;box-sizing:border-box;
      padding:7px 14px;border:1px solid #77889d47;border-radius:22px;overflow-wrap:anywhere;
      white-space:normal;font:14px/1.5 system-ui;color:inherit;text-decoration:none;
    }
    #b_results .ac-bing-related :is(a,button):hover {background:#779ddd1a;border-color:#799dce}
    /* 图片马赛克的格子是绝对定位百分比，父层塌缩后整块消失。按 16:10 给高度，半行宽时更接近方形。 */
    html[data-ac-layout] #b_topw .iacfm {height:auto!important;min-height:0!important}
    html[data-ac-layout] #b_topw .iacf_plan {
      position:relative!important;width:100%!important;height:auto!important;aspect-ratio:16/10!important;
      min-height:160px!important;overflow:hidden!important;
    }
    html[data-ac-layout] #b_topw .iacf_plan .iacfmit {
      position:absolute!important;inset:0!important;left:0!important;top:0!important;
      width:100%!important;height:100%!important;
    }
    html[data-ac-layout] #b_topw :is(.ratingacfcard-cont,.ratingacfcard-slot-cont) {
      height:auto!important;min-height:0!important;--ratingacfcard-height:auto;--ratingacfcard-slot-height:auto;
    }
    html[data-ac-layout] #b_topw .ratingacfcard-slot-cont {display:flex!important;flex-wrap:wrap!important;gap:8px!important}
    html[data-ac-layout] #b_topw .ratingacfcard-slot-cont > a {flex:1 1 80px!important;min-width:0!important;width:auto!important}
    /* 评分与马赛克对半时撑满格高，评分内容垂直居中。 */
    html[data-ac-layout] #b_topw .mgrid .b_wpt_bl :is(.utilAns,.lite-mag-card,.l_mcrd_blk) {
      height:100%!important;min-height:0!important;
    }
    html[data-ac-layout] #b_topw .mgrid .b_wpt_bl #ratingsacfcard {
      height:100%!important;display:flex!important;flex-direction:column!important;justify-content:center!important;
    }
    /* 概述卡原生内边距会被杂志的 bleed 类清掉，文字贴边。补回呼吸空间。 */
    html[data-ac-layout] #b_topw #GenAIOverviewCard .l_genaidescovr {
      padding:14px 16px 12px!important;box-sizing:border-box!important;
    }
    html[data-ac-layout] #b_topw #GenAIOverviewCard .l_genaihdr {margin:0 0 8px!important}
    html[data-ac-layout] #b_topw #GenAIOverviewCard .l_genai_citprev {margin-top:10px!important}
    html[data-ac-layout] #b_topw #GenAIOverviewCard :is(.l_wptnewdescov,.l_wptgenai_factlist) {
      max-width:100%!important;min-width:0!important;
    }
    /* 流式回答可能在折叠区内填入宽表格和长代码行，只让内容本身横向滚动。 */
    html[data-ac-layout] :is(#b_results,#b_topw) :is(.cht_ans_root,.cht_text,.cht_mdroot,.l_genaidescovr,.l_genai_citprev) {
      box-sizing:border-box!important;min-width:0!important;max-width:100%!important;overflow-wrap:anywhere;
    }
    :where(html[data-ac-layout] :is(#b_results,#b_topw) :is(.cht_root,#GenAIOverviewCard) table:not([hidden],[aria-hidden="true"])) {display:block}
    html[data-ac-layout] :is(#b_results,#b_topw) :is(.cht_root,#GenAIOverviewCard) :is(pre,table):not([hidden]) {
      box-sizing:border-box!important;min-width:0!important;max-width:100%!important;
      overflow-x:auto!important;overscroll-behavior-inline:contain;
    }
    html[data-ac-layout] :is(#b_results,#b_topw) :is(.cht_cit > a,.l_genai_citprev a) {
      white-space:normal!important;overflow-wrap:anywhere!important;
    }
    /* 实体回答的引用卡和百科 hero 在窄列里换行，不再固定横排溢出。 */
    html[data-ac-layout] :is(#b_results,#b_topw) :is(.cht_root,.cht_txt_cont,.cht_txt_obs,.cht_cit_root,.cht_cit_cont,.cht_cits) {
      box-sizing:border-box!important;width:100%!important;max-width:100%!important;min-width:0!important;margin:0!important;
    }
    html[data-ac-layout] :is(#b_results,#b_topw) .cht_cit_list {
      display:flex!important;flex-wrap:wrap!important;gap:8px!important;width:100%!important;
      min-width:0!important;box-sizing:border-box!important;
    }
    html[data-ac-layout] :is(#b_results,#b_topw) .cht_cit_list > .cht_cit {
      flex:1 1 min(240px,100%)!important;min-width:0!important;width:auto!important;max-width:100%!important;
    }
    html[data-ac-layout] :is(#b_results,#b_topw) .cht_cit > a {display:block!important;width:100%!important;box-sizing:border-box!important}
    html[data-ac-layout] :is(#b_results,#b_topw) .b_gwaHeroWrapper {width:100%!important;max-width:100%!important;height:auto!important}
    html[data-ac-layout] :is(#b_results,#b_topw) .b_gwaBody {
      display:flex!important;align-items:flex-start!important;gap:12px!important;width:100%!important;height:auto!important;
    }
    html[data-ac-layout] :is(#b_results,#b_topw) .b_gwaText {
      flex:1 1 auto!important;min-width:0!important;width:auto!important;max-width:100%!important;height:auto!important;
    }
    html[data-ac-layout] :is(#b_results,#b_topw) .b_gwaBody > :not(.b_gwaText) {
      flex:0 1 auto!important;max-width:38%!important;min-width:0!important;height:auto!important;
    }
    html[data-ac-layout] :is(#b_results,#b_topw) .b_gwaBody > :not(.b_gwaText) :is(img,video) {
      max-width:100%!important;height:auto!important;
    }
    /* 百科聚合卡：原生模块固定 648px，宽画幅下右侧会整片留白；放开宽度让子卡按行拉伸铺满。 */
    #b_results [data-ac-bing="richcard"] .b_rcGbMod {
      width:100%!important;max-width:100%!important;min-width:0!important;
    }
    #b_results [data-ac-bing="richcard"] .b_rcGbModCards {
      display:flex!important;flex-wrap:wrap!important;gap:12px!important;justify-content:space-between!important;
      width:100%!important;max-width:100%!important;min-width:0!important;margin:12px 0 0!important;
    }
    #b_results [data-ac-bing="richcard"] .b_rcGbModCards > * {
      flex:1 1 170px!important;max-width:360px!important;width:auto!important;min-width:0!important;height:auto!important;margin:0!important;
    }
    #b_results [data-ac-bing="richcard"] :is(.b_rcGbModCard,.b_rcGbModImageCard) {
      width:100%!important;height:200px!important;min-width:0!important;box-sizing:border-box!important;
    }
    #b_results [data-ac-bing="richcard"] .b_rcGbModCard .acf_t_c_content {
      justify-content:flex-start!important;gap:8px!important;
    }
    #b_results [data-ac-bing="richcard"] .b_rcGbModCard .acf_t_c_body {
      -webkit-line-clamp:5!important;line-clamp:5!important;
    }
    #b_results [data-ac-bing="richcard"] .b_rcGbModImageCard :is(.b_bimgSetrcw,[class*="bimgclgsw"]) {
      width:100%!important;height:100%!important;min-height:0!important;
    }
    #b_results [data-ac-bing="richcard"] .b_rcGbModImageCard .cico {
      width:100%!important;height:100%!important;min-height:0!important;
    }
    #b_results [data-ac-bing="richcard"] .b_rcGbModImageCard a {
      display:block!important;width:100%!important;height:100%!important;padding:10px!important;box-sizing:border-box!important;
    }
    #b_results [data-ac-bing="richcard"] .b_rcGbModImageCard img {
      display:block!important;width:100%!important;height:100%!important;object-fit:contain!important;
    }
    /* 宽画幅放下更多子卡时，把原生隐藏的第五、六格放出来填满整行。 */
    @container (min-width:1500px) {
      #b_results [data-ac-bing="richcard"] .b_rcGbModCards > div:nth-child(5),
      #b_results [data-ac-bing="richcard"] .b_rcGbModCards > div:nth-child(6) {display:block!important}
    }
    /* 维基大卡：折叠节变成并排的小卡，延迟模板已实例化，布局模式下不再收起。 */
    #b_results [data-ac-bing="bigwiki"] .acf-accordion__list {
      display:grid!important;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))!important;
      gap:12px!important;align-items:start!important;width:100%!important;margin:0!important;padding:0!important;list-style:none!important;
    }
    #b_results [data-ac-bing="bigwiki"] .acf-accordion-item {
      min-width:0!important;width:auto!important;height:auto!important;margin:0!important;box-sizing:border-box!important;
    }
    /* 只静态展开已有正文的节；空模板节保留原生点击展开，等 Bing 填充后再收编。 */
    #b_results [data-ac-bing="bigwiki"] .acf-accordion-item__panel[data-ac-open] {
      max-height:none!important;height:auto!important;overflow:visible!important;visibility:visible!important;
    }
    /* 模板未填充时原生会留下 158px 的空白面板体；收成只留标题行，点击仍可原生展开。 */
    html[data-ac-layout] #b_results :is([data-ac-bing="bigwiki"],[data-ac-bing="expanded"]) .acf-accordion-item__panel:not([data-ac-open]) {
      max-height:0!important;overflow:hidden!important;
    }
    #b_results [data-ac-bing="bigwiki"] :is(acf-box,acf-text,acf-link) {display:block!important;max-width:100%!important;min-width:0!important}
    html[data-ac-layout] #b_results [data-ac-bing="bigwiki"] .acf-accordion-item:has(.acf-accordion-item__panel[data-ac-open]) .acf-accordion-item__hdr {pointer-events:none!important}
    html[data-ac-layout] #b_results [data-ac-bing="bigwiki"] .acf-accordion-item:has(.acf-accordion-item__panel[data-ac-open]) .acf-accordion-item__indicator {display:none!important}
    #b_results [data-ac-bing="bigwiki"] .b_wiki_license {
      position:static!important;inset:auto!important;clear:both!important;
      width:100%!important;max-width:100%!important;margin:10px 0 0!important;
    }
    html[data-ac-layout] #b_results .b_pag {scrollbar-width:none!important;-ms-overflow-style:none!important}
    html[data-ac-layout] #b_results .b_pag::-webkit-scrollbar {display:none!important;width:0!important;height:0!important}
  `;
