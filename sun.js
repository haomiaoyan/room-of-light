// 光的房间 — sun.js（v2：二十四节气天文模型）
// 黄经 λ = index × 15°（index 0 = 春分）；赤纬 δ = 23.44°·sin(λ)
// 正午高度角 maxAlt = 90° − 40°(纬度) + δ；日出日落由 cos ω = −tan φ·tan δ 求出
// 颜色按"白天相位 t"与晨昏过渡插值，不再依赖固定钟点表。

const SunModel = (function () {
  'use strict';

  const TERMS = [
    '春分', '清明', '谷雨', '立夏', '小满', '芒种',
    '夏至', '小暑', '大暑', '立秋', '处暑', '白露',
    '秋分', '寒露', '霜降', '立冬', '小雪', '大雪',
    '冬至', '小寒', '大寒', '立春', '雨水', '惊蛰',
  ];
  const MAJOR = [0, 6, 12, 18]; // 春分 夏至 秋分 冬至
  const LAT = 40, OBLIQ = 23.44;
  const RAD = Math.PI / 180;

  function declination(i) { return OBLIQ * Math.sin(i * 15 * RAD); } // 度

  function maxAlt(i) { return 90 - LAT + declination(i); } // 度

  // 日出/日落（小时）。二分：6/18；夏至 ≈4.58/19.42；冬至 ≈7.42/16.58
  function daySpan(i) {
    const d = declination(i) * RAD;
    const cosW = -Math.tan(LAT * RAD) * Math.tan(d);
    const w = Math.acos(Math.max(-1, Math.min(1, cosW)));
    const half = w * 12 / Math.PI;
    return { rise: 12 - half, set: 12 + half };
  }

  // 太阳高度角（弧度）；日出前/日落后为 0
  function altitude(hour, i) {
    const s = daySpan(i);
    if (hour <= s.rise || hour >= s.set) return 0;
    const t = (hour - s.rise) / (s.set - s.rise);
    return Math.sin(t * Math.PI) * maxAlt(i) * RAD;
  }

  // 均匀相位 stops 插值：[[r,g,b],...]，t ∈ [0,1]
  function phaseLerp(list, t) {
    const n = list.length - 1;
    const x = Math.max(0, Math.min(1, t)) * n;
    const i = Math.min(n - 1, Math.floor(x));
    const f = x - i;
    const a = list[i], b = list[i + 1];
    return [
      Math.round(a[0] + (b[0] - a[0]) * f),
      Math.round(a[1] + (b[1] - a[1]) * f),
      Math.round(a[2] + (b[2] - a[2]) * f),
    ];
  }

  function mix(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t),
    ];
  }

  // 白天相位色带（相对日出日落，任何节气都成立）
  const SUN_PHASE = [
    [255, 130, 70],   // t=0 日出橙红
    [255, 205, 130],  // 上午暖金
    [255, 226, 172],  // 正午亮白金
    [255, 226, 172],  // 午后
    [255, 200, 120],  // 傍晚前暖
    [255, 118, 60],   // t=1 落日橙红
  ];
  const SKY_PHASE = [
    [210, 115, 95],   // 朝霞
    [135, 180, 235],  // 上午蓝
    [155, 198, 242],  // 正午亮蓝
    [150, 180, 225],  // 午后
    [190, 150, 160],  // 向晚
    [235, 120, 80],   // 晚霞
  ];
  const NIGHT_SUN = [25, 28, 45];
  const NIGHT_SKY = [16, 20, 36];
  const DAWN_SUN = [120, 80, 110], DAWN_SKY = [70, 55, 95];
  const DUSK_SUN = [110, 65, 90], DUSK_SKY = [60, 48, 88];

  // 太阳/天空颜色：白天按相位；晨昏 1.5h 渐变过渡；夜为深蓝紫
  function sunColor(hour, i) {
    const s = daySpan(i);
    if (hour > s.rise && hour < s.set) {
      return phaseLerp(SUN_PHASE, (hour - s.rise) / (s.set - s.rise));
    }
    if (hour <= s.rise) {
      const d = Math.max(0, 1 - (s.rise - hour) / 1.5); // 越近日出越亮
      return mix(NIGHT_SUN, DAWN_SUN, d);
    }
    const d = Math.max(0, Math.min(1, (hour - s.set) / 1.5));
    return mix(DUSK_SUN, NIGHT_SUN, d);
  }

  function skyColor(hour, i) {
    const s = daySpan(i);
    if (hour > s.rise && hour < s.set) {
      return phaseLerp(SKY_PHASE, (hour - s.rise) / (s.set - s.rise));
    }
    if (hour <= s.rise) {
      const d = Math.max(0, 1 - (s.rise - hour) / 1.5);
      return mix(NIGHT_SKY, DAWN_SKY, d);
    }
    const d = Math.max(0, Math.min(1, (hour - s.set) / 1.5));
    return mix(DUSK_SKY, NIGHT_SKY, d);
  }

  // 季节：0 春（立春→立夏前）1 夏 2 秋 3 冬
  function season(i) {
    const lon = i * 15;
    if (lon >= 315 || lon < 45) return 0;
    if (lon < 135) return 1;
    if (lon < 225) return 2;
    return 3;
  }

  function termName(i) { return TERMS[i]; }
  function isMajor(i) { return MAJOR.indexOf(i) >= 0; }
  function nextMajor(i) {
    for (const m of MAJOR) { if (m > i) return m; }
    return MAJOR[0];
  }

  return {
    TERMS: TERMS, MAJOR: MAJOR,
    declination: declination, maxAlt: maxAlt, daySpan: daySpan,
    altitude: altitude, sunColor: sunColor, skyColor: skyColor,
    season: season, termName: termName, isMajor: isMajor, nextMajor: nextMajor,
  };
})();
