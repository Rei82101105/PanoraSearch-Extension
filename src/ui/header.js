  // 布局仅由可撤销的样式表控制，不改写搜索引擎的内联样式。
  // 第二行随输入框内容定高，联想框以该行底边为起点，展开时不参与排版。
  const SEARCH_GRID = `
    display:grid!important;grid-template-columns:minmax(0,1fr)!important;grid-template-rows:1fr auto 1fr!important;
    position:relative!important;box-sizing:border-box!important;float:none!important;
    height:var(--ac-head-height)!important;width:100%!important;min-width:0!important;max-width:none!important;
    margin:0!important;padding:var(--ac-search-offset) 0 0!important;gap:0!important;
  `;
