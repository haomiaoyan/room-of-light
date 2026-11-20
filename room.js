// 光的房间 — room.js（场景渲染：房间 + 7 件家具 + 光束/光斑/尘埃，电影光影方向）
// 消费 SunModel；被 main.js 驱动（draw 由 rAF 调用）。零音频、零网络。

const RoomScene = (function () {
  'use strict';

  // ===== 逻辑几何（绘制时按窗口缩放居中） =====
  // 房间：宽 L、高 RH；左墙 x=0（西墙）、右墙 x=L（东墙，窗所在）；地板 y=RH
  const L = 640, RH = 360;
  const WIN_TOP = 90, WIN_BOT = 210;        // 东窗开口（竖直区间）
  const WIN_SILL = 8;                        // 窗台外伸
  // 窗棂：双扇窗，中间一根竖梃；横梃在窗中部 → 光斑呈"田"字分割
  const MULLION_Y = (WIN_TOP + WIN_BOT) / 2; // 横梃位置（光束内水平暗带）

  const EDGE = 'rgba(205, 195, 175, 0.85)'; // 家具轮廓（提亮，暗部可读）
  const DARK = 'rgba(32, 35, 44, 0.95)';     // 家具暗面（与背景拉开一档）
  const FAINT = 'rgba(120, 115, 105, 0.35)'; // 房间轮廓

  let cvs = null, ctx = null, W = 0, H = 0, dpr = 1, scale = 1, ox = 0, oy = 0;

  // 尘埃颗粒（光束内漂浮）：参数化 [0,1] × 偏移；夏季全量 64，其余 42
  const DUST = [];
  for (let i = 0; i < 64; i++) {
    DUST.push({ u: Math.random(), v: Math.random(), s: 1 + Math.random() * 1.6, ph: Math.random() * Math.PI * 2 });
  }

  // ===== 季节氛围粒子（春花瓣 / 秋落叶 / 冬雪；夏为云影，无粒子） =====
  let particles = [];       // 活动粒子
  let ledgeLeaves = [];     // 停在窗台的落叶（最多 3 片）
  let seasonIdx = -1;
  let snowAccum = 0;        // 冬季窗台积雪累积 [0,1]

  function makePetal() {
    return {
      kind: 'petal',
      x: L + 10 + Math.random() * 70,
      y: WIN_TOP + Math.random() * (WIN_BOT - WIN_TOP),
      vx: -(14 + Math.random() * 20),
      vy: 9 + Math.random() * 12,
      ph: Math.random() * Math.PI * 2,
      s: 2 + Math.random() * 1.6,
    };
  }
  function makeLeaf() {
    return {
      kind: 'leaf',
      x: L + 8 + Math.random() * 80,
      y: WIN_TOP - 30 + Math.random() * 170,
      vx: -(4 + Math.random() * 10),
      vy: 16 + Math.random() * 16,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 2.4,
      s: 3 + Math.random() * 2.5,
      col: Math.random() < 0.5 ? 'rgba(200,110,55,0.9)' : 'rgba(205,150,60,0.9)',
    };
  }
  function makeSnow() {
    return {
      kind: 'snow',
      x: L + 4 + Math.random() * 92,
      y: WIN_TOP - 60 + Math.random() * 320,
      vx: -(5 + Math.random() * 8),
      vy: 22 + Math.random() * 16,
      ph: Math.random() * Math.PI * 2,
      s: 1 + Math.random() * 1.2,
    };
  }

  function setSeason(s) {
    if (s === seasonIdx) return;
    seasonIdx = s;
    particles = [];
    ledgeLeaves = [];
    if (s === 0) { for (let k = 0; k < 26; k++) particles.push(makePetal()); }
    else if (s === 2) { for (let k = 0; k < 14; k++) particles.push(makeLeaf()); }
    else if (s === 3) { for (let k = 0; k < 58; k++) particles.push(makeSnow()); }
  }

  function drawLeafShape(x, y, rot, s, col) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function init(canvas) {
    cvs = canvas;
    ctx = cvs.getContext('2d');
    if (!ctx) return;
    resize();
  }

  function resize() {
    if (!cvs || !ctx) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cvs.clientWidth || window.innerWidth;
    H = cvs.clientHeight || window.innerHeight;
    cvs.width = Math.round(W * dpr);
    cvs.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // 光线投射：从东窗 (L, y0) 向左下，斜率 tanA；返回与地板或西墙的交点 {x, y, onFloor}
  function castRay(y0, tanA) {
    // 地板交点：x = L - (RH - y0)/tanA
    const xFloor = L - (RH - y0) / tanA;
    if (xFloor >= 0) return { x: xFloor, y: RH, onFloor: true };
    // 西墙交点：x=0 处 y = y0 + L*tanA
    const yWall = y0 + L * tanA;
    if (yWall <= RH) return { x: 0, y: yWall, onFloor: false };
    return null; // 理论不可达（tanA 极小时 xFloor<0 且 yWall>RH）
  }

  function furniture() {
    // ===== 7 件家具（暗部剪影 + 受光边缘） =====
    ctx.fillStyle = DARK;
    ctx.strokeStyle = EDGE;
    ctx.lineWidth = 1;

    // 1 书架（西墙）+ 书脊
    ctx.fillRect(26, RH - 220, 90, 220);
    ctx.strokeRect(26, RH - 220, 90, 220);
    const BOOKS = ['rgba(140,80,70,0.9)', 'rgba(80,95,130,0.9)', 'rgba(160,130,75,0.9)', 'rgba(95,110,85,0.9)', 'rgba(130,90,110,0.9)'];
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(26, RH - 220 + i * 44); ctx.lineTo(116, RH - 220 + i * 44); ctx.stroke();
      const n = 4 + (i % 2);
      // 自适应间距：5 本层收窄步距，保证最后一本右缘 ≤ 书架内缘（修复溢出错位）
      const step = n === 5 ? 16 : 19;
      const bw = n === 5 ? 12 : 13;
      for (let j = 0; j < n; j++) {
        ctx.fillStyle = BOOKS[(i * 5 + j) % 5];
        ctx.fillRect(31 + j * step, RH - 220 + i * 44 + 8, bw, 32);
      }
      ctx.fillStyle = DARK;
    }

    // 2 挂画（左墙上部）+ 山月内容
    ctx.fillRect(150, 60, 84, 60);
    ctx.strokeRect(150, 60, 84, 60);
    ctx.strokeStyle = 'rgba(150, 145, 135, 0.6)';
    ctx.beginPath();
    ctx.moveTo(158, 106); ctx.lineTo(180, 82); ctx.lineTo(196, 98); ctx.lineTo(214, 76); ctx.lineTo(226, 76);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(216, 74, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = EDGE;

    // 3 地毯（书桌下）+ 淡描边
    ctx.fillStyle = 'rgba(30, 26, 22, 0.85)';
    ctx.beginPath(); ctx.ellipse(L * 0.52 + 20, RH - 6, 150, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(110, 100, 85, 0.4)';
    ctx.stroke();

    // 4 书桌
    const dx = L * 0.52, dy = RH - 110;
    ctx.fillStyle = DARK;
    ctx.fillRect(dx, dy, 150, 8);
    ctx.strokeRect(dx, dy, 150, 8);
    ctx.fillRect(dx + 10, dy + 8, 8, 102);
    ctx.fillRect(dx + 132, dy + 8, 8, 102);
    // 桌上书
    ctx.fillRect(dx + 22, dy - 16, 34, 16);
    ctx.strokeRect(dx + 22, dy - 16, 34, 16);

    // 5 台灯（桌上）
    ctx.strokeStyle = EDGE; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dx + 110, dy); ctx.lineTo(dx + 110, dy - 40); ctx.lineTo(dx + 128, dy - 40);
    ctx.stroke();
    ctx.fillStyle = DARK;
    ctx.beginPath(); ctx.moveTo(dx + 120, dy - 40); ctx.lineTo(dx + 136, dy - 40); ctx.lineTo(dx + 130, dy - 26); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // 6 椅子
    ctx.lineWidth = 1;
    ctx.fillRect(dx - 64, RH - 70, 42, 6);
    ctx.fillRect(dx - 64, RH - 116, 6, 46);
    ctx.fillRect(dx - 60, RH - 64, 5, 64);
    ctx.fillRect(dx - 26, RH - 64, 5, 64);
    ctx.strokeRect(dx - 64, RH - 70, 42, 6);

    // 7 盆栽（窗下）+ 叶片
    ctx.beginPath();
    ctx.moveTo(L - 120, RH); ctx.lineTo(L - 114, RH - 34); ctx.lineTo(L - 86, RH - 34); ctx.lineTo(L - 80, RH);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(100, 130, 90, 0.7)';
    ctx.lineWidth = 1.5;
    // 主干
    ctx.beginPath(); ctx.moveTo(L - 100, RH - 34); ctx.lineTo(L - 100, RH - 76); ctx.stroke();
    // 叶片（三片弧线）
    ctx.beginPath(); ctx.moveTo(L - 100, RH - 66);
    ctx.quadraticCurveTo(L - 128, RH - 74, L - 122, RH - 96); ctx.quadraticCurveTo(L - 112, RH - 88, L - 100, RH - 66);
    ctx.moveTo(L - 100, RH - 56);
    ctx.quadraticCurveTo(L - 74, RH - 66, L - 68, RH - 90); ctx.quadraticCurveTo(L - 86, RH - 80, L - 100, RH - 56);
    ctx.stroke();
    // 顶部叶冠
    ctx.beginPath(); ctx.ellipse(L - 100, RH - 84, 12, 14, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = EDGE; ctx.lineWidth = 1;
  }

  // 主渲染。state = { hour, summer, t（累计秒，尘埃动画用） }
  function draw(state, dt) {
    if (!ctx) return;
    dt = Math.min(Math.max(dt || 0, 0), 0.1);
    if (seasonIdx === 3) { snowAccum = Math.min(1, snowAccum + dt * 0.04); }
    else { snowAccum = 0; }
    ctx.fillStyle = '#0B0C10';
    ctx.fillRect(0, 0, W, H);

    // 视口变换
    scale = Math.min(W / (L + 200), H / (RH + 160));
    ox = (W - L * scale) / 2;
    oy = (H - RH * scale) / 2 - 14;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    const alt = SunModel.altitude(state.hour, state.term);
    const sky = SunModel.skyColor(state.hour, state.term);
    const sun = SunModel.sunColor(state.hour, state.term);

    // ===== 房间轮廓 + 房外地面线 =====
    ctx.strokeStyle = FAINT; ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, L, RH);
    ctx.beginPath(); ctx.moveTo(-90, RH); ctx.lineTo(L + 110, RH); ctx.stroke();

    // ===== 窗洞：透出天空色 =====
    const skyStr = 'rgb(' + sky[0] + ',' + sky[1] + ',' + sky[2] + ')';
    ctx.fillStyle = skyStr;
    ctx.fillRect(L - 4, WIN_TOP, 4, WIN_BOT - WIN_TOP);
    // 窗外天空微光（收敛：窄、淡，只是窗边一点余光）
    const gl = ctx.createLinearGradient(L, WIN_TOP, L + 44, WIN_TOP);
    gl.addColorStop(0, 'rgba(' + sky[0] + ',' + sky[1] + ',' + sky[2] + ',0.25)');
    gl.addColorStop(1, 'rgba(' + sky[0] + ',' + sky[1] + ',' + sky[2] + ',0)');
    ctx.fillStyle = gl;
    ctx.fillRect(L, WIN_TOP - 14, 44, WIN_BOT - WIN_TOP + 28);
    // 窗框
    ctx.strokeStyle = 'rgba(180, 175, 160, 0.6)'; ctx.lineWidth = 2;
    ctx.strokeRect(L - 6, WIN_TOP, 6, WIN_BOT - WIN_TOP);
    // 窗台
    ctx.fillStyle = DARK;
    ctx.fillRect(L - 14, WIN_BOT, 24, 5);
    // 冬季窗台积雪（随入冬时长渐厚）
    if (seasonIdx === 3 && snowAccum > 0.02) {
      ctx.fillStyle = 'rgba(235,240,250,' + (0.8 * snowAccum).toFixed(3) + ')';
      ctx.fillRect(L - 14, WIN_BOT - 2.5, 24, 2.5);
    }

    // ===== 家具（暗部） =====
    furniture();

    // ===== 光：直射光束 / 光斑 / 尘埃 =====
    const tanA = Math.tan(alt);
    if (alt > 0.02) {
      const pTop = castRay(WIN_TOP, tanA);   // 窗顶光线终点
      const pBot = castRay(WIN_BOT, tanA);   // 窗底光线终点
      if (pTop && pBot) {
        const sunStr = sun[0] + ',' + sun[1] + ',' + sun[2];

        // 光束多边形（窗顶点 → 窗底点 → 窗底终点 → 窗顶终点）
        const beamPoly = function () {
          ctx.beginPath();
          ctx.moveTo(L, WIN_TOP);
          ctx.lineTo(L, WIN_BOT);
          ctx.lineTo(pBot.x, pBot.y);
          ctx.lineTo(pTop.x, pTop.y);
          ctx.closePath();
        };

        // 1) 光束照亮层：clip 光束后整体加暖（家具/地板/墙受光）
        ctx.save();
        beamPoly();
        ctx.clip();
        ctx.fillStyle = 'rgba(' + sunStr + ',0.10)';
        ctx.fillRect(0, 0, L, RH);
        // 光束渐变体（丁达尔主体）
        const beam = ctx.createLinearGradient(L, WIN_TOP, pTop.x, pTop.y);
        beam.addColorStop(0, 'rgba(' + sunStr + ',0.38)');
        beam.addColorStop(1, 'rgba(' + sunStr + ',0.04)');
        ctx.fillStyle = beam;
        ctx.fillRect(0, 0, L, RH);

        // 亮丝（光束内 5 条平行光线）
        for (let i = 0; i < 5; i++) {
          const t = i / 4;
          const sy = WIN_TOP + t * (WIN_BOT - WIN_TOP);
          const ex = pTop.x + t * (pBot.x - pTop.x);
          const g2 = ctx.createLinearGradient(L, sy, ex, pTop.y + t * (pBot.y - pTop.y));
          g2.addColorStop(0, 'rgba(' + sunStr + ',0.22)');
          g2.addColorStop(1, 'rgba(' + sunStr + ',0)');
          ctx.strokeStyle = g2; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(L, sy); ctx.lineTo(ex, pTop.y + t * (pBot.y - pTop.y)); ctx.stroke();
        }

        // 窗棂暗带（横梃）：光束内水平暗线
        const mY = WIN_TOP + (WIN_BOT - WIN_TOP) * 0.5;
        const endX = pTop.x + 0.5 * (pBot.x - pTop.x);
        ctx.strokeStyle = 'rgba(11, 12, 16, 0.5)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(L, mY); ctx.lineTo(endX, pTop.y + 0.5 * (pBot.y - pTop.y)); ctx.stroke();

        ctx.restore();

        // 2) 地板光斑（窗底/窗顶光线都打地板时）
        if (pTop.onFloor && pBot.onFloor) {
          const x1 = Math.max(0, pTop.x), x2 = Math.max(0, pBot.x);
          if (x2 > x1) {
            const spot = ctx.createLinearGradient(0, RH - 44, 0, RH);
            spot.addColorStop(0, 'rgba(' + sunStr + ',0)');
            spot.addColorStop(1, 'rgba(' + sunStr + ',0.68)');
            ctx.fillStyle = spot;
            ctx.fillRect(x1, RH - 44, x2 - x1, 44);
            ctx.fillStyle = 'rgba(' + sunStr + ',0.85)';
            ctx.fillRect(x1, RH - 2, x2 - x1, 2);
            // 窗棂投影（竖梃 + 横梃）：光斑呈分割状
            const midX = (x1 + x2) / 2;
            ctx.fillStyle = 'rgba(11, 12, 16, 0.45)';
            ctx.fillRect(midX - 2.5, RH - 44, 5, 44);          // 竖梃
            ctx.fillRect(x1, RH - 24, x2 - x1, 3);               // 横梃（地板视角）
            // 夏：云影缓缓掠过光斑（明暗呼吸）
            if (seasonIdx === 1) {
              const wS = x2 - x1;
              const cxx = x1 + ((state.t * 30) % (wS + 160)) - 80;
              const sh = ctx.createLinearGradient(cxx - 60, 0, cxx + 60, 0);
              sh.addColorStop(0, 'rgba(11,12,16,0)');
              sh.addColorStop(0.5, 'rgba(11,12,16,0.30)');
              sh.addColorStop(1, 'rgba(11,12,16,0)');
              ctx.fillStyle = sh;
              ctx.fillRect(x1, RH - 44, wS, 44);
            }
          }
        }

        // 3) 西墙光斑（光线越过房间打到左墙时）
        if (!pTop.onFloor) {
          const wallSpot = ctx.createLinearGradient(0, pTop.y, 0, pBot.y);
          wallSpot.addColorStop(0, 'rgba(' + sunStr + ',0.5)');
          wallSpot.addColorStop(1, 'rgba(' + sunStr + ',0.1)');
          ctx.fillStyle = wallSpot;
          ctx.fillRect(0, pTop.y, 6, pBot.y - pTop.y);
        }

        // 4) 环境反弹光（光斑上方暖色微光，暗部不死黑）
        const bx = pTop.onFloor ? (pTop.x + pBot.x) / 2 : L * 0.3;
        const bounce = ctx.createRadialGradient(bx, RH - 12, 0, bx, RH - 12, 130);
        bounce.addColorStop(0, 'rgba(' + sunStr + ',0.14)');
        bounce.addColorStop(1, 'rgba(' + sunStr + ',0)');
        ctx.fillStyle = bounce;
        ctx.fillRect(bx - 130, RH - 142, 260, 142);

        // 5) 尘埃颗粒（光束内漂浮，随时间微动；双线性插值：u 沿光束，v 顶光线→底光线）
        ctx.fillStyle = 'rgba(' + sunStr + ',0.55)';
        const dustN = seasonIdx === 1 ? DUST.length : 42;
        for (let i = 0; i < dustN; i++) {
          const d = DUST[i];
          const u = (d.u + Math.sin(state.t * 0.3 + d.ph) * 0.05 + 1) % 1;
          const v = (d.v + Math.sin(state.t * 0.17 + d.ph * 2) * 0.04 + 1) % 1;
          const tx = L + (pTop.x - L) * u;
          const ty = WIN_TOP + (pTop.y - WIN_TOP) * u;
          const bx2 = L + (pBot.x - L) * u;
          const by = WIN_BOT + (pBot.y - WIN_BOT) * u;
          const px = tx + (bx2 - tx) * v;
          const py = ty + (by - ty) * v;
          ctx.fillRect(px, py, d.s, d.s);
        }
      }
    }

    // ===== 季节氛围粒子（前景层：春花瓣 / 秋落叶 / 冬雪） =====
    if (seasonIdx === 0 || seasonIdx === 2 || seasonIdx === 3) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        if (p.kind === 'petal') {
          p.x += p.vx * dt; p.y += p.vy * dt;
          p.x += Math.sin(state.t * 1.7 + p.ph) * 12 * dt;
          if (p.y >= RH || p.x < -12) { particles[i] = makePetal(); continue; }
          const lit = p.x > 60 && p.x < L - 40;
          ctx.fillStyle = lit ? 'rgba(255, 216, 226, 0.92)' : 'rgba(255, 195, 208, 0.72)';
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.s, p.s * 0.62, Math.sin(state.t * 2 + p.ph), 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'leaf') {
          p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
          if (p.x >= L - 14 && p.x <= L + 12 && p.y >= WIN_BOT - 3 && ledgeLeaves.length < 3) {
            ledgeLeaves.push({ x: p.x, y: WIN_BOT - 3, rot: p.rot, s: p.s, col: p.col });
            particles.splice(i, 1);
            continue;
          }
          if (p.y >= RH + 6 || p.x < -14) { particles[i] = makeLeaf(); continue; }
          drawLeafShape(p.x, p.y, p.rot, p.s, p.col);
        } else {
          p.x += p.vx * dt; p.y += p.vy * dt;
          p.x += Math.sin(state.t * 0.9 + p.ph) * 6 * dt;
          if (p.y >= RH + 4 || p.x < -16) { particles[i] = makeSnow(); continue; }
          ctx.fillStyle = 'rgba(235, 240, 250, 0.85)';
          ctx.fillRect(p.x, p.y, p.s, p.s);
        }
      }
      for (let k = 0; k < ledgeLeaves.length; k++) {
        const lf = ledgeLeaves[k];
        drawLeafShape(lf.x, lf.y, lf.rot, lf.s, lf.col);
      }
    }

    ctx.restore();

    // ===== 视口外：时刻细标（右下小字由 main.js 更新 readout，此处不画文字） =====
    return { alt: alt };
  }

  return { init: init, resize: resize, draw: draw, setSeason: setSeason };
})();
