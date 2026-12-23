  // 每次保存或同步规则都会替换整个列表。按域名后缀查找，不为每条结果遍历全部规则。
  let indexedBlocks, blockIndex;
  function domainRules() {
    if (indexedBlocks !== blockList) {
      indexedBlocks = blockList;
      blockIndex = new Set(blockList.map(normalizeDomain).filter(Boolean));
    }
    return blockIndex;
  }

  function matchesDomain(rules, domain) {
    if (!rules.size) return false;
    if (rules.has(domain)) return true;
    for (let i = domain.indexOf('.'); i >= 0; i = domain.indexOf('.',i+1)) {
      const suffix = domain.slice(i+1);
      if (rules.has(suffix) || rules.has('*.' + suffix)) return true;
    }
    return false;
  }

  // 只在当前文档中保留准确的主机名。分页器因窗口设置、锚点或结果区替换而重建时仍沿用。
  const mutedSites = new Set();
  let filterRow;
  function clearSearchFilters() {
    mutedSites.clear();
    filterRow?.remove();
    filterRow = null;
    undoNotice?.remove();
    clearTimeout(undoTimer);
  }

  function changeFilter(domain, mute) {
    const anchor = captureReading();
    if (mute) mutedSites.add(domain);
    else if (domain) mutedSites.delete(domain);
    else mutedSites.clear();
    filterRow?.remove();
    filterRow = null;
    undoNotice?.remove();
    refresh();
    preserveReading(anchor);
    rememberReading();
    if (mute) showUndo('本次已隐藏 ' + domain, () => changeFilter(domain,false));
  }

  function syncSiteFilters(root) {
    if (!root || !mutedSites.size) return;
    if (!filterRow) {
      filterRow = element(root.matches('ol,ul') ? 'li' : 'div','ac-filter-row');
      filterRow.append(element('span','','本次隐藏'));
      for (const domain of mutedSites) {
        const chip = button(domain, () => changeFilter(domain,false));
        chip.title = '恢复 ' + domain;
        chip.setAttribute('aria-label',chip.title);
        filterRow.append(chip);
      }
      if (mutedSites.size > 1) filterRow.append(button('恢复全部', () => changeFilter(null,false),'ac-restore-sites'));
    }
    if (filterRow.parentElement !== root) root.prepend(filterRow);
  }
