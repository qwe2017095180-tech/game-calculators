# 游戏配队伤害计算器合集

两款非官方玩家工具均可离线使用。只需下载一次本仓库并完整解压。构建和测试推荐使用 Node.js 22 或更高版本，以下两组命令均从仓库根目录开始。

## [暴雨演算 · 重返未来：1999 配队伤害计算器](reverse-1999-calculator/)

首次使用先构建，再用浏览器打开 `dist/reverse-1999.html`。构建也会生成 `data.js`，方便开发时直接打开同目录下的 `index.html`。修改数据或图片后请重新构建。

```sh
cd reverse-1999-calculator
node build.cjs
node --test engine.test.cjs
node --test battle.test.cjs
```

可选的离线界面测试需要 Playwright 和 Chromium。安装后执行 `node smoke.cjs`，脚本会检查桌面和手机两种宽度。

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node smoke.cjs
```

## [星轨演算 · 崩坏：星穹铁道配队伤害计算器](star-rail-calculator/)

直接用浏览器打开 `star-rail-calculator/index.html` 即可。仓库已包含 `data.js` 和 `format.js`。如需测试或打包为单个离线文件 `dist/star-rail.html`，运行以下命令。

```sh
cd star-rail-calculator
node tests/hsr.test.cjs
node tests/compare.test.cjs
node build.cjs
```

## 许可与素材来源

- **暴雨演算**原项目未附整体代码许可证。角色、心相和游戏文本归各自权利人所有，来源见[项目说明](reverse-1999-calculator/README.md)和[素材清单](reverse-1999-calculator/assets/manifest.json)。界面图标见 [Lucide 许可](reverse-1999-calculator/LICENSE-Lucide.txt)。
- **星轨演算**目录附有 [AGPL-3.0](star-rail-calculator/LICENSE)，该许可不适用于暴雨演算。中文数据和图鉴素材来自 [Mar-7th/StarRailRes](https://github.com/Mar-7th/StarRailRes)，详见[数据说明](star-rail-calculator/data/README.md)、[上游许可](star-rail-calculator/data/raw/LICENSE)和[素材署名](star-rail-calculator/tools/assets/CREDITS.md)。游戏美术、角色和文本归米哈游及相应权利人所有。界面图标见 [Lucide 许可](star-rail-calculator/LICENSE-Lucide.txt)。
