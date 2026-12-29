# 🐱 Whisker Bakery: Merge & Idle（喵呜烘焙屋）

一款面向个人开发者的跨平台 HTML5 休闲小游戏，结合 **合成消除（Merge）** 与 **放置经营（Idle Tycoon）** 双循环玩法。

- **零外部依赖、极速秒开**：原生 ES Modules + HTML5 Canvas 2D 矢量绘图 + Web Audio API 合成音效，整包 ZIP 仅 ~39 KB。
- **开箱即玩**：12 级甜品进化链、5 种动画猫咪顾客、4 项成长升级、Fever 狂热双倍、8 小时离线收益、甜品图鉴、中英双语一键切换（`EN / 中文`）、桌面横屏与手机竖屏自适应。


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
