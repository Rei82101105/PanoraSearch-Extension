  function markBingEdition(marks) {
    const header = document.getElementById('b_header');
    if (!header || !header.textContent.includes('国内版')) return;
    // #est_switch 在不同模板中不一定包住两个入口。从文字层找到共同容器，保留原生点击事件。
    const entries = [...header.querySelectorAll('a,button,span,div,li,[role="tab"]')].reverse();
    const [cn, en] = ['国内版', '国际版'].map(label => entries.find(el =>
      el.textContent.trim() === label && !el.closest('#sw_as,.b_scopebar,#id_h,template') && el.getClientRects().length));
    if (!cn || !en) return;
    let group = cn.parentElement;
    while (group !== header && !group.contains(en)) group = group.parentElement;
    const controls = '#sb_form_q,.b_scopebar,#id_h,.b_logoArea';
    if (group === header || group.querySelector(controls)) return;
    marks.set(group, 'edition');
    for (const entry of [cn, en]) {
      for (let el = entry; el !== group; el = el.parentElement) marks.set(el, 'edition-option');
    }
    for (let wrap = group.parentElement; wrap !== header; wrap = wrap.parentElement) {
      if (wrap.matches('#sb_form,#id_h,nav') || wrap.querySelector(controls)) break;
      marks.set(wrap, 'edition-wrap');
    }
  }
