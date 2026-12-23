  const STORAGE_KEY = 'ACSearchLocalConfig';
  const BLOCK_KEY = 'ACSearchLocalBlocks';
  const DEFAULT_CONFIG = {
    adsStyleMode: 3, isDarkModeEnable: true, isALineDisable: false,
    isCounterEnable: false, showSettingsButton: true, showBackToTop: true,
    isAutopage: true, isRedirectEnable: true, isAdsEnable: true,
    isBlockEnable: true, isBlockResultDisplay: false, isBlockBtnDisplay: true,
    commonStyleEnable: false, commonStyleLess: '', customStyleEnable: false,
    customStyleLess: '', siteStyles: {},
    density:'standard', rememberLayout:false, windowLayouts:{}, engineSettings:{},
    duck_optimizeDuck: true,
    pageMode: 'auto', pageThreshold: 0, pageLimit: 0, pauseWhenHidden: true,
    showPageSeparators: true, showPageNavigator: false, smartDedup: true,
    prefetchNext: false, restoreReading: false,
    moduleModes: {},
    openResultsInNewTab: false, dimVisitedLinks: false, showResultActions: false, keyboardNavigation: false,
  };

  function read(value, fallback) {
    try { return (typeof value === 'string' ? JSON.parse(value) : value) ?? fallback; }
    catch { return fallback; }
  }

  // 保持已有模式编号，旧版的左对齐单列归入居中单列。
  const layoutModes = new Map([[0,'原站布局'],[2,'单列居中'],[3,'双列'],[4,'三列'],[5,'四列']]);

  function parseConfig(raw) {
    const parsed = read(raw, {});
    const cfg = { ...DEFAULT_CONFIG, ...parsed };
    cfg.siteStyles = { ...parsed.siteStyles };
    const mode = +cfg.adsStyleMode;
    cfg.adsStyleMode = mode === 1 ? 2 : layoutModes.has(mode) ? mode : DEFAULT_CONFIG.adsStyleMode;
    return cfg;
  }

  function parseBlocks(raw) {
    const list = read(raw, []);
    return Array.isArray(list) ? [...new Set(list.filter(d => typeof d === 'string' && d.trim()))] : [];
  }

  const primaryEngine = ['google','baidu','bing'].includes(currentSite);
  function windowClass() {
    if (innerWidth <= 710) return 'narrow';
    if (innerHeight > innerWidth) return 'portrait';
    return innerWidth < 1400 ? 'medium' : 'wide';
  }
  let preferences = parseConfig(platform.getValue(STORAGE_KEY));
  function ownProfile() {
    return primaryEngine && preferences.engineSettings?.[currentSite]?.enabled;
  }
  function activeConfig() {
    const local = ownProfile() ? preferences.engineSettings[currentSite].values : {};
    const merged = {...preferences, ...local};
    if (local?.windowLayouts) merged.windowLayouts = {...preferences.windowLayouts,...local.windowLayouts};
    const remembered = merged.windowLayouts?.[windowClass()];
    if (merged.rememberLayout && layoutModes.has(remembered)) merged.adsStyleMode = remembered;
    return merged;
  }
  const sharedKeys = new Set(['engineSettings','siteStyles','commonStyleEnable','commonStyleLess',
    'customStyleEnable','customStyleLess','moduleModes','isBlockEnable','isBlockResultDisplay','isBlockBtnDisplay']);
  function saveChanges(patch) {
    const local = ownProfile();
    const values = {...preferences.engineSettings?.[currentSite]?.values};
    for (const [key,value] of Object.entries(patch)) {
      if (local && !sharedKeys.has(key)) values[key] = value;
      else preferences[key] = value;
    }
    if (local) preferences.engineSettings[currentSite] = {enabled:true,values};
    platform.setValue(STORAGE_KEY, JSON.stringify(preferences));
  }
  let config = activeConfig();
  let blockList = parseBlocks(platform.getValue(BLOCK_KEY));
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
