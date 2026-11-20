# 组件逐项规格（尺寸 / 状态 / 交互 / 验收）

> 五个组件，每个给出可验收的规格。出处见 `00-philosophy.md` §2，本文只列可执行条目。

## C1 · 时刻滑块

| 项 | 规格 |
|---|---|
| DOM | `label[for=time]` + `input#time[type=range]` |
| 尺寸 | `flex:1; max-width:480px; accent-color:var(--gold)` |
| 范围/步长 | `min=6 max=20 step=0.05` |
| 状态 | 默认（金轨）／focus-visible（系统焦点环） |
| 交互 | 拖 thumb；面板滚轮 上 +0.25h / 下 −0.25h（130ms 节流）；`←` `→` ±0.25h |
| 验收 | 拖到 17:00 读数同步显示「17:00」；滚轮上滚一次读数 +0:15 |

## C2 · 节气轮盘

| 项 | 规格 |
|---|---|
| 容器 | 196×196，right22/bottom92，z-index 6 |
| SVG | `viewBox="0 0 200 200"`，24 刻度（普通 1.4px `#4A453C`／主节气 2.6px 金） |
| 文字 | 径向 tspan 两字（普通 9px `#6A6558`／主节气 13px 金 500／当前 `#FFE9B8`） |
| 中心 | 节气名 19px + 季节 10px，不随盘转 |
| 指针 | 顶部 10px 金点，微光 `0 0 6px rgba(212,165,72,.8)` |
| 状态 | 旋转中（0.55s ease-out）／静止；普通 wait 光标、扇区 pointer |
| 交互 | 点扇区／滚轮（下=下一个，130ms 节流）／`[` `]`／`S` 跳主节气 |
| 验收 | 夏至态下滚 → 小暑，读数/轮盘/光束三者同步；冬至态金点在轮盘正下方 |

## C3 · 太阳直射点仪

| 项 | 规格 |
|---|---|
| 容器 | 160px，right22/top36，z-index 6；≤900px 隐藏 |
| SVG | 地球圆 r=34（`cx=56 cy=52`）；纬线 y=38.5/52/65.5；金点 r=4 + 光晕 r=8.5；虚线阳光 `#D4A548@.5` |
| 数据 | `δ=declination(term)`；点 `(56+34cosδ, 52−34sinδ)`；文字「<节气> — 直射 <纬度>」 |
| 状态 | 滑动 0.6s ease-out；赤道时显示「直射赤道」 |
| 验收 | 夏至金点停在 y=38.5（北回归线），冬至停在 y=65.5（南回归线） |

## C4 · 信息块（标题/读数/诗句）

| 项 | 规格 |
|---|---|
| 定位 | `top:36px left:40px`，`pointer-events:none`，z-index 5 |
| 内容 | h1 26px/300/0.3em → 读数 13px/0.15em/tabular → 诗句 14px/0.12em |
| 状态 | 诗句切节气 `opacity 0→1` 0.8s（remove class → reflow → add class 重触发） |
| 验收 | 切到冬至显示「最长的影子，最短的白昼。」并淡入 |

## C5 · 控制面板

| 项 | 规格 |
|---|---|
| 尺寸 | 全宽平底条，`padding:16px clamp(20px,4vw,44px)`，`gap:18px` |
| 材质 | `rgba(11,12,16,.92)` + `1px solid rgba(90,85,70,.25)` 顶线 |
| 顺序 | 时刻 label → 滑块 C1 → hint（12px `#6A6558`，≤760px 隐藏） |
| 层序 | z-index 5（低于轮盘/纬度仪的 6） |
| 验收 | 窄屏 390px 下 hint 消失、滑块仍可拖 |

## C6 · 画布场景（Canvas Scene）

| 项 | 规格 |
|---|---|
| DOM | `canvas#stage{position:fixed; inset:0; width:100%; height:100%}` |
| 缩放 | `scale=min(W/(640+200), H/(360+160))`，居中后左移：宽屏 64px / 窄屏 `max(96, W·0.07)`（v1.3 为右侧轮盘让道） |
| 层序 | 底色→房间→树→家具→夜灯→窗洞→光束→光斑→树影→反弹→尘埃→季节粒子 |
| 光斑 | v1.3 柔边四层：外晕（两侧溢出 16px）→主体纵向渐晕→软窗棂影（横竖梃均渐变，非硬矩形）→核心亮线 |
| 家具 | 7 件：书架/挂画/地毯/书桌/台灯/椅子/盆栽 |
| 树 | 春嫩芽粉花／夏浓绿／秋橙黄／冬秃枝，随风摆 `sin(t·0.9)·3` |
| 夜灯 | 日落后 0.5h 渐亮，光晕+桌面光池+灯罩点亮 |
| 验收 | 冬至 9:30 长光斑打上西墙+秃枝+飘雪；冬至 18:15 台灯亮 |

## C7 · 展墙启动门（Vestibule，v1.3 新增）

| 项 | 规格 |
|---|---|
| DOM | `div#vestibule{position:fixed;inset:0;z-index:高}` 覆盖房间；`.vest-wrap`（max-width 1120）内为展签式 `.vest-plaque`：`h1`+`.vest-subtitle`+`.vest-thesis`+`.vest-teaser`（光束剪影+说明）+`#enterRoom` |
| 内容 | **展签式左对齐排版**（与 direction-demo.html 首屏同源）：宋体大字「光的房间」；subtitle「一扇能看一整年的窗 · 拖动时间，转动节气」说清这是什么；金色 thesis「做成博物馆展签，而不是仪表盘。」带 3px 竖线；teaser 光束剪影 + 三行说明（含 `#vestPoem` 诗句，取 `POEMS[state.term]` 与当前节气同步）；方角金按钮「推门入室」。**居中封面式是 v1.3 曾被否决的做法，勿回退** |
| 入场 | 点击推门 → `#vestibule.gone`（淡出）+ `body.scene-enter`（房间/纬度仪/面板/轮盘错峰浮现，1.6s 后移除类） |
| 无障碍 | 展墙期 `#panel/#dial/#subsolar` 设 `inert=true`，推门后解除；`prefers-reduced-motion` 下无入场动画 |
| 验收 | file:// 首屏只见展墙、`roomUIBlocked=true`；推门后 `vestibuleGone=true`、`roomUIUnblocked=true`、控制台零错误 |

## 通用状态规范

| 状态 | CSS |
|---|---|
| hover（按钮） | `background: rgba(212,165,72,0.12)`，0.15s |
| active（按钮） | `background: var(--gold); color: var(--bg)` |
| focus-visible | `outline: 2px solid var(--ink); outline-offset: 2px` |
| disabled | 一期未用；二期需 `opacity:.4; cursor:not-allowed` |
