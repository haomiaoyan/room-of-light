# 光的房间

**在线预览** · [haomiaoyan.github.io/room-of-light](https://haomiaoyan.github.io/room-of-light/)　｜　**仓库** · [github.com/haomiaoyan/room-of-light](https://github.com/haomiaoyan/room-of-light)

一扇能看一整年的窗。

朝东的房间，二十四节气，一天的光。拖动时刻，看光斑从长到短、从橙红到白金；转动轮盘，看同一时刻的光在四季里如何不同。冬至清晨，低角度的光束会斜穿整个房间，把光斑打上西墙。

零依赖。双击 `index.html` 即可运行，不需要构建、服务器或联网。

| 展墙 · 推门之前 | 房间 · 夏至 09:30 |
|---|---|
| ![展墙首屏：宋体铭牌与光束剪影](docs/screenshots/vestibule.jpg) | ![房间内景：光束、四季树、节气轮盘](docs/screenshots/room.jpg) |

## 运行

双击 `index.html`。现代浏览器（Chrome / Edge / Firefox / Safari）均可。整个项目是原生 HTML + CSS + JavaScript + Canvas 2D，没有包管理、没有外部资源。

首次打开是一面展墙，点「推门入室」进入房间。

## 怎么玩

| 操作 | 效果 |
|---|---|
| 拖动底部时刻滑块 | 光在一天里移动：日出橙红 → 正午白金 → 日落深橙 → 台灯亮起 |
| 点击右下节气轮盘 | 切到任意节气，太阳高度角、日出日落、光色天色全部重算 |
| 在轮盘上滚动滚轮 | 上一个 / 下一个节气 |
| 在时刻面板上滚动滚轮 | 微调时刻（0.25 小时一格） |
| `←` `→` | 微调时刻 |
| `[` `]` | 前后切换节气 |
| `S` | 在春分 / 夏至 / 秋分 / 冬至之间跳转 |

前台运行 60 秒后，控制台会输出一次平滑 FPS 读数供性能自检。

### 值得一看的时刻

- **夏至 7:00 前后**：长光束斜穿全室，光斑落在房间中部
- **冬至 9:30**：光斑打上西墙书架，秃枝剪影，窗外飘雪——整个项目最具代表性的一帧
- **冬至 18:15**：天色全黑，室内只剩一盏台灯，光池落在桌面

## 光是怎么算的

不是预设动画。太阳赤纬由黄经推出：

```
δ = 23.44° · sin(黄经)
正午高度角 = 50° + δ          （北纬 40°）
日出日落  由 cos ω = −tanφ · tanδ 解出
```

`sun.js` 用这套公式给出每个节气的太阳轨迹，光色与窗外天色按「当前时刻在白昼中的相位」插值。`room.js` 再把太阳方位投影成窗框在地板与墙面上的光斑，并叠上树影、尘埃和四季粒子。所以「雨水」和「惊蛰」的光线真的不一样，春分与秋分的正午高度角正好相同。

## 设计

方向是**博物馆展签，而不是仪表盘**：深底、宋体铭牌、唯一金色强调、方角细线、无卡片套件。界面退到暗部，光是唯一主角。

设计过程是「先出规范与方向，再落进代码」，文档都留在仓库里：

- [视觉方向规划](docs/visual-direction.md) — 两遍法、六个命名色、双字族、版式线框与自检记录
- [视觉方向演示页](direction-demo.html) — 把上面那套 token 做成能看的页面（直接在浏览器打开）
- [设计规范 v1.0](docs/design-system/00-philosophy.md) — 哲学三原则、完整 token（带源码出处）、组件、响应式、无障碍审计
- [Token 速查表](docs/design-system/01-token-table.md) / [组件规格](docs/design-system/02-component-specs.md)
- [决策记录](docs/decisions.md) / [打磨日志](docs/polish-log.md)

三个初稿方向都可直接打开对照：[极简线稿](design-demos/direction-a.html) · [水彩插画](design-demos/direction-b.html) · [电影光影](design-demos/direction-c.html)（最终选 C）。

## 结构

```
index.html          页面骨架与展墙
style.css           设计 token 与全部样式
sun.js              太阳天文模型、节气表、光色与天色
room.js             Canvas 场景渲染：房间、家具、四季树、光束、光斑、粒子
main.js             装配：轮盘、状态机、事件、rAF 循环
direction-demo.html 视觉方向演示页（独立，不影响主程序）
docs/               决策、规范、方向规划、打磨日志
design-demos/       三个方向初稿 + 升级样张
tools/              file:// 协议验证脚本
```

## 验证

`tools/verify-file-protocol.mjs` 用零依赖 CDP 驱动以 `file://` 打开页面，验证展墙、推门、CSS/Canvas/轮盘/字体/token 全部生效并检查控制台错误：

```bash
node tools/verify-file-protocol.mjs
```

当前版本 `v1.3.1`，验证结果全通过、控制台零错误。

## 操作方式一览

双击打开 → 推门入室 → 拖时刻看一天 → 转轮盘看四季 → 切到冬至 9:30 看那束光。

## 链接

- [在线预览](https://haomiaoyan.github.io/room-of-light/) — GitHub Pages 部署，打开即玩
- [GitHub 仓库](https://github.com/haomiaoyan/room-of-light) — 源码、设计文档与版本标签
- [主程序](index.html) — 下载或克隆后双击打开
- [视觉方向演示页](direction-demo.html) — 配色、字体、版式 token 的可视化说明
