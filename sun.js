// 光的房间 — sun.js（太阳模型：高度角 + 光色 + 天空色）
// 纯几何与插值，无 DOM；被 room.js 消费。

const SunModel = (function () {
  'use strict';

  // 冬夏至差异化：日出/日落/正午最大高度角（北纬 40° 附近）
  const CFG = {
    summer: { rise: 5.0, set: 19.0, maxAlt: 73 },
    winter: { rise: 7.0, set: 17.0, maxAlt: 26 },
  };

  // 时刻 → 太阳高度角（弧度）。日出前/日落后返回 0（无直射光）。
  function altitude(hour, isSummer) {
    const c = isSummer ? CFG.summer : CFG.winter;
    if (hour <= c.rise || hour >= c.set) return 0;
    const t = (hour - c.rise) / (c.set - c.rise);
    return Math.sin(t * Math.PI) * c.maxAlt * Math.PI / 180;
  }

  // 关键帧插值：stops = [{h, c:[r,g,b]}]，返回 [r,g,b]
  function lerpStops(stops, h) {
    if (h <= stops[0].h) return stops[0].c.slice();
    const last = stops[stops.length - 1];
    if (h >= last.h) return last.c.slice();
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i], b = stops[i + 1];
      if (h >= a.h && h <= b.h) {
        const t = (h - a.h) / (b.h - a.h);
        return [
          Math.round(a.c[0] + (b.c[0] - a.c[0]) * t),
          Math.round(a.c[1] + (b.c[1] - a.c[1]) * t),
          Math.round(a.c[2] + (b.c[2] - a.c[2]) * t),
        ];
      }
    }
    return last.c.slice();
  }

  // 阳光颜色（直射光束/光斑用）
  const SUN_STOPS = [
    { h: 5,  c: [120, 80, 110] },   // 黎明前微光
    { h: 6,  c: [255, 130, 70] },   // 日出橙红
    { h: 8,  c: [255, 205, 130] },  // 上午暖金
    { h: 12, c: [255, 225, 170] },  // 正午亮白金
    { h: 16, c: [255, 200, 120] },  // 下午暖
    { h: 18, c: [255, 120, 60] },   // 落日橙红
    { h: 19.2, c: [90, 60, 90] },   // 余晖
    { h: 20, c: [25, 28, 45] },     // 夜
  ];

  // 窗外天空颜色（窗洞透出的天色）
  const SKY_STOPS = [
    { h: 5,  c: [50, 40, 75] },     // 黎明深紫
    { h: 6,  c: [200, 110, 95] },   // 朝霞
    { h: 8,  c: [135, 180, 235] },  // 上午蓝
    { h: 12, c: [150, 195, 240] },  // 正午亮蓝
    { h: 16, c: [160, 170, 215] },  // 午后
    { h: 18, c: [235, 125, 80] },   // 晚霞橙
    { h: 19.2, c: [70, 50, 85] },   // 暮色紫
    { h: 20, c: [18, 22, 38] },     // 夜
  ];

  function sunColor(hour) { return lerpStops(SUN_STOPS, hour); }
  function skyColor(hour) { return lerpStops(SKY_STOPS, hour); }

  return { CFG: CFG, altitude: altitude, sunColor: sunColor, skyColor: skyColor };
})();
