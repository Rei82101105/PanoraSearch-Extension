  // Google 会把概览放在结果网格外或与首条网页放在同一个分组中。
  const googleFeature = ':is(' + googleBlocks + ')';
  function googlePanel(node) {
    return node.closest('#center_col') && !node.matches('form,nav,[role="dialog"],[aria-modal="true"]') &&
      (node.matches(googleBlocks) || node.querySelector(googleBlocks));
  }

  const GOOGLE_LAYOUT = `
    html[data-ac-layout] body :is([data-ac-panel],[data-ac-wide]) :is(${googleBlocks}),
    html[data-ac-layout] body :is([data-ac-panel],[data-ac-wide]) :is(div,section,article):has(${googleFeature}),
    html[data-ac-layout] body ${googleFeature} :is(article,section,p,pre,table,.g,.MjjYud,.vt6azd,.A6K0A),
    html[data-ac-layout] body ${googleFeature} > div:not([role="dialog"],[aria-modal="true"]) {
      box-sizing:border-box!important;min-width:0!important;max-width:100%!important;
      overflow-wrap:anywhere;
    }
    html[data-ac-layout] body ${googleFeature} :is(pre,table) {
      overflow-x:auto!important;overscroll-behavior-inline:contain;
    }
    :where(html[data-ac-layout] ${googleFeature} table:not([hidden],[aria-hidden="true"])) {display:block}
    html[data-ac-layout] body ${googleFeature} :is(img,video)[width][height] {
      height:auto!important;aspect-ratio:auto attr(width type(<number>)) / attr(height type(<number>));
    }
    @media(max-width:710px) {
      html[data-ac-layout] body [data-ac-panel] {width:calc(100% - 20px)!important}
    }
  `;

  function googleHeader(root) {
    const shown = el => el && el.getClientRects().length && el.getBoundingClientRect().width > 0;
    const input = [...document.querySelectorAll('input[name="q"], textarea[name="q"]')]
      .find(el => !root?.contains(el) && shown(el) && el.getBoundingClientRect().top < innerHeight / 2);
    const fallback = input?.closest('form#tsf, #tsf, #searchform, form') ||
      document.querySelector('#tsf') || document.querySelector('#searchform');
    if (!input) return fallback;
    const safe = el => el && !el.contains(root) && !el.querySelector('#s_tab, #top_nav, #b_results');
    const box = input.closest('.A8SBwf');
    if (safe(box)) return box;
    // 标志已移到页面左侧，宽屏上可能超出初次查找的距离。
    const previous = input.closest('[data-ac-head]');
    if (safe(previous) && previous.querySelector('.logo, #logo')) return previous;
    const ir = input.getBoundingClientRect();
    const logo = [...document.querySelectorAll('#logo, .logo, a[aria-label^="Google"], img[alt^="Google"], svg[aria-label^="Google"], a[href*="/webhp"]')]
      .find(el => {
        if (root?.contains(el) || el.closest('.RNNXgb,.UUbT9') || !shown(el)) return false;
        const r = el.getBoundingClientRect();
        return r.top < ir.bottom + 80 && r.bottom > ir.top - 80 && r.left < ir.right && r.right > ir.left - 400;
      });
    if (logo) {
      const chain = new Set();
      for (let el = logo; el && el !== document.body; el = el.parentElement) chain.add(el);
      let head = null;
      for (let el = input; el && el !== document.body; el = el.parentElement) {
        if (chain.has(el)) { head = el; break; }
      }
      if (safe(head) && [...head.querySelectorAll('input,textarea')].filter(shown).length <= 2) return head;
    }
    return fallback;
  }

  const GOOGLE_HOME = '#logo,.logo,a[href*="/webhp"],a[aria-label="Google"],img[alt="Google"],svg[aria-label="Google"]';
  const GOOGLE_MINI = GOOGLE_HOME + ',a[href="/"],a[href^="/?"],img[src*="google_g"],svg:has(linearGradient),svg:has(path[fill] ~ path[fill] ~ path[fill])';
  function googleCompactBrand(pill, input) {
    // 仅检查输入框前的独立分支。保留放大镜、语音、图片搜索及联想列表。
    for (let field = input; field !== pill; field = field.parentElement) {
      for (let el = field.previousElementSibling; el; el = el.previousElementSibling) {
        if (el.matches('button,.UUbT9,[role="button"]') || el.querySelector('input,textarea,button,.UUbT9')) continue;
        if (el.matches(GOOGLE_MINI) || el.querySelector(GOOGLE_MINI)) return el;
      }
    }
  }

  function markGoogleBrand(head, marks) {
    const pill = head.querySelector('.RNNXgb');
    const input = pill?.querySelector('textarea[name="q"],input[name="q"]:not([type="hidden"])');
    const mini = input && googleCompactBrand(pill, input);
    if (mini) marks.set(mini, 'gmini');
    const brand = [...head.querySelectorAll(GOOGLE_HOME)].find(el =>
      !el.closest('.RNNXgb,.UUbT9,.ac-google-home') && !el.contains(input));
    if (brand) {
      marks.set(brand.querySelector('#logo,a') || brand.closest('a') || brand, 'gbrand');
    } else if (mini) {
      // 页面只提供小图标时使用本地文字链接，不请求额外图片。
      let link = head.querySelector(':scope > .ac-google-home');
      if (!link) {
        link = element('a', 'ac-google-home', 'Google');
        link.href = '/webhp';
        head.prepend(link);
      }
      marks.set(link, 'gbrand');
    }
  }

  function markGoogleHeader(root, marks) {
    const head = googleHeader(root);
    if (!head || marks.has(head)) return;
    marks.set(head, 'head');
    markGoogleBrand(head, marks);
    if (!root) return;
    // Google 在 #searchform 外也可能插入缩进层。遇到结果区的共同祖先即停止。
    const controls = '#gb, #gbwa, a[href*="accounts.google."], a[href*="about.google/products"]';
    for (let child = head; child.parentElement; child = child.parentElement) {
      const row = child.parentElement;
      if (row === document.body || row.contains(root)) break;
      marks.set(row, 'gwrap');
      for (const sibling of row.children) {
        if (sibling === child || sibling.matches(IGNORED_TAGS) || sibling.matches('#top_nav,#hdtb,nav')) continue;
        if (sibling.matches(controls) || sibling.querySelector(controls) ||
            (row.matches('.Q3DXx.yIbDgf') && sibling.matches('.Q3DXx'))) {
          marks.set(sibling, 'gtools');
        }
      }
    }
  }
