// Run with Node 18+. No downloaded modules, eval or external services.
import {readFileSync, writeFileSync, mkdirSync, copyFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const base = fileURLToPath(new URL('../',import.meta.url));
const read = path => readFileSync(join(base,path),'utf8').replaceAll('\r\n','\n').trimEnd();
const write = (path,source) => writeFileSync(join(base,path),source+'\n');

// Bundle source files in dependency order within the content script.
const parts = [
  'engines/sites','preferences','results','ui/dom','ui/header',
  'engines/bing-style','engines/baidu-style','ui/layout-style','panels',
  'engines/google','engines/bing-header','engines/baidu','engines/bing',
  'layout','links','site-filter','result-keys','modules','page-request','page-nav','paging','ui/controls','runtime','return-reading','backup',
  'ui/settings','startup'
];
const body = parts.map(name => read('src/'+name+'.js')).join('\n\n');
const core = "function launchPanora(platform) {\n  'use strict';\n\n" + body + '\n}';
const target = 'platforms/chromium/';
const out = 'dist/chromium/';
const manifest = JSON.parse(read(target+'manifest.json'));
mkdirSync(join(base,out,'icons'),{recursive:true});
for (const file of ['manifest.json','bridge.js','popup.html','popup.js','popup.css',
                    'options.html','options.css','options.js',...Object.values(manifest.icons)]) {
  copyFileSync(join(base,target,file),join(base,out,file));
}
for (const file of ['Panora.svg','LICENSE']) copyFileSync(join(base,file),join(base,out,file));
write(out+'core.js', "(() => {\n" + core + '\n\nPanoraChromium.start(launchPanora);\n})();');
console.log('Panora '+manifest.version_name+' -> '+out);
