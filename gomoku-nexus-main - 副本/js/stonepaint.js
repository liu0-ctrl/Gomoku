(function () {
  'use strict';

  // 棋子精细绘制：商店预览与对局棋盘共用，按 motif 区分材质与造型
  function drawBase(ctx, R, dark, glow) {
    ctx.save();
    ctx.shadowColor = glow || 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = R * 0.35;
    ctx.shadowOffsetY = R * 0.12;
    const g = ctx.createRadialGradient(-R * 0.32, -R * 0.38, R * 0.05, 0, 0, R);
    if (dark) {
      g.addColorStop(0, '#4a4a52');
      g.addColorStop(0.55, '#1a1a20');
      g.addColorStop(1, '#06060a');
    } else {
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.6, '#f5efe4');
      g.addColorStop(1, '#cfc3ae');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function gloss(ctx, R, dark, strength) {
    const a = strength === undefined ? 1 : strength;
    ctx.save();
    ctx.globalAlpha = a;
    const g = ctx.createRadialGradient(-R * 0.32, -R * 0.42, R * 0.02, -R * 0.22, -R * 0.30, R * 0.72);
    g.addColorStop(0, dark ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.9)');
    g.addColorStop(0.55, dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.2)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(-R * 0.16, -R * 0.22, R * 0.62, R * 0.42, -0.5, 0, Math.PI * 2);
    ctx.fill();
    // 底部反光弧
    ctx.strokeStyle = dark ? 'rgba(180,190,220,0.28)' : 'rgba(255,255,255,0.85)';
    ctx.lineWidth = R * 0.06;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.84, 0.35, 1.35);
    ctx.stroke();
    ctx.restore();
  }

  function rim(ctx, R, color, lw) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || R * 0.06;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.98, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 星点（带十字星芒）
  function star(ctx, x, y, s, color, spike) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, s, 0, Math.PI * 2);
    ctx.fill();
    if (spike) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(0.5, s * 0.45);
      ctx.lineCap = 'round';
      const L = s * 3.2;
      ctx.beginPath();
      ctx.moveTo(x - L, y); ctx.lineTo(x + L, y);
      ctx.moveTo(x, y - L); ctx.lineTo(x, y + L);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 星霜对弈：星空、星云、银河、冰晶
  function drawStar(ctx, R, dark) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.97, 0, Math.PI * 2);
    ctx.clip();

    const bg = ctx.createRadialGradient(R * 0.2, R * 0.25, R * 0.08, 0, 0, R * 1.15);
    if (dark) {
      bg.addColorStop(0, '#3b3578');
      bg.addColorStop(0.45, '#1b1a44');
      bg.addColorStop(0.82, '#0d0d26');
      bg.addColorStop(1, '#05050f');
    } else {
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.45, '#dfeaff');
      bg.addColorStop(0.82, '#b5c8ef');
      bg.addColorStop(1, '#8ea3d4');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(-R, -R, R * 2, R * 2);

    // 星云：紫青色柔光团
    const neb = [
      { x: -0.32, y: -0.18, r: 0.62, c: dark ? 'rgba(132,92,235,0.55)' : 'rgba(150,178,255,0.45)' },
      { x: 0.30, y: 0.22, r: 0.58, c: dark ? 'rgba(60,176,226,0.42)' : 'rgba(112,206,238,0.42)' },
      { x: 0.10, y: -0.40, r: 0.42, c: dark ? 'rgba(226,114,204,0.32)' : 'rgba(206,170,248,0.38)' }
    ];
    for (const n of neb) {
      const g = ctx.createRadialGradient(n.x * R, n.y * R, 0, n.x * R, n.y * R, n.r * R);
      g.addColorStop(0, n.c);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(n.x * R, n.y * R, n.r * R, 0, Math.PI * 2);
      ctx.fill();
    }

    // 斜向银河带
    ctx.save();
    ctx.rotate(-0.55);
    const mw = ctx.createLinearGradient(0, -R * 0.3, 0, R * 0.3);
    mw.addColorStop(0, 'rgba(255,255,255,0)');
    mw.addColorStop(0.5, dark ? 'rgba(190,210,255,0.22)' : 'rgba(255,255,255,0.45)');
    mw.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = mw;
    ctx.fillRect(-R * 1.2, -R * 0.28, R * 2.4, R * 0.56);
    ctx.restore();

    // 星点固定分布，保证每颗棋子都精致
    const pts = [
      [-0.48,-0.42,0.055,1],[-0.18,-0.56,0.035,0],[0.26,-0.48,0.045,1],[0.54,-0.22,0.032,0],
      [-0.58,0.08,0.038,0],[-0.30,0.26,0.048,1],[0.06,0.04,0.068,1],[0.42,0.16,0.040,0],
      [0.18,0.48,0.052,1],[-0.22,0.58,0.032,0],[0.58,0.42,0.036,0],[-0.06,-0.16,0.030,0],
      [-0.44,0.42,0.028,0],[0.36,-0.10,0.028,0],[0.02,0.66,0.026,0],[-0.64,-0.16,0.026,0]
    ];
    for (const [sx, sy, sr, sp] of pts) {
      star(ctx, sx * R, sy * R, sr * R,
        dark ? (sp ? '#fff6d8' : '#d7e6ff') : (sp ? '#ffffff' : '#6b8fd6'),
        !!sp);
    }

    // 白子加冰晶六角纹
    if (!dark) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = R * 0.035;
      for (let k = 0; k < 3; k++) {
        const a = k * Math.PI / 3 + 0.3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * R * 0.45, Math.sin(a) * R * 0.45);
        ctx.lineTo(-Math.cos(a) * R * 0.45, -Math.sin(a) * R * 0.45);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
    gloss(ctx, R, dark, dark ? 0.9 : 0.8);
    rim(ctx, R, dark ? 'rgba(150,170,255,0.55)' : 'rgba(255,255,255,0.95)');
  }

  // 绵羊献瑞：卷毛羊毛 + 羊脸 + 耳朵 + 角 + 眼睛鼻子
  function drawSheep(ctx, R, dark) {
    const wool = dark ? '#3b2c28' : '#fffaf0';
    const woolHi = dark ? '#6e5348' : '#ffffff';
    const woolSh = dark ? '#1d1412' : '#e4d3b8';
    const face = dark ? '#d8b493' : '#f6d8bd';
    const faceSh = dark ? '#a77d5f' : '#e2b38f';
    const ear = dark ? '#b58268' : '#f2b8b0';
    const horn = dark ? '#e8b85c' : '#d8a35a';

    ctx.save();
    ctx.shadowColor = dark ? 'rgba(0,0,0,0.5)' : 'rgba(220,180,120,0.55)';
    ctx.shadowBlur = R * 0.32;
    ctx.shadowOffsetY = R * 0.1;

    // 外圈蓬松羊毛卷（12 个圆瓣）
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const cx = Math.cos(a) * R * 0.66;
      const cy = Math.sin(a) * R * 0.66;
      const cr = R * 0.34;
      const g = ctx.createRadialGradient(cx - cr * 0.3, cy - cr * 0.35, cr * 0.1, cx, cy, cr);
      g.addColorStop(0, woolHi);
      g.addColorStop(0.65, wool);
      g.addColorStop(1, woolSh);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
    // 中心羊毛底
    ctx.fillStyle = wool;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 两只耳朵（左右）
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * R * 0.56, -R * 0.02);
      ctx.rotate(s * 0.45);
      ctx.fillStyle = ear;
      ctx.beginPath();
      ctx.ellipse(0, 0, R * 0.26, R * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dark ? '#8a5b48' : '#e58f8a';
      ctx.beginPath();
      ctx.ellipse(s * R * 0.02, 0, R * 0.15, R * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 两只小弯角（黑羊金色角，白羊浅棕角）
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.strokeStyle = horn;
      ctx.lineWidth = R * 0.13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s * R * 0.30, -R * 0.56);
      ctx.quadraticCurveTo(s * R * 0.52, -R * 0.82, s * R * 0.38, -R * 0.94);
      ctx.stroke();
      ctx.restore();
    }

    // 羊脸
    ctx.save();
    const fg = ctx.createRadialGradient(-R * 0.12, -R * 0.16, R * 0.05, 0, R * 0.1, R * 0.62);
    fg.addColorStop(0, face);
    fg.addColorStop(1, faceSh);
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.ellipse(0, R * 0.18, R * 0.48, R * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();

    // 头顶刘海卷毛
    ctx.fillStyle = woolHi;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(i * R * 0.22, -R * 0.24 - (i === 0 ? R * 0.06 : 0), R * 0.21, 0, Math.PI * 2);
      ctx.fill();
    }

    // 眼睛
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#2b1e1a';
      ctx.beginPath();
      ctx.arc(s * R * 0.19, R * 0.14, R * 0.085, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s * R * 0.19 - R * 0.028, R * 0.11, R * 0.03, 0, Math.PI * 2);
      ctx.fill();
      // 腮红
      ctx.fillStyle = dark ? 'rgba(232,130,120,0.45)' : 'rgba(240,150,145,0.55)';
      ctx.beginPath();
      ctx.ellipse(s * R * 0.32, R * 0.28, R * 0.11, R * 0.065, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 鼻子与嘴
    ctx.fillStyle = dark ? '#d98f8c' : '#e79a98';
    ctx.beginPath();
    ctx.ellipse(0, R * 0.28, R * 0.12, R * 0.085, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = dark ? '#6b4638' : '#9c6a58';
    ctx.lineWidth = R * 0.045;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, R * 0.36);
    ctx.lineTo(0, R * 0.42);
    ctx.moveTo(0, R * 0.42);
    ctx.quadraticCurveTo(-R * 0.08, R * 0.50, -R * 0.14, R * 0.43);
    ctx.moveTo(0, R * 0.42);
    ctx.quadraticCurveTo(R * 0.08, R * 0.50, R * 0.14, R * 0.43);
    ctx.stroke();
    ctx.restore();
  }

  // 黑晶白珀：多面切割水晶
  function drawCrystal(ctx, R, dark) {
    ctx.save();
    ctx.shadowColor = dark ? 'rgba(80,140,190,0.45)' : 'rgba(240,200,120,0.55)';
    ctx.shadowBlur = R * 0.4;
    ctx.shadowOffsetY = R * 0.08;

    // 外轮廓 12 边形
    const N = 12;
    function poly(rad, rot) {
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2 + rot;
        const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }
    poly(R * 0.98, Math.PI / 12);
    const base = ctx.createLinearGradient(-R, -R, R, R);
    if (dark) {
      base.addColorStop(0, '#5c7086');
      base.addColorStop(0.45, '#1b2530');
      base.addColorStop(1, '#070a0f');
    } else {
      base.addColorStop(0, '#fffdf4');
      base.addColorStop(0.5, '#f2e5c8');
      base.addColorStop(1, '#cbb38c');
    }
    ctx.fillStyle = base;
    ctx.fill();
    ctx.restore();

    // 12 个三角刻面（外缘到中心八边形）
    const inner = R * 0.48;
    for (let i = 0; i < N; i++) {
      const a1 = (i / N) * Math.PI * 2 + Math.PI / 12;
      const a2 = ((i + 1) / N) * Math.PI * 2 + Math.PI / 12;
      const t = 0.5 + 0.5 * Math.sin(i * 1.9 + (dark ? 0.6 : 2.1));
      ctx.beginPath();
      ctx.moveTo(Math.cos(a1) * inner, Math.sin(a1) * inner);
      ctx.lineTo(Math.cos(a1) * R * 0.97, Math.sin(a1) * R * 0.97);
      ctx.lineTo(Math.cos(a2) * R * 0.97, Math.sin(a2) * R * 0.97);
      ctx.lineTo(Math.cos(a2) * inner, Math.sin(a2) * inner);
      ctx.closePath();
      ctx.fillStyle = dark
        ? 'rgba(' + Math.round(60 + t * 110) + ',' + Math.round(85 + t * 115) + ',' + Math.round(120 + t * 115) + ',' + (0.18 + t * 0.42) + ')'
        : 'rgba(' + Math.round(225 + t * 30) + ',' + Math.round(210 + t * 40) + ',' + Math.round(175 + t * 60) + ',' + (0.28 + t * 0.5) + ')';
      ctx.fill();
      ctx.strokeStyle = dark ? 'rgba(200,225,255,0.32)' : 'rgba(255,255,255,0.72)';
      ctx.lineWidth = R * 0.022;
      ctx.stroke();
    }

    // 中心台面八边形
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const x = Math.cos(a) * inner, y = Math.sin(a) * inner;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    const center = ctx.createLinearGradient(-inner, -inner, inner, inner);
    if (dark) {
      center.addColorStop(0, '#7d9cba');
      center.addColorStop(0.45, '#22303e');
      center.addColorStop(1, '#0c1219');
    } else {
      center.addColorStop(0, '#ffffff');
      center.addColorStop(0.5, '#f8eed9');
      center.addColorStop(1, '#d9c39b');
    }
    ctx.fillStyle = center;
    ctx.fill();
    ctx.strokeStyle = dark ? 'rgba(215,235,255,0.65)' : 'rgba(255,255,255,0.95)';
    ctx.lineWidth = R * 0.035;
    ctx.stroke();

    // 中心到八个角棱线
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      ctx.strokeStyle = dark ? 'rgba(180,215,255,0.35)' : 'rgba(255,255,255,0.65)';
      ctx.lineWidth = R * 0.022;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.stroke();
    }

    // 折射彩光与星芒
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const prism = ctx.createLinearGradient(-R * 0.8, -R * 0.6, R * 0.8, R * 0.6);
    prism.addColorStop(0, 'rgba(120,220,255,0.22)');
    prism.addColorStop(0.5, 'rgba(255,255,255,0)');
    prism.addColorStop(1, dark ? 'rgba(190,130,255,0.25)' : 'rgba(255,205,120,0.28)');
    ctx.fillStyle = prism;
    poly(R * 0.94, Math.PI / 12);
    ctx.fill();
    star(ctx, -R * 0.26, -R * 0.28, R * 0.07, 'rgba(255,255,255,0.95)', true);
    star(ctx, R * 0.38, R * 0.22, R * 0.04, dark ? 'rgba(180,230,255,0.85)' : 'rgba(255,240,190,0.9)', false);
    ctx.restore();
    rim(ctx, R, dark ? 'rgba(170,205,235,0.7)' : 'rgba(255,252,240,0.95)', R * 0.04);
  }

  // 落梅：单朵五瓣梅花（花瓣从花心向外展开）
  function plumBlossom(ctx, x, y, r, rot, petalA, petalB, core, dark) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate(i / 5 * Math.PI * 2);
      const g = ctx.createRadialGradient(0, -r * 0.62, r * 0.08, 0, -r * 0.56, r * 0.76);
      g.addColorStop(0, petalB);
      g.addColorStop(0.55, petalA);
      g.addColorStop(1, dark ? 'rgba(146,28,62,0.95)' : petalA);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-r * 0.62, -r * 0.26, -r * 0.58, -r * 1.0, 0, -r * 1.02);
      ctx.bezierCurveTo(r * 0.58, -r * 1.0, r * 0.62, -r * 0.26, 0, 0);
      ctx.fill();
      ctx.strokeStyle = dark ? 'rgba(255,196,212,0.4)' : 'rgba(222,112,144,0.55)';
      ctx.lineWidth = Math.max(0.35, r * 0.04);
      ctx.stroke();
      // 花瓣中脉
      ctx.strokeStyle = dark ? 'rgba(255,170,192,0.24)' : 'rgba(226,120,150,0.32)';
      ctx.lineWidth = Math.max(0.3, r * 0.03);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.14);
      ctx.quadraticCurveTo(r * 0.05, -r * 0.5, 0, -r * 0.82);
      ctx.stroke();
      ctx.restore();
    }
    // 花蕊（金丝 + 金点）
    ctx.save();
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + 0.3;
      const L = r * (0.44 + (i % 2) * 0.1);
      ctx.strokeStyle = dark ? 'rgba(255,214,130,0.85)' : 'rgba(226,146,60,0.9)';
      ctx.lineWidth = Math.max(0.3, r * 0.03);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.16, Math.sin(a) * r * 0.16);
      ctx.lineTo(Math.cos(a) * L, Math.sin(a) * L);
      ctx.stroke();
      ctx.fillStyle = i % 2 ? '#ffe9a8' : core;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * L, Math.sin(a) * L, Math.max(0.4, r * 0.07), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  // 落梅：墨玉 / 暖玉底，浮雕梅枝、主花、次花、花苞与飘瓣
  function drawPlum(ctx, R, dark) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.985, 0, Math.PI * 2);
    ctx.clip();

    const bg = ctx.createRadialGradient(-R * 0.26, -R * 0.32, R * 0.08, 0, 0, R * 1.12);
    if (dark) {
      bg.addColorStop(0, '#3d2228');
      bg.addColorStop(0.48, '#1b0d12');
      bg.addColorStop(1, '#070304');
    } else {
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.5, '#fbe9e6');
      bg.addColorStop(1, '#dcbab6');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(-R, -R, R * 2, R * 2);

    // 玉面暗纹：外圈浮雕小梅花
    ctx.fillStyle = dark ? 'rgba(255,176,198,0.085)' : 'rgba(206,120,142,0.16)';
    for (let k = 0; k < 9; k++) {
      const a = k / 9 * Math.PI * 2 + 0.4;
      const cx = Math.cos(a) * R * 0.8;
      const cy = Math.sin(a) * R * 0.8;
      for (let j = 0; j < 5; j++) {
        const pa = j / 5 * Math.PI * 2 + a;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(pa) * R * 0.055, cy + Math.sin(pa) * R * 0.055, R * 0.05, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.032, 0, Math.PI * 2);
      ctx.fill();
    }

    // 梅枝
    ctx.save();
    ctx.strokeStyle = dark ? 'rgba(208,160,138,0.62)' : 'rgba(148,96,78,0.62)';
    ctx.lineCap = 'round';
    ctx.lineWidth = R * 0.09;
    ctx.beginPath();
    ctx.moveTo(-R * 0.86, R * 0.44);
    ctx.bezierCurveTo(-R * 0.52, R * 0.12, -R * 0.2, R * 0.06, R * 0.1, -R * 0.05);
    ctx.bezierCurveTo(R * 0.3, -R * 0.12, R * 0.5, -R * 0.28, R * 0.68, -R * 0.5);
    ctx.stroke();
    ctx.lineWidth = R * 0.058;
    ctx.beginPath();
    ctx.moveTo(-R * 0.46, R * 0.18);
    ctx.quadraticCurveTo(-R * 0.54, -R * 0.12, -R * 0.44, -R * 0.36);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(R * 0.3, -R * 0.12);
    ctx.quadraticCurveTo(R * 0.46, -R * 0.02, R * 0.58, R * 0.08);
    ctx.stroke();
    ctx.restore();

    // 主花
    plumBlossom(ctx, R * 0.02, R * 0.1, R * 0.46, -0.2,
      dark ? '#ef6a90' : '#f48fae', dark ? '#ffd2de' : '#ffe6ee',
      dark ? '#ffd270' : '#f4ad48', dark);
    // 次花
    plumBlossom(ctx, R * 0.45, -R * 0.35, R * 0.3, 0.5,
      dark ? '#e05880' : '#ef7f9c', dark ? '#ffc2d2' : '#ffe0ea',
      dark ? '#ffcc66' : '#f0a840', dark);

    // 花苞
    const buds = [[-R * 0.44, -R * 0.36, 0.17], [-R * 0.62, -R * 0.18, 0.12], [R * 0.58, R * 0.1, 0.14]];
    for (let b = 0; b < buds.length; b++) {
      const bx = buds[b][0], by = buds[b][1], br = R * buds[b][2];
      ctx.fillStyle = dark ? 'rgba(150,112,96,0.85)' : 'rgba(120,86,70,0.8)';
      ctx.beginPath();
      ctx.arc(bx, by + br * 0.82, br * 0.62, 0, Math.PI * 2);
      ctx.fill();
      const bgr = ctx.createRadialGradient(bx - br * 0.3, by - br * 0.3, br * 0.08, bx, by, br);
      bgr.addColorStop(0, dark ? '#ffd0dc' : '#ffe2ea');
      bgr.addColorStop(1, dark ? '#c93662' : '#e46f8e');
      ctx.fillStyle = bgr;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }

    // 飘落花瓣
    const flecks = [[-R * 0.34, R * 0.54, 0.13, -0.6], [R * 0.52, R * 0.4, 0.11, 0.8], [R * 0.1, -R * 0.64, 0.1, 0.3]];
    for (let f = 0; f < flecks.length; f++) {
      const fx = flecks[f][0], fy = flecks[f][1], fr = R * flecks[f][2];
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(flecks[f][3]);
      ctx.fillStyle = dark ? 'rgba(255,150,180,0.78)' : 'rgba(240,130,158,0.78)';
      ctx.beginPath();
      ctx.ellipse(0, 0, fr, fr * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    gloss(ctx, R, dark, dark ? 0.95 : 0.85);
    rim(ctx, R, dark ? 'rgba(236,140,164,0.42)' : 'rgba(255,255,255,0.95)');
  }


  // 通用：圆形裁剪 + 径向玉底
  function stoneBg(ctx, R, stops) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.985, 0, Math.PI * 2);
    ctx.clip();
    const bg = ctx.createRadialGradient(-R * 0.26, -R * 0.32, R * 0.08, 0, 0, R * 1.12);
    for (let i = 0; i < stops.length; i++) bg.addColorStop(stops[i][0], stops[i][1]);
    ctx.fillStyle = bg;
    ctx.fillRect(-R, -R, R * 2, R * 2);
  }

  // 青玉莲子：青玉 / 白玉底，双层莲瓣 + 莲蓬 + 水纹
  function drawLotusStone(ctx, R, dark) {
    stoneBg(ctx, R, dark
      ? [[0, '#3f8f96'], [0.5, '#154650'], [1, '#061a20']]
      : [[0, '#ffffff'], [0.5, '#e2f6f3'], [1, '#a4cfc8']]);
    // 水纹
    ctx.strokeStyle = dark ? 'rgba(170,245,240,0.18)' : 'rgba(40,140,150,0.2)';
    ctx.lineWidth = Math.max(0.5, R * 0.03);
    for (let i = 0; i < 3; i++) {
      const rr = R * (0.86 - i * 0.17);
      ctx.beginPath();
      ctx.ellipse(0, R * 0.12, rr, rr * 0.4, 0, Math.PI * 0.06, Math.PI * 0.94);
      ctx.stroke();
    }
    // 双层莲瓣
    for (let layer = 0; layer < 2; layer++) {
      const n = layer === 0 ? 8 : 5;
      const len = R * (layer === 0 ? 0.88 : 0.62);
      const wid = R * (layer === 0 ? 0.3 : 0.27);
      for (let i = 0; i < n; i++) {
        ctx.save();
        ctx.rotate(i / n * Math.PI * 2 + (layer ? Math.PI / n : 0));
        const g = ctx.createLinearGradient(0, -R * 0.1, 0, -len);
        if (dark) {
          g.addColorStop(0, 'rgba(200,255,246,0.6)');
          g.addColorStop(1, 'rgba(50,160,165,0.28)');
        } else {
          g.addColorStop(0, 'rgba(255,255,255,0.96)');
          g.addColorStop(0.6, 'rgba(186,236,228,0.92)');
          g.addColorStop(1, 'rgba(96,184,176,0.8)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, -R * 0.1);
        ctx.bezierCurveTo(-wid, -len * 0.4, -wid * 0.8, -len * 0.86, 0, -len);
        ctx.bezierCurveTo(wid * 0.8, -len * 0.86, wid, -len * 0.4, 0, -R * 0.1);
        ctx.fill();
        ctx.strokeStyle = dark ? 'rgba(210,255,250,0.36)' : 'rgba(50,140,140,0.42)';
        ctx.lineWidth = Math.max(0.35, R * 0.025);
        ctx.stroke();
        ctx.restore();
      }
    }
    // 莲蓬
    const pr = R * 0.26;
    const pg = ctx.createRadialGradient(-pr * 0.3, -pr * 0.3, pr * 0.1, 0, 0, pr);
    pg.addColorStop(0, dark ? '#bff5e2' : '#f4ffe8');
    pg.addColorStop(1, dark ? '#2f8f6a' : '#8fcf8a');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(0, 0, pr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = dark ? 'rgba(12,50,40,0.75)' : 'rgba(60,120,60,0.7)';
    for (let i = 0; i < 7; i++) {
      const a = i / 6 * Math.PI * 2;
      const d = i === 6 ? 0 : pr * 0.56;
      ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, pr * 0.13, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    gloss(ctx, R, dark, dark ? 0.95 : 0.85);
    rim(ctx, R, dark ? 'rgba(150,235,230,0.45)' : 'rgba(255,255,255,0.95)');
  }

  // 青铜瑞兽：古铜 / 鎏金底，回纹环 + 兽面 + 铜绿
  function drawBronzeStone(ctx, R, dark) {
    stoneBg(ctx, R, dark
      ? [[0, '#8a6634'], [0.5, '#432c14'], [1, '#190f06']]
      : [[0, '#fffaf0'], [0.5, '#f1dfb2'], [1, '#bd9c5c']]);
    // 铜绿斑
    const spots = [[-0.5, -0.36, 0.2], [0.46, 0.4, 0.24], [0.2, -0.62, 0.14], [-0.36, 0.6, 0.16]];
    for (let i = 0; i < spots.length; i++) {
      const sg = ctx.createRadialGradient(spots[i][0] * R, spots[i][1] * R, 0, spots[i][0] * R, spots[i][1] * R, spots[i][2] * R);
      sg.addColorStop(0, dark ? 'rgba(96,196,168,0.34)' : 'rgba(120,190,160,0.28)');
      sg.addColorStop(1, 'rgba(96,196,168,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(-R, -R, R * 2, R * 2);
    }
    // 回纹环
    ctx.strokeStyle = dark ? 'rgba(255,214,150,0.7)' : 'rgba(140,96,36,0.72)';
    ctx.lineWidth = Math.max(0.5, R * 0.035);
    ctx.beginPath(); ctx.arc(0, 0, R * 0.84, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, R * 0.7, 0, Math.PI * 2); ctx.stroke();
    const seg = 16;
    ctx.lineWidth = Math.max(0.45, R * 0.03);
    for (let i = 0; i < seg; i++) {
      ctx.save();
      ctx.rotate(i / seg * Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(R * 0.7, R * 0.02);
      ctx.lineTo(R * 0.84, R * 0.02);
      ctx.lineTo(R * 0.84, -R * 0.05);
      ctx.lineTo(R * 0.76, -R * 0.05);
      ctx.stroke();
      ctx.restore();
    }
    // 兽面（对称）
    const gold = dark ? 'rgba(255,222,160,0.9)' : 'rgba(132,88,30,0.88)';
    ctx.strokeStyle = gold;
    ctx.fillStyle = gold;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(0.6, R * 0.05);
    // 眉
    ctx.beginPath();
    ctx.moveTo(-R * 0.52, -R * 0.16);
    ctx.quadraticCurveTo(-R * 0.34, -R * 0.4, -R * 0.1, -R * 0.22);
    ctx.moveTo(R * 0.52, -R * 0.16);
    ctx.quadraticCurveTo(R * 0.34, -R * 0.4, R * 0.1, -R * 0.22);
    ctx.stroke();
    // 眼
    for (let s = -1; s <= 1; s += 2) {
      ctx.beginPath();
      ctx.ellipse(s * R * 0.3, -R * 0.04, R * 0.15, R * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dark ? '#2a1a0c' : '#fff6dc';
      ctx.beginPath(); ctx.arc(s * R * 0.3, -R * 0.04, R * 0.05, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = gold;
    }
    // 鼻梁与獠牙
    ctx.beginPath();
    ctx.moveTo(0, -R * 0.5);
    ctx.lineTo(0, R * 0.16);
    ctx.moveTo(-R * 0.2, R * 0.22);
    ctx.quadraticCurveTo(0, R * 0.1, R * 0.2, R * 0.22);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-R * 0.36, R * 0.3);
    ctx.quadraticCurveTo(-R * 0.3, R * 0.5, -R * 0.16, R * 0.44);
    ctx.moveTo(R * 0.36, R * 0.3);
    ctx.quadraticCurveTo(R * 0.3, R * 0.5, R * 0.16, R * 0.44);
    ctx.stroke();
    // 额间宝珠
    const bg2 = ctx.createRadialGradient(0, -R * 0.4, 0, 0, -R * 0.4, R * 0.14);
    bg2.addColorStop(0, '#eafff6');
    bg2.addColorStop(1, dark ? '#2f9c86' : '#3fb89c');
    ctx.fillStyle = bg2;
    ctx.beginPath(); ctx.arc(0, -R * 0.4, R * 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    gloss(ctx, R, dark, dark ? 0.9 : 0.82);
    rim(ctx, R, dark ? 'rgba(240,196,120,0.5)' : 'rgba(255,255,255,0.9)');
  }

  // 竹叶青：墨绿 / 竹青白底，竹节 + 竹叶
  function drawBambooStone(ctx, R, dark) {
    stoneBg(ctx, R, dark
      ? [[0, '#3f7a52'], [0.5, '#173a25'], [1, '#07170d']]
      : [[0, '#ffffff'], [0.5, '#e6f4dc'], [1, '#a9cc9c']]);
    // 竹节（两段）
    ctx.lineCap = 'round';
    const stalk = dark ? 'rgba(190,240,200,0.78)' : 'rgba(62,128,78,0.82)';
    ctx.strokeStyle = stalk;
    ctx.lineWidth = R * 0.16;
    ctx.beginPath();
    ctx.moveTo(-R * 0.46, R * 0.82);
    ctx.quadraticCurveTo(-R * 0.4, R * 0.2, -R * 0.28, -R * 0.86);
    ctx.stroke();
    ctx.strokeStyle = dark ? 'rgba(10,40,22,0.85)' : 'rgba(240,255,238,0.9)';
    ctx.lineWidth = Math.max(0.6, R * 0.045);
    const nodes = [[-0.42, 0.42], [-0.37, 0.0], [-0.32, -0.44]];
    for (let i = 0; i < nodes.length; i++) {
      ctx.beginPath();
      ctx.moveTo(nodes[i][0] * R - R * 0.1, nodes[i][1] * R + R * 0.02);
      ctx.lineTo(nodes[i][0] * R + R * 0.1, nodes[i][1] * R - R * 0.02);
      ctx.stroke();
    }
    // 竹叶
    const leaves = [[0.1, -0.3, 0.6, -0.5], [0.22, 0.06, 0.2, 0.72], [-0.02, 0.34, 1.0, 0.5], [0.3, -0.52, -0.2, 0.44], [0.36, 0.44, 0.5, 0.4]];
    for (let i = 0; i < leaves.length; i++) {
      const lf = leaves[i];
      ctx.save();
      ctx.translate(lf[0] * R, lf[1] * R);
      ctx.rotate(lf[2]);
      const len = lf[3] * R, wid = R * 0.12;
      const g = ctx.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, dark ? 'rgba(170,235,180,0.9)' : 'rgba(88,160,96,0.92)');
      g.addColorStop(1, dark ? 'rgba(60,150,90,0.6)' : 'rgba(40,110,60,0.75)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.45, -wid, len, 0);
      ctx.quadraticCurveTo(len * 0.45, wid, 0, 0);
      ctx.fill();
      ctx.strokeStyle = dark ? 'rgba(220,255,225,0.4)' : 'rgba(30,90,50,0.4)';
      ctx.lineWidth = Math.max(0.3, R * 0.02);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * 0.92, 0); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    gloss(ctx, R, dark, dark ? 0.95 : 0.85);
    rim(ctx, R, dark ? 'rgba(160,230,170,0.45)' : 'rgba(255,255,255,0.95)');
  }

  // 星河寒玉：夜蓝 / 霜白底，星河弧带 + 星点 + 弯月
  function drawGalaxyStone(ctx, R, dark) {
    stoneBg(ctx, R, dark
      ? [[0, '#3650b0'], [0.5, '#152058'], [1, '#050818']]
      : [[0, '#ffffff'], [0.5, '#e4ecff'], [1, '#a6b6e2']]);
    // 星河弧带
    ctx.save();
    ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
    for (let k = 0; k < 3; k++) {
      const st = 0.6 + k * 0.9;
      const rr = R * (0.9 - k * 0.2);
      const g = ctx.createLinearGradient(Math.cos(st) * rr, Math.sin(st) * rr, Math.cos(st + 1.6) * rr, Math.sin(st + 1.6) * rr);
      g.addColorStop(0, dark ? 'rgba(255,255,255,0.85)' : 'rgba(90,120,220,0.7)');
      g.addColorStop(0.5, dark ? 'rgba(160,190,255,0.5)' : 'rgba(150,175,240,0.4)');
      g.addColorStop(1, 'rgba(60,90,200,0)');
      ctx.strokeStyle = g;
      ctx.lineCap = 'round';
      ctx.lineWidth = R * (0.13 - k * 0.03);
      ctx.beginPath(); ctx.arc(0, 0, rr, st, st + 1.6); ctx.stroke();
    }
    ctx.restore();
    // 星点
    const pts = [[-0.5, -0.4, 0.07], [0.4, -0.52, 0.05], [0.56, 0.2, 0.06], [-0.2, 0.56, 0.05], [0.1, -0.1, 0.045], [-0.62, 0.14, 0.04], [0.28, 0.62, 0.04]];
    for (let i = 0; i < pts.length; i++) {
      star(ctx, pts[i][0] * R, pts[i][1] * R, pts[i][2] * R, dark ? '#ffffff' : '#4a68d8', 1);
    }
    // 弯月
    ctx.save();
    ctx.translate(R * 0.3, -R * 0.16);
    ctx.rotate(-0.5);
    ctx.fillStyle = dark ? '#fff3c4' : '#f4b84a';
    ctx.beginPath(); ctx.arc(0, 0, R * 0.26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = dark ? '#1b2a72' : '#e8efff';
    ctx.beginPath(); ctx.arc(R * 0.11, -R * 0.05, R * 0.23, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.restore();
    gloss(ctx, R, dark, dark ? 0.95 : 0.85);
    rim(ctx, R, dark ? 'rgba(170,200,255,0.5)' : 'rgba(255,255,255,0.95)');
  }

  // 凤羽金印：朱红 / 暖金底，凤羽扇展 + 翎眼 + 金冠
  function drawPhoenixStone(ctx, R, dark) {
    stoneBg(ctx, R, dark
      ? [[0, '#a32c3a'], [0.5, '#58121c'], [1, '#1e0408']]
      : [[0, '#fffdf4'], [0.5, '#fbe9c2'], [1, '#d8ae6c']]);
    const goldA = dark ? 'rgba(255,220,150,0.92)' : 'rgba(170,104,24,0.9)';
    const goldB = dark ? 'rgba(240,150,70,0.7)' : 'rgba(214,140,50,0.7)';
    // 凤羽（扇形 7 支）
    for (let i = 0; i < 7; i++) {
      const t = (i - 3) / 3;
      ctx.save();
      ctx.rotate(t * 1.05);
      const len = R * (0.86 - Math.abs(t) * 0.16);
      const wid = R * 0.15;
      const g = ctx.createLinearGradient(0, 0, 0, -len);
      g.addColorStop(0, goldB);
      g.addColorStop(0.6, goldA);
      g.addColorStop(1, dark ? 'rgba(255,246,210,0.95)' : 'rgba(255,250,228,0.95)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, R * 0.24);
      ctx.bezierCurveTo(-wid, -len * 0.2, -wid * 0.9, -len * 0.8, 0, -len);
      ctx.bezierCurveTo(wid * 0.9, -len * 0.8, wid, -len * 0.2, 0, R * 0.24);
      ctx.fill();
      // 翎眼
      ctx.fillStyle = dark ? 'rgba(120,20,40,0.85)' : 'rgba(190,60,50,0.8)';
      ctx.beginPath(); ctx.arc(0, -len * 0.72, wid * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = dark ? '#ffe9a8' : '#fff6d6';
      ctx.beginPath(); ctx.arc(0, -len * 0.72, wid * 0.2, 0, Math.PI * 2); ctx.fill();
      // 羽轴
      ctx.strokeStyle = dark ? 'rgba(120,40,20,0.6)' : 'rgba(140,90,30,0.55)';
      ctx.lineWidth = Math.max(0.35, R * 0.022);
      ctx.beginPath(); ctx.moveTo(0, R * 0.2); ctx.lineTo(0, -len * 0.9); ctx.stroke();
      ctx.restore();
    }
    // 金冠
    const cg = ctx.createRadialGradient(-R * 0.06, R * 0.34, R * 0.02, 0, R * 0.38, R * 0.26);
    cg.addColorStop(0, '#fffbe0');
    cg.addColorStop(0.5, dark ? '#f6c04a' : '#f0b23c');
    cg.addColorStop(1, dark ? '#a86a12' : '#b87a1c');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(-R * 0.3, R * 0.52);
    ctx.quadraticCurveTo(-R * 0.26, R * 0.22, 0, R * 0.2);
    ctx.quadraticCurveTo(R * 0.26, R * 0.22, R * 0.3, R * 0.52);
    ctx.quadraticCurveTo(0, R * 0.66, -R * 0.3, R * 0.52);
    ctx.fill();
    ctx.fillStyle = dark ? '#c9304a' : '#d8404c';
    ctx.beginPath(); ctx.arc(0, R * 0.4, R * 0.08, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    gloss(ctx, R, dark, dark ? 0.92 : 0.84);
    rim(ctx, R, dark ? 'rgba(255,200,130,0.5)' : 'rgba(255,255,255,0.95)');
  }

  // 月华银辉：夜银 / 月白底，月相 + 桂枝 + 星点
  function drawMoonStone(ctx, R, dark) {
    stoneBg(ctx, R, dark
      ? [[0, '#5a6c92'], [0.5, '#222c44'], [1, '#090c16']]
      : [[0, '#ffffff'], [0.5, '#eef2f9'], [1, '#b4c0d4']]);
    // 月晕
    const halo = ctx.createRadialGradient(-R * 0.1, -R * 0.14, R * 0.1, -R * 0.1, -R * 0.14, R * 0.7);
    halo.addColorStop(0, dark ? 'rgba(220,235,255,0.4)' : 'rgba(255,255,255,0.9)');
    halo.addColorStop(1, 'rgba(200,220,255,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(-R, -R, R * 2, R * 2);
    // 满月
    const mr = R * 0.42;
    const mg = ctx.createRadialGradient(-R * 0.2, -R * 0.26, mr * 0.1, -R * 0.1, -R * 0.14, mr);
    mg.addColorStop(0, dark ? '#ffffff' : '#ffffff');
    mg.addColorStop(0.7, dark ? '#d4e0f6' : '#e9eef8');
    mg.addColorStop(1, dark ? '#9fb2d6' : '#c2cee0');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(-R * 0.1, -R * 0.14, mr, 0, Math.PI * 2); ctx.fill();
    // 月海
    ctx.fillStyle = dark ? 'rgba(120,140,180,0.42)' : 'rgba(170,185,210,0.45)';
    const seas = [[-0.2, -0.24, 0.13], [0.02, -0.06, 0.1], [-0.24, 0.0, 0.08], [-0.02, -0.3, 0.07]];
    for (let i = 0; i < seas.length; i++) {
      ctx.beginPath(); ctx.arc(seas[i][0] * R, seas[i][1] * R, seas[i][2] * R, 0, Math.PI * 2); ctx.fill();
    }
    // 桂枝
    ctx.strokeStyle = dark ? 'rgba(200,225,255,0.75)' : 'rgba(90,110,150,0.75)';
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(0.6, R * 0.045);
    ctx.beginPath();
    ctx.moveTo(R * 0.72, R * 0.7);
    ctx.bezierCurveTo(R * 0.5, R * 0.4, R * 0.44, R * 0.1, R * 0.56, -R * 0.24);
    ctx.stroke();
    const buds = [[0.5, 0.34], [0.46, 0.06], [0.56, -0.2], [0.64, 0.5]];
    for (let i = 0; i < buds.length; i++) {
      ctx.fillStyle = dark ? 'rgba(255,236,170,0.9)' : 'rgba(230,170,60,0.9)';
      ctx.beginPath(); ctx.arc(buds[i][0] * R, buds[i][1] * R, R * 0.06, 0, Math.PI * 2); ctx.fill();
    }
    // 星点
    const sp = [[-0.6, -0.5, 0.055], [0.5, -0.6, 0.05], [0.68, 0.06, 0.045], [-0.66, 0.4, 0.05], [-0.2, 0.66, 0.045]];
    for (let i = 0; i < sp.length; i++) {
      star(ctx, sp[i][0] * R, sp[i][1] * R, sp[i][2] * R, dark ? '#ffffff' : '#7f93c0', 1);
    }
    ctx.restore();
    gloss(ctx, R, dark, dark ? 0.95 : 0.85);
    rim(ctx, R, dark ? 'rgba(200,220,255,0.5)' : 'rgba(255,255,255,0.95)');
  }

  function draw(ctx, x, y, R, piece, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha !== undefined ? alpha : 1;
    // 落子投影
    ctx.fillStyle = 'rgba(40,24,10,0.28)';
    ctx.beginPath();
    ctx.ellipse(x + R * 0.1, y + R * 0.14, R * 0.95, R * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(x, y);
    let dark = true;
    if (piece && piece.dark !== undefined) dark = !!piece.dark;
    else if (piece && piece.core) {
      const h = piece.core.replace('#', '');
      const n = parseInt(h.length === 3 ? h.split('').map(function (ch) { return ch + ch; }).join('') : h, 16);
      if (!isNaN(n)) dark = (((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) < 140;
    }
    const motif = (piece && piece.motif) || '';
    if (motif === 'star') drawStar(ctx, R, dark);
    else if (motif === 'cloud') drawSheep(ctx, R, dark);
    else if (motif === 'diamond') drawCrystal(ctx, R, dark);
    else if (motif === 'plum') drawPlum(ctx, R, dark);
    else if (motif === 'lotus') drawLotusStone(ctx, R, dark);
    else if (motif === 'bronze') drawBronzeStone(ctx, R, dark);
    else if (motif === 'bamboo') drawBambooStone(ctx, R, dark);
    else if (motif === 'galaxy') drawGalaxyStone(ctx, R, dark);
    else if (motif === 'phoenix') drawPhoenixStone(ctx, R, dark);
    else if (motif === 'moon') drawMoonStone(ctx, R, dark);
    else {
      drawBase(ctx, R, dark, piece && piece.glow);
      gloss(ctx, R, dark, 1);
      rim(ctx, R, dark ? 'rgba(0,0,0,0.6)' : 'rgba(150,135,112,0.55)');
    }
    ctx.restore();
  }

  // 商店卡片预览：木棋盘 + 两颗棋子
  function paintPreview(canvas) {
    const dpr = 2;
    const w = 114, h = 114;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bare = canvas.dataset.bare === '1';
    if (!bare) {
      // 木棋盘
      const bg = c.createLinearGradient(4, 4, 110, 110);
      bg.addColorStop(0, '#e5c591');
      bg.addColorStop(1, '#cfa26a');
      c.fillStyle = bg;
      c.fillRect(4, 4, 106, 106);
      c.strokeStyle = '#a47442';
      c.lineWidth = 4;
      c.strokeRect(4, 4, 106, 106);
      c.strokeStyle = 'rgba(105,66,30,0.55)';
      c.lineWidth = 1;
      for (let i = 1; i <= 3; i++) {
        const p = 12 + i * 22.5;
        c.beginPath(); c.moveTo(12, p); c.lineTo(102, p); c.stroke();
        c.beginPath(); c.moveTo(p, 12); c.lineTo(p, 102); c.stroke();
      }
    }
    // 黑子左上、白子右下（同 4.jpg）
    const motif = canvas.dataset.motif || '';
    const darkPiece = { motif: motif, dark: true, glow: 'rgba(0,0,0,0.4)' };
    const lightPiece = { motif: motif, dark: false, glow: 'rgba(255,255,255,0.5)' };
    if (bare) {
      draw(c, 36, 38, 26, darkPiece, 1);
      draw(c, 80, 80, 24, lightPiece, 1);
    } else {
      draw(c, 39, 39, 17, darkPiece, 1);
      draw(c, 75, 75, 17, lightPiece, 1);
    }
  }

  window.StonePaint = { draw: draw, paintPreview: paintPreview };
})();
