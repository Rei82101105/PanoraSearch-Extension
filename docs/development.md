# 构建、测试与打包

[返回首页](../README.md) · [使用指南](guide.md)

## 本地构建

安装 Node.js 18 或更高版本，在仓库根目录执行以下命令。构建仅使用 Node.js 内置模块。

```sh
node tools/build.mjs
```

打开 `edge://extensions` 或 `chrome://extensions`，启用开发人员模式并加载 `dist/chromium/`。修改源码后重新构建，点击扩展的「重新加载」并刷新测试页面。

| 路径 | 用途 |
| --- | --- |
| [src/engines](../src/engines) | 搜索引擎适配、结果页布局和特殊卡片 |
| [src/ui](../src/ui) | 设置界面、悬浮控件和通用样式 |
| [src](../src) | 首屏启动、配置、过滤、翻页与阅读位置 |
| [platforms/chromium](../platforms/chromium) | Manifest V3 清单、工具栏、选项页、存储和请求接口 |
| [tools/build.mjs](../tools/build.mjs) | 按依赖顺序组合内容脚本，复制运行文件 |
| [tests](../tests) | 离线回归、可选的在线检查和性能测试 |

## 回归测试

浏览器测试依赖 Python 3、Playwright 和 Chromium。使用 `python -m pip install playwright` 和 `python -m playwright install chromium` 准备环境。

| 命令 | 验证范围 |
| --- | --- |
| `python -X utf8 -B -m unittest discover -s tests -p "test_*.py" -v` | 全部离线回归，包含后退恢复、竖屏跳页和预加载测试。 |
| `python -B tests/test_chromium.py` | 在独立 Chromium 配置中加载未打包扩展，模拟搜索页面，覆盖首屏、竖屏、翻页去重、权限范围、工具栏、独立设置和备份。 |
| `python -B tests/benchmark_chromium.py` | 默认在 1080 × 1920 下模拟三大引擎各加载 50 页。加 `--landscape` 测 1920 × 1080，`--prefetch` 验证预加载时机、请求次数和跳页，`--extension 路径` 测其他构建。加 `--repeat-styles` 可在第 2 至 50 页重复附加相同的 100 条样式规则，统计保留的样式表、规则数量和主动回收后的 JavaScript 堆大小。 |
| `python -B tests/check_upgrade.py 旧版扩展目录 新版ZIP路径` | 使用可信本地构建，在临时配置里检查原地升级、设置保留和三引擎横竖屏。 |
| `python -B tests/live_chromium.py bing google baidu` | 可选。使用真实扩展访问公开搜索页，检查横竖屏排版。 |

基准输出 JSON。每页 10 条模拟结果，记录第 10、30、50 页的列数、溢出与当时的 JS 堆大小。每页耗时统计对应区间（第 2–10、21–30、41–50 页）内平均每次追加的主线程任务时间，包含测试开销，排除空闲等待。首张卡片标记时间与首次内容绘制分开记录，绘制指标缺失时显示 `null`。请在同一台机器上对比，实际网页还受网络和卡片复杂度影响。

在线测试遇到验证页、限流、超时或结果缺失时会报告失败。离线扩展测试用独立标签页承载工具栏页面，实际发送扩展消息，不模拟存储接口。

## 打包

```sh
python -X utf8 -B tools/package_chromium.py
```

打包工具会重新构建扩展，检查 JavaScript 语法、权限、注入时机和运行文件清单，将 ZIP 写入 `dist/`，最后逐个核对归档内容并输出 SHA-256。包内根目录直接包含 `manifest.json`。发布前可用上表中的升级检查对比旧版目录和新包。

提交源码时无需提交 `dist/`、浏览器配置或 ZIP。若修改了适配规则，建议在 [tests/fixtures.py](../tests/fixtures.py) 的模拟页面上补充复现用例，同时检查普通网页结果能否正常显示。
