'use strict';

const $ = selector => document.querySelector(selector);
const modes = [...document.querySelectorAll('[data-mode]')];
const paging = $('#paging');
const settings = $('#settings');
const pause = $('#pause');
const notice = $('#notice');
let tabId, state;

function render(next) {
  state = next;
  const active = next && !next.paused;
  $('#controls').hidden = !active;
  $('#welcome').hidden = !!next;
  $('footer').hidden = false;
  pause.hidden = !next;
  notice.hidden = !next?.paused;
  notice.textContent = next?.paused ? '此页已暂停 Panora。再次刷新即可恢复。' : '';
  $('#engine').textContent = next?.engine || '';
  if (!next) return;
  pause.querySelector('span').textContent = next.paused ? '恢复并刷新' : '暂停并刷新';
  pause.querySelector('svg').toggleAttribute('hidden', next.paused);
  pause.title = next.paused ? '重新启用 Panora' : '仅暂停一次，再次刷新后自动恢复';
  if (!active) return;
  const scope = next.local ? '独立设置' : '全局设置';
  $('#engine').textContent = next.engine + ' · ' + scope;
  for (const mode of modes) {
    mode.setAttribute('aria-pressed', String(Number(mode.dataset.mode) === next.mode));
  }
  const adapted = next.mode && next.columns > 0 && next.columns < next.mode - 1;
  $('#current').textContent = adapted ? '已适配为 ' + next.columns + ' 列' : '';
  paging.checked = next.paging;
}

function message(type, value) {
  return chrome.tabs.sendMessage(tabId, {type:'panora:' + type, value});
}

async function act(type, value) {
  const controls = [...modes, paging, pause, settings];
  controls.forEach(control => control.disabled = true);
  try {
    const next = await message(type, value);
    if (type === 'settings' || type === 'pause') {
      window.close();
      return;
    }
    if (!next?.engine) throw new Error('No page state');
    render(next);
  } catch {
    render(state);
    notice.hidden = false;
    notice.textContent = '操作未完成，请刷新页面后重试。';
  } finally {
    controls.forEach(control => control.disabled = false);
  }
}

modes.forEach(mode => mode.onclick = () => act('layout', Number(mode.dataset.mode)));
paging.onchange = () => act('paging', paging.checked);
pause.onclick = () => act('pause');
// 搜索页与悬浮按钮共用一个面板。普通网页没有内容脚本，设置留在弹窗中。
const embedded = $('#embedded');
settings.onclick = () => {
  if (state && !state.paused) return act('settings');
  const frame = document.createElement('iframe');
  frame.title = 'Panora 设置';
  frame.src = 'options.html';
  embedded.append(frame);
  document.body.classList.add('expanded');
  embedded.hidden = false;
  $('#back').focus();
};
$('#back').onclick = () => {
  embedded.querySelector('iframe')?.remove();
  embedded.hidden = true;
  document.body.classList.remove('expanded');
  settings.focus();
};

async function init() {
  try {
    const [tab] = await chrome.tabs.query({active:true, currentWindow:true});
    tabId = tab.id;
    const current = await message('state');
    render(current?.engine ? current : null);
  } catch {
    // 受限页面和普通网页都没有接收消息的内容脚本。
    render(null);
  }
}

init();
