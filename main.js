// 调试浮层（临时）：error / click / keydown 事件流可视化
var dbgEl = null;
function debugLog(msg) {
  if (!dbgEl) {
    dbgEl = document.createElement('pre');
    dbgEl.id = 'runtime-error';
    document.body.appendChild(dbgEl);
  }
  dbgEl.textContent = msg + '\n' + dbgEl.textContent.split('\n').slice(0, 5).join('\n');
}
window.addEventListener('error', function (ev) {
  debugLog('JS ERROR: ' + ev.message + ' @' + (ev.filename || '').split('/').pop() + ':' + ev.lineno);
});

const state = {
  hour: 9.5,     // 当前时刻（6.0–20.0）
  term: 6,       // 节气索引（0=春分 … 6=夏至 … 18=冬至），初始夏至
  t: 0,          // 累计秒（氛围动画时钟）
};

const canvas = document.getElementById('stage');
const slider = document.getElementById('time');
const dialSvg = document.getElementById('dialSvg');
const readout = document.getElementById('readout');
const poemEl = document.getElementById('poem');

// 24 节气诗句（切节气时淡入）
const POEMS = {
  0: '昼夜平分的那一刻', 1: '雨停了，光变轻', 2: '雨生百谷，窗前新绿',
  3: '绿意开始漫过窗台', 4: '阳光渐满，未至极盛', 5: '忙种时光，影也疯长',
  6: '一年中最长的白昼', 7: '热气爬上窗棂', 8: '光浓得化不开',
  9: '第一片叶子先知道', 10: '暑气到此为止', 11: '露水折射着晨光',
  12: '又一个昼夜平分点', 13: '露水凉了，光变斜了', 14: '窗上有了第一层薄霜',
  15: '冬天从这扇窗开始', 16: '初雪落进光的尘埃', 17: '雪把声音都吸走了',
  18: '最长的影子，最短的白昼', 19: '最冷的日子，光依然准点', 20: '极寒之后，白昼渐长',
  21: '冬天认输的那一天', 22: '冰面裂开第一道缝', 23: '一声春雷，唤醒满室光尘',
};

const NS = 'http://www.w3.org/2000/svg';
let dialRing = null;
let curTermEls = [];

// 读数：节气名 · 09:30
function fmtHour(h) {
  const hh = Math.floor(h), mm = Math.round((h - hh) * 60);
  return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}

function updateReadout() {
  readout.textContent = SunModel.termName(state.term) + ' · ' + fmtHour(state.hour);
}

// ===== 节气轮盘构建（SVG 环形，指针固定顶部，盘旋转对齐） =====
function buildDial() {
  dialRing = document.createElementNS(NS, 'g');
  dialRing.setAttribute('class', 'ring');

  for (let i = 0; i < 24; i++) {
    const a = i * 15;               // 元素角度：0 = 顶部，顺时针
    const major = SunModel.isMajor(i);
    const rad = a * Math.PI / 180;
    const cx = 100, cy = 100;

    // 刻度线
    const r1 = major ? 82 : 87, r2 = 95;
    const line = document.createElementNS(NS, 'line');
    line.setAttribute('x1', (cx + r1 * Math.sin(rad)).toFixed(1));
    line.setAttribute('y1', (cy - r1 * Math.cos(rad)).toFixed(1));
    line.setAttribute('x2', (cx + r2 * Math.sin(rad)).toFixed(1));
    line.setAttribute('y2', (cy - r2 * Math.cos(rad)).toFixed(1));
    line.setAttribute('class', 'tick' + (major ? ' major' : ''));
    dialRing.appendChild(line);

    // 节气名（径向排列：字沿半径从外向内，切向只占一个字高——根治拥挤）
    const text = document.createElementNS(NS, 'text');
    text.setAttribute('transform', 'rotate(' + a + ' ' + cx + ' ' + cy + ')');
    text.setAttribute('class', 'term' + (major ? ' major' : ''));
    text.setAttribute('data-term', i);
    text.setAttribute('x', '100');
    text.setAttribute('y', major ? '30' : '36');
    const chars = SunModel.termName(i).split('');
    for (let k = 0; k < chars.length; k++) {
      const ts = document.createElementNS(NS, 'tspan');
      ts.setAttribute('x', '100');
      ts.setAttribute('dy', k === 0 ? '0' : (major ? '13.5' : '11'));
      ts.textContent = chars[k];
      text.appendChild(ts);
    }
    dialRing.appendChild(text);

    // 命中扇区（透明，供点击）
    const wedge = document.createElementNS(NS, 'path');
    const a1 = (a - 7.5) * Math.PI / 180, a2 = (a + 7.5) * Math.PI / 180;
    const inner = 50, outer = 97;
    const p1x = cx + inner * Math.sin(a1), p1y = cy - inner * Math.cos(a1);
    const p2x = cx + outer * Math.sin(a1), p2y = cy - outer * Math.cos(a1);
    const p3x = cx + outer * Math.sin(a2), p3y = cy - outer * Math.cos(a2);
    const p4x = cx + inner * Math.sin(a2), p4y = cy - inner * Math.cos(a2);
    wedge.setAttribute('d',
      'M' + p1x.toFixed(1) + ' ' + p1y.toFixed(1) +
      ' L' + p2x.toFixed(1) + ' ' + p2y.toFixed(1) +
      ' A' + outer + ' ' + outer + ' 0 0 1 ' + p3x.toFixed(1) + ' ' + p3y.toFixed(1) +
      ' L' + p4x.toFixed(1) + ' ' + p4y.toFixed(1) +
      ' A' + inner + ' ' + inner + ' 0 0 0 ' + p1x.toFixed(1) + ' ' + p1y.toFixed(1) + ' Z');
    wedge.setAttribute('class', 'wedge');
    wedge.setAttribute('data-term', i);
    // WCAG AA：24 个扇区逐一可聚焦、有角色与可读名称
    wedge.setAttribute('tabindex', '0');
    wedge.setAttribute('role', 'button');
    wedge.setAttribute('aria-label', SunModel.termName(i));
    // Enter/Space 激活（SVG path 非原生按钮，需手动映射）
    wedge.addEventListener('keydown', function (e) {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        setTerm(i);
      }
    });
    dialRing.appendChild(wedge);
  }

  dialSvg.appendChild(dialRing);

  // 中心：当前节气名 + 季节（不随盘旋转）
  const centerName = document.createElementNS(NS, 'text');
  centerName.setAttribute('x', '100'); centerName.setAttribute('y', '94');
  centerName.setAttribute('class', 'center-name');
  centerName.setAttribute('id', 'dialName');
  dialSvg.appendChild(centerName);

  const centerSeason = document.createElementNS(NS, 'text');
  centerSeason.setAttribute('x', '100'); centerSeason.setAttribute('y', '116');
  centerSeason.setAttribute('class', 'center-season');
  centerSeason.setAttribute('id', 'dialSeason');
  dialSvg.appendChild(centerSeason);

  // 外圈底环
  const rim = document.createElementNS(NS, 'circle');
  rim.setAttribute('cx', '100'); rim.setAttribute('cy', '100'); rim.setAttribute('r', '95');
  rim.setAttribute('class', 'dial-rim');
  dialSvg.insertBefore(rim, dialRing);

  // 点击选择（事件委托：wedge / term 都带 data-term）
  dialSvg.addEventListener('click', function (e) {
    const t = e.target.getAttribute && e.target.getAttribute('data-term');
    if (t !== null && t !== undefined) setTerm(parseInt(t, 10));
  });

  // 滚轮换节气：在轮盘上滚动，向下=下一个，向上=上一个（130ms 节流防连滚跳格）
  let wheelLock = 0;
  document.getElementById('dial').addEventListener('wheel', function (e) {
    e.preventDefault();
    const now = Date.now();
    if (now - wheelLock < 130) return;
    wheelLock = now;
    setTerm(state.term + (e.deltaY > 0 ? 1 : -1));
  }, { passive: false });

  // 滚轮微调时刻：在底部面板上滚动，向上=时间前进 0.25h，向下=后退（与键盘步长一致）
  let timeWheelLock = 0;
  document.getElementById('panel').addEventListener('wheel', function (e) {
    e.preventDefault();
    const now = Date.now();
    if (now - timeWheelLock < 130) return;
    timeWheelLock = now;
    state.hour = Math.max(6, Math.min(20, state.hour + (e.deltaY < 0 ? 0.25 : -0.25)));
    slider.value = state.hour;
    updateReadout();
  }, { passive: false });
}

// ===== 节气切换 =====
function setTerm(i) {
  state.term = ((i % 24) + 24) % 24;
  dialRing.style.transform = 'rotate(' + (-state.term * 15) + 'deg)';
  // 高亮当前节气文字
  for (const el of curTermEls) el.classList.remove('cur');
  curTermEls = dialSvg.querySelectorAll('[data-term="' + state.term + '"]');
  for (const el of curTermEls) el.classList.add('cur');
  // 中心文字
  const seasonNames = ['春', '夏', '秋', '冬'];
  document.getElementById('dialName').textContent = SunModel.termName(state.term);
  document.getElementById('dialSeason').textContent = seasonNames[SunModel.season(state.term)];
  // 氛围粒子随季节切换
  RoomScene.setSeason(SunModel.season(state.term));
  updateReadout();
  // 太阳直射点（纬度仪：金点在南北回归线间滑动）
  const d = SunModel.declination(state.term);
  const rad = d * Math.PI / 180;
  const mx = 56 + 34 * Math.cos(rad);
  const my = 52 - 34 * Math.sin(rad);
  document.getElementById('ssMarker').style.transform = 'translate(' + mx + 'px,' + my + 'px)';
  const ray = document.getElementById('ssRay');
  if (ray) { ray.setAttribute('y1', my.toFixed(1)); ray.setAttribute('y2', my.toFixed(1)); }
  document.getElementById('ssLat') && (document.getElementById('ssLat').textContent = '');
  const latStr = Math.abs(d) < 0.05 ? '直射赤道' : (d > 0 ? '直射 ' + d.toFixed(1) + '°N' : '直射 ' + Math.abs(d).toFixed(1) + '°S');
  document.getElementById('ssTerm').textContent = SunModel.termName(state.term) + ' — ' + latStr;
  // 节气诗句淡入
  poemEl.classList.remove('show');
  void poemEl.offsetWidth;
  poemEl.textContent = POEMS[state.term];
  poemEl.classList.add('show');
}

// ===== 事件 =====
slider.addEventListener('input', function () {
  state.hour = parseFloat(slider.value);
  updateReadout();
});

window.addEventListener('resize', function () {
  RoomScene.resize();
});

// 键盘：←/→ 时刻微调 0.25h；[ ] 节气前后；S 跳下一个二分二至
document.addEventListener('keydown', function (e) {
  if (e.code === 'ArrowLeft') {
    state.hour = Math.max(6, state.hour - 0.25);
    slider.value = state.hour;
    updateReadout();
  } else if (e.code === 'ArrowRight') {
    state.hour = Math.min(20, state.hour + 0.25);
    slider.value = state.hour;
    updateReadout();
  } else if (e.code === 'BracketLeft') {
    setTerm(state.term - 1);
  } else if (e.code === 'BracketRight') {
    setTerm(state.term + 1);
  } else if (e.code === 'KeyS') {
    setTerm(SunModel.nextMajor(state.term));
  }
});

// ===== rAF 独占循环 =====
let lastTime = performance.now();
let fpsFrames = 0, fpsWindowStart = lastTime, fpsSmoothed = 0;

function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;
  state.t += dt;

  RoomScene.draw(state, dt);

  fpsFrames++;
  if (now - fpsWindowStart >= 1000) {
    const fps = fpsFrames;
    fpsSmoothed = fpsSmoothed ? Math.round(fpsSmoothed * 0.6 + fps * 0.4) : fps;
    fpsFrames = 0;
    fpsWindowStart = now;
  }

  requestAnimationFrame(loop);
}

// ---------- 升级 1：展墙启动门 ----------
const vestibule = document.getElementById('vestibule');
const enterRoomBtn = document.getElementById('enterRoom');
// 展墙期间房间控件不可聚焦（inert），避免键盘 Tab 到被遮挡的面板/轮盘
const roomUI = ['panel', 'dial', 'subsolar'].map(function (id) { return document.getElementById(id); }).filter(Boolean);
roomUI.forEach(function (el) { el.inert = true; });
enterRoomBtn.addEventListener('click', function () {
  if (vestibule.classList.contains('gone')) return;
  document.getElementById('vestPoem').textContent = POEMS[state.term];
  vestibule.classList.add('gone');
  roomUI.forEach(function (el) { el.inert = false; });
  document.body.classList.add('scene-enter');
  // 入场动画播完后移除类（避免后续切换节气时重复触发）
  setTimeout(function () { document.body.classList.remove('scene-enter'); }, 1600);
});

// ===== 点火 =====
RoomScene.init(canvas);
buildDial();
setTerm(6); // 初始夏至
requestAnimationFrame(loop);

// FPS 自检：60 秒后在控制台输出（验收 A 用，前台运行有效）
setTimeout(function () {
  console.log('[room-of-light] FPS(平滑) ≈ ' + fpsSmoothed);
}, 60000);
