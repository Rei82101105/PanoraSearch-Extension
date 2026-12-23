<p align="center">
  <img src="Panora.svg" width="76" height="76" alt="Panora">
</p>

<h1 align="center">Panora</h1>

<p align="center"><strong>让搜索，一览无余。</strong></p>
<p align="center">为 Bing、Google 和百度打造的桌面浏览器扩展。宽屏并排看，竖屏接着读。</p>

<p align="center">
  <a href="https://github.com/Rei82101105/PanoraSearch-Extension/releases/download/v2.0.0-beta.3/Panora-Chromium-2.0.0-Beta-3.zip"><strong>下载 Beta 3 安装包</strong></a>　·　
  <a href="https://github.com/Rei82101105/PanoraSearch-Extension/releases/tag/v2.0.0-beta.3">版本说明</a>　·　
  <a href="docs/guide.md">使用指南</a>　·　
  <a href="https://github.com/Rei82101105/PanoraSearch-Extension/issues">反馈问题</a>
</p>

![Panora 的双列搜索结果，标题旁有序号和操作菜单，右下角是设置按钮](docs/images/results.png)

<p align="center"><sub>扩展实际运行截图，使用离线示例结果。已开启结果序号和操作菜单。</sub></p>

## 一次设置，换个屏幕接着用

- **按窗口记住列数。** 在主屏用三列对比资料，拖到竖屏副屏后自动切回居中单列。只想用原站排版，也能保留翻页和拦截。
- **决定首页留给谁。** AI 摘要、知识面板、图片和视频可以分别显示、折叠或隐藏。比如让 Bing 折叠摘要，Google 保持默认，百度隐藏右下角工具条。
- **连续阅读搜索结果。** 滚动到页底自动加载，也可以改成点击加载。开启页码导航后，能直接跳回已经看过的页面。
- **区分临时隐藏和长期拦截。** 这次搜索不想看某个站点，可以从标题旁的菜单临时隐藏。想长期过滤，再把域名加入拦截列表。

## 安装到 Edge 或 Chrome

当前版本为 **2.0.0 Beta 3**，适用于桌面版 Microsoft Edge 和 Google Chrome。通过开发人员模式加载，安装后可独立运行。

1. [下载 Panora-Chromium-2.0.0-Beta-3.zip](https://github.com/Rei82101105/PanoraSearch-Extension/releases/download/v2.0.0-beta.3/Panora-Chromium-2.0.0-Beta-3.zip)，解压到准备长期保留的文件夹。在 Releases 页面手动下载时，请选择同名附件，跳过 GitHub 自动生成的 `Source code`。
2. 在地址栏打开 `edge://extensions` 或 `chrome://extensions`，开启**开发人员模式**。
3. 点击**加载已解压的扩展**，选择直接包含 `manifest.json` 的文件夹。
4. 刷新已打开的搜索结果页，点击右下角的 **P**。也可以把 Panora 固定到浏览器工具栏，直接切换列数或暂停一次。

> **从旧版升级**　先在「数据管理」导出备份。将新文件解压到原目录，保持 `manifest.json` 路径不变，再到扩展管理页点击「重新加载」并刷新搜索页。请保留原扩展，卸载可能导致本地设置丢失。

## 试试这几种设置

| 想做什么 | 在 Panora 中怎么设置 |
| --- | --- |
| 主屏多列、竖屏单列 | 在「外观布局 → 窗口布局」选择「按尺寸记忆」，然后在两个窗口尺寸下分别选列数。 |
| 收起 Bing 的 AI 回答 | 在「内容模块 → Bing → AI 摘要」选择「折叠」。想连展开按钮也隐藏时，选择「隐藏」。 |
| 只给百度换布局 | 在「外观布局」底部将「全局设置」改为「仅 百度」，再选择布局。 |
| 点进结果再后退时回到原处 | 在「自动翻页」选择「滚动加载」，开启「返回时恢复阅读位置」。[查看恢复范围](docs/guide.md#翻页与返回) |
| 少用鼠标 | 打开「搜索体验 → 键盘浏览结果」，用 <kbd>J</kbd> 和 <kbd>K</kbd> 切换结果，<kbd>Enter</kbd> 打开。 |

<details>
<summary><strong>查看设置界面</strong>　宽屏浅色布局与竖屏深色内容模块</summary>

![宽屏下的外观布局设置](docs/images/layout.png)

![竖屏下的内容模块设置，Bing 的 AI 摘要已折叠，相关搜索已隐藏](docs/images/modules.png)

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
