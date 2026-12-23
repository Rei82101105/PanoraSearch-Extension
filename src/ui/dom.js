  function element(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    if (tag === 'button') el.type = 'button';
    return el;
  }

  function button(label, action, cls) {
    const el = element('button', cls, label);
    el.addEventListener('click', action);
    return el;
  }

  function style(id, css) {
    const old = document.getElementById('ac-' + id);
    if (!css) { old?.remove(); return; }
    if (old?.textContent === css) return;
    const el = old || element('style');
    el.id = 'ac-' + id;
    el.textContent = css;
    if (!old) (document.head || document.documentElement).append(el);
  }
