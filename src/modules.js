  // 只对明确的结果模块生效。普通网页自带的缩略图、视频链接和摘要不作为模块。
  const MODULES = {
    bing: {
      // 顶部回答的标题、正文和来源是同一列表项的不同分支。影视杂志也用 copans 外壳，只收起其中的摘要卡。
      ai:['AI 摘要', ':is(#b_topw,#b_results) > li.b_ans:has(.cht_root,.cht_ans_root,.copans_ttl)' +
        ':not(:has(.mgrid,.b_wpt_magazine_container,.b_entityTP,.b_entityTL)), ' +
        ':is(#b_topw,#b_results,#b_context) ' + BING_AI],
      knowledge:['知识面板与实体卡片', ':is(#b_results,#b_context,#b_topw) > :is(.b_entityTP,.b_entityTL,li.b_ans:has(.b_entityTP,.b_entityTL,.b_wpt_magazine_container))'],
      images:['图片卡片', '#b_results > li.b_ans:has(a.iusc,.imgpt,h2 a[href*="/images/search"])'],
      videos:['视频卡片', '#b_results > li:is(.b_vidAns,.b_ans:has(h2 a[href*="/videos/search"]))'],
      questions:['相关问题', '#b_results > li.b_ans:has(.b_paa,.b_paaAccordion)'],
      related:['相关搜索', '#b_results > .ac-bing-related, :is(#b_results,#b_context) :is(.b_rs,#brsv3,.b_rrsr)'],
    },
    google: {
      ai:['AI 概览', ':is(#search,#center_col,#rso,[data-micp-id="rso"]) :is(' + GOOGLE_SPECIAL.ai +
        ',#m-x-content:has([data-attrid="SGE"]),[data-mcpr]:has(h1))'],
      knowledge:['知识面板', ':is(#center_col,#rso,[data-micp-id="rso"],#rhs) ' + GOOGLE_SPECIAL.knowledge],
      images:['图片卡片', ':is(#center_col,#rso,[data-micp-id="rso"]) ' + GOOGLE_SPECIAL.images],
      videos:['视频卡片', ':is(#center_col,#rso,[data-micp-id="rso"]) ' + GOOGLE_SPECIAL.videos],
      questions:['相关问题', ':is(#rso,[data-micp-id="rso"]) ' + GOOGLE_SPECIAL.questions],
      related:['相关搜索', '#botstuff #bres, #rso #bres, #botstuff .y6Uyqe'],
    },
    baidu: {
      tools:['下载 / 辅助工具条'],
      ai:['AI 回答', ':is(#content_left,#content_top) ' + BAIDU_SPECIAL.ai],
      knowledge:['知识图谱', '#content_left > ' + BAIDU_SPECIAL.knowledge],
      images:['图片卡片', '#content_left > ' + BAIDU_SPECIAL.images],
      videos:['视频卡片', '#content_left > ' + BAIDU_SPECIAL.videos],
      related:['热搜与相关搜索', '#rs, #content_right :is(.opr-toplist1-table,.toplist1,.cr-content[tpl="toplist"]), #content_left > ' + BAIDU_SPECIAL.related],
      baijiahao:['百家号'], baike:['百度百科'], zhidao:['百度知道'], wenku:['百度文库'], tieba:['百度贴吧'],
    },
  };
  const moduleAreas = {
    bing:'#b_topw,#b_context', google:'#search,#center_col,#botstuff,#rhs', baidu:'#content_top,#content_right,#rs',
  };
  const moduleMarks = new Map();
  let watchModules = false;

  function activeModules(modes) {
    // 工具条固定在结果列表外，由 syncBaiduTools 单独处理。
    return Object.entries(MODULES[currentSite] || {}).filter(([key]) =>
      key !== 'tools' && (modes?.[key] === 'hide' || modes?.[key] === 'fold'));
  }

  // 只隐藏首屏 AI 等模块时，后续普通结果仍然可以逐页处理。
  function hasWatchedModule(items) {
    if (!watchModules) return false;
    const active = activeModules(config.moduleModes?.[currentSite]);
    return items.some(item => active.some(([key,[,selector]]) => selector ?
      item.matches(selector) || item.querySelector(selector) :
      destination(item)?.hostname === key + '.baidu.com'));
  }

  function syncModules(root, items) {
    const modes = config.moduleModes?.[currentSite];
    const active = activeModules(modes);
    watchModules = !!active.length;
    if (!watchModules && !moduleMarks.size) return false;
    const query = queryKey(location.href);
    const targets = new Map();
    if (root || (active.length && document.querySelector(moduleAreas[currentSite]))) {
      for (const [key,[,selector]] of active) {
        if (!selector) continue;
        for (let node of document.querySelectorAll(selector)) {
          if (node.closest('a,button,dialog,[role="dialog"],[aria-modal="true"]') ||
              (key !== 'ai' && node.closest('[hidden]')) ||
              node.contains(root) || node.querySelector('dialog[open],[aria-modal="true"]')) continue;
          // 只跳过已经接管的外层，混排区域内的独立摘要仍需处理。
          if (key === 'ai') {
            let parent = node.parentElement;
            while (parent && targets.get(parent) !== 'ai') parent = parent.parentElement;
            if (parent) continue;
          }
          if (currentSite === 'bing') {
            if (node.closest('li.b_algo') || node.querySelector('li.b_algo')) continue;
            // 布局开启后由汇总卡接管原生相关搜索。
            if (key === 'related' && layoutMarks.size && !node.matches('.ac-bing-related')) continue;
          }
          if (currentSite === 'google') {
            // AI 来源和知识卡片内也有 .g 结构。只保护真正的普通结果，保留同组的其他分支。
            if (items.some(item => item.contains(node) || node.contains(item))) continue;
            if (key === 'ai' && !node.matches(GOOGLE_SPECIAL.ai) && node.id !== 'm-x-content') {
              // data-mcpr 也用于普通区块，只接受独立、完整的概览标题。
              const title = node.querySelector('h1')?.textContent.trim();
              if (!/^AI\s*(Overview|概览|概觀|摘要)$/i.test(title)) continue;
            }
            if (key !== 'ai' && node.parentElement?.closest(GOOGLE_SPECIAL.ai)) continue;
            // 同组问题只放一个按钮，混排的普通结果不能随组隐藏。
            const group = node.closest('.MjjYud,g-section-with-header');
            if (key === 'questions' && group && !group.querySelector('h3,.g,.vt6azd,.A6K0A')) node = group;
          }
          if (!targets.has(node)) targets.set(node,key);
        }
      }
      if (currentSite === 'baidu' && active.some(([,entry]) => !entry[1])) {
        for (const item of items) {
          if (targets.has(item) || !item.matches('.result,.c-container')) continue;
          const domain = destination(item)?.hostname;
          const source = active.find(([key,[,selector]]) => !selector && domain === key + '.baidu.com');
          if (source) targets.set(item,source[0]);
        }
      }
    }
    let changed = false;
    for (const [node,state] of moduleMarks) {
      if (targets.get(node) === state.key && modes[state.key] === state.mode && query === state.query) continue;
      node.removeAttribute('data-ac-module-hidden');
      // 内容重新出现后让布局重新测量曾因模块隐藏而变空的外层容器。
      for (let parent = node.parentElement; parent && parent !== root; parent = parent.parentElement) {
        if (layoutMarks.get(parent) === 'empty') parent.removeAttribute('data-ac-empty');
      }
      state.row?.remove();
      moduleMarks.delete(node);
      changed = true;
    }
    for (const [node,key] of targets) {
      let state = moduleMarks.get(node);
      if (!state) {
        state = {key, mode:modes[key], query};
        moduleMarks.set(node,state);
        node.toggleAttribute('data-ac-module-hidden',true);
        changed = true;
        if (state.mode === 'fold') {
          const label = MODULES[currentSite][key][0];
          const row = state.row = element(node.matches('li') ? 'li' : 'div','ac-module-row');
          const toggle = button('展开' + label, () => {
            const closed = node.toggleAttribute('data-ac-module-hidden');
            toggle.textContent = (closed ? '展开' : '收起') + label;
            toggle.setAttribute('aria-expanded',String(!closed));
            refresh();
          });
          toggle.setAttribute('aria-expanded','false');
          row.append(toggle);
        }
      }
      if (state.row && node.previousElementSibling !== state.row) {
        node.before(state.row);
        changed = true;
      }
    }
    return changed;
  }

  function updateCounter(item, number) {
    if (currentSite === 'baidu' && !baiduReady) return;
    const heading = resultHeading(item);
    if (!heading) return;
    const baidu = currentSite === 'baidu';
    const meta = baidu ? findBaiduMeta(item) : null;
    const count = baidu ? meta?.querySelector('.ac-counter') : heading.querySelector('.ac-counter');
    if (!config.isCounterEnable || !number) {
      count?.remove();
    } else if (!count) {
      const span = element('span', 'ac-counter', number);
      if (baidu) baiduMeta(item).append(span);
      else heading.prepend(span);
    } else if (count.textContent !== String(number)) count.textContent = number;
    if (meta && !meta.childElementCount) meta.remove();
  }
