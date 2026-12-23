// The first script starts the storage read while Chromium prepares the shared core.
const PanoraChromium = (() => {
  'use strict';
  const options = location.protocol === 'chrome-extension:';
  const keys = ['ACSearchLocalConfig','ACSearchLocalBlocks','acSearchBtnPos','acSearchTopBtnPos'];
  const cache = new Map();
  const listeners = new Map();
  const pending = new Map();
  const batch = new Map();
  // Load layout preferences first. A large block list is only needed at init.
  let readFailed = false;
  async function read(fields) {
    let saved;
    try { saved = await chrome.storage.local.get(fields); }
    catch {
      // An unreadable profile must not get overwritten by defaults.
      readFailed = true;
      return;
    }
    for (const [key,value] of Object.entries(saved)) {
      if (!cache.has(key)) cache.set(key,value);
    }
  }
  const ready = read([keys[0]]);
  let details = read(keys.slice(1)).then(() => { details = null; });
  let handler;
  let writes = Promise.resolve();

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    for (const [key, change] of Object.entries(changes)) {
      if (!keys.includes(key)) continue;
      const value = change.newValue;
      if (batch.has(key) || (pending.has(key) && pending.get(key) === value) || cache.get(key) === value) continue;
      cache.set(key,value);
      for (const fn of listeners.get(key) || []) fn(key,change.oldValue,value,true);
    }
  });

  async function commit(values) {
    if (readFailed) throw new Error('Storage unavailable');
    for (const [key,value] of Object.entries(values)) pending.set(key,value);
    try {
      await chrome.storage.local.set(values);
      for (const [key,value] of Object.entries(values)) {
        if (!batch.has(key)) cache.set(key,value);
      }
    } finally {
      pending.clear();
    }
  }

  async function flush() {
    const values = Object.fromEntries(batch);
    batch.clear();
    try {
      await commit(values);
    } catch (error) {
      for (const key of Object.keys(values)) if (!batch.has(key)) cache.delete(key);
      console.error('[Panora] Failed to save preferences',error);
      alert('Panora 未能保存设置，请检查浏览器的扩展存储空间。');
    }
  }

  // Keep the four fields together and wait for successful storage before applying an import.
  function restoreBackup(values) {
    const result = writes.then(() => commit(values));
    writes = result.catch(() => {});
    return result;
  }

  function setValue(key,value) {
    if (cache.get(key) === value) return;
    cache.set(key,value);
    if (!batch.size) writes = writes.then(flush);
    batch.set(key,value);
  }

  // Search pages only need their own next-page HTML and Baidu /link responses.
  // Do not provide a privileged arbitrary-URL fetch proxy.
  function xhr(request) {
    const url = new URL(request.url,location.href);
    if (url.origin !== location.origin || url.username || url.password ||
        !['/search','/s','/link'].includes(url.pathname)) {
      request.onerror?.();
      return;
    }
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    },request.timeout || 12000);
    fetch(url,{credentials:'same-origin',mode:'same-origin',signal:controller.signal})
      .then(async response => ({
        status:response.status,finalUrl:response.url,responseText:await response.text()
      }))
      .finally(() => clearTimeout(timer))
      .then(request.onload, () => {
        if (timedOut) request.ontimeout?.();
        else if (controller.signal.aborted) request.onabort?.();
        else request.onerror?.();
      });
    return controller;
  }

  if (!options) chrome.runtime.onMessage.addListener((message,sender,sendResponse) => {
    if (sender.id !== chrome.runtime.id || !handler || !message?.type?.startsWith('panora:')) return;
    const response = handler(message.type.slice(7),message.value);
    if (!response) return;
    writes.then(() => sendResponse(response));
    return true;
  });

  async function start(launch) {
    if (!options && !['/s','/search'].includes(location.pathname)) return;
    await ready;
    if (options) await details;
    if (readFailed) {
      if (options) {
        const error = document.createElement('p');
        error.setAttribute('role','alert');
        error.textContent = '无法读取 Panora 设置。原有设置已保留，请重新打开设置页。';
        document.body.append(error);
      }
      return;
    }
    const engine = new URLSearchParams(location.search).get('engine');
    launch({
      optionsEngine:options ? (['bing','google','baidu'].includes(engine) ? engine : 'bing') : null,
      getValue:(key,fallback) => cache.get(key) ?? fallback,
      setValue,restoreBackup,xhr,startup:{details,get failed() { return readFailed; }},
      addChangeListener(key,fn) {
        if (!listeners.has(key)) listeners.set(key,new Set());
        const group = listeners.get(key);
        group.add(fn);
        return () => group.delete(fn);
      },
      onAction(fn) { handler = fn; }
    });
  }
  return {start};
})();
