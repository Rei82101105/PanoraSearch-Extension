  let panel;

  // Shadow DOM 将面板与搜索页、自定义样式隔离。原生 dialog 负责焦点和 Esc。
  const PANEL_CSS = `
    :host{all:initial}
    *,*::before,*::after{box-sizing:border-box}
    [hidden]{display:none!important}
    dialog{
      color-scheme:light;
      --bg:#fff;--rail:#edf2f9;--surface:#f3f6fa;--field:#fff;--segment:#e5ebf3;
      --ink:#192435;--muted:#53647b;--blue:#125dcc;--on-blue:#fff;--tint:#d9e9ff;
      --hover:#315a9910;--track:#8492a6;--bar:#7f91aa;--error:#b3261e;
      --pad:clamp(22px,3vw,36px);--inset:20px;--radius:14px;
      width:min(920px,calc(100vw - 40px));height:min(648px,calc(100dvh - 32px));
      max-height:none;max-width:none;overflow:hidden;padding:0;border:0;border-radius:20px;
      color:var(--ink);background:var(--bg);font:15px/1.5 "Segoe UI",system-ui,"Microsoft YaHei UI",sans-serif;
      box-shadow:0 18px 70px #0b1c3833,0 3px 12px #0b1c3814;
    }
    dialog[open]{display:grid;grid-template-columns:clamp(184px,23%,212px) minmax(0,1fr)}
    dialog.standalone[open]{position:relative;inset:auto;width:100%;height:var(--panora-dialog-height,clamp(560px,76dvh,744px));
      box-shadow:0 6px 28px #20345010;margin:0 auto}
    dialog::backdrop{background:#14213a50}
    button,input,textarea,select{font:inherit;color:inherit;border:0}
    button{background:none;padding:0;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:10px;border-radius:9px}
    :where(button:enabled:hover){background-color:var(--hover)}
    :focus-visible{outline:2px solid var(--blue);outline-offset:2px}
    svg{flex:none}
    aside,section{min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--track) transparent}
    aside{display:flex;flex-direction:column;background:var(--rail);padding:0 14px 16px}
    .brand{display:flex;align-items:center;gap:10px;padding:0 12px;font-size:22px;letter-spacing:-.7px;font-weight:650;min-height:84px}
    nav{display:flex;flex-direction:column;gap:4px}
    nav button,.reset{justify-content:flex-start;flex:none;min-height:44px;padding:0 15px;gap:13px;border-radius:12px}
    nav button:not([aria-current=true]) svg,.reset{color:var(--muted)}
    nav button[aria-current=true]{color:var(--blue);background:var(--field);font-weight:600}
    nav button:nth-child(6){margin-top:14px}
    .reset{margin-top:auto;font-size:14px}
    main{min-width:0;min-height:0;display:flex;flex-direction:column}
    header,footer,.row,.domain,.pair,.preferences,.float-options{display:flex;align-items:center;justify-content:space-between;gap:12px}
    header{padding:0 var(--pad);min-height:84px}
    h1{font-size:22px;line-height:32px;font-weight:600;margin:0}
    .close{width:34px;height:34px;color:var(--muted);border-radius:50%;margin-right:-6px}
    section{flex:1;padding:0 var(--pad) 8px}
    section:has(.pair .position-mode){scroll-padding-top:76px}
    h2{margin:20px 0 10px;font-size:14px;font-weight:600}
    h2:first-child{margin-top:0}
    .hint,small{display:block;font-size:13px;color:var(--muted);font-weight:400}
    .pair{flex-wrap:wrap;gap:6px 10px;margin-bottom:14px}
    .pair h2{margin:0}
    .modes{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-bottom:18px}
    .mode{position:relative;flex-direction:column;gap:10px;min-width:0;border-radius:var(--radius);
      padding:20px 0 13px;font-size:14px;background:var(--surface);color:var(--muted)}
    .mode:enabled:hover:not([aria-pressed=true]){background:var(--segment)}
    .mode[aria-pressed=true]{color:var(--blue);background:var(--tint);--bar:var(--blue);font-weight:600}
    .mode[aria-pressed=true] svg{position:absolute;right:7px;top:7px;padding:2px;background:var(--blue);color:var(--on-blue);border-radius:50%}
    .mode[aria-pressed=false] svg{display:none}
    .sketch{width:min(64px,68%);height:35px;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px}
    .sketch i{display:block;border-radius:2px;--faint:color-mix(in srgb,var(--bar) 38%,transparent);
      background:repeating-linear-gradient(var(--bar) 0 4px,transparent 4px 7px,var(--faint) 7px 10px,transparent 10px 13px,var(--faint) 13px 16px,transparent 16px 19px)}
    .m0{grid-template-columns:2fr 1fr}.m0 i:last-child{background:var(--faint)}
    .m2 i{width:65%;margin:auto;height:100%}

    .group,.preferences,.domain{background:var(--surface);border-radius:var(--radius)}
    .group{padding:4px 0}
    .group+.group{margin-top:14px}
    .row{padding:12px var(--inset);min-height:54px;cursor:pointer}
    .row:first-child{border-start-start-radius:var(--radius);border-start-end-radius:var(--radius)}
    .row:last-child{border-end-start-radius:var(--radius);border-end-end-radius:var(--radius)}
    label.row:not(:has(:disabled)):hover{background:var(--hover)}
    .row small{margin-top:3px}
    .row:has(:disabled),.float-options :disabled,.domain-filter button:disabled{opacity:.65;cursor:default}
    .switch{appearance:none;margin:0;width:38px;height:22px;border-radius:16px;background:var(--track);cursor:inherit;flex:none}
    .switch::before{content:'';display:block;width:16px;height:16px;border-radius:50%;margin:3px;background:white;transition:transform .15s}
    .switch:checked{background:var(--blue)}
    .switch:checked::before{background:var(--on-blue);transform:translateX(16px)}
    select{font-size:14px;min-width:0;border-radius:8px;background:var(--field);padding:7px 10px;cursor:pointer}
    select:enabled:hover{background:var(--tint)}
    .preferences{padding:14px var(--inset);gap:10px 20px;flex-wrap:wrap}
    .preferences label{display:flex;align-items:center;gap:12px}
    .paging .row{padding-block:4px;min-height:40px}
    .paging small{margin-top:1px}
    .paging select{width:142px;max-width:50%;padding-block:5px}
    .position-mode{display:flex;flex-shrink:0;padding:3px;gap:2px;background:var(--segment);border-radius:10px}
    .position-mode button{font-size:13px;padding:6px 14px;border-radius:7px;color:var(--muted)}
    .position-mode button[aria-pressed=true]{background:var(--field);color:var(--blue);font-weight:600}
    .pair:has(.position-mode){position:sticky;top:0;z-index:1;background:var(--bg);padding-bottom:12px;margin-bottom:0}
    .pair .position-mode{background:var(--surface)}
    .pair .position-mode button[aria-pressed=true]{background:var(--blue);color:var(--on-blue)}
    .row:has(.position-mode){padding-block:8px;cursor:default}
    .float-options{flex-wrap:wrap;padding:0 var(--inset) 14px}
    .float-options select{min-width:140px}
    .reset-buttons{font-size:14px;color:var(--blue);gap:6px;margin-top:10px;padding:8px 12px}
    footer{padding:10px var(--pad) 14px;font-size:13px;color:var(--muted);min-height:58px}
    footer span{display:inline-flex;align-items:center;gap:6px}
    footer select{background:var(--surface);font-size:13px;color:var(--ink)}
    .compact-reset{display:none}

    .detail{padding:16px var(--inset)}
    .detail h2{margin-bottom:5px;font-size:15px}
    .data-buttons{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}
    .data-buttons button,.domain button{background:var(--field);color:var(--blue);padding:7px 16px;font-size:14px}
    .data-buttons button:enabled:hover,.domain button:enabled:hover{background:var(--tint)}
    .data-buttons button:first-child:not(:only-child),.primary{color:var(--on-blue);background:var(--blue)}
    .data-buttons button:first-child:not(:only-child):hover,.primary:enabled:hover{background:color-mix(in srgb,var(--blue) 88%,var(--ink))}
    .detail .danger button,.domain-filter button{color:var(--error)}
    form,.domain-filter{display:flex;gap:8px;margin:12px 0 6px}
    input[type=text],textarea{background:var(--surface);border-radius:10px;padding:10px 12px;min-width:0;width:100%}
    input::placeholder,textarea::placeholder{color:var(--muted)}
    textarea{display:block;resize:vertical;min-height:136px;font:13px/1.6 Consolas,monospace}
    .group textarea{background:var(--field);width:calc(100% - 2 * var(--inset));margin:0 auto 14px}
    .group+.hint:not(:empty){margin-top:12px}
    form textarea{min-height:52px;font:inherit}
    .primary{padding:0 20px;flex:none}
    .domain{padding:8px 12px;overflow-wrap:anywhere;margin-top:5px}
    .domain button,.domain-filter button{flex:none;font-size:13px;padding:6px 10px}
    .error{font-size:13px;color:var(--error)}
    .empty{padding:18px 0;text-align:center;color:var(--muted);font-size:13px}
    @media(prefers-color-scheme:dark){
      dialog{color-scheme:dark;--bg:#202329;--rail:#191d23;--surface:#2b3039;--field:#373e49;--segment:#21262f;
        --ink:#edf1f7;--muted:#b2bfce;--blue:#9bc3ff;--on-blue:#082e64;--tint:#203f69;
        --hover:#ffffff0d;--track:#727d8e;--bar:#afbed2;--error:#ffb4ab}
    }
    @media(orientation:portrait) and (min-height:800px){
      dialog[open]:not(.standalone){height:min(704px,calc(100dvh - 40px))}
    }
    @media(max-width:850px){
      dialog{--pad:20px;--inset:14px;font-size:14px}
      .preferences{gap:8px}.preferences label{gap:6px}
      .mode{font-size:13px}
      .mode svg{display:none}
      .pair small{font-size:12px}
    }
    @media(max-width:700px){
      dialog[open]{--pad:16px;--radius:11px;grid-template-columns:100%;grid-template-rows:auto minmax(0,1fr);
        width:calc(100vw - 16px);height:min(676px,calc(100dvh - 16px));border-radius:14px}
      aside{padding:0 10px 10px}
      .brand{font-size:18px;min-height:50px;padding-left:6px}
      .brand svg{width:25px;height:25px}
      nav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}
      nav button,nav button:nth-child(6){justify-content:center;font-size:13px;min-height:34px;padding:0;margin:0;gap:0;border-radius:8px}
      nav svg,.reset,footer .scope{display:none}
      header{min-height:16px}h1{font-size:17px}
      .close{position:absolute;right:16px;top:8px}
      .modes{gap:5px;margin-bottom:12px}
      .mode{font-size:12px;padding:12px 0 9px;gap:6px}
      .sketch{height:26px;gap:2px}
      .row{padding-block:10px;min-height:46px}
      .group+.group{margin-top:10px}
      footer{padding-block:6px;min-height:48px;font-size:12px}
      .compact-reset{display:inline-flex;padding:5px}
      .hint,small{font-size:12px}
    }
    @media(max-width:700px) and (min-height:621px){h1{display:none}}
    @media(max-width:510px){
      dialog[open]{--pad:12px;--inset:12px}
      .preferences{padding-block:10px}
      .preferences label{font-size:13px;gap:4px}
      .preferences select{font-size:13px;padding:6px 3px}
      .position-mode button,.float-options select{font-size:13px;padding:6px 9px}
      .float-options select{min-width:118px}
      .row,.float-options,footer{gap:6px}
      .pair{margin-bottom:10px}
      .row:has(.position-mode){flex-wrap:wrap}
    }
    @media(max-width:370px){
      dialog[open]{--pad:9px;--inset:9px}
      nav button{font-size:11px}
      .modes{gap:3px}
      .preferences label{font-size:12px}
      .preferences{gap:6px}
      .row{min-height:42px;padding-block:7px}
      .position-mode button{font-size:12px;padding:6px 7px}
      .float-options select{min-width:110px}
      .range{padding-inline:5px}
    }
    @media(max-width:319px){.modes{grid-template-columns:repeat(3,minmax(0,1fr))}footer{flex-wrap:wrap}}
    @media(max-height:620px){
      .brand{min-height:46px}header{min-height:46px}
      nav button,nav button:nth-child(6){margin-top:0;min-height:34px}
      .reset{min-height:34px}
      .close{top:6px}
      .row{min-height:42px;padding-block:6px}
      footer{min-height:40px;padding-block:4px}
    }
    @media(max-height:620px) and (max-width:700px){header{min-height:10px}aside{padding-block:6px}.brand{display:none}.close{position:static}}
    /* 工具栏内嵌页有独立的引擎栏，不再重复显示当前分类标题。 */
    @media(max-height:620px) and (max-width:700px){
      .standalone header{display:none}
      .standalone section{padding-top:10px}
      .standalone .preferences{padding-block:8px}
      .standalone h2{margin-block:10px 6px}
      .standalone .pair h2{margin:0}
      .standalone .pair,.standalone .modes{margin-bottom:8px}
      .standalone .row{min-height:38px}
    }
    @media(max-height:470px){
      .brand{display:none}aside{padding-top:6px}header{min-height:38px}
      .pair:has(.position-mode){position:static}
    }
    @media(prefers-reduced-motion:reduce){.switch::before{transition:none}}
    @media(forced-colors:active){
      .switch{appearance:auto}
      .switch::before{display:none}
      select,textarea,input[type=text],.primary,.data-buttons button{border:1px solid ButtonText}
      [aria-pressed=true],nav button[aria-current=true]{outline:2px solid Highlight;outline-offset:-3px}
    }
  `;

  function openSettings() {
    if (panel) return;
    const mount = element('div');
    mount.id = 'ac-settings-mount';
    document.body.append(mount);
    const shadow = mount.attachShadow({mode:'open'});
    const dialog = element('dialog');
    dialog.setAttribute('aria-label','Panora 设置');
    if (standalone) dialog.className = 'standalone';
    shadow.append(element('style', '', PANEL_CSS), dialog);
    const aside = element('aside');
    const brand = element('div','brand','Panora');
    brand.prepend(panoraLogo(30));
    const nav = element('nav');
    const reset = button('恢复默认',resetSettings,'reset');
    reset.prepend(icon('reset',16));
    aside.append(brand,nav,reset);
    const main = element('main');
    const header = element('header');
    const heading = element('h1');
    const close = button('', () => dialog.close(),'close');
    close.setAttribute('aria-label','关闭设置');
    close.append(icon('close',20));
    header.append(heading);
    if (!standalone) header.append(close);
    const content = element('section');
    const footer = element('footer');
    const saved = element('span','','自动保存');
    saved.prepend(icon('check',16));
    const scope = element('span','scope');
    const range = element('select','range');
    range.setAttribute('aria-label','设置范围');
    range.add(new Option('全局设置','global'));
    range.add(new Option('仅 '+site.name,'site'));
    range.onchange = () => {
      const engineSettings = {...preferences.engineSettings};
      engineSettings[currentSite] = {values:engineSettings[currentSite]?.values || {}, enabled:range.value === 'site'};
      applyConfig({...preferences,engineSettings},false);
      platform.setValue(STORAGE_KEY, JSON.stringify(preferences));
      render();
    };
    footer.append(saved,scope,range,button('恢复默认',resetSettings,'compact-reset'));
    main.append(header,content,footer);
    dialog.append(aside,main);

    let active = 0;
    const tabs = [
      ['layout','外观布局',renderLayout], ['search','搜索体验',renderSearch],
      ['paging','自动翻页',renderPaging], ['modules','内容模块',renderModules],
      ['block','域名拦截',renderBlockPage], ['floating','悬浮按钮',renderButtons],
      ['code','自定义样式',renderCSS],
      ['data','数据管理',renderData],
    ];
    tabs.forEach(([symbol,label], index) => {
      const tab = button(label, () => { active = index; render(); });
      tab.prepend(icon(symbol));
      nav.append(tab);
    });

    function render() {
      const [,label,draw] = tabs[active];
      heading.textContent = label;
      [...nav.children].forEach((tab,i) => tab.setAttribute('aria-current', String(i === active)));
      content.replaceChildren();
      content.scrollTop = 0;
      range.hidden = !primaryEngine || draw === renderCSS || draw === renderBlockPage || draw === renderModules || draw === renderData;
      scope.hidden = !range.hidden;
      range.value = ownProfile() ? 'site' : 'global';
      scope.textContent = draw === renderBlockPage ? '共用域名列表' :
        draw === renderModules ? '按引擎设置' : draw === renderCSS || draw === renderData ? '本地设置' : '全局设置';
      draw();
    }

    function group(parent = content, style = '') {
      const box = element('div',style ? 'group ' + style : 'group');
      parent.append(box);
      return box;
    }

    function toggle(parent, label, key, description, after) {
      const row = element('label','row');
      const title = element('span','',label);
      if (description) title.append(element('small','',description));
      const control = element('input','switch');
      control.type = 'checkbox';
      control.setAttribute('role','switch');
      control.setAttribute('aria-label',label);
      control.checked = config[key];
      control.onchange = () => {
        applyConfig({...config, [key]:control.checked});
        after?.();
      };
      row.append(title,control);
      parent.append(row);
      return control;
    }

    function updateHint() {
      const hint = content.querySelector('.layout-hint');
      if (!hint) return;
      const grid = document.querySelector('[data-ac-grid]');
      const cols = grid && getComputedStyle(grid).getPropertyValue('--ac-cols').trim();
      let status = '使用原站排版';
      if (config.adsStyleMode) {
        status = cols ? '当前 ' + cols + ' 列' : '自动适应窗口宽度';
        if (cols && +cols < config.adsStyleMode - 1) status += '（已自适应）';
      }
      hint.textContent = site.name + ' · ' + status;
    }

    function renderLayout() {
      const pair = element('div','pair');
      const hint = element('span','hint layout-hint');
      hint.setAttribute('role','status');
      pair.append(element('h2','','结果排列'),hint);
      const modes = element('div','modes');
      modes.setAttribute('role','group');
      modes.setAttribute('aria-label','结果排列');
      const select = () => [...modes.children].forEach(btn =>
        btn.setAttribute('aria-pressed', String(+btn.dataset.mode === config.adsStyleMode)));
      layoutModes.forEach((label,i) => {
        const mode = button(label, () => {
          chooseLayout(i);
          select();
        }, 'mode');
        mode.dataset.mode = i;
        const sketch = element('span','sketch m' + i);
        for (let n = 0; n < (i === 0 ? 2 : Math.max(1,i-1)); n++) sketch.append(element('i'));
        mode.prepend(sketch,icon('check',16));
        modes.append(mode);
      });
      select();
      content.append(pair,modes);
      updateHint();
      const options = element('div','preferences');
      function choice(name, label, choices, value, change) {
        const field = element('label','',label);
        const select = element('select');
        select.setAttribute('aria-label',name);
        for (const [key,text] of choices) select.add(new Option(text,key));
        select.value = value;
        select.onchange = () => change(select.value);
        field.append(select);
        options.append(field);
      }
      choice('阅读密度','阅读密度',[['compact','紧凑'],['standard','标准'],['relaxed','宽松']],config.density,
        density => applyConfig({...config,density}));
      choice('窗口布局','窗口布局',[['auto','自动适应'],['remember','按尺寸记忆']],config.rememberLayout?'remember':'auto',
        value => {applyConfig({...config,rememberLayout:value==='remember'}); select();});
      content.append(options);
      content.append(element('h2','','结果样式'));
      const appearance = group();
      toggle(appearance,'深色模式跟随系统','isDarkModeEnable');
      toggle(appearance,'显示结果序号','isCounterEnable');
      toggle(appearance,'移除链接下划线','isALineDisable');
    }

    function renderSearch() {
      const links = group();
      toggle(links,'去除重定向','isRedirectEnable','尽量直接打开目标网址');
      toggle(links,'在新标签页打开结果','openResultsInNewTab','仅用于搜索结果标题');
      toggle(links,'弱化已访问链接','dimVisitedLinks','使用浏览器的访问记录，Panora 不保存历史');
      const actions = group();
      toggle(actions,'显示结果操作菜单','showResultActions',primaryEngine ? '复制链接、搜索站点、本次隐藏或拦截域名' : '复制链接、搜索站点或拦截域名');
      if (primaryEngine || standalone) toggle(actions,'键盘浏览结果','keyboardNavigation','J 下一条，K 上一条，Enter 打开。输入时停用');
      toggle(actions,'过滤广告','isAdsEnable','关闭后刷新页面可恢复已移除的内容');
    }

    function renderPaging() {
      const paging = element('div','paging');
      const loading = group(paging);
      function switchRow(label, key, hint) {
        return toggle(loading,label,key,hint,sync);
      }
      function choice(label, key, values) {
        const row = element('label','row',label);
        const select = element('select');
        select.setAttribute('aria-label',label);
        for (const [value,text] of values) {
          const option = element('option','',text);
          option.value = String(value);
          option.selected = config[key] === value;
          select.append(option);
        }
        select.onchange = () => {
          applyConfig({...config,[key]:values[select.selectedIndex][0]});
          sync();
        };
        row.append(select);
        loading.append(row);
        return select;
      }
      const enable = switchRow('启用连续翻页','isAutopage');
      choice('加载方式','pageMode',[['auto','滚动加载'],['manual','点击加载']]);
      const threshold = choice('距页底触发距离','pageThreshold',[[0,'默认 420 px'],[.25,'四分之一屏'],[.5,'半屏'],[1,'一屏'],[2,'两屏']]);
      const limit = choice('自动加载上限','pageLimit',[0,2,3,5,10,20,50].map(n => [n,n ? '共 ' + n + ' 页' : '不限']));
      limit.title = '含起始页，达到上限后可点击加载下一页';
      const pause = switchRow('切到后台时暂停自动加载','pauseWhenHidden');
      const automatic = [threshold,limit,pause];
      if (primaryEngine) {
        automatic.push(switchRow('智能预加载','prefetchNext','向下滚动时提前请求一页，到达触发距离再显示'));
        automatic.push(switchRow('返回时恢复阅读位置','restoreReading','在原标签页后退，30 分钟内最多补载 4 页'));
      }
      const navigation = group(paging);
      toggle(navigation,'显示分页分隔线','showPageSeparators');
      toggle(navigation,'显示页码导航','showPageNavigator','跳至本次已加载的页面');
      toggle(navigation,'智能去重','smartDedup','合并仅跟踪参数不同的链接');
      function sync() {
        for (const control of paging.querySelectorAll('input,select')) {
          control.disabled = control !== enable && (!config.isAutopage ||
            (config.pageMode === 'manual' && automatic.includes(control)));
        }
      }
      sync();
      content.append(paging);
    }

    let moduleSite = MODULES[currentSite] ? currentSite : 'bing';
    function renderModules() {
      scope.textContent = '仅适用于' + SITES[moduleSite].name;
      const engines = element('div','position-mode');
      engines.setAttribute('role','group');
      engines.setAttribute('aria-label','选择搜索引擎');
      for (const name of Object.keys(MODULES)) {
        const tab = button(SITES[name].name, () => { moduleSite = name; render(); });
        tab.setAttribute('aria-pressed',String(moduleSite === name));
        engines.append(tab);
      }
      const pair = element('div','pair');
      pair.append(engines,element('small','','折叠后可在搜索页展开'));
      content.append(pair);
      const modules = group();
      for (const [key,[label]] of Object.entries(MODULES[moduleSite])) {
        const row = element('div','row');
        const options = element('div','position-mode');
        options.setAttribute('role','group');
        options.setAttribute('aria-label',label);
        function sync() {
          const value = config.moduleModes?.[moduleSite]?.[key] ?? (key === 'tools' ? 'hide' : 'show');
          for (const option of options.children)
            option.setAttribute('aria-pressed',String(option.value === (['fold','hide'].includes(value) ? value : 'show')));
        }
        for (const [value,text] of [['show','显示'],['fold','折叠'],['hide','隐藏']]) {
          if (key === 'tools' && value === 'fold') continue;
          const option = button(text, () => {
            const modes = {...config.moduleModes?.[moduleSite], [key]:value};
            applyConfig({...config, moduleModes:{...config.moduleModes,[moduleSite]:modes}});
            sync();
          });
          option.value = value;
          options.append(option);
        }
        sync();
        row.append(element('span','',label),options);
        modules.append(row);
      }
    }

    function renderButtons() {
      function controls(item, label, key, hint) {
        const box = group();
        const positions = element('div','float-options');
        positions.setAttribute('role','group');
        positions.setAttribute('aria-label',label);
        const enabled = toggle(box,'显示' + label, key, hint, sync);
        const modes = element('div','position-mode');
        const fixed = button('固定', () => {
          if (item.mode() === 'drag') change(item.saved ? 'saved' : 'right-bottom');
        });
        const drag = button('自由拖动', () => change('drag'));
        modes.append(fixed,drag);
        const select = element('select');
        select.setAttribute('aria-label',label + '固定位置');
        for (const [value,text] of anchors) select.add(new Option(text,value));
        if (item.saved) select.add(new Option('上次拖动位置','saved'));
        select.onchange = () => change(select.value);
        const guide = element('small','','拖动后自动保存位置');
        positions.append(modes,select,guide);
        box.append(positions);
        function change(value) {
          if (item.mode() === value) return;
          if (value === 'drag' && !item.saved) {
            item.remember();
            select.add(new Option('上次拖动位置','saved'));
          }
          applyConfig({...config, [item.placement]:value});
          sync();
        }
        function sync() {
          const mode = item.mode();
          const free = mode === 'drag';
          fixed.setAttribute('aria-pressed',String(!free));
          drag.setAttribute('aria-pressed',String(free));
          fixed.disabled = drag.disabled = select.disabled = !enabled.checked;
          select.hidden = free;
          guide.hidden = !free;
          if (!free) select.value = mode;
        }
        sync();
      }
      controls(settingsButton,'设置按钮','showSettingsButton',platform.onAction ? '隐藏后仍可从浏览器工具栏打开设置' : '隐藏后可从脚本管理器打开「Panora 设置」');
      controls(topButton,'回到顶部按钮','showBackToTop','向下滚动 400 像素后显示');
      const resetButtons = button('恢复按钮默认值', () => {
        clearButtonPositions();
        applyConfig({...config,...buttonDefaults});
        render();
      },'reset-buttons');
      resetButtons.prepend(icon('reset',15));
      content.append(resetButtons);
    }

    function renderBlockPage() {
      const sync = () => { hide.disabled = show.disabled = !config.isBlockEnable; };
      const rules = group();
      toggle(rules,'启用域名拦截','isBlockEnable',null,sync);
      const hide = toggle(rules,'完全隐藏已拦截的结果','isBlockResultDisplay','关闭时保留提示，可以临时展开');
      const show = toggle(rules,'在标题旁显示拦截按钮','isBlockBtnDisplay');
      sync();
      const form = element('form');
      const text = element('textarea');
      text.rows = 2;
      text.placeholder = '输入域名或网址，可每行一个或用逗号分隔';
      text.setAttribute('aria-label','要拦截的域名');
      const submit = element('button','primary','添加');
      submit.type = 'submit';
      const error = element('div','error');
      error.setAttribute('role','alert');
      form.append(text,submit);
      form.onsubmit = event => {
        event.preventDefault();
        const values = text.value.split(/[\n,，]+/).map(v => v.trim()).filter(Boolean).map(normalizeDomain);
        if (!values.length || values.includes('')) { error.textContent = '请检查域名或网址，尚未添加任何条目'; return; }
        const next = new Set([...blockList,...values]);
        if (next.size === blockList.length) { error.textContent = '域名已在列表中'; return; }
        search.value = '';
        saveBlocks(next);
        text.value = error.textContent = '';
        text.focus();
      };
      const filter = element('div','domain-filter');
      const search = element('input');
      search.type = 'text';
      search.placeholder = '搜索拦截列表';
      search.setAttribute('aria-label','搜索拦截列表');
      search.oninput = renderBlocks;
      filter.append(search,button('移除匹配项', () => {
        const query = search.value.trim().toLowerCase();
        const keep = blockList.filter(d => !d.toLowerCase().includes(query));
        const count = blockList.length - keep.length;
        if (count && confirm(query ? '移除匹配的 ' + count + ' 条拦截规则？' : '清空全部 ' + count + ' 条拦截规则？')) {
          saveBlocks(keep);
        }
      }));
      content.append(element('h2','block-title'),element('div','hint','默认包含子域名。只拦截子域名可用 *.example.com。'),
        form,error,filter,element('div','domains'));
      renderBlocks();
    }

    function renderBlocks() {
      if (tabs[active][2] !== renderBlockPage) return;
      const query = content.querySelector('.domain-filter input').value.trim().toLowerCase();
      const matches = blockList.filter(d => d.toLowerCase().includes(query));
      const remove = content.querySelector('.domain-filter button');
      remove.disabled = !matches.length;
      remove.textContent = query ? '移除匹配项' : '清空列表';
      content.querySelector('.block-title').textContent = '拦截列表 · ' + (query ? matches.length + ' / ' : '') + blockList.length;
      const list = content.querySelector('.domains');
      list.replaceChildren();
      if (!matches.length) list.append(element('div','empty',query ? '没有匹配的域名' : '还没有拦截任何域名'));
      for (const name of matches.reverse()) {
        const row = element('div','domain',name);
        row.append(button('移除', () => saveBlocks(blockList.filter(d => d !== name))));
        list.append(row);
      }
    }

    function renderData() {
      const status = element('div','hint');
      status.setAttribute('role','status');
      const file = element('input');
      file.type = 'file';
      file.accept = '.json,application/json';
      file.hidden = true;
      const buttons = element('div','data-buttons');
      buttons.append(button('导出备份', () => {
        try {
          const data = {format:'PanoraSearch/1',settings:backupSettings(preferences,false,true),
            blocks:blockList,positions:[settingsButton.saved,topButton.saved]};
          const link = element('a');
          link.href = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
          link.download = 'PanoraSearch-' + new Date().toISOString().slice(0,10) + '.json';
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href),30000);
        } catch { status.textContent = '导出失败，请检查当前设置。'; }
      }),button('导入备份', () => file.click()));
      file.onchange = async () => {
        const source = file.files[0];
        file.value = '';
        if (!source) return;
        let data;
        try { data = readBackup(await source.text()); }
        catch { status.textContent = '备份格式不正确，未更改设置。'; return; }
        if (!file.isConnected || !confirm('将替换所有引擎设置、按钮位置、自定义 CSS 和 ' +
            blockList.length + ' 条拦截规则。备份含 ' + data.blocks.length + ' 条规则。仅导入可信文件，继续吗？')) return;
        const positions = [settingsButton,topButton];
        const values = {
          [STORAGE_KEY]:JSON.stringify(data.settings),
          [BLOCK_KEY]:JSON.stringify(data.blocks),
          [settingsButton.key]:JSON.stringify(data.positions[0]),
          [topButton.key]:JSON.stringify(data.positions[1]),
        };
        file.disabled = true;
        try {
          if (platform.restoreBackup) await platform.restoreBackup(values);
          else for (const [key,value] of Object.entries(values)) platform.setValue(key,value);
        } catch {
          status.textContent = '未能保存备份，请检查存储空间后重试。';
          return;
        } finally { file.disabled = false; }
        for (const item of positions) item.restore(values[item.key]);
        blockList = data.blocks;
        revealed = new WeakMap();
        undoNotice?.remove();
        applyConfig(data.settings,false);
        if (file.isConnected) {
          render();
          content.querySelector('[role="status"]').textContent = '已恢复备份。刷新后可重新处理原站内容。';
        } else panel?.render();
      };
      const pause = element('div','data-buttons');
      pause.append(button('暂停并刷新', () => {
        try {
          sessionStorage.setItem(pauseKey,'1');
          location.reload();
        } catch { status.textContent = '浏览器不允许临时存储，无法暂停。'; }
      }));
      group(content,'detail').append(element('h2','','本地备份'),
        element('div','hint','包含各引擎设置、按钮位置、拦截列表和自定义 CSS。请妥善保管文件。'),
        buttons,file);
      if (!standalone) group(content,'detail').append(element('h2','','查看原始页面'),
        element('div','hint','仅暂停当前标签页一次。再次刷新即可恢复 Panora。'),pause);
      if (primaryEngine && preferences.engineSettings?.[currentSite]) {
        const resetSite = element('div','data-buttons danger');
        resetSite.append(button('清除独立设置', () => {
          if (!confirm('清除 ' + site.name + ' 的独立设置并使用全局设置？内容模块、域名列表和自定义 CSS 会保留。')) return;
          const engineSettings = {...preferences.engineSettings};
          delete engineSettings[currentSite];
          applyConfig({...preferences,engineSettings},false);
          platform.setValue(STORAGE_KEY,JSON.stringify(preferences));
          render();
        }));
        group(content,'detail').append(element('h2','',site.name + ' 独立设置'),resetSite);
      }
      content.append(status);
    }

    function renderCSS() {
      for (const local of [false,true]) {
        const label = local ? '仅 ' + site.name : '所有搜索引擎';
        const row = element('label','row',label);
        const on = element('input','switch');
        on.type = 'checkbox';
        on.setAttribute('role','switch');
        const editor = element('textarea');
        editor.spellcheck = false;
        editor.setAttribute('aria-label',label + ' CSS');
        editor.placeholder = '/* 在此输入 CSS */';
        on.checked = local ? siteStyle().enabled : config.commonStyleEnable;
        editor.value = local ? siteStyle().css : config.commonStyleLess;
        const update = () => {
          const patch = local ?
            { siteStyles:{ ...config.siteStyles,[currentSite]:{enabled:on.checked, css:editor.value} } } :
            { commonStyleEnable:on.checked, commonStyleLess:editor.value };
          saveChanges(patch);
          config = activeConfig();
          applyStyles();
        };
        on.onchange = editor.oninput = update;
        row.append(on);
        group().append(row,editor);
      }
      content.append(element('div','hint','打开开关后在搜索页生效。当前引擎的样式在通用样式之后加载。'));
    }

    dialog.onclose = () => { panel = null; mount.remove(); };
    dialog.onkeydown = event => event.stopPropagation();
    dialog.onclick = event => {
      if (standalone || event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    };
    panel = {
      render, renderBlocks, updateHint,
      renderButtonsIfOpen() { if (tabs[active][2] === renderButtons) render(); },
    };
    render();
    if (standalone) {
      dialog.addEventListener('cancel', event => event.preventDefault());
      dialog.show();
    } else dialog.showModal();
  }
