// 光的房间 — main.js（装配：状态 + 事件 + rAF 独占循环）

const state = {
  hour: 9.5,     // 当前时刻（6.0–20.0）
  summer: true,  // 夏至 / 冬至
  t: 0,          // 累计秒（尘埃动画时钟）
};

const canvas = document.getElementById('stage');
const slider = document.getElementById('time');
const summerBtn = document.getElementById('summerBtn');
const winterBtn = document.getElementById('winterBtn');
const readout = document.getElementById('readout');

// 读数格式化：夏至 · 09:30
function fmtHour(h) {
  const hh = Math.floor(h), mm = Math.round((h - hh) * 60);
  return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}

function updateReadout() {
  readout.textContent = (state.summer ? '夏至' : '冬至') + ' · ' + fmtHour(state.hour);
}

function syncButtons() {
  summerBtn.classList.toggle('active', state.summer);
  winterBtn.classList.toggle('active', !state.summer);
}

// ===== 事件 =====
slider.addEventListener('input', function () {
  state.hour = parseFloat(slider.value);
  updateReadout();
});

summerBtn.addEventListener('click', function () {
  state.summer = true;
  syncButtons();
  updateReadout();
});

winterBtn.addEventListener('click', function () {
  state.summer = false;
  syncButtons();
  updateReadout();
});

window.addEventListener('resize', function () {
  RoomScene.resize();
});

// 键盘：←/→ 微调时刻（0.25h），S 切季节
document.addEventListener('keydown', function (e) {
  if (e.code === 'ArrowLeft') {
    state.hour = Math.max(6, state.hour - 0.25);
    slider.value = state.hour;
    updateReadout();
  } else if (e.code === 'ArrowRight') {
    state.hour = Math.min(20, state.hour + 0.25);
    slider.value = state.hour;
    updateReadout();
  } else if (e.code === 'KeyS') {
    state.summer = !state.summer;
    syncButtons();
    updateReadout();
  }
});

// ===== rAF 独占循环 =====
let lastTime = performance.now();
let fpsFrames = 0, fpsWindowStart = lastTime, fps = 0;
let fpsSmoothed = 0;

function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;
  state.t += dt;

  RoomScene.draw(state);

  fpsFrames++;
  if (now - fpsWindowStart >= 1000) {
    fps = fpsFrames;
    fpsSmoothed = fpsSmoothed ? Math.round(fpsSmoothed * 0.6 + fps * 0.4) : fps;
    fpsFrames = 0;
    fpsWindowStart = now;
  }

  requestAnimationFrame(loop);
}

// ===== 点火 =====
RoomScene.init(canvas);
updateReadout();
syncButtons();
requestAnimationFrame(loop);

// FPS 自检：60 秒后在控制台输出（验收 A 用，前台运行有效）
setTimeout(function () {
  console.log('[room-of-light] FPS(平滑) ≈ ' + fpsSmoothed);
}, 60000);
