# Token 速查表（实现者粘贴用）

> 与 `00-philosophy.md` 同源；本表只给值，理由见主文档。所有值提取自 room-of-light v1.1 真实源码。

## CSS 变量（可直接粘贴）

```css
:root {
  /* 基础色 — style.css:4-9 */
  --bg: #0B0C10;
  --ink: #C8C3B8;
  --ink-dim: #6A6558;
  --gold: #D4A548;

  /* 语义扩展 — style.css 各行 */
  --text-readout: #8A8578;
  --text-poem: #9A9488;
  --text-term-current: #FFE9B8;
  --stroke-weak: #4A453C;
  --label-cool: #6A7080;
  --surface-panel: rgba(11,12,16,0.92);
  --rule-panel: rgba(90,85,70,0.25);
  --gold-hover: rgba(212,165,72,0.12);

  /* 动效 — style.css:83,110,169,186 */
  --t-control: 0.15s;
  --t-poem: 0.8s;
  --t-dial: 0.55s;
  --t-subsolar: 0.6s;
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
}
```

## Canvas 材质（room.js）

```js
const C = {
  EDGE: 'rgba(205,195,175,0.85)',   // 家具轮廓
  DARK: 'rgba(32,35,44,0.95)',      // 家具暗面
  FAINT: 'rgba(120,115,105,0.35)',  // 房间轮廓
  BOOKS: ['rgba(140,80,70,0.9)','rgba(80,95,130,0.9)','rgba(160,130,75,0.9)','rgba(95,110,85,0.9)','rgba(130,90,110,0.9)'],
  SHADOW: 'rgba(5,6,10,0.45)',      // 树影
  LAMP_GLOW: 'rgba(255,195,110,0.30)',
  LAMP_POOL: 'rgba(255,205,125,0.16)',
  LAMP_SHADE: 'rgba(255,212,132,0.92)',
  TREE: {
    spring: ['rgba(88,122,76,.75)','rgba(96,130,82,.7)','rgba(104,140,88,.65)'],
    springFlower: 'rgba(235,180,195,.85)',
    summer: ['rgba(46,84,58,.92)','rgba(52,92,62,.9)','rgba(40,76,52,.92)','rgba(58,100,66,.85)'],
    autumn: ['rgba(150,88,40,.88)','rgba(170,105,45,.82)','rgba(190,115,50,.75)'],
    winter: 'rgba(30,30,34,.95)'   // 无叶，仅枝
  }
};
```

## 天文色阶（sun.js:63-82）

```js
const SUN_PHASE = [
  [255,130,70],[255,205,130],[255,226,172],
  [255,226,172],[255,200,120],[255,118,60]
];
const SKY_PHASE = [
  [210,115,95],[135,180,235],[155,198,242],
  [150,180,225],[190,150,160],[235,120,80]
];
const NIGHT_SUN=[25,28,45], NIGHT_SKY=[16,20,36];
const DAWN_SUN=[120,80,110], DAWN_SKY=[70,55,95];
const DUSK_SUN=[110,65,90], DUSK_SKY=[60,48,88];
```

## 字号阶梯（px）

```
26 h1  /  19 dial center  /  14 poem  /  13 readout·label·button·major-term
12 hint·ss-title(11)  /  10 center-season  /  9 normal-term  /  8 ss-label
```

## 几何

```
房间 640×360 · 东窗 y[90,210] · 轮盘 196px(right22/bottom92)
纬度仪 160px(right22/top36) · 面板 padding 16px clamp(20,4vw,44)
视口左移 min(64px, 4vw·W) · 断点是 900px(隐纬度仪) / 760px(缩轮盘)
```
