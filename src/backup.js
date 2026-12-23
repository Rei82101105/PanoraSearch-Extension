  // 只处理脚本自己的可移植设置。旧版遗留键不应进入新备份。
  function backupSettings(input, local = false, exporting = false) {
    const output = {};
    const record = v => v && typeof v === 'object' && !Array.isArray(v);
    const mapOf = (value, keys, check) => record(value) &&
      Object.entries(value).every(([k,v]) => keys.includes(k) && check(v,k));
    const placement = v => anchors.has(v) || v === 'saved' || v === 'drag';
    const checks = {
      adsStyleMode:v => layoutModes.has(v),
      density:v => ['standard','compact','relaxed'].includes(v),
      pageMode:v => v === 'auto' || v === 'manual',
      pageLimit:v => [0,2,3,5,10,20,50].includes(v),
      pageThreshold:v => [0,.25,.5,1,2].includes(v),
      settingsPlacement:placement, topPlacement:placement,
      windowLayouts:v => mapOf(v,['narrow','portrait','medium','wide'],n => layoutModes.has(n)),
      moduleModes:v => mapOf(v,Object.keys(MODULES),(m,k) =>
        mapOf(m,Object.keys(MODULES[k]),(value,key) => (key === 'tools' ? ['show','hide'] : ['show','fold','hide']).includes(value))),
      siteStyles:v => mapOf(v,Object.keys(SITES),style => record(style) && typeof style.enabled === 'boolean' &&
        typeof style.css === 'string' && Object.keys(style).length === 2),
    };
    if (!record(input)) throw new Error('settings');
    for (const [key,value] of Object.entries(input)) {
      // 1.6.1 备份仍带有已停用的站点特例，升级时忽略且不重新启用。
      if (key === 'baidu_doRemoveSug' || key === 'google_useBaiduLogo') continue;
      if ((!Object.hasOwn(DEFAULT_CONFIG,key) && !Object.hasOwn(buttonDefaults,key)) ||
          (local && sharedKeys.has(key))) {
        if (exporting) continue;
        throw new Error('key');
      }
      if (key === 'engineSettings') {
        output[key] = {};
        if (!mapOf(value,Object.keys(MODULES),(profile,name) => {
          if (!record(profile) || typeof profile.enabled !== 'boolean') return false;
          output[key][name] = {enabled:profile.enabled,values:backupSettings(profile.values,true,exporting)};
          return true;
        })) throw new Error('engine');
      } else {
        if (checks[key] ? !checks[key](value) : typeof value !== typeof DEFAULT_CONFIG[key]) throw new Error(key);
        output[key] = value;
      }
    }
    return output;
  }

  function readBackup(text) {
    const data = JSON.parse(text);
    if (data.format !== 'PanoraSearch/1' || !Array.isArray(data.blocks) ||
        !data.blocks.every(d => typeof d === 'string' && d.trim()) ||
        !Array.isArray(data.positions) || data.positions.length !== 2 ||
        !data.positions.every(pos => pos === null || (Number.isFinite(pos.right) && Number.isFinite(pos.bottom))))
      throw new Error('format');
    const settings = backupSettings(data.settings);
    // 旧版备份缺少的可选项沿用关闭状态。
    for (const key of ['prefetchNext','restoreReading','keyboardNavigation']) settings[key] ??= DEFAULT_CONFIG[key];
    if (Object.keys(DEFAULT_CONFIG).some(key => !Object.hasOwn(settings,key))) throw new Error('incomplete');
    return {settings:parseConfig(settings), blocks:parseBlocks(data.blocks), positions:data.positions};
  }

  function resetSettings() {
    if (!confirm('恢复所有引擎的默认设置并清空自定义 CSS？已拦截的域名会保留。')) return;
    clearButtonPositions();
    applyConfig(parseConfig({}), false);
    platform.setValue(STORAGE_KEY,JSON.stringify(preferences));
    panel?.render();
  }
