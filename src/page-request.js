  // 一个搜索页最多持有一个请求。预取只保留短期响应，不提前解析、插入或推进游标。
  function canPrefetch(state) {
    const connection = navigator.connection;
    return primaryEngine && config.prefetchNext && !document.hidden && navigator.onLine &&
      !connection?.saveData && !['slow-2g','2g'].includes(connection?.effectiveType) &&
      !manualOnly(state) && !state.failed && !state.ended && !returningToResult;
  }

  function cancelPageRequest(state) {
    const job = state?.job;
    if (!job) return;
    state.job = null;
    clearTimeout(job.expiry);
    if (!job.prefetch) {
      state.pending = false;
      clearStatus(state);
    }
    if (!job.done) job.request?.abort?.();
    if (state.manual) state.manual.firstChild.disabled = false;
  }

  function sameNext(state, job) {
    return currentPage(state) && job.first === state.first && job.first?.isConnected &&
      job.next.link.isConnected && findNext(document, state.search)?.url === job.next.url;
  }

  function syncPageRequest(state) {
    if (!state.job) return;
    if ((state.job.prefetch && !canPrefetch(state)) || !sameNext(state, state.job))
      cancelPageRequest(state);
  }

  function initPageRequests() {
    window.addEventListener('pagehide', () => cancelPageRequest(pager));
    // 同一标签页内切换搜索词时先放弃旧请求，不等结果容器被替换。
    window.navigation?.addEventListener('currententrychange', () => {
      if (pager?.search === location.href) return;
      cancelPageRequest(pager);
      scheduleUpdate();
    });
    function reconnect() {
      if (!pager?.offline || !navigator.onLine || document.hidden || !currentPage(pager)) return;
      const url = pager.offline;
      pager.offline = null;
      if (pager.failed && !manualOnly(pager) && findNext(document, location.href)?.url === url)
        loadPage(true);
    }
    window.addEventListener('online', reconnect);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && pager?.job?.prefetch) cancelPageRequest(pager);
      else reconnect();
    });
  }

  function resumePageRequest() {
    const job = pager?.job;
    if (!job?.deferred || pauseUpdates()) return;
    if (!sameNext(pager,job)) return cancelPageRequest(pager);
    clearTimeout(job.expiry);
    consumePage(pager,job);
  }

  function requestPage(state, next, prefetch) {
    syncPageRequest(state);
    if (prefetch && state.noPrefetch === next.url) return;
    if (!prefetch) startLoading(state);
    if (state.job) {
      // 触发正式加载时，直接接管进行中的预取或消费已就绪的响应。
      const job = state.job;
      if (!prefetch) {
        job.prefetch = false;
        clearTimeout(job.expiry);
        if (job.done) consumePage(state, job);
      }
      return;
    }
    if (!navigator.onLine) {
      if (!returningToResult) state.offline = next.url;
      return failPage(state, '网络已断开');
    }
    const job = state.job = {next,first:state.first,prefetch,restoring:!!returningToResult};
    const started = performance.now();
    function finish(response, error) {
      if (job !== state.job || job.done) return;
      job.done = true;
      job.request = null;
      if (!sameNext(state, job)) {
        cancelPageRequest(state);
        if (state === pager) scheduleUpdate();
        return;
      }
      if (response) {
        const {status,finalUrl,responseText} = response;
        job.response = {status,finalUrl,responseText};
        state.latency = performance.now() - started;
      }
      job.error = error;
      if (!job.prefetch) {
        if (!response || !pauseUpdates() || job.restoring) return consumePage(state,job);
        // 已经发出的翻页请求在后台返回时先不解析。复用预取的过期时间和取消逻辑。
        job.deferred = true;
        clearStatus(state);
      }
      // 预取遇到网络故障时不在后台反复重试，到达触发距离才发正式请求。
      if (!response) {
        state.noPrefetch = next.url;
        return cancelPageRequest(state);
      }
      job.expiry = setTimeout(() => {
        if (state.job === job) cancelPageRequest(state);
      }, 30000);
    }
    try {
      job.request = platform.xhr({
        url:next.url, method:'GET', timeout:12000, onload:finish,
        onerror:() => finish(null,'网络异常'), ontimeout:() => finish(null,'加载超时'),
        onabort:() => finish(null,'加载已中断'),
      });
    } catch { finish(null,'网络异常'); }
  }

  function consumePage(state, job) {
    state.job = null;
    if (!job.response) {
      if (!navigator.onLine) {
        if (!job.restoring) state.offline = job.next.url;
        return failPage(state,'网络已断开');
      }
      return failPage(state,job.error);
    }
    try { insertPage(state, job.next, job.response); }
    catch (error) { console.warn('[PanoraSearch] 下一页解析失败', error); failPage(state,'无法解析结果'); }
  }
