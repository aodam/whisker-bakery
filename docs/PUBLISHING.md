# 《喵呜烘焙屋 / Whisker Bakery》多平台发布指南

本项目采用 **零依赖原生 ES Modules + HTML5 Canvas 2D + Web Audio API** 架构，整包体积不到 30 KB，加载瞬间完成，且所有路径均为相对路径（`./`），天然适配全球 Web 门户与未来国内小游戏拓展。

---

## 一、本地运行与打包

在 `F:\NewGame` 目录下运行（使用本机 Python 3.9）：

```powershell
# 1. 启动本地预览服务器
& "F:\Python\Python39\python.exe" F:\NewGame\scripts\dev_server.py 8080
# 浏览器打开 http://127.0.0.1:8080/ 游玩
# 浏览器打开 http://127.0.0.1:8080/tests/test.html 运行核心逻辑单元测试

# 2. 生成 itch.io / 网页平台发布包
& "F:\Python\Python39\python.exe" F:\NewGame\scripts\pack_itch.py
# 输出路径：F:\NewGame\dist\whisker-bakery-itch.zip
```

---

## 二、第一站：itch.io 免费极速发布（5 分钟）

1. 注册/登录 [itch.io](https://itch.io)，进入 **Dashboard → Create new project**。
2. 关键配置项：
   - **Title**：`Whisker Bakery: Merge & Idle`
   - **Kind of project**：选择 **HTML**
   - **Cover Image**：直接上传已为你准备好的高颜值无字封面图 `F:\NewGame\assets\cover-itch.jpg`（4:3 横版，完美适配 itch.io / CrazyGames）
   - **Uploads**：上传 `F:\NewGame\dist\whisker-bakery-itch.zip`，并勾选 **"This file will be played in the browser"**
   - **Embed options**：
     - 推荐勾选 **Embed in page**，视口尺寸建议 `1080 × 720`（或勾选 **Mobile friendly** + **Fullscreen button**）
   - **Pricing**：建议选择 `\$0 or donate`（免费 + 打赏）以获取第一批种子玩家反馈。
3. 点击 **Save & view page**，将状态从 Draft 改为 **Public** 即可全球游玩！

---

## 三、第二站：CrazyGames / Poki 出海变现提审清单

本作已经在 `src/platform/CrazyGamesAdapter.js` 中预留了 SDK v3 骨架，提审前按以下 4 步即可接入广告分成：

1. 在 `index.html` 的 `<head>` 中按 CrazyGames 开发者文档引入官方 SDK `<script>`；`PlatformAdapter.js` 会自动检测 `window.CrazyGames.SDK` 并切换为 `CrazyGamesAdapter`。
2. 已内置满足 CrazyGames / Poki QA 核心要求的功能：
   - 切后台 / 失焦自动静音并暂停游戏（`visibilitychange` + `blur`）；
   - `gameplayStart()` / `gameplayStop()` / `happyTime()` 埋点均已接入；
   - 零外部字体/CDN 外链，完全离线可运行；
   - 中英双语自动识别，默认欧美浏览器显示英文，国内浏览器显示中文。
3. 在 CrazyGames Developer Portal 使用官方 QA Tool 测试 `2× Boost` 和 `2× 离线收益` 两处激励广告回调，通过后提交审核。

---

## 四、第三站：拓展微信小游戏 / 抖音小游戏路线

如果想将本作上架国内微信 / 抖音小游戏（个人主体纯广告变现 IAA 模式）：

1. **合规先行（提前 1～2 个月）**：
   - 先在微信/抖音端内搜索游戏名查重；
   - 以个人名义申请国家版权局《计算机软件著作权登记证书》（软著名称需与小游戏名一致）；
   - 注册小游戏个人账号，提交软著与《游戏自审自查报告》，走平台指引完成小游戏/ICP 备案。
2. **代码复用（核心逻辑 100% 零改动）**：
   - `src/core/`（`config.js`、`GameEngine.js`、`i18n.js`、`SaveManager.js`）**完全不依赖 DOM**，可直接原样拷入微信开发者工具项目；
   - 渲染层 `CanvasRenderer.js` 与 `ProceduralArt.js` 均为标准 Canvas 2D API，直接挂载到 `wx.createCanvas()` 上；
   - 在 `src/platform/WeChatAdapter.js` 中填入后台创建的激励视频 `rewardedAdUnitId`，即可完成商业化接入。
