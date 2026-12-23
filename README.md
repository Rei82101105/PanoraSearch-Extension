<p align="center">
  <img src="Panora.svg" width="76" height="76" alt="Panora">
</p>

<h1 align="center">Panora</h1>

<p align="center"><strong>宽屏并排看，竖屏接着读。</strong></p>
<p align="center">为 Bing、Google 和百度提供多列布局、连续翻页和内容过滤。支持桌面版 Edge 与 Chrome。</p>

<p align="center">
  <a href="https://github.com/Rei82101105/PanoraSearch-Extension/releases/download/v2.0.0-beta.3/Panora-Chromium-2.0.0-Beta-3.zip"><strong>下载 Beta 3 安装包</strong></a>　·
  <a href="https://github.com/Rei82101105/PanoraSearch-Extension/releases/tag/v2.0.0-beta.3">版本说明</a>　·
  <a href="docs/guide.md">使用指南</a>　·
  <a href="https://github.com/Rei82101105/PanoraSearch-Extension/issues">反馈问题</a>
</p>

<p align="center">
  <a href="#原版对比">原版对比</a>　·
  <a href="#安装到-edge-或-chrome">安装方法</a>　·
  <a href="#功能实拍">功能实拍</a>　·
  <a href="#常用设置">常用设置</a>
</p>

![Bing 搜索 github，结果分成两列，蓝色焦点框停在第一条标题上](docs/images/results.png)

<p align="center"><sub>Bing 实搜「github」 · 开启键盘浏览后，按 <kbd>J</kbd> 下一条，<kbd>K</kbd> 上一条，<kbd>Enter</kbd> 打开选中的结果。</sub></p>

## 原版对比

以下截图均来自 Bing 在线搜索。左侧通过「暂停并刷新」查看原版，右侧启用 Panora。每组使用相同的搜索词、窗口尺寸和缩放比例。点击图片查看原图。

| Bing 原版 | Panora 双列 |
| :---: | :---: |
| [![原版搜索北京大学，右侧留白，研究生招生网仅露出网址](docs/images/bing-campus-original.png)](docs/images/bing-campus-original.png) | [![双列下完整显示前六条结果，包括研究生招生网和图书馆](docs/images/bing-campus-two.png)](docs/images/bing-campus-two.png) |

**查学校信息 · 1440 × 800**　搜索「北京大学」，双列把研究生招生网和图书馆放到了同一行，首屏就能看到两个入口。

| Bing 原版 | Panora 三列 |
| :---: | :---: |
| [![原版搜索 Python，官网、下载和教程依次向下排列](docs/images/bing-python-original.png)](docs/images/bing-python-original.png) | [![三列下官网、下载和教程并排，首屏完整显示九条结果](docs/images/bing-python-three.png)](docs/images/bing-python-three.png) |

**找开发资料 · 1740 × 880**　搜索「Python」，官网、下载页和中文教程并排放在第一行。这次搜索中，首屏能完整看到的结果从 5 条增加到 9 条。

| Bing 原版 | Panora 居中单列 |
| :---: | :---: |
| [![竖屏窄窗搜索 github，原版搜索框右端超出窗口](docs/images/bing-portrait-original.png)](docs/images/bing-portrait-original.png) | [![竖屏窄窗中搜索框完整显示，结果按单列编号排列](docs/images/bing-portrait-single.png)](docs/images/bing-portrait-single.png) |

**竖屏副屏 · 690 × 1090**　搜索「github」，缩窄窗口后，搜索框右侧的按钮仍在屏幕内。结果改为单列，长摘要随窗口宽度换行。

想让主屏和副屏各用一套布局？在「外观布局 → 窗口布局」选「按尺寸记忆」，再分别设置列数。[查看窗口分类](docs/guide.md#按引擎和窗口设置)

## 安装到 Edge 或 Chrome

当前版本为 **2.0.0 Beta 3**，适用于桌面版 Microsoft Edge 和 Google Chrome。通过开发人员模式加载，安装后可独立运行。

1. [下载 Panora-Chromium-2.0.0-Beta-3.zip](https://github.com/Rei82101105/PanoraSearch-Extension/releases/download/v2.0.0-beta.3/Panora-Chromium-2.0.0-Beta-3.zip)，解压到准备长期保留的文件夹。在 Releases 页面手动下载时，请选择同名附件，跳过 GitHub 自动生成的 `Source code`。
2. 在地址栏打开 `edge://extensions` 或 `chrome://extensions`，开启**开发人员模式**。
3. 点击**加载已解压的扩展**，选择直接包含 `manifest.json` 的文件夹。
4. 刷新已打开的搜索结果页，点击右下角的 **P**。也可以把 Panora 固定到浏览器工具栏，直接切换列数或暂停一次。

> **从旧版升级**　先在「数据管理」导出备份。将新文件解压到原目录，保持 `manifest.json` 路径不变，再到扩展管理页点击「重新加载」并刷新搜索页。请保留原扩展，卸载可能导致本地设置丢失。

## 功能实拍

### 找 GitHub 文档，暂时隐藏主站

在「搜索体验」开启「显示结果操作菜单」，点击标题旁的 **•••**。确认菜单顶部是 `github.com` 后，选择「本次隐藏该站」。菜单里也能复制真实链接，或只搜索这个站点。

| ① 打开结果菜单 | ② 隐藏后，文档和帮助中心仍然可见 |
| :---: | :---: |
| [![首条结果的操作菜单局部，列出复制真实链接、搜索该站点和本次隐藏该站](docs/images/result-menu.png)](docs/images/result-menu.png) | [![github.com 已隐藏，help.github.com 和 docs.github.com 仍显示在列表里](docs/images/hide-site.png)](docs/images/hide-site.png) |

继续翻页时，Panora 也会隐藏来自 `github.com` 的结果。点击顶部的 `github.com ×` 可立即恢复，刷新页面或换词也会清除临时隐藏。要长期过滤这个域名和子域名，可使用「域名拦截」。

### 翻到下一页，接着读

在「自动翻页」里选择「滚动加载」，开启「显示分页分隔线」。往下滚，下一页就接在当前列表下方。想跳回刚才看过的页面，可以再打开「显示页码导航」。

| Edge 实拍 · 第 2 页 | 继续往下滚 · 第 3 页 |
| :---: | :---: |
| [![Bing 搜索视觉中国，第一页的视频结果下方接上第 2 页](docs/images/edge-next.jpg)](docs/images/edge-next.jpg) | [![在同一标签页继续滚动，越过第 3 页分隔线后看到新结果](docs/images/edge-third.jpg)](docs/images/edge-third.jpg) |

这次在 Edge 用 Bing 搜索「视觉中国」，第一页有 10 条普通网页结果，滚动两次后分别增至 18 条和 26 条。每页条数随搜索内容而变化。

<details>
<summary><strong>查看这次实测的翻页设置</strong>　滚动加载、触发距离和智能去重</summary>

![Edge 内打开 Panora 自动翻页设置，距页底 420 px 触发，开启分页分隔线和智能去重](docs/images/edge-paging.jpg)

如果整页都没有新链接，Panora 会暂停并提示重试。还有后续页面时，也可以跳过这一页。[了解翻页与返回](docs/guide.md#翻页与返回)

</details>

## 常用设置

| 想做什么 | 在 Panora 中怎么设置 |
| --- | --- |
| 主屏多列、竖屏单列 | 在「外观布局 → 窗口布局」选择「按尺寸记忆」，然后在两个窗口尺寸下分别选列数。 |
| 收起 Bing 的 AI 回答 | 在「内容模块 → Bing → AI 摘要」选择「折叠」。想连展开按钮也隐藏时，选择「隐藏」。 |
| 只给百度换布局 | 在「外观布局」底部将「全局设置」改为「仅 百度」，再选择布局。 |
| 点进结果再后退时回到原处 | 在「自动翻页」选择「滚动加载」，开启「返回时恢复阅读位置」。[查看恢复范围](docs/guide.md#翻页与返回) |
| 少用鼠标 | 打开「搜索体验 → 键盘浏览结果」，用 <kbd>J</kbd> 和 <kbd>K</kbd> 切换结果，<kbd>Enter</kbd> 打开。 |

<details>
<summary><strong>查看页内设置实拍</strong>　横屏调整列数，竖屏按引擎管理 AI 摘要</summary>

点击搜索页右下角的 **P** 打开设置，按 <kbd>Esc</kbd> 返回结果。选择「原站布局」也能继续使用翻页和拦截。

![在 Bing 搜索页打开外观布局，选择双列并开启结果序号](docs/images/layout.png)

在「内容模块」中单独设置每个引擎。下图把 Bing 的 AI 摘要设为「折叠」，保留知识面板、图片、视频和相关搜索。

<p align="center"><img src="docs/images/modules.png" width="540" alt="1080 × 1440 竖屏深色设置，Bing 的 AI 摘要选择折叠"></p>

</details>

## 权限与数据

Panora 只在[扩展清单](platforms/chromium/manifest.json)列出的 HTTPS 搜索页上加载。支持 Bing、Google 和百度的网页搜索，图片、视频等专用搜索页不在主要适配范围内。

- 扩展只声明 `storage` 权限。设置、域名列表和按钮位置保存在当前浏览器配置中，不申请浏览历史或全站访问权限。
- 连续翻页和百度链接解析只请求当前搜索站点的同源地址。智能预加载默认关闭，启用后可能提前请求下一页。
- 可选的返回定位会在当前标签页短时记录阅读位置。导入备份会覆盖本地设置，自定义 CSS 可能加载外部资源，请只使用可信文件。

## 反馈与开发

遇到布局错位、重复结果或漏掉的 AI 摘要，请先用工具栏的「暂停并刷新」对比原页面，再[提交 Issue](https://github.com/Rei82101105/PanoraSearch-Extension/issues/new)。请附上引擎、浏览器和扩展版本、窗口尺寸、缩放比例以及复现步骤。截图前请遮挡账号和私人搜索内容，无需上传设置备份。

使用 Node.js 18 或更高版本在仓库根目录运行 `node tools/build.mjs`，然后加载 `dist/chromium/`。详细步骤见[构建、测试与打包](docs/development.md)。

## 来源与许可

PanoraSearch 由 [Rei82101105](https://github.com/Rei82101105) 持续开发，界面使用 **Panora** 这一名称。

项目原型来自 AC 在 Greasy Fork 发布的 **[AC-baidu-重定向优化百度搜狗谷歌必应搜索_favicon_双列](https://greasyfork.org/zh-CN/scripts/14178-ac-baidu-%E9%87%8D%E5%AE%9A%E5%90%91%E4%BC%98%E5%8C%96%E7%99%BE%E5%BA%A6%E6%90%9C%E7%8B%97%E8%B0%B7%E6%AD%8C%E5%BF%85%E5%BA%94%E6%90%9C%E7%B4%A2-favicon-%E5%8F%8C%E5%88%97)**。感谢原作者 AC。

本项目采用 [GNU General Public License v3.0 only](LICENSE)（`GPL-3.0-only`）。
