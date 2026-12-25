(function () {
  'use strict';

  // 落子瞬间的晕染/光效：绘制在棋盘网格之上、棋子之下
  const TAU = Math.PI * 2;
  const blooms = [];

  // 配色：主色 / 亮色 / 深色（供商店与回退使用）
  const PALETTES = {
    default:    { main: '#d8a54e', light: '#fff6d8', deep: '#a4712c' },
    cloudmist:  { main: '#63cf88', light: '#e8fff0', deep: '#2b8f57' },
    maxiao:     { main: '#3fc3de', light: '#e2feff', deep: '#1c7f9c' },
    inkwave:    { main: '#3c4c53', light: '#cfe3e8', deep: '#1c262a' },
    starportal: { main: '#b04cf0', light: '#ffe4ff', deep: '#5a1a99' },
    shuimo:     { main: '#4aa8cf', light: '#e6fbff', deep: '#2c3d40' },
    goldflash:  { main: '#f2a52c', light: '#fff8d6', deep: '#c16a0c' },
    qingbo:     { main: '#55bcd8', light: '#e6fbff', deep: '#2a86a6' },
    cuimo:      { main: '#4fc98a', light: '#e6ffee', deep: '#22895c' },
    hetang:     { main: '#18b6cc', light: '#e8ffff', deep: '#083f5e' },
    lotus:      { main: '#3fb97a', light: '#d6ffe4', deep: '#1c7a4b' },
    gold:       { main: '#e3a93c', light: '#fff3bd', deep: '#a76b18' },
    sakura:     { main: '#ff9bc0', light: '#fff2f7', deep: '#d65a8c' },
    fire:       { main: '#ff7a2f', light: '#fff2c4', deep: '#c1370f' },
    meihua:     { main: '#d63a6a', light: '#fff0f5', deep: '#7a1236' },
    dengxing:   { main: '#2a4cc0', light: '#f4f8ff', deep: '#131c4a' },
    yanyu:      { main: '#3f9bb5', light: '#e4f8fc', deep: '#1d4f63' },
    ruishou:    { main: '#f0b63c', light: '#fff8dc', deep: '#7a4a12' },
    lianbo:     { main: '#0e8f9a', light: '#f2ffff', deep: '#063c48' },
    zhuye:      { main: '#3d8f52', light: '#f4ffe9', deep: '#143f22' },
    fengming:   { main: '#d63c1e', light: '#fff6dc', deep: '#7a1410' },
    yuehua:     { main: '#3f63c8', light: '#ffffff', deep: '#1a2a66' }
  };

  // r: 特效半径（棋子格数倍数）；dur: 持续秒数（已整体缩短为原来的一半）
  const CFG = {
    default:    { r: 1.80, dur: 0.50 },
    cloudmist:  { r: 2.05, dur: 0.85 },
    maxiao:     { r: 2.15, dur: 0.90 },
    inkwave:    { r: 2.10, dur: 0.90 },
    starportal: { r: 2.35, dur: 1.05 },
    shuimo:     { r: 2.25, dur: 1.00 },
    goldflash:  { r: 2.55, dur: 0.90 },
    qingbo:     { r: 1.95, dur: 0.85 },
    cuimo:      { r: 1.95, dur: 0.85 },
    hetang:     { r: 2.45, dur: 1.10 },
    lotus:      { r: 2.20, dur: 0.90 },
    gold:       { r: 2.20, dur: 0.95 },
    sakura:     { r: 2.10, dur: 0.95 },
    fire:       { r: 2.10, dur: 0.90 },
    meihua:     { r: 2.30, dur: 1.05 },
    dengxing:   { r: 2.45, dur: 1.15 },
    yanyu:      { r: 2.25, dur: 1.05 },
    ruishou:    { r: 2.30, dur: 1.05 },
    lianbo:     { r: 2.35, dur: 1.10 },
    zhuye:      { r: 2.25, dur: 1.05 },
    fengming:   { r: 2.40, dur: 1.10 },
    yuehua:     { r: 2.35, dur: 1.15 }
  };

  const hexCache = {};
  function rgb(hex) {
    if (hexCache[hex]) return hexCache[hex];
    const h = String(hex || '#4a5d6c').replace('#', '');
    const full = h.length === 3 ? h.split('').map(function (c) { return c + c; }).join('') : h;
    const n = parseInt(full, 16);
    const out = isNaN(n) ? [74, 93, 108] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    hexCache[hex] = out;
    return out;
  }
  function A(hex, alpha) {
    const c = rgb(hex);
    const a = Math.max(0, Math.min(1, alpha));
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')';
  }

  // 确定性伪随机（同一特效每帧形状稳定，只随进度演化）
  function rnd(i, seed) {
    const x = Math.sin(i * 127.1 + seed * 311.7 + 13.37) * 43758.5453;
    return x - Math.floor(x);
  }

  function circle(ctx, r) { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); }

  function radialFill(ctx, r, stops) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    for (let i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    ctx.fillStyle = g;
    circle(ctx, r);
    ctx.fill();
  }

  // 不规则墨团路径
  function blobPath(ctx, r, wob, seed) {
    const steps = 64;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const ang = (i / steps) * TAU;
      const rr = r * (1 + Math.sin(ang * 5 + seed) * wob + Math.cos(ang * 9 - seed * 1.7) * wob * 0.55 + Math.sin(ang * 13 + seed * 0.6) * wob * 0.35);
      const px = Math.cos(ang) * rr, py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  function blob(ctx, r, wob, seed, stops) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * (1 + wob));
    for (let i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    ctx.fillStyle = g;
    blobPath(ctx, r, wob, seed);
    ctx.fill();
  }

  // 四芒星亮点
  function star4(ctx, x, y, s, color, alpha, rot) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 1.7);
    g.addColorStop(0, A(color, alpha * 0.55));
    g.addColorStop(1, A(color, 0));
    ctx.fillStyle = g;
    circle(ctx, s * 1.7);
    ctx.fill();
    ctx.fillStyle = A(color, alpha);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a1 = i * Math.PI / 2, a2 = a1 + Math.PI / 2;
      const x1 = Math.cos(a1) * s, y1 = Math.sin(a1) * s;
      const x2 = Math.cos(a2) * s, y2 = Math.sin(a2) * s;
      if (i === 0) ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(0, 0, x2, y2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.26, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // 进场：快速铺开成形；随后缓慢外扩并化开淡出
  function bloomState(p) {
    const growT = Math.min(1, p / 0.18);
    const grow = 1 - Math.pow(1 - growT, 3);
    const fadeIn = Math.min(1, p / 0.07);
    const fadeOut = Math.max(0, (p - 0.42) / 0.58);
    const alpha = fadeIn * (1 - Math.pow(fadeOut, 1.45));
    const reach = 0.28 + 0.72 * grow + Math.max(0, p - 0.35) * 0.16;
    return { reach: reach, alpha: alpha };
  }

  /* ==================== 各特效（单位坐标：外半径约 1） ==================== */

  // 默认落子：淡金圆晕
  function fxDefault(ctx, b, p, a) {
    radialFill(ctx, 0.98, [
      [0, A('#fff3cf', 0.32 * a)],
      [0.45, A('#edc16a', 0.25 * a)],
      [0.8, A('#d8a54e', 0.18 * a)],
      [1, A('#d8a54e', 0)]
    ]);
    ctx.lineWidth = 0.04;
    ctx.strokeStyle = A('#fff0c4', 0.72 * a);
    ctx.beginPath(); ctx.arc(0, 0, 0.5 + p * 0.22, 0, TAU); ctx.stroke();
    ctx.lineWidth = 0.025;
    ctx.strokeStyle = A('#e2b059', 0.5 * a);
    ctx.beginPath(); ctx.arc(0, 0, 0.74 + p * 0.12, 0, TAU); ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const ang = b.rot + i * TAU / 7 + p;
      const d = 0.5 + rnd(i, b.seed) * 0.36;
      const tw = 0.55 + 0.45 * Math.sin(p * 14 + i * 2.1);
      ctx.fillStyle = A('#fff8e2', 0.8 * a * tw);
      ctx.beginPath(); ctx.arc(Math.cos(ang) * d, Math.sin(ang) * d, 0.028 + rnd(i + 9, b.seed) * 0.02, 0, TAU); ctx.fill();
    }
  }

  // 云开雾散：淡绿雾场 + 环上飘卷的云团
  function fxCloudmist(ctx, b, p, a, R) {
    radialFill(ctx, 0.98, [
      [0, A('#f4fff7', 0.06 * a)],
      [0.38, A('#a6efbb', 0.16 * a)],
      [0.68, A('#63d78c', 0.34 * a)],
      [0.88, A('#8ceea6', 0.36 * a)],
      [1, A('#4cc477', 0)]
    ]);
    ctx.save();
    ctx.lineWidth = 0.04;
    ctx.strokeStyle = A('#a8f7ba', 0.55 * a);
    ctx.shadowColor = A('#57d982', 0.9 * a);
    ctx.shadowBlur = R * 0.24;
    ctx.beginPath(); ctx.arc(0, 0, 0.84, 0, TAU); ctx.stroke();
    ctx.restore();

    const rot = b.rot + p * 0.85;
    // 四团云雾，每团由数个径向柔光云泡叠成（边缘化开，不出现硬圆）
    for (let k = 0; k < 4; k++) {
      const ang = rot + k * TAU / 4;
      const cx = Math.cos(ang) * 0.60, cy = Math.sin(ang) * 0.60;
      const cs = 0.30 + rnd(k, b.seed) * 0.10;
      for (let j = 0; j < 4; j++) {
        const pa = j * 1.7 + k * 1.3 + p * 0.4;
        const pd = cs * (0.28 + 0.34 * rnd(j + k * 5, b.seed));
        const px = cx + Math.cos(pa) * pd, py = cy + Math.sin(pa) * pd;
        const pr = cs * (0.52 + 0.28 * rnd(j * 2 + k * 7, b.seed));
        const cg = ctx.createRadialGradient(px, py, 0, px, py, pr);
        cg.addColorStop(0, A('#ffffff', 0.68 * a));
        cg.addColorStop(0.42, A('#dcfbe5', 0.54 * a));
        cg.addColorStop(0.76, A('#73dd95', 0.28 * a));
        cg.addColorStop(1, A('#5bd383', 0));
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
      }
      // 云尾：顺环方向的淡绿弧线
      ctx.lineCap = 'round';
      ctx.lineWidth = 0.03;
      ctx.strokeStyle = A('#dcffe6', 0.42 * a);
      ctx.beginPath();
      ctx.arc(0, 0, 0.72 + 0.03 * Math.sin(k * 2.2), ang - 0.34, ang + 0.28);
      ctx.stroke();
    }
    // 内圈细雾
    for (let j = 0; j < 3; j++) {
      const s2 = rot * 0.7 + j * 2.09;
      ctx.lineCap = 'round';
      ctx.lineWidth = 0.022;
      ctx.strokeStyle = A('#e8fff0', 0.36 * a);
      ctx.beginPath(); ctx.arc(0, 0, 0.40, s2, s2 + 0.9); ctx.stroke();
    }
    for (let i = 0; i < 10; i++) {
      const ang = b.rot + i * 2.4 + p * 1.3;
      const d = 0.3 + rnd(i + 20, b.seed) * 0.54;
      const tw = 0.5 + 0.5 * Math.sin(p * 16 + i * 1.7);
      star4(ctx, Math.cos(ang) * d, Math.sin(ang) * d, 0.05 + 0.03 * rnd(i, b.seed), '#eafff0', 0.85 * a * tw, ang);
    }
  }

  // 马啸烟云：青蓝烟云环 + 内旋气流
  function fxMaxiao(ctx, b, p, a, R) {
    radialFill(ctx, 0.98, [
      [0, A('#f2ffff', 0.10 * a)],
      [0.42, A('#7ee3f4', 0.18 * a)],
      [0.78, A('#35bfda', 0.30 * a)],
      [0.92, A('#a6f4ff', 0.22 * a)],
      [1, A('#2fb2cf', 0)]
    ]);
    const rot = b.rot + p * 1.25;
    ctx.save();
    ctx.lineWidth = 0.26;
    ctx.strokeStyle = A('#54d2e8', 0.42 * a);
    ctx.shadowColor = A('#2dc0dc', 0.8 * a);
    ctx.shadowBlur = R * 0.28;
    ctx.beginPath(); ctx.arc(0, 0, 0.62, 0, TAU); ctx.stroke();
    ctx.restore();

    for (let k = 0; k < 9; k++) {
      const ang = rot + k * TAU / 9;
      const wob = Math.sin(p * 7 + k * 1.9) * 0.035;
      const px = Math.cos(ang) * (0.62 + wob), py = Math.sin(ang) * (0.62 + wob);
      const pr = 0.18 + rnd(k, b.seed) * 0.10;
      const cg = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.35, pr * 0.08, px, py, pr);
      cg.addColorStop(0, A('#ffffff', 0.80 * a));
      cg.addColorStop(0.42, A('#ccfbff', 0.55 * a));
      cg.addColorStop(0.8, A('#4bd2ea', 0.30 * a));
      cg.addColorStop(1, A('#2a9dbd', 0));
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
    }

    for (let j = 0; j < 3; j++) {
      const start = rot + j * TAU / 3;
      ctx.beginPath();
      for (let s = 0; s <= 22; s++) {
        const t = s / 22;
        const ang = start + t * 2.1;
        const rad = 0.2 + t * 0.56;
        const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.lineWidth = 0.032;
      ctx.lineCap = 'round';
      ctx.strokeStyle = A(j === 0 ? '#ffffff' : '#b9f7ff', 0.62 * a);
      ctx.stroke();
    }

    ctx.lineWidth = 0.028;
    ctx.strokeStyle = A('#e8ffff', 0.72 * a);
    for (let k = 0; k < 4; k++) {
      const s = rot * 0.6 + k * TAU / 4;
      ctx.beginPath(); ctx.arc(0, 0, 0.66, s, s + 0.72); ctx.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const ang = b.rot + i * 2.1 - p * 0.8;
      const d = 0.32 + rnd(i + 5, b.seed) * 0.52;
      const tw = 0.5 + 0.5 * Math.sin(p * 18 + i * 2.3);
      star4(ctx, Math.cos(ang) * d, Math.sin(ang) * d, 0.055, '#f2ffff', 0.85 * a * tw, ang);
    }
  }

  // 墨落云开：泼墨墨团 + 放射墨刺 + 飞溅墨滴
  function fxInkwave(ctx, b, p, a) {
    const rot = b.rot;
    // 淡墨湿晕
    radialFill(ctx, 0.98, [
      [0, A('#c8dbe0', 0.14 * a)],
      [0.46, A('#66797f', 0.26 * a)],
      [0.74, A('#3a4a50', 0.32 * a)],
      [0.92, A('#2a373d', 0.18 * a)],
      [1, A('#22303a', 0)]
    ]);
    // 偏心的外圈墨点
    for (let k = 0; k < 5; k++) {
      const ang = rot + k * 1.42 + 0.4;
      const d = 0.52 + rnd(k + 2, b.seed) * 0.18;
      const sz = 0.10 + rnd(k + 6, b.seed) * 0.10;
      const px = Math.cos(ang) * d, py = Math.sin(ang) * d;
      const g = ctx.createRadialGradient(px, py, 0, px, py, sz);
      g.addColorStop(0, A('#1e282c', 0.8 * a));
      g.addColorStop(0.7, A('#28353a', 0.5 * a));
      g.addColorStop(1, A('#28353a', 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, py, sz, 0, TAU); ctx.fill();
    }
    // 放射墨刺：长短不一、略弯
    for (let k = 0; k < 15; k++) {
      const ang = rot + k * TAU / 15 + (rnd(k, b.seed) - 0.5) * 0.42;
      const len = 0.52 + rnd(k + 4, b.seed) * 0.36 + p * 0.04;
      const wv = 0.07 + rnd(k + 8, b.seed) * 0.07;
      const bend = (rnd(k + 12, b.seed) - 0.5) * 0.5;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const nx = -sa, ny = ca;
      ctx.fillStyle = A('#242f33', 0.68 * a);
      ctx.beginPath();
      ctx.moveTo(ca * 0.34 + nx * wv, sa * 0.34 + ny * wv);
      ctx.quadraticCurveTo(ca * (len * 0.66) + nx * wv * 0.5 + ca * bend * 0.4, sa * (len * 0.66) + ny * wv * 0.5 + sa * bend * 0.4, ca * len + nx * bend * 0.22, sa * len + ny * bend * 0.22);
      ctx.quadraticCurveTo(ca * (len * 0.62) - nx * wv * 0.5 + ca * bend * 0.3, sa * (len * 0.62) - ny * wv * 0.5 + sa * bend * 0.3, ca * 0.34 - nx * wv, sa * 0.34 - ny * wv);
      ctx.closePath();
      ctx.fill();
    }
    // 主墨团（不规则外缘 + 湿边）
    blob(ctx, 0.60, 0.11, b.seed, [
      [0, A('#172024', 0.94 * a)],
      [0.5, A('#222e33', 0.86 * a)],
      [0.78, A('#34454c', 0.60 * a)],
      [0.92, A('#3d4f56', 0.28 * a)],
      [1, A('#3d4f56', 0)]
    ]);
    ctx.save();
    ctx.rotate(0.7 + p * 0.1);
    blob(ctx, 0.42, 0.15, b.seed + 2.2, [
      [0, A('#0f171a', 0.86 * a)],
      [0.66, A('#1c282d', 0.66 * a)],
      [1, A('#2a3a40', 0)]
    ]);
    ctx.restore();
    // 湿墨里的水光
    radialFill(ctx, 0.32, [
      [0, A('#cfe6ec', 0.50 * a)],
      [0.5, A('#7a98a1', 0.30 * a)],
      [1, A('#4a636c', 0)]
    ]);
    ctx.lineWidth = 0.022;
    ctx.strokeStyle = A('#e2f1f4', 0.42 * a);
    ctx.lineCap = 'round';
    for (let j = 0; j < 3; j++) {
      ctx.beginPath(); ctx.arc(0, 0, 0.28 + j * 0.1, b.rot + j * 2.1, b.rot + j * 2.1 + 1.3); ctx.stroke();
    }
    // 飞溅墨滴（带拖尾）
    for (let i = 0; i < 15; i++) {
      const ang = rot + i * 2.7 + rnd(i, b.seed);
      const d = 0.72 + rnd(i + 11, b.seed) * 0.34 + p * 0.1;
      const sz = 0.018 + rnd(i + 3, b.seed) * 0.03;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      ctx.strokeStyle = A('#243136', 0.5 * a * (1 - Math.max(0, p - 0.5) * 1.4));
      ctx.lineWidth = sz * 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ca * (d - sz * 3.2), sa * (d - sz * 3.2));
      ctx.lineTo(ca * d, sa * d);
      ctx.stroke();
      ctx.fillStyle = A('#243136', 0.66 * a * (1 - Math.max(0, p - 0.5) * 1.4));
      ctx.beginPath(); ctx.arc(ca * d, sa * d, sz, 0, TAU); ctx.fill();
    }
  }

  // 紫曜星门：紫红星云球 + 暗核 + 行星轨道环
  function fxStarportal(ctx, b, p, a, R) {
    const rot = b.rot + p * 1.1;
    radialFill(ctx, 0.98, [
      [0, A('#fff0ff', 0.34 * a)],
      [0.3, A('#f68cff', 0.42 * a)],
      [0.56, A('#b04cf0', 0.48 * a)],
      [0.8, A('#6a22b5', 0.40 * a)],
      [1, A('#3a0f66', 0)]
    ]);
    const armCol = ['#ffb3fa', '#d67bff', '#ff8ee6'];
    for (let j = 0; j < 3; j++) {
      const start = rot + j * TAU / 3;
      for (let s = 0; s < 14; s++) {
        const t = s / 13;
        const ang = start + t * 2.5;
        const rad = 0.14 + t * 0.66;
        const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
        const pr = 0.07 + t * 0.10;
        const cg = ctx.createRadialGradient(px, py, 0, px, py, pr);
        cg.addColorStop(0, A(armCol[j], 0.5 * a * (1 - t * 0.5)));
        cg.addColorStop(1, A(armCol[j], 0));
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
      }
    }
    radialFill(ctx, 0.26, [
      [0, A('#1d0433', 0.92 * a)],
      [0.62, A('#5a1896', 0.85 * a)],
      [1, A('#a441e8', 0)]
    ]);
    ctx.save();
    ctx.lineWidth = 0.04;
    ctx.strokeStyle = A('#ffb4f7', 0.85 * a);
    ctx.shadowColor = A('#ff6ef5', 0.9 * a);
    ctx.shadowBlur = R * 0.2;
    ctx.beginPath(); ctx.arc(0, 0, 0.25, 0, TAU); ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.rotate(-0.55 + p * 0.25);
    ctx.lineWidth = 0.05;
    ctx.strokeStyle = A('#fff2ff', 0.86 * a);
    ctx.shadowColor = A('#ff9df5', 0.85 * a);
    ctx.shadowBlur = R * 0.14;
    ctx.beginPath(); ctx.ellipse(0, 0, 0.88, 0.30, 0, 0, TAU); ctx.stroke();
    ctx.rotate(0.95);
    ctx.lineWidth = 0.028;
    ctx.strokeStyle = A('#ffb9f8', 0.55 * a);
    ctx.shadowBlur = R * 0.08;
    ctx.beginPath(); ctx.ellipse(0, 0, 0.74, 0.20, 0, 0, TAU); ctx.stroke();
    ctx.restore();

    for (let i = 0; i < 2; i++) {
      const ang = rot * 1.6 + i * Math.PI;
      const ex = Math.cos(ang) * 0.86, ey = Math.sin(ang) * 0.3;
      const rx = ex * Math.cos(-0.55) - ey * Math.sin(-0.55);
      const ry = ex * Math.sin(-0.55) + ey * Math.cos(-0.55);
      star4(ctx, rx, ry, 0.13, '#ffffff', 0.95 * a, ang);
    }
    for (let i = 0; i < 12; i++) {
      const ang = b.rot + i * 2.4 - p * 0.6;
      const d = 0.36 + rnd(i, b.seed) * 0.48;
      const tw = 0.45 + 0.55 * Math.sin(p * 15 + i * 2.2);
      star4(ctx, Math.cos(ang) * d, Math.sin(ang) * d, 0.05 + 0.035 * rnd(i + 4, b.seed), i % 3 === 0 ? '#ffffff' : '#ffd0ff', 0.85 * a * tw, ang);
    }
  }

  function inkPeak(ctx, cx, topY, halfW, h, a, color) {
    const g = ctx.createLinearGradient(0, topY, 0, topY + h);
    g.addColorStop(0, A(color, 0.86 * a));
    g.addColorStop(0.6, A(color, 0.62 * a));
    g.addColorStop(1, A(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.quadraticCurveTo(cx + halfW * 0.35, topY + h * 0.42, cx + halfW, topY + h);
    ctx.quadraticCurveTo(cx + halfW * 0.4, topY + h * 0.86, cx + halfW * 0.16, topY + h * 0.92);
    ctx.quadraticCurveTo(cx - halfW * 0.1, topY + h * 0.78, cx - halfW * 0.52, topY + h * 0.88);
    ctx.quadraticCurveTo(cx - halfW * 0.8, topY + h * 0.94, cx - halfW, topY + h);
    ctx.quadraticCurveTo(cx - halfW * 0.3, topY + h * 0.4, cx, topY);
    ctx.closePath();
    ctx.fill();
  }

  // 水墨丹青：青蓝水色 + 顶部墨山 + 水墨云气
  function fxShuimo(ctx, b, p, a) {
    const rot = b.rot;
    for (let k = 0; k < 7; k++) {
      const ang = rot + k * TAU / 7;
      const d = 0.62 + 0.06 * Math.sin(k * 2.1);
      const px = Math.cos(ang) * d, py = Math.sin(ang) * d;
      const pr = 0.26 + rnd(k, b.seed) * 0.12;
      const g = ctx.createRadialGradient(px, py, pr * 0.25, px, py, pr);
      g.addColorStop(0, A('#2e3f42', 0.42 * a));
      g.addColorStop(0.65, A('#3a4d50', 0.28 * a));
      g.addColorStop(1, A('#3a4d50', 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
    }
    radialFill(ctx, 0.78, [
      [0, A('#f2fdff', 0.92 * a)],
      [0.32, A('#c2ecfa', 0.82 * a)],
      [0.62, A('#6fc6e8', 0.60 * a)],
      [0.86, A('#3d9cc6', 0.30 * a)],
      [1, A('#3d9cc6', 0)]
    ]);
    ctx.lineWidth = 0.026;
    ctx.strokeStyle = A('#ffffff', 0.42 * a);
    ctx.lineCap = 'round';
    for (let j = 0; j < 4; j++) {
      const s = rot * 0.5 + j * 1.57;
      ctx.beginPath(); ctx.arc(0, 0, 0.34 + j * 0.1, s, s + 0.9); ctx.stroke();
    }
    ctx.save();
    ctx.translate(0, -0.06 + 0.02 * p);
    inkPeak(ctx, 0, -0.58, 0.26, 0.54, a, '#1a272a');
    inkPeak(ctx, 0.32, -0.34, 0.16, 0.32, a * 0.85, '#26363a');
    inkPeak(ctx, -0.42, -0.25, 0.13, 0.25, a * 0.7, '#2c3d40');
    ctx.restore();
    for (let k = 0; k < 3; k++) {
      const ang = rot + k * 2.1 + 0.8;
      const px = Math.cos(ang) * 0.58, py = Math.sin(ang) * 0.58;
      const pr = 0.2 + rnd(k + 3, b.seed) * 0.08;
      const g = ctx.createRadialGradient(px, py, 0, px, py, pr);
      g.addColorStop(0, A('#223236', 0.55 * a));
      g.addColorStop(0.7, A('#2f4246', 0.28 * a));
      g.addColorStop(1, A('#2f4246', 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
    }
    for (let i = 0; i < 9; i++) {
      const ang = b.rot + i * 2.3 + p * 1.1;
      const d = 0.3 + rnd(i + 1, b.seed) * 0.5;
      const tw = 0.4 + 0.6 * Math.sin(p * 13 + i * 1.9);
      ctx.fillStyle = A('#f4d57a', 0.85 * a * tw);
      ctx.beginPath(); ctx.arc(Math.cos(ang) * d, Math.sin(ang) * d, 0.022 + rnd(i, b.seed) * 0.018, 0, TAU); ctx.fill();
    }
  }

  // 金芒电闪：白热雷球 + 放射状分叉闪电 + 双层冲击波 + 金色火星
  function goldBolt(x1, y1, x2, y2, seed, iters, amp) {
    let pts = [{ x: x1, y: y1 }, { x: x2, y: y2 }];
    for (let it = 0; it < iters; it++) {
      const out = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1], p1 = pts[i];
        const dx = p1.x - p0.x, dy = p1.y - p0.y;
        const len = Math.sqrt(dx * dx + dy * dy) || 1;
        const off = (rnd(seed + it * 19 + i * 7, seed) - 0.5) * amp * len;
        out.push({ x: (p0.x + p1.x) / 2 - dy / len * off, y: (p0.y + p1.y) / 2 + dx / len * off });
        out.push(p1);
      }
      pts = out;
    }
    return pts;
  }

  function strokeBolt(ctx, pts, w, color, blur, blurColor) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    if (blur > 0) { ctx.shadowColor = blurColor; ctx.shadowBlur = blur; }
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
      else ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function fxGoldflash(ctx, b, p, a, R) {
    const q = Math.floor(p * 16);
    const flick = 0.82 + 0.18 * Math.sin(p * 70 + b.seed);
    const aa = a * flick;
    const grow = Math.min(1, p / 0.12);
    const pulse = 0.92 + 0.08 * Math.sin(p * 34);

    // 外层金色雷光
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    radialFill(ctx, 1.0 * pulse, [
      [0, A('#ffe9a8', 0.4 * a)],
      [0.2, A('#ffd46a', 0.34 * a)],
      [0.48, A('#ffb02e', 0.22 * a)],
      [0.76, A('#ff7f0c', 0.1 * a)],
      [1, A('#c74a00', 0)]
    ]);
    ctx.restore();

    // 金色实心雷球（保留层次，不糊成白团）
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    radialFill(ctx, 0.5 * pulse, [
      [0, A('#fff2bc', 0.95 * a)],
      [0.3, A('#ffd45e', 0.88 * a)],
      [0.62, A('#ffab26', 0.66 * a)],
      [0.86, A('#ff8a12', 0.24 * a)],
      [1, A('#ff7a00', 0)]
    ]);
    ctx.restore();

    // 白热核心
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    radialFill(ctx, 0.18, [
      [0, A('#ffffff', 0.72 * a)],
      [0.45, A('#fff3b8', 0.4 * a)],
      [1, A('#ffe08a', 0)]
    ]);
    ctx.restore();

    // 雷球金边
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = A('#ffcf5a', 0.5 * a);
    ctx.lineWidth = 0.014;
    ctx.beginPath();
    ctx.arc(0, 0, 0.47 * pulse, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // 双层冲击波
    for (let k = 0; k < 2; k++) {
      const rp = Math.min(1, Math.max(0, (p - 0.04 - k * 0.09) / 0.5));
      if (rp <= 0 || rp >= 1) continue;
      const rr = 0.3 + 0.95 * (1 - Math.pow(1 - rp, 2.2));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineWidth = 0.012 + 0.03 * (1 - rp);
      ctx.strokeStyle = A(k ? '#ffd873' : '#fff3c4', (1 - rp) * 0.6 * a);
      ctx.shadowColor = A('#ffb52e', 0.8 * a);
      ctx.shadowBlur = R * 0.2;
      ctx.beginPath();
      ctx.arc(0, 0, rr, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // 球内旋转电流
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 3; j++) {
      const st = b.rot + j * TAU / 3 + p * 3.2;
      ctx.beginPath();
      for (let s = 0; s <= 16; s++) {
        const t = s / 16;
        const ang = st + t * 1.7;
        const rad = 0.1 + t * 0.5;
        const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad * 0.92;
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.lineCap = 'round';
      ctx.lineWidth = 0.018;
      ctx.strokeStyle = A('#fffbe0', 0.75 * a);
      ctx.shadowColor = A('#ffca4a', 0.9 * a);
      ctx.shadowBlur = R * 0.16;
      ctx.stroke();
    }
    ctx.restore();

    // 球内碎电
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const sa = b.rot + i * 2.1 + q * 0.9;
      const sl = 0.3 + rnd(i + 4, q) * 0.2;
      const sp = goldBolt(0, 0, Math.cos(sa) * sl, Math.sin(sa) * sl, b.seed + i * 9 + q * 3, 3, 0.45);
      strokeBolt(ctx, sp, 0.02, A('#ffd45c', 0.35 * aa), R * 0.1, A('#ffb02e', 0.6 * aa));
      strokeBolt(ctx, sp, 0.008, A('#fffef2', 0.9 * aa), 0, null);
    }

    // 放射状主闪电（逐帧换形，带分叉）
    const bolts = 7;
    for (let i = 0; i < bolts; i++) {
      const seed = b.seed + i * 13.7 + q * 7.31;
      const ang = b.rot + i * TAU / bolts + (rnd(i + 2, q + b.seed) - 0.5) * 0.55 + p * 0.5;
      const len = (0.82 + rnd(i + 5, q + b.seed) * 0.5) * (0.4 + 0.6 * grow);
      const pts = goldBolt(Math.cos(ang) * 0.1, Math.sin(ang) * 0.1, Math.cos(ang) * len, Math.sin(ang) * len, seed, 4, 0.34);
      strokeBolt(ctx, pts, 0.085, A('#ffb22e', 0.16 * aa), R * 0.22, A('#ff9a12', 0.8 * aa));
      strokeBolt(ctx, pts, 0.04, A('#ffd45c', 0.55 * aa), R * 0.14, A('#ffc23c', 0.9 * aa));
      strokeBolt(ctx, pts, 0.016, A('#fffdf0', 0.96 * aa), R * 0.08, A('#ffe9a0', 0.9 * aa));

      if (i % 2 === 0) {
        const at = pts[Math.floor(pts.length * (0.45 + rnd(i + 9, q) * 0.2))];
        const ba = ang + (rnd(i + 3, q) - 0.5) * 1.5;
        const blen = len * (0.3 + rnd(i + 7, q) * 0.25);
        const bp = goldBolt(at.x, at.y, at.x + Math.cos(ba) * blen, at.y + Math.sin(ba) * blen, seed + 31, 3, 0.3);
        strokeBolt(ctx, bp, 0.03, A('#ffca52', 0.42 * aa), R * 0.12, A('#ffb02e', 0.8 * aa));
        strokeBolt(ctx, bp, 0.012, A('#fffef2', 0.85 * aa), 0, null);
      }
    }

    // 中心十字星芒
    star4(ctx, 0, 0, 0.42 * (0.7 + 0.3 * grow), '#ffffff', 0.62 * a, p * 1.1);

    // 金色火星与拖尾
    for (let i = 0; i < 30; i++) {
      const sa = rnd(i + 11, b.seed) * TAU + p * (0.5 + rnd(i, b.seed));
      const sp = 0.35 + rnd(i + 17, b.seed) * 1.0;
      const d = 0.18 + sp * (1 - Math.pow(1 - Math.min(1, p * 1.7), 2));
      const fy = p * p * 0.12;
      const x = Math.cos(sa) * d, y = Math.sin(sa) * d + fy;
      const fade = Math.pow(1 - p, 1.3) * a;
      if (fade <= 0.01) continue;
      const col = i % 3 === 0 ? '#fffdf2' : (i % 3 === 1 ? '#ffe07a' : '#ffab30');
      ctx.strokeStyle = A(col, 0.75 * fade);
      ctx.lineWidth = 0.012 + rnd(i + 5, b.seed) * 0.012;
      ctx.beginPath();
      ctx.moveTo(x * 0.9, y * 0.9 - fy * 0.4);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.fillStyle = A(col, 0.9 * fade);
      ctx.beginPath();
      ctx.arc(x, y, 0.012 + rnd(i + 3, b.seed) * 0.014, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // 清波荡漾：青蓝水光 + 扩散涟漪
  function fxQingbo(ctx, b, p, a, R) {
    radialFill(ctx, 0.9, [
      [0, A('#effdff', 0.42 * a)],
      [0.38, A('#9ee2ef', 0.44 * a)],
      [0.7, A('#4db7d5', 0.40 * a)],
      [0.9, A('#a8e9f5', 0.22 * a)],
      [1, A('#55bcd8', 0)]
    ]);
    for (let k = 0; k < 4; k++) {
      const rr = 0.26 + k * 0.17 + p * 0.08;
      if (rr > 0.95) continue;
      ctx.beginPath();
      const steps = 60;
      for (let i = 0; i <= steps; i++) {
        const ang = (i / steps) * TAU;
        const wob = 1 + 0.022 * Math.sin(ang * 6 + b.seed + k * 1.4) + 0.012 * Math.cos(ang * 11 - b.seed);
        const px = Math.cos(ang) * rr * wob * 0.92, py = Math.sin(ang) * rr * wob * 0.92;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.save();
      ctx.lineWidth = 0.036 - k * 0.004;
      ctx.strokeStyle = A(k === 1 ? '#f2feff' : '#b9f2fc', (0.72 - k * 0.12) * a);
      ctx.shadowColor = A('#5ccbe6', 0.7 * a);
      ctx.shadowBlur = R * 0.1;
      ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < 8; i++) {
      const ang = b.rot + i * TAU / 8 + p * 0.5;
      const d = 0.36 + rnd(i, b.seed) * 0.44;
      const tw = 0.45 + 0.55 * Math.sin(p * 14 + i * 2.1);
      star4(ctx, Math.cos(ang) * d, Math.sin(ang) * d, 0.06, '#ffffff', 0.8 * a * tw, ang);
    }
  }

  // 翠墨涟漪：柔绿墨团 + 涟漪弧
  function fxCuimo(ctx, b, p, a) {
    const rot = b.rot;
    for (let k = 0; k < 7; k++) {
      const ang = rot + k * TAU / 7 + Math.sin(p * 3 + k) * 0.15;
      const d = 0.34 + rnd(k, b.seed) * 0.18;
      const px = Math.cos(ang) * d, py = Math.sin(ang) * d;
      const pr = 0.42 + rnd(k + 5, b.seed) * 0.16;
      const g = ctx.createRadialGradient(px, py, pr * 0.1, px, py, pr);
      g.addColorStop(0, A('#7fe6a4', 0.38 * a));
      g.addColorStop(0.55, A('#3dbb7d', 0.30 * a));
      g.addColorStop(0.85, A('#239a63', 0.16 * a));
      g.addColorStop(1, A('#239a63', 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
    }
    radialFill(ctx, 0.62, [
      [0, A('#f0fff4', 0.72 * a)],
      [0.4, A('#8feeb0', 0.45 * a)],
      [0.75, A('#43c184', 0.22 * a)],
      [1, A('#2aa36c', 0)]
    ]);
    ctx.lineCap = 'round';
    for (let j = 0; j < 3; j++) {
      const s = rot * 0.6 + j * 2.1;
      ctx.beginPath();
      ctx.arc(0, 0, 0.34 + j * 0.15 + p * 0.05, s, s + 1.1);
      ctx.lineWidth = 0.03;
      ctx.strokeStyle = A('#d8ffe2', 0.5 * a);
      ctx.stroke();
    }
    for (let i = 0; i < 7; i++) {
      const ang = rot + i * 2.2 + p;
      const d = 0.28 + rnd(i + 2, b.seed) * 0.5;
      const tw = 0.4 + 0.6 * Math.sin(p * 16 + i * 2.0);
      star4(ctx, Math.cos(ang) * d, Math.sin(ang) * d, 0.055, '#f0fff4', 0.8 * a * tw, ang);
    }
  }

  function drawLotusFlower(ctx, x, y, s, rot, a) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    for (let layer = 0; layer < 2; layer++) {
      const n = layer === 0 ? 6 : 4;
      const len = s * (layer === 0 ? 1.15 : 0.85);
      const wid = s * (layer === 0 ? 0.44 : 0.36);
      const off = layer === 0 ? 0 : Math.PI / 4;
      for (let i = 0; i < n; i++) {
        ctx.save();
        ctx.rotate(off + i * TAU / n);
        const g = ctx.createLinearGradient(0, 0, 0, -len);
        g.addColorStop(0, A('#ff8fb8', 0.92 * a));
        g.addColorStop(0.6, A('#ffc7dd', 0.92 * a));
        g.addColorStop(1, A('#fff3f8', 0.95 * a));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-wid, -len * 0.4, -wid * 0.8, -len * 0.85, 0, -len);
        ctx.bezierCurveTo(wid * 0.8, -len * 0.85, wid, -len * 0.4, 0, 0);
        ctx.fill();
        ctx.lineWidth = 0.008;
        ctx.strokeStyle = A('#e0508a', 0.45 * a);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.fillStyle = A('#ffe98a', 0.95 * a);
    ctx.beginPath(); ctx.arc(0, -s * 0.1, s * 0.16, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawLotusLeaf(ctx, x, y, s, rot, a) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    const g = ctx.createRadialGradient(-s * 0.2, -s * 0.2, 0, 0, 0, s);
    g.addColorStop(0, A('#48c896', 0.92 * a));
    g.addColorStop(0.65, A('#1f8f6c', 0.92 * a));
    g.addColorStop(1, A('#126b52', 0.9 * a));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, s, 0.35, TAU - 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = A('#8ee8bf', 0.5 * a);
    ctx.lineWidth = 0.009;
    for (let i = 0; i < 5; i++) {
      const ang = 0.5 + i * 1.15;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang) * s * 0.86, Math.sin(ang) * s * 0.86);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 荷塘月色：碧蓝漩涡水环 + 满月 + 荷花荷叶
  function fxHetang(ctx, b, p, a, R) {
    const rot = b.rot + p * 1.4;
    radialFill(ctx, 1.0, [
      [0, A('#052a3d', 0.30 * a)],
      [0.5, A('#06344d', 0.55 * a)],
      [0.78, A('#0a546e', 0.45 * a)],
      [0.92, A('#0d7d99', 0.20 * a)],
      [1, A('#0a5c78', 0)]
    ]);
    const band = ['#0a6f95', '#12a9c6', '#2fe0d6', '#0b84ac', '#63f2e8', '#0a4c68', '#1cc3cf'];
    const segs = 56;
    for (let i = 0; i < segs; i++) {
      const a1 = rot * 1.2 + i * TAU / segs;
      const a2 = a1 + TAU / segs * 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 0.62, a1, a2);
      ctx.lineWidth = 0.30;
      ctx.strokeStyle = A(band[i % band.length], 0.62 * a);
      ctx.stroke();
    }
    ctx.lineWidth = 0.30;
    ctx.strokeStyle = A('#063a52', 0.28 * a);
    ctx.beginPath(); ctx.arc(0, 0, 0.62, 0, TAU); ctx.stroke();

    for (let j = 0; j < 6; j++) {
      const start = rot * 1.6 + j * TAU / 6;
      ctx.beginPath();
      for (let s = 0; s <= 20; s++) {
        const t = s / 20;
        const ang = start + t * 2.3;
        const rad = 0.3 + t * 0.5;
        const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.lineCap = 'round';
      ctx.lineWidth = j % 2 === 0 ? 0.05 : 0.028;
      ctx.strokeStyle = A(j % 2 === 0 ? '#9ff8f2' : '#0a6a8c', (j % 2 === 0 ? 0.75 : 0.6) * a);
      ctx.stroke();
    }

    radialFill(ctx, 0.36, [
      [0, A('#031d2c', 0.86 * a)],
      [0.8, A('#062c41', 0.62 * a)],
      [1, A('#062c41', 0)]
    ]);
    radialFill(ctx, 0.25, [
      [0, A('#ffffff', 0.98 * a)],
      [0.72, A('#f0fbff', 0.95 * a)],
      [0.9, A('#c9eef8', 0.8 * a)],
      [1, A('#a8e2f2', 0)]
    ]);
    ctx.save();
    ctx.lineWidth = 0.022;
    ctx.strokeStyle = A('#d8f7ff', 0.6 * a);
    ctx.shadowColor = A('#9fe9ff', 0.9 * a);
    ctx.shadowBlur = R * 0.14;
    ctx.beginPath(); ctx.arc(0, 0, 0.29, 0, TAU); ctx.stroke();
    ctx.restore();

    const lotusAng = [rot * 0.9 + 0.5, rot * 0.9 + 2.6, rot * 0.9 + 4.5];
    const leafAng = [rot * 0.9 + 1.5, rot * 0.9 + 3.5, rot * 0.9 + 5.5];
    for (let k = 0; k < 3; k++) {
      const ang = leafAng[k];
      const d = 0.66 + (k % 2) * 0.06;
      drawLotusLeaf(ctx, Math.cos(ang) * d, Math.sin(ang) * d, 0.15 + 0.03 * (k % 2), ang, a);
    }
    for (let k = 0; k < 3; k++) {
      const ang = lotusAng[k];
      const d = 0.66 - (k % 2) * 0.05;
      drawLotusFlower(ctx, Math.cos(ang) * d, Math.sin(ang) * d, 0.135 + 0.02 * (k === 0 ? 1 : 0), ang + 0.6, a);
    }
    for (let i = 0; i < 10; i++) {
      const ang = b.rot + i * 2.3 - p * 0.7;
      const d = 0.34 + rnd(i, b.seed) * 0.52;
      const tw = 0.45 + 0.55 * Math.sin(p * 15 + i * 2.0);
      star4(ctx, Math.cos(ang) * d, Math.sin(ang) * d, 0.045 + 0.03 * rnd(i + 1, b.seed), i % 2 ? '#ffffff' : '#b9fff8', 0.85 * a * tw, ang);
    }
  }

  // 青莲绽放
  function fxLotus(ctx, b, p, a) {
    radialFill(ctx, 1.0, [
      [0, A('#eafff2', 0.50 * a)],
      [0.42, A('#7fe6a6', 0.45 * a)],
      [0.75, A('#3fbf7c', 0.38 * a)],
      [0.92, A('#b6f7cd', 0.20 * a)],
      [1, A('#3fb97a', 0)]
    ]);
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate(b.rot + i * TAU / 8 + p * 0.25);
      const pr2 = 0.86 + 0.06 * Math.sin(i * 2 + b.seed);
      const pg = ctx.createLinearGradient(0, 0, 0, -pr2);
      pg.addColorStop(0, A('#1c7a4b', 0.12 * a));
      pg.addColorStop(0.5, A('#3fb97a', 0.42 * a));
      pg.addColorStop(0.85, A('#d6ffe4', 0.62 * a));
      pg.addColorStop(1, A('#3fb97a', 0.06 * a));
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(0, -0.1);
      ctx.bezierCurveTo(-pr2 * 0.32, -pr2 * 0.38, -pr2 * 0.28, -pr2 * 0.82, 0, -pr2);
      ctx.bezierCurveTo(pr2 * 0.28, -pr2 * 0.82, pr2 * 0.32, -pr2 * 0.38, 0, -0.1);
      ctx.fill();
      ctx.lineWidth = 0.018;
      ctx.strokeStyle = A('#e6fff0', 0.7 * a);
      ctx.stroke();
      ctx.restore();
    }
    ctx.lineWidth = 0.028;
    ctx.strokeStyle = A('#eafff0', 0.85 * a);
    ctx.beginPath(); ctx.arc(0, 0, 0.42, 0, TAU); ctx.stroke();
    ctx.setLineDash([0.05, 0.06]);
    ctx.lineWidth = 0.02;
    ctx.strokeStyle = A('#1c7a4b', 0.5 * a);
    ctx.beginPath(); ctx.arc(0, 0, 0.7, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 6; i++) {
      const ang = b.rot + i * 2.2;
      const tw = 0.5 + 0.5 * Math.sin(p * 15 + i * 2);
      star4(ctx, Math.cos(ang) * 0.55, Math.sin(ang) * 0.55, 0.05, '#f2fff6', 0.8 * a * tw, ang);
    }
  }

  // 金龙落子：金色放射光芒
  function fxGold(ctx, b, p, a) {
    radialFill(ctx, 1.0, [
      [0, A('#fffbe6', 0.55 * a)],
      [0.4, A('#ffe082', 0.5 * a)],
      [0.75, A('#e8b03c', 0.4 * a)],
      [1, A('#e3a93c', 0)]
    ]);
    for (let i = 0; i < 12; i++) {
      const ang = b.rot + p * 0.6 + i * TAU / 12;
      const len = i % 2 === 0 ? 0.95 : 0.7;
      const g = ctx.createLinearGradient(0, 0, Math.cos(ang) * len, Math.sin(ang) * len);
      g.addColorStop(0, A('#fff6c8', 0.85 * a));
      g.addColorStop(1, A(i % 2 === 0 ? '#f0b63c' : '#fff0b0', 0));
      ctx.strokeStyle = g;
      ctx.lineWidth = i % 2 === 0 ? 0.04 : 0.024;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 0.3, Math.sin(ang) * 0.3);
      ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
      ctx.stroke();
    }
    ctx.lineWidth = 0.035;
    ctx.strokeStyle = A('#fff3c0', 0.9 * a);
    ctx.beginPath(); ctx.arc(0, 0, 0.52, 0, TAU); ctx.stroke();
    ctx.setLineDash([0.06, 0.07]);
    ctx.lineWidth = 0.022;
    ctx.strokeStyle = A('#a76b18', 0.6 * a);
    ctx.beginPath(); ctx.arc(0, 0, 0.8, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 7; i++) {
      const ang = b.rot + i * 2.0 + p * 1.4;
      star4(ctx, Math.cos(ang) * 0.62, Math.sin(ang) * 0.62, 0.08, '#fffbe6', 0.9 * a * (0.5 + 0.5 * Math.sin(p * 16 + i)), ang);
    }
  }

  // 樱落缤纷：旋舞樱花瓣
  function fxSakura(ctx, b, p, a) {
    const rot = b.rot + p * 1.1;
    radialFill(ctx, 0.95, [
      [0, A('#fff6fa', 0.42 * a)],
      [0.4, A('#ffd0e2', 0.38 * a)],
      [0.75, A('#ff9dc2', 0.30 * a)],
      [0.92, A('#ffc0d8', 0.18 * a)],
      [1, A('#ff9bc0', 0)]
    ]);
    for (let i = 0; i < 8; i++) {
      const ang = rot + i * TAU / 8;
      const d = 0.24 + (i % 3) * 0.16 + p * 0.12;
      ctx.save();
      ctx.translate(Math.cos(ang) * d, Math.sin(ang) * d);
      ctx.rotate(ang + 0.7 + Math.sin(p * 5 + i) * 0.4);
      const sz = 0.17 + rnd(i, b.seed) * 0.07;
      const g = ctx.createLinearGradient(0, -sz, 0, sz * 0.7);
      g.addColorStop(0, A('#ffffff', 0.9 * a));
      g.addColorStop(0.5, A('#ffd3e5', 0.86 * a));
      g.addColorStop(1, A('#ff8fb8', 0.72 * a));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, sz * 0.75);
      ctx.bezierCurveTo(-sz * 0.85, sz * 0.3, -sz * 0.8, -sz * 0.6, -sz * 0.18, -sz * 0.92);
      ctx.quadraticCurveTo(0, -sz * 0.62, sz * 0.18, -sz * 0.92);
      ctx.bezierCurveTo(sz * 0.8, -sz * 0.6, sz * 0.85, sz * 0.3, 0, sz * 0.75);
      ctx.fill();
      ctx.restore();
    }
    for (let i = 0; i < 9; i++) {
      const ang = b.rot + i * 2.2 - p * 0.9;
      const d = 0.3 + rnd(i + 3, b.seed) * 0.55;
      const tw = 0.45 + 0.55 * Math.sin(p * 16 + i * 1.8);
      star4(ctx, Math.cos(ang) * d, Math.sin(ang) * d, 0.05, '#fff0f6', 0.85 * a * tw, ang);
    }
  }

  // 赤焰流星：旋转火舌 + 火星
  function fxFire(ctx, b, p, a) {
    const rot = b.rot + p * 1.0;
    radialFill(ctx, 0.98, [
      [0, A('#fff6d8', 0.5 * a)],
      [0.3, A('#ffb347', 0.52 * a)],
      [0.6, A('#ff6a24', 0.48 * a)],
      [0.85, A('#c9340e', 0.28 * a)],
      [1, A('#a32208', 0)]
    ]);
    for (let i = 0; i < 8; i++) {
      const ang = rot + i * TAU / 8;
      const len = 0.62 + rnd(i, b.seed) * 0.26 + Math.sin(p * 9 + i) * 0.04;
      ctx.save();
      ctx.rotate(ang);
      const g = ctx.createLinearGradient(0, -0.18, 0, -len);
      g.addColorStop(0, A('#ffe27a', 0.9 * a));
      g.addColorStop(0.45, A('#ff9130', 0.78 * a));
      g.addColorStop(1, A('#e03a12', 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-0.16, -0.12);
      ctx.bezierCurveTo(-0.22, -len * 0.45, -0.05, -len * 0.72, 0, -len);
      ctx.bezierCurveTo(0.1, -len * 0.62, 0.2, -len * 0.42, 0.16, -0.12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    radialFill(ctx, 0.3, [
      [0, A('#ffffff', 0.92 * a)],
      [0.45, A('#ffe07a', 0.8 * a)],
      [1, A('#ff8a2a', 0)]
    ]);
    for (let i = 0; i < 16; i++) {
      const ang = b.rot + i * 2.4 - p * 1.2;
      const d = 0.4 + rnd(i + 5, b.seed) * 0.5 + p * 0.1;
      ctx.fillStyle = A(i % 3 === 0 ? '#ffe58f' : '#ff7a2a', 0.85 * a * (1 - p * 0.6));
      ctx.beginPath(); ctx.arc(Math.cos(ang) * d, Math.sin(ang) * d, 0.024 + rnd(i, b.seed) * 0.024, 0, TAU); ctx.fill();
    }
  }

  // 落梅随风：绯红晕染 + 旋开梅花 + 随风飘瓣 + 金蕊
  function fxMeihua(ctx, b, p, a) {
    const rot = b.rot + p * 0.7;
    radialFill(ctx, 0.98, [
      [0, A('#fff0f5', 0.40 * a)],
      [0.36, A('#ffa8c2', 0.34 * a)],
      [0.7, A('#e0457a', 0.30 * a)],
      [0.9, A('#c22a5e', 0.18 * a)],
      [1, A('#7a1236', 0)]
    ]);
    // 墨枝
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = A('#5a2a34', 0.42 * a);
    ctx.lineWidth = 0.045;
    ctx.beginPath();
    ctx.moveTo(-0.82, 0.36);
    ctx.bezierCurveTo(-0.5, 0.1, -0.2, 0.06, 0.08, -0.06);
    ctx.bezierCurveTo(0.3, -0.14, 0.52, -0.3, 0.7, -0.52);
    ctx.stroke();
    ctx.lineWidth = 0.028;
    ctx.beginPath();
    ctx.moveTo(-0.44, 0.16);
    ctx.quadraticCurveTo(-0.54, -0.12, -0.42, -0.36);
    ctx.stroke();
    ctx.restore();

    // 三朵梅花（由内向外旋开）
    const flowers = [[0, 0, 0.34, 1], [0.5, -0.34, 0.24, 0.9], [-0.42, -0.3, 0.2, 0.85]];
    for (let f = 0; f < flowers.length; f++) {
      const fl = flowers[f];
      const open = Math.min(1, p / 0.22 + f * 0.05);
      const sc = fl[2] * (0.55 + 0.45 * open);
      ctx.save();
      ctx.translate(fl[0], fl[1]);
      ctx.rotate(rot * (f === 0 ? 1 : -0.7) + f * 0.9);
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.rotate(i / 5 * TAU);
        const g = ctx.createRadialGradient(0, -sc * 0.6, sc * 0.08, 0, -sc * 0.56, sc * 0.78);
        g.addColorStop(0, A('#fff0f5', 0.95 * a));
        g.addColorStop(0.55, A('#f06a98', 0.9 * a));
        g.addColorStop(1, A('#c22a5e', 0.8 * a));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-sc * 0.62, -sc * 0.26, -sc * 0.58, -sc, 0, -sc * 1.02);
        ctx.bezierCurveTo(sc * 0.58, -sc, sc * 0.62, -sc * 0.26, 0, 0);
        ctx.fill();
        ctx.restore();
      }
      // 金蕊
      ctx.strokeStyle = A('#ffd98a', 0.9 * a);
      ctx.lineWidth = 0.012;
      for (let i = 0; i < 7; i++) {
        const an = i / 7 * TAU + 0.3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(an) * sc * 0.14, Math.sin(an) * sc * 0.14);
        ctx.lineTo(Math.cos(an) * sc * 0.4, Math.sin(an) * sc * 0.4);
        ctx.stroke();
      }
      ctx.fillStyle = A('#f6b54a', 0.95 * a);
      ctx.beginPath(); ctx.arc(0, 0, sc * 0.17, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // 随风飘瓣
    for (let i = 0; i < 11; i++) {
      const ang = b.rot + i * 2.3 + p * 1.5;
      const d = 0.34 + rnd(i, b.seed) * 0.5 + p * 0.16;
      const sz = 0.055 + rnd(i + 4, b.seed) * 0.04;
      ctx.save();
      ctx.translate(Math.cos(ang) * d, Math.sin(ang) * d);
      ctx.rotate(ang + p * 4 + i);
      ctx.fillStyle = A(i % 3 === 0 ? '#ffd6e4' : '#e8558a', 0.82 * a);
      ctx.beginPath();
      ctx.ellipse(0, 0, sz, sz * 0.62, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    for (let i = 0; i < 6; i++) {
      const ang = b.rot + i * 1.9 - p * 0.8;
      const d = 0.45 + rnd(i + 9, b.seed) * 0.4;
      star4(ctx, Math.cos(ang) * d, Math.sin(ang) * d, 0.045, '#fff0f5', 0.8 * a * (0.5 + 0.5 * Math.sin(p * 15 + i * 2)), ang);
    }
  }

  // 星河灯渡：夜蓝星环 + 星河弧光 + 暖灯升空
  function fxDengxing(ctx, b, p, a) {
    radialFill(ctx, 0.98, [
      [0, A('#e6edff', 0.30 * a)],
      [0.34, A('#3f63c8', 0.34 * a)],
      [0.68, A('#22337f', 0.42 * a)],
      [0.9, A('#16215c', 0.28 * a)],
      [1, A('#131c4a', 0)]
    ]);
    // 星河：三道旋转弧带
    for (let k = 0; k < 3; k++) {
      const st = b.rot + k * TAU / 3 + p * 0.9;
      const rr = 0.5 + k * 0.14;
      ctx.lineCap = 'round';
      const g = ctx.createLinearGradient(Math.cos(st) * rr, Math.sin(st) * rr, Math.cos(st + 1.5) * rr, Math.sin(st + 1.5) * rr);
      g.addColorStop(0, A('#ffffff', 0.85 * a));
      g.addColorStop(0.5, A('#8fb0f5', 0.55 * a));
      g.addColorStop(1, A('#2a4cc0', 0));
      ctx.strokeStyle = g;
      ctx.lineWidth = 0.05 - k * 0.008;
      ctx.beginPath(); ctx.arc(0, 0, rr, st, st + 1.5); ctx.stroke();
    }
    // 星点
    for (let i = 0; i < 16; i++) {
      const ang = b.rot + i * 2.4 + p * 0.5;
      const d = 0.26 + rnd(i, b.seed) * 0.66;
      const tw = 0.4 + 0.6 * Math.sin(p * 17 + i * 1.9);
      star4(ctx, Math.cos(ang) * d, Math.sin(ang) * d, 0.04 + rnd(i + 3, b.seed) * 0.035, i % 4 === 0 ? '#fff2c4' : '#eaf1ff', 0.9 * a * tw, ang);
    }
    // 暖灯：自中心缓缓升起
    const ly = -0.1 - p * 0.5;
    const lx = Math.sin(p * 4 + b.rot) * 0.05;
    const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, 0.34);
    lg.addColorStop(0, A('#fff6d2', 0.9 * a));
    lg.addColorStop(0.4, A('#ffb83d', 0.5 * a));
    lg.addColorStop(1, A('#ff9a2a', 0));
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.arc(lx, ly, 0.34, 0, TAU); ctx.fill();
    ctx.fillStyle = A('#ffe9a6', 0.95 * a);
    ctx.beginPath();
    ctx.moveTo(lx, ly - 0.11);
    ctx.quadraticCurveTo(lx + 0.085, ly - 0.02, lx + 0.06, ly + 0.09);
    ctx.lineTo(lx - 0.06, ly + 0.09);
    ctx.quadraticCurveTo(lx - 0.085, ly - 0.02, lx, ly - 0.11);
    ctx.fill();
    ctx.strokeStyle = A('#b56a1c', 0.8 * a);
    ctx.lineWidth = 0.014;
    ctx.beginPath(); ctx.moveTo(lx - 0.06, ly + 0.09); ctx.lineTo(lx + 0.06, ly + 0.09); ctx.stroke();
    // 灯影水波
    ctx.lineWidth = 0.02;
    ctx.strokeStyle = A('#ffe2a0', 0.42 * a);
    for (let k = 0; k < 2; k++) {
      const q = (p * 1.6 + k * 0.5) % 1;
      ctx.beginPath();
      ctx.ellipse(0, 0.28, 0.2 + q * 0.4, 0.05 + q * 0.1, 0, 0, TAU);
      ctx.stroke();
    }
  }

  // 青檐烟雨：青黛烟雨 + 斜落雨丝 + 涟漪
  function fxYanyu(ctx, b, p, a) {
    radialFill(ctx, 0.98, [
      [0, A('#f2fdff', 0.26 * a)],
      [0.4, A('#8fd6e6', 0.26 * a)],
      [0.74, A('#3f9bb5', 0.30 * a)],
      [0.92, A('#2a6f88', 0.18 * a)],
      [1, A('#1d4f63', 0)]
    ]);
    // 檐下烟云
    for (let k = 0; k < 4; k++) {
      const ang = b.rot + k * TAU / 4 + p * 0.35;
      const cx = Math.cos(ang) * 0.6, cy = Math.sin(ang) * 0.6 - 0.04;
      const pr = 0.26 + rnd(k, b.seed) * 0.08;
      const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, pr);
      cg.addColorStop(0, A('#ffffff', 0.5 * a));
      cg.addColorStop(0.5, A('#c9f1f8', 0.3 * a));
      cg.addColorStop(1, A('#3f9bb5', 0));
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(cx, cy, pr, 0, TAU); ctx.fill();
    }
    // 斜落雨丝
    ctx.save();
    ctx.rotate(-0.32);
    ctx.lineCap = 'round';
    for (let i = 0; i < 18; i++) {
      const x = -0.95 + rnd(i, b.seed) * 1.9;
      const q = (p * 2.2 + rnd(i + 7, b.seed)) % 1;
      const y = -0.95 + q * 1.9;
      const len = 0.14 + rnd(i + 3, b.seed) * 0.12;
      const g = ctx.createLinearGradient(x, y - len, x, y);
      g.addColorStop(0, A('#ffffff', 0));
      g.addColorStop(1, A('#e8fbff', 0.8 * a));
      ctx.strokeStyle = g;
      ctx.lineWidth = 0.016 + rnd(i + 5, b.seed) * 0.012;
      ctx.beginPath(); ctx.moveTo(x, y - len); ctx.lineTo(x, y); ctx.stroke();
    }
    ctx.restore();
    // 涟漪
    for (let k = 0; k < 3; k++) {
      const q = (p * 1.3 + k / 3) % 1;
      ctx.lineWidth = 0.022;
      ctx.strokeStyle = A('#e6fbff', 0.6 * a * (1 - q));
      ctx.beginPath();
      ctx.ellipse(0, 0.1, 0.26 + q * 0.62, 0.1 + q * 0.24, 0, 0, TAU);
      ctx.stroke();
    }
    // 檐角剪影（上方一道弧檐）
    ctx.save();
    ctx.strokeStyle = A('#1d4f63', 0.5 * a);
    ctx.lineWidth = 0.05;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-0.72, -0.58);
    ctx.quadraticCurveTo(-0.2, -0.82, 0.66, -0.66);
    ctx.quadraticCurveTo(0.78, -0.64, 0.86, -0.76);
    ctx.stroke();
    ctx.restore();
  }

  // 瑞兽金辉：鎏金回纹环 + 四方祥云 + 金屑
  function fxRuishou(ctx, b, p, a) {
    const rot = b.rot + p * 0.55;
    radialFill(ctx, 0.98, [
      [0, A('#fff8dc', 0.44 * a)],
      [0.36, A('#f8d273', 0.38 * a)],
      [0.7, A('#f0b63c', 0.34 * a)],
      [0.9, A('#a76b18', 0.2 * a)],
      [1, A('#7a4a12', 0)]
    ]);
    // 回纹金环
    ctx.save();
    ctx.rotate(rot);
    ctx.lineWidth = 0.035;
    ctx.strokeStyle = A('#fff1c0', 0.9 * a);
    ctx.beginPath(); ctx.arc(0, 0, 0.82, 0, TAU); ctx.stroke();
    ctx.lineWidth = 0.022;
    ctx.strokeStyle = A('#b9791c', 0.7 * a);
    ctx.beginPath(); ctx.arc(0, 0, 0.72, 0, TAU); ctx.stroke();
    const seg = 20;
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * TAU;
      ctx.save();
      ctx.rotate(a0);
      ctx.strokeStyle = A(i % 2 ? '#fff1c0' : '#f0b63c', 0.82 * a);
      ctx.lineWidth = 0.022;
      ctx.beginPath();
      ctx.moveTo(0.72, 0.02);
      ctx.lineTo(0.82, 0.02);
      ctx.lineTo(0.82, -0.04);
      ctx.lineTo(0.76, -0.04);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    // 四方祥云（如意云头）
    for (let k = 0; k < 4; k++) {
      const ang = rot * -0.8 + k * TAU / 4 + 0.4;
      const d = 0.5 + Math.sin(p * 5 + k) * 0.03;
      ctx.save();
      ctx.translate(Math.cos(ang) * d, Math.sin(ang) * d);
      ctx.rotate(ang + Math.PI / 2);
      ctx.lineCap = 'round';
      ctx.lineWidth = 0.04;
      ctx.strokeStyle = A('#fff6d8', 0.85 * a);
      ctx.beginPath();
      ctx.arc(0, 0, 0.11, Math.PI * 0.9, Math.PI * 2.3);
      ctx.stroke();
      ctx.lineWidth = 0.03;
      ctx.strokeStyle = A('#e9b24a', 0.8 * a);
      ctx.beginPath();
      ctx.arc(0.16, 0.03, 0.075, Math.PI * 0.9, Math.PI * 2.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-0.11, 0.02);
      ctx.quadraticCurveTo(-0.2, 0.08, -0.3, 0.04);
      ctx.stroke();
      ctx.restore();
    }
    // 中心瑞光
    ctx.save();
    ctx.rotate(-rot * 1.4);
    for (let i = 0; i < 8; i++) {
      ctx.rotate(TAU / 8);
      const len = i % 2 === 0 ? 0.44 : 0.3;
      const g = ctx.createLinearGradient(0, 0, 0, -len);
      g.addColorStop(0, A('#fffbe6', 0.9 * a));
      g.addColorStop(1, A('#f0b63c', 0));
      ctx.strokeStyle = g;
      ctx.lineWidth = i % 2 === 0 ? 0.034 : 0.02;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -0.12); ctx.lineTo(0, -len); ctx.stroke();
    }
    ctx.restore();
    // 金屑
    for (let i = 0; i < 12; i++) {
      const ang = b.rot + i * 2.2 + p * 1.1;
      const d = 0.34 + rnd(i, b.seed) * 0.52;
      const tw = 0.5 + 0.5 * Math.sin(p * 16 + i * 2.2);
      star4(ctx, Math.cos(ang) * d, Math.sin(ang) * d, 0.05 + rnd(i + 2, b.seed) * 0.03, '#fff6d0', 0.9 * a * tw, ang);
    }
  }

  // 莲波清漾：青碧水晕 + 层层涟漪 + 漂散莲瓣
  function fxLianbo(ctx, b, p, a) {
    radialFill(ctx, 0.98, [
      [0, A('#f2ffff', 0.34 * a)],
      [0.36, A('#6fd3d6', 0.30 * a)],
      [0.7, A('#0e8f9a', 0.30 * a)],
      [0.9, A('#0a6a78', 0.18 * a)],
      [1, A('#063c48', 0)]
    ]);
    // 涟漪
    for (let k = 0; k < 4; k++) {
      const q = (p * 1.25 + k / 4) % 1;
      ctx.lineWidth = 0.03 - q * 0.015;
      ctx.strokeStyle = A(k % 2 ? '#f2ffff' : '#4fc4cc', 0.75 * a * (1 - q));
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.2 + q * 0.76, (0.2 + q * 0.76) * 0.9, 0, 0, TAU);
      ctx.stroke();
    }
    // 莲瓣
    for (let i = 0; i < 7; i++) {
      const ang = b.rot + i * TAU / 7 + p * 0.5;
      const d = 0.26 + rnd(i, b.seed) * 0.16 + p * 0.42;
      const sz = 0.15 + rnd(i + 3, b.seed) * 0.06;
      ctx.save();
      ctx.translate(Math.cos(ang) * d, Math.sin(ang) * d);
      ctx.rotate(ang + 0.5 + Math.sin(p * 4 + i) * 0.35);
      const g = ctx.createLinearGradient(0, -sz, 0, sz * 0.8);
      g.addColorStop(0, A('#ffffff', 0.94 * a));
      g.addColorStop(0.55, A('#c4f4f6', 0.88 * a));
      g.addColorStop(1, A('#1a9aa6', 0.78 * a));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, sz * 0.8);
      ctx.bezierCurveTo(-sz * 0.7, sz * 0.3, -sz * 0.6, -sz * 0.7, 0, -sz);
      ctx.bezierCurveTo(sz * 0.6, -sz * 0.7, sz * 0.7, sz * 0.3, 0, sz * 0.8);
      ctx.fill();
      ctx.restore();
    }
    // 中心莲心
    radialFill(ctx, 0.22, [
      [0, A('#ffffff', 0.9 * a)],
      [0.5, A('#9ae6ea', 0.7 * a)],
      [1, A('#0e8f9a', 0)]
    ]);
    for (let i = 0; i < 10; i++) {
      const ang = b.rot + i * 2.2 - p * 0.9;
      const d = 0.34 + rnd(i + 6, b.seed) * 0.56;
      star4(ctx, Math.cos(ang) * d, Math.sin(ang) * d, 0.045, '#f2ffff', 0.85 * a * (0.5 + 0.5 * Math.sin(p * 16 + i * 1.7)), ang);
    }
  }

  // 竹叶翩跹：竹青烟霭 + 旋舞竹叶 + 墨绿环
  function fxZhuye(ctx, b, p, a) {
    radialFill(ctx, 0.98, [
      [0, A('#f4ffe9', 0.30 * a)],
      [0.38, A('#9ad99c', 0.28 * a)],
      [0.72, A('#3d8f52', 0.30 * a)],
      [0.9, A('#245c36', 0.18 * a)],
      [1, A('#143f22', 0)]
    ]);
    ctx.save();
    ctx.lineWidth = 0.04;
    ctx.strokeStyle = A('#245c36', 0.5 * a);
    ctx.setLineDash([0.1, 0.08]);
    ctx.beginPath(); ctx.arc(0, 0, 0.8, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    const rot = b.rot + p * 1.15;
    for (let i = 0; i < 8; i++) {
      const ang = rot + i * TAU / 8;
      const d = 0.28 + (i % 3) * 0.15 + p * 0.26;
      const len = 0.3 + rnd(i, b.seed) * 0.12;
      ctx.save();
      ctx.translate(Math.cos(ang) * d, Math.sin(ang) * d);
      ctx.rotate(ang + 1.1 + Math.sin(p * 5 + i) * 0.4);
      const g = ctx.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, A('#f4ffe9', 0.92 * a));
      g.addColorStop(0.5, A('#6fc47a', 0.9 * a));
      g.addColorStop(1, A('#2a7040', 0.82 * a));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.45, -0.085, len, 0);
      ctx.quadraticCurveTo(len * 0.45, 0.085, 0, 0);
      ctx.fill();
      ctx.strokeStyle = A('#143f22', 0.45 * a);
      ctx.lineWidth = 0.012;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * 0.9, 0); ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < 9; i++) {
      const ang = b.rot + i * 2.3 + p * 0.7;
      const d = 0.3 + rnd(i + 4, b.seed) * 0.6;
      ctx.fillStyle = A(i % 2 ? '#e6ffe4' : '#5cb86c', 0.8 * a * (1 - p * 0.5));
      ctx.beginPath(); ctx.arc(Math.cos(ang) * d, Math.sin(ang) * d, 0.022 + rnd(i, b.seed) * 0.02, 0, TAU); ctx.fill();
    }
  }

  // 凤鸣朝阳：赤金日轮 + 凤羽流焰 + 金屑
  function fxFengming(ctx, b, p, a) {
    const rot = b.rot + p * 0.9;
    radialFill(ctx, 0.98, [
      [0, A('#fff6dc', 0.55 * a)],
      [0.3, A('#ffc94f', 0.50 * a)],
      [0.62, A('#d63c1e', 0.42 * a)],
      [0.86, A('#9c1e14', 0.24 * a)],
      [1, A('#7a1410', 0)]
    ]);
    // 凤羽流焰
    for (let i = 0; i < 9; i++) {
      const ang = rot + i * TAU / 9;
      const len = 0.7 + rnd(i, b.seed) * 0.22 + Math.sin(p * 8 + i * 1.3) * 0.04;
      ctx.save();
      ctx.rotate(ang);
      const g = ctx.createLinearGradient(0, -0.16, 0, -len);
      g.addColorStop(0, A('#fff3b8', 0.92 * a));
      g.addColorStop(0.45, A('#ff8a2a', 0.82 * a));
      g.addColorStop(1, A('#c22a16', 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-0.11, -0.14);
      ctx.bezierCurveTo(-0.2, -len * 0.4, 0.06, -len * 0.7, 0.14, -len);
      ctx.bezierCurveTo(0.2, -len * 0.6, 0.16, -len * 0.34, 0.11, -0.14);
      ctx.closePath();
      ctx.fill();
      // 翎眼
      ctx.fillStyle = A('#fff6d0', 0.85 * a);
      ctx.beginPath(); ctx.arc(0.04, -len * 0.62, 0.035, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // 日轮
    radialFill(ctx, 0.34, [
      [0, A('#ffffff', 0.95 * a)],
      [0.45, A('#ffe38a', 0.82 * a)],
      [1, A('#f08a2a', 0)]
    ]);
    ctx.save();
    ctx.rotate(-rot * 1.3);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(TAU / 12);
      ctx.strokeStyle = A('#fff6c8', 0.7 * a);
      ctx.lineWidth = 0.02;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -0.36); ctx.lineTo(0, -0.46 - (i % 2) * 0.08); ctx.stroke();
    }
    ctx.restore();
    for (let i = 0; i < 14; i++) {
      const ang = b.rot + i * 2.4 - p * 1.1;
      const d = 0.42 + rnd(i + 5, b.seed) * 0.5;
      star4(ctx, Math.cos(ang) * d, Math.sin(ang) * d, 0.045 + rnd(i, b.seed) * 0.03, '#fff4c8', 0.9 * a * (0.5 + 0.5 * Math.sin(p * 15 + i * 2)), ang);
    }
  }

  // 月华流转：银蓝月晕 + 弦月弧光 + 霜晶
  function fxYuehua(ctx, b, p, a) {
    const rot = b.rot + p * 0.6;
    radialFill(ctx, 0.98, [
      [0, A('#ffffff', 0.42 * a)],
      [0.34, A('#b9cbf7', 0.34 * a)],
      [0.68, A('#3f63c8', 0.32 * a)],
      [0.9, A('#2c4290', 0.2 * a)],
      [1, A('#1a2a66', 0)]
    ]);
    // 弦月弧光
    for (let k = 0; k < 2; k++) {
      const st = rot + k * Math.PI;
      const rr = 0.52 + k * 0.2;
      ctx.lineCap = 'round';
      const g = ctx.createLinearGradient(Math.cos(st) * rr, Math.sin(st) * rr, Math.cos(st + 2.0) * rr, Math.sin(st + 2.0) * rr);
      g.addColorStop(0, A('#ffffff', 0.95 * a));
      g.addColorStop(0.5, A('#8fa9e8', 0.6 * a));
      g.addColorStop(1, A('#3f63c8', 0));
      ctx.strokeStyle = g;
      ctx.lineWidth = 0.07 - k * 0.02;
      ctx.beginPath(); ctx.arc(0, 0, rr, st, st + 2.0); ctx.stroke();
    }
    // 霜晶（六芒）
    for (let i = 0; i < 6; i++) {
      const ang = b.rot + i * TAU / 6 - p * 0.7;
      const d = 0.36 + (i % 2) * 0.24 + p * 0.2;
      const cx = Math.cos(ang) * d, cy = Math.sin(ang) * d;
      const s = 0.09 + rnd(i, b.seed) * 0.04;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang + p * 2);
      ctx.strokeStyle = A('#ffffff', 0.9 * a);
      ctx.lineWidth = 0.016;
      ctx.lineCap = 'round';
      for (let j = 0; j < 3; j++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.stroke();
      }
      ctx.restore();
    }
    // 月心
    radialFill(ctx, 0.26, [
      [0, A('#ffffff', 0.95 * a)],
      [0.55, A('#c9d8fb', 0.7 * a)],
      [1, A('#3f63c8', 0)]
    ]);
    for (let i = 0; i < 12; i++) {
      const ang = b.rot + i * 2.2 + p * 0.8;
      const d = 0.3 + rnd(i + 8, b.seed) * 0.6;
      const tw = 0.4 + 0.6 * Math.sin(p * 17 + i * 1.9);
      star4(ctx, Math.cos(ang) * d, Math.sin(ang) * d, 0.04 + rnd(i + 2, b.seed) * 0.03, '#ffffff', 0.9 * a * tw, ang);
    }
  }

  const DRAW = {
    default: fxDefault,
    cloudmist: fxCloudmist,
    maxiao: fxMaxiao,
    inkwave: fxInkwave,
    starportal: fxStarportal,
    shuimo: fxShuimo,
    goldflash: fxGoldflash,
    qingbo: fxQingbo,
    cuimo: fxCuimo,
    hetang: fxHetang,
    lotus: fxLotus,
    gold: fxGold,
    sakura: fxSakura,
    fire: fxFire,
    meihua: fxMeihua,
    dengxing: fxDengxing,
    yanyu: fxYanyu,
    ruishou: fxRuishou,
    lianbo: fxLianbo,
    zhuye: fxZhuye,
    fengming: fxFengming,
    yuehua: fxYuehua
  };

  function spawn(x, y, fx, color, cell) {
    const key = DRAW[fx] ? fx : 'default';
    const cfg = CFG[key] || CFG.default;
    const pal = PALETTES[key] || PALETTES.default;
    blooms.push({
      x: x,
      y: y,
      fx: key,
      color: color || pal.main,
      r: (cell || 28) * cfg.r,
      seed: Math.random() * TAU,
      rot: Math.random() * TAU,
      life: cfg.dur,
      dur: cfg.dur
    });
    if (blooms.length > 14) blooms.shift();
  }

  function clear() {
    blooms.length = 0;
  }

  function update(dt) {
    for (let i = blooms.length - 1; i >= 0; i--) {
      blooms[i].life -= dt;
      if (blooms[i].life <= 0) blooms.splice(i, 1);
    }
  }

  function draw(ctx) {
    if (!blooms.length) return;
    for (let i = 0; i < blooms.length; i++) {
      const bl = blooms[i];
      const p = Math.min(1, Math.max(0, 1 - bl.life / bl.dur));
      const st = bloomState(p);
      if (st.alpha <= 0.004) continue;
      const R = bl.r * st.reach;
      ctx.save();
      ctx.translate(bl.x, bl.y);
      ctx.scale(R, R);
      (DRAW[bl.fx] || fxDefault)(ctx, bl, p, st.alpha, R);
      ctx.restore();
    }
  }

  // 商店卡片实时循环预览（与对局同一套绘制）
  function paintPreview(cv, fx, color) {
    if (!cv) return;
    const key = DRAW[fx] ? fx : 'default';
    const pal = PALETTES[key] || PALETTES.default;
    const size = 114;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(size * dpr);
    cv.height = Math.round(size * dpr);
    const ctx = cv.getContext('2d');
    const dur = 2.6;
    const bl = { fx: key, color: color || pal.main, r: 44, seed: 1.7, rot: 0.4 };
    const t0 = performance.now();
    function frame(now) {
      if (!cv.isConnected) return;
      if (cv.offsetParent === null) { requestAnimationFrame(frame); return; }
      const p = ((now - t0) / 1000 % dur) / dur;
      const st = bloomState(p);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      if (st.alpha > 0.004) {
        const R = bl.r * st.reach;
        ctx.save();
        ctx.translate(size / 2, size / 2 - 1);
        ctx.scale(R, R);
        (DRAW[key] || fxDefault)(ctx, bl, p, st.alpha, R);
        ctx.restore();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  window.InkFX = {
    PALETTES: PALETTES,
    CFG: CFG,
    spawn: spawn,
    update: update,
    draw: draw,
    clear: clear,
    paintPreview: paintPreview
  };
})();
