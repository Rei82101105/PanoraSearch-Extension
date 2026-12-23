'use strict';
if (window !== window.top) document.documentElement.classList.add('embedded');
const choices = [...document.querySelectorAll('nav a')];
const active = choices.find(a => a.search === location.search) || choices[0];
active.setAttribute('aria-current','page');
document.title = active.textContent + ' · Panora 设置';
document.querySelector('#version').textContent = 'Panora ' + chrome.runtime.getManifest().version_name;
