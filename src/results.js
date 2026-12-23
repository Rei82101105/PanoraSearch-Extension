  const titleSelector = 'h3 a[href], h2 a[href], a[href]:has(h3), a[href]:has(h2), a.result__a';
  // 结果边界、内容开关和自适应样式共享语义标记，避免引用占用序号和翻页去重键。
  const BING_AI = ':is(.cht_root,.cht_ans_root,#GenAIOverviewCard)';
  const baiduAnswers = ['ai_answer','ai_abstract','wenda_abstract','ai_chat','new_baikan_index'];
  const GOOGLE_SPECIAL = {
    ai: ':is([data-attrid="AIOverview"],[data-attrid="SGE"],[aria-label="AI Overview" i],[aria-label="AI 概览"],[aria-label="AI 摘要"],[aria-label="AI 概觀"])',
    knowledge: ':is(.kp-blk,.knowledge-panel)',
    images: ':is(#imagebox_bigimages,#iur)',
    videos: ':is(g-video-result,[data-attrid="videos"])',
    questions: '.related-question-pair',
  };
  const BAIDU_SPECIAL = {
    ai: ':is(' + baiduAnswers.map(t => `[tpl="${t}"],[data-tpl="${t}"]`).join(',') + ')',
    knowledge: ':is([tpl="baidu_openkg"],[tpl="openkg"],[tpl="knowledge_graph"])',
    images: ':is([tpl="image_normal"],[tpl="image_list"],[tpl="image"])',
    videos: ':is([tpl="video"],[tpl="video_list"],[tpl="video_normal"])',
    related: ':is([tpl="recommend_list"],[tpl="rs"])',
  };
  const googleBlocks = Object.values(GOOGLE_SPECIAL).join(',') + ',g-scrolling-carousel,#bres';
  const richSelector = {
    google: googleBlocks + ',g-section-with-header,.ULSXYf,.cu-container,[role="complementary"],g-accordion-expander',
    bing: 'li.b_ans,li.b_entityTP,li.b_entityTL,li.b_ansVis,li.b_vidAns,.b_entityTP,.b_entityTL,.b_slidebar,.b_scs,' + BING_AI,
    baidu: '#content_left > :is(' + Object.values(BAIDU_SPECIAL).join(',') + '),#content_left ' + BAIDU_SPECIAL.ai,
  };
  function titleLink(node) {
    const first = node.querySelector(titleSelector);
    const rich = richSelector[currentSite];
    if (!rich || !first?.closest(rich)) return first;
    return [...node.querySelectorAll(titleSelector)].find(link => !link.closest(rich));
  }

  function resultRoot(doc = document) {
    if (currentSite === 'google' && doc.getElementById('rso')) return doc.getElementById('rso');
    return doc.querySelector(site.root);
  }

  function results(root) {
    if (!root) return [];
    const items = new Set();
    const rich = richSelector[currentSite];
    for (const link of root.querySelectorAll(titleSelector)) {
      if (rich && link.closest(rich)) continue;
      let node = link.closest(site.item);
      if (currentSite === 'baidu' || currentSite === 'baidu_xueshu') {
        // 百度广告卡片内部可能嵌套 .result，按 #content_left 的顶层块收敛，避免拆成多张重叠卡片。
        node = link;
        while (node.parentElement && node.parentElement !== root) node = node.parentElement;
        if (!node || node === root || node.parentElement !== root) continue;
      } else if (!node || node === root || !root.contains(node)) {
        if (currentSite !== 'google') continue;
        node = link;
      }
      // Google 的站点链接也有 h3。按包含结果的分支拆分，保留同一卡片里的附加链接。
      if (currentSite === 'google') {
        while (node.parentElement !== root) {
          const siblings = [...node.parentElement.children];
          if (siblings.some(el => el !== node && (el.matches('h3,' + googleBlocks) ||
              el.querySelector('h3,' + googleBlocks)))) break;
          node = node.parentElement;
        }
        if (node === link || node.matches('h2,h3,a')) continue;
      }
      items.add(node);
    }
    return [...items].filter(node => {
      for (let el = node.parentElement; el && el !== root; el = el.parentElement) {
        if (items.has(el)) return false;
      }
      return true;
    });
  }
