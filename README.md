# 🐱 Whisker Bakery: Merge & Idle（喵呜烘焙屋）

一款面向个人开发者的跨平台 HTML5 休闲小游戏，结合 **合成消除（Merge）** 与 **放置经营（Idle Tycoon）** 双循环玩法。

- **零外部依赖、极速秒开**：原生 ES Modules + HTML5 Canvas 2D 矢量绘图 + Web Audio API 合成音效，整包 ZIP 仅 ~39 KB。
- **开箱即玩**：12 级甜品进化链、5 种动画猫咪顾客、4 项成长升级、Fever 狂热双倍、8 小时离线收益、甜品图鉴、中英双语一键切换（`EN / 中文`）、桌面横屏与手机竖屏自适应。
- **一鱼多吃架构**：纯逻辑核心层（`src/core/`）与平台适配层（`src/platform/`）完全解耦，首站可零门槛发布 **itch.io / GitHub Pages**，预留 **CrazyGames / Poki** 与 **微信/抖音小游戏** 适配器骨架。

## 本地运行与测试

```powershell
# 启动本地开发服务器
python scripts/dev_server.py 8080
```

- 游玩地址：`http://127.0.0.1:8080/`
- 核心逻辑单元测试：`http://127.0.0.1:8080/tests/test.html`

## 打包 itch.io 发布包

```powershell
python scripts/pack_itch.py
```

输出文件位于 `dist/whisker-bakery-itch.zip`，直接上传至 itch.io（选择 HTML 项目并勾选 *This file will be played in the browser*）即可上线。详细多平台发布步骤见 [docs/PUBLISHING.md](docs/PUBLISHING.md)。

## 项目结构

```text
├── index.html                 # 响应式页面入口
├── styles.css                 # 暖色烘焙屋主题样式（桌面双栏 + 移动竖屏）
├── src/
│   ├── main.js                # 主循环与模块组装
│   ├── core/                  # 纯逻辑引擎（无 DOM 依赖，可跨端复用）
│   │   ├── config.js          # 12 级甜品、猫咪与升级数值表
│   │   ├── GameEngine.js      # 合成/经营/订单/Fever/离线收益状态机
│   │   ├── SaveManager.js     # 节流自动存档
│   │   └── i18n.js            # 中英双语与大数格式化
│   ├── platform/              # 多平台适配器（Web / CrazyGames / WeChat）
│   └── view/                  # Canvas 矢量美术、渲染器、触控交互、Web Audio 音效、HUD
├── tests/                     # 浏览器原生 ESM 单元测试套件
├── scripts/                   # 本地预览与 itch.io ZIP 打包脚本
├── dist/                      # 打包产物（whisker-bakery-itch.zip）
└── docs/PUBLISHING.md         # itch.io / CrazyGames / 微信小游戏发布指南
```

## 开启 GitHub Pages 在线试玩

将本仓库推送至 GitHub 后，进入 **Settings → Pages → Build and deployment**：
- Source 选择 **Deploy from a branch**
- Branch 选择 `main` / `/ (root)` 并保存

几分钟后即可通过 `https://<你的用户名>.github.io/<仓库名>/` 直接在线游玩！
