/* 五连特效：默认（光圈）/ 金龙连珠 / 鱼跃连珠 / 墨染连珠 /
 * 花雨连珠 / 莲华连珠 / 灯火连珠 / 月华连珠
 * 参考视频里的商店预览复刻：默认是逐子点亮的红子 + 光圈；金龙沿五子螺旋盘旋；
 * 双鲤从两侧游入、绕子盘旋后跃出水面；毛笔沿五子一笔扫过留下墨迹再淡去。
 * 新增三款为套装配套：粉色花雨、荷塘莲华、暖色灯火、霜银月华。
 * API：spawn(cells, opts) / update(dt) / draw(ctx) / clear() / durOf(fx) / paintPreview(cv, fx)
 */
(function () {
  'use strict';

  var DUR = {
    default: 2.8, dragon: 3.2, fish: 3.4, ink: 3.0,
    petal: 3.0, lotus: 3.2, lantern: 3.4, moon: 3.2
  };
  var acts = [];

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function easeInOut(t) { t = clamp(t, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  function bez2(a, b, c, k) {
    var m = 1 - k;
    return {
      x: m * m * a.x + 2 * m * k * b.x + k * k * c.x,
      y: m * m * a.y + 2 * m * k * b.y + k * k * c.y
    };
  }

  // 以连线方向建立局部坐标系：u 为连线方向，n 为法向
  function makeFrame(cells) {
    var p0 = cells[0], p4 = cells[cells.length - 1];
    var dx = p4.x - p0.x, dy = p4.y - p0.y;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var ux = dx / len, uy = dy / len;
    return {
      p0: p0, p4: p4, len: len, ux: ux, uy: uy, nx: -uy, ny: ux,
      at: function (s) { return { x: p0.x + ux * len * s, y: p0.y + uy * len * s }; }
    };
  }

  // 绕连线的螺旋
  function helix(f, s, turns, R, phase) {
    var a = phase + s * turns * Math.PI * 2;
    var b = f.at(s);
    var wob = R * 0.26;
    return {
      x: b.x + f.nx * R * Math.cos(a) + f.ux * wob * Math.sin(a),
      y: b.y + f.ny * R * Math.cos(a) + f.uy * wob * Math.sin(a)
    };
  }

  function samplePath(fn, u0, u1, n) {
    var pts = [];
    for (var i = 0; i <= n; i++) pts.push(fn(u0 + (u1 - u0) * (i / n)));
    return pts;
  }

  // 沿折线生成带状路径（pts[0] 为尾，pts[n-1] 为头）
  function ribbonPath(ctx, pts, halfW) {
    var n = pts.length, i, p, q, tx, ty, l, w;
    var L = [], R = [];
    for (i = 0; i < n; i++) {
      p = pts[i];
      if (i < n - 1) { q = pts[i + 1]; tx = q.x - p.x; ty = q.y - p.y; }
      else { q = pts[i - 1]; tx = p.x - q.x; ty = p.y - q.y; }
      l = Math.sqrt(tx * tx + ty * ty) || 1;
      tx /= l; ty /= l;
      w = halfW(i / (n - 1));
      L.push({ x: p.x - ty * w, y: p.y + tx * w });
      R.push({ x: p.x + ty * w, y: p.y - tx * w });
    }
    ctx.beginPath();
    ctx.moveTo(L[0].x, L[0].y);
    for (i = 1; i < n; i++) ctx.lineTo(L[i].x, L[i].y);
    for (i = n - 1; i >= 0; i--) ctx.lineTo(R[i].x, R[i].y);
    ctx.closePath();
  }

  // ---------------- 默认：逐子点亮的红子 + 光圈 ----------------
  function drawDefault(ctx, st, t) {
    var cell = st.cell, cells = st.cells, dur = st.dur, f = st.frame;
    var fade = 1 - smooth((t - (dur - 0.55)) / 0.5);
    if (fade <= 0) return;
    var R = cell * 0.46;
    var i, k, lit, pulse, x, y, g, burst;

    // 连线柔光柱
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var glow = ctx.createLinearGradient(f.p0.x, f.p0.y, f.p4.x, f.p4.y);
    glow.addColorStop(0, 'rgba(255,214,140,0)');
    glow.addColorStop(0.5, 'rgba(255,214,140,' + (0.2 * fade) + ')');
    glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.strokeStyle = glow;
    ctx.lineWidth = cell * 1.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(f.p0.x, f.p0.y);
    ctx.lineTo(f.p4.x, f.p4.y);
    ctx.stroke();
    ctx.restore();

    for (i = 0; i < cells.length; i++) {
      var ti = 0.16 + i * 0.17;
      k = clamp((t - ti) / 0.3, 0, 1);
      if (k <= 0) continue;
      lit = smooth(k) * fade;
      pulse = 1 + 0.045 * Math.sin(t * 7.5 + i * 0.9);
      x = cells[i].x;
      y = cells[i].y;

      // 光圈：暖色柔光晕 + 金色光环 + 点亮瞬间扩散的一圈
      ctx.save();
      g = ctx.createRadialGradient(x, y, R * 0.8, x, y, R * 2.4 * pulse);
      g.addColorStop(0, 'rgba(255,214,130,0)');
      g.addColorStop(0.22, 'rgba(255,226,150,' + (0.6 * lit) + ')');
      g.addColorStop(0.55, 'rgba(255,196,110,' + (0.28 * lit) + ')');
      g.addColorStop(1, 'rgba(255,190,100,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, R * 2.4 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(232,150,40,' + (0.85 * lit) + ')';
      ctx.lineWidth = Math.max(1.4, cell * 0.09);
      ctx.beginPath();
      ctx.arc(x, y, R * 1.45 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,248,220,' + (0.95 * lit) + ')';
      ctx.lineWidth = Math.max(1, cell * 0.045);
      ctx.beginPath();
      ctx.arc(x, y, R * 1.45 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      burst = clamp((t - ti) / 0.55, 0, 1);
      if (burst < 1) {
        ctx.strokeStyle = 'rgba(240,170,60,' + (0.8 * (1 - burst) * fade) + ')';
        ctx.lineWidth = Math.max(1, cell * 0.06 * (1 - burst * 0.5));
        ctx.beginPath();
        ctx.arc(x, y, R * (1.3 + 1.5 * easeOut(burst)), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // 棋子染成深红
      ctx.save();
      var tg = ctx.createRadialGradient(x - R * 0.3, y - R * 0.35, R * 0.1, x, y, R * 1.05);
      tg.addColorStop(0, 'rgba(214,72,66,' + (0.9 * lit) + ')');
      tg.addColorStop(0.6, 'rgba(150,26,34,' + (0.92 * lit) + ')');
      tg.addColorStop(1, 'rgba(88,10,20,' + (0.95 * lit) + ')');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.arc(x, y, R * 1.02, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,236,214,' + (0.5 * lit) + ')';
      ctx.beginPath();
      ctx.ellipse(x - R * 0.3, y - R * 0.36, R * 0.3, R * 0.18, -0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ---------------- 金龙连珠：金龙绕五子螺旋盘旋 ----------------
  function dragonPathFn(f, cell) {
    var turns = 2.75, R = cell * 0.7, ph = Math.PI * 0.5;
    var H0 = helix(f, 0, turns, R, ph);
    var H1 = helix(f, 1, turns, R, ph);
    var S = { x: H0.x - f.nx * cell * 3.6 - f.ux * cell * 1.0, y: H0.y - f.ny * cell * 3.6 - f.uy * cell * 1.0 };
    var C1 = { x: H0.x - f.nx * cell * 1.7, y: H0.y - f.ny * cell * 1.7 };
    var E = { x: H1.x + f.nx * cell * 2.8 + f.ux * cell * 2.0, y: H1.y + f.ny * cell * 2.8 + f.uy * cell * 2.0 };
    var C2 = { x: H1.x + f.nx * cell * 1.3 + f.ux * cell * 0.4, y: H1.y + f.ny * cell * 1.3 + f.uy * cell * 0.4 };
    return function (u) {
      u = clamp(u, 0, 1);
      if (u < 0.2) return bez2(S, C1, H0, u / 0.2);
      if (u < 0.82) return helix(f, (u - 0.2) / 0.62, turns, R, ph);
      return bez2(H1, C2, E, (u - 0.82) / 0.18);
    };
  }

  function drawDragon(ctx, st, t) {
    var cell = st.cell, dur = st.dur, f = st.frame;
    var fn = st.path || (st.path = dragonPathFn(f, cell));
    var bodyLen = 0.3;
    var p = clamp(t / (dur * 0.9), 0, 1);
    var headU = (0.2 * smooth(p) + 0.8 * p) * (1 + bodyLen);
    var tailU = Math.max(0, headU - bodyLen);
    var fade = 1 - smooth((t - (dur - 0.3)) / 0.28);
    if (fade <= 0 || headU - tailU < 0.01) return;
    var pts = samplePath(fn, tailU, Math.min(headU, 1), 46);
    var n = pts.length, i;
    var taper = function (k) { return k < 0.72 ? 0.22 + 0.78 * (k / 0.72) : 1; };

    // 青色辉光
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ribbonPath(ctx, pts, function (k) { return cell * 0.3 * taper(k) + cell * 0.12; });
    ctx.fillStyle = 'rgba(110,232,214,' + (0.36 * fade) + ')';
    ctx.fill();
    ctx.restore();

    // 金身
    ribbonPath(ctx, pts, function (k) { return cell * 0.3 * taper(k); });
    var g = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[n - 1].x, pts[n - 1].y);
    g.addColorStop(0, '#c9821c');
    g.addColorStop(0.5, '#f6c64a');
    g.addColorStop(1, '#ffe98a');
    ctx.fillStyle = g;
    ctx.fill();

    // 鳞纹
    ctx.strokeStyle = 'rgba(150,80,10,' + (0.42 * fade) + ')';
    ctx.lineWidth = Math.max(0.8, cell * 0.03);
    for (i = 3; i < n - 3; i += 2) {
      var sp = pts[i], sq = pts[i + 1];
      var sang = Math.atan2(sq.y - sp.y, sq.x - sp.x);
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, cell * 0.2 * taper(i / (n - 1)), sang + 2.2, sang + 4.1);
      ctx.stroke();
    }

    // 脊线高光
    ctx.strokeStyle = 'rgba(255,250,210,' + (0.72 * fade) + ')';
    ctx.lineWidth = Math.max(1, cell * 0.06);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (i = 1; i < n; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();

    // 星屑
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var s = 0; s < 10; s++) {
      var u = tailU + (Math.min(headU, 1) - tailU) * ((s * 0.137 + t * 0.9) % 1);
      var pp = fn(clamp(u, 0, 1));
      var tw = 0.5 + 0.5 * Math.sin(t * 9 + s * 2.1);
      var off = cell * 0.5 * Math.sin(s * 1.7 + t * 3);
      ctx.fillStyle = 'rgba(255,248,200,' + (0.75 * tw * fade) + ')';
      ctx.beginPath();
      ctx.arc(pp.x + f.nx * off, pp.y + f.ny * off, cell * 0.05 * (0.6 + tw), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 龙头
    var hp = pts[n - 1], bp = pts[n - 2];
    var ang = Math.atan2(hp.y - bp.y, hp.x - bp.x);
    var hr = cell * 0.4;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(hp.x, hp.y);
    ctx.rotate(ang);
    ctx.fillStyle = '#f6c64a';
    ctx.beginPath();
    ctx.moveTo(-hr * 0.6, -hr * 0.55);
    ctx.quadraticCurveTo(hr * 0.9, -hr * 0.72, hr * 1.5, 0);
    ctx.quadraticCurveTo(hr * 0.9, hr * 0.72, -hr * 0.6, hr * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fff3b8';
    ctx.lineWidth = Math.max(1.2, cell * 0.06);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-hr * 0.2, -hr * 0.5);
    ctx.lineTo(-hr * 0.95, -hr * 1.3);
    ctx.moveTo(-hr * 0.2, hr * 0.5);
    ctx.lineTo(-hr * 0.95, hr * 1.3);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,246,200,0.9)';
    ctx.lineWidth = Math.max(1, cell * 0.04);
    ctx.beginPath();
    ctx.moveTo(hr * 1.2, -hr * 0.2);
    ctx.quadraticCurveTo(hr * 2.0, -hr * 0.95, hr * 2.4, -hr * 0.3);
    ctx.moveTo(hr * 1.2, hr * 0.2);
    ctx.quadraticCurveTo(hr * 2.0, hr * 0.95, hr * 2.4, hr * 0.3);
    ctx.stroke();
    ctx.fillStyle = '#7a1c12';
    ctx.beginPath();
    ctx.arc(hr * 0.45, -hr * 0.22, hr * 0.14, 0, Math.PI * 2);
    ctx.arc(hr * 0.45, hr * 0.22, hr * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ---------------- 鱼跃连珠：双鲤绕子盘旋后跃出水面 ----------------
  function fishPathFn(f, cell, phase) {
    var turns = 1.6, R = cell * 0.72;
    var H0 = helix(f, 0, turns, R, phase);
    var H1 = helix(f, 1, turns, R, phase);
    var side = Math.cos(phase) >= 0 ? 1 : -1;
    var S = { x: H0.x + f.nx * cell * 3.4 * side - f.ux * cell * 0.8, y: H0.y + f.ny * cell * 3.4 * side - f.uy * cell * 0.8 };
    var C1 = { x: H0.x + f.nx * cell * 1.6 * side, y: H0.y + f.ny * cell * 1.6 * side };
    var E = { x: f.p4.x + f.ux * cell * 2.8, y: f.p4.y + f.uy * cell * 2.8 };
    var C2 = { x: H1.x + f.ux * cell * 0.7, y: H1.y + f.uy * cell * 0.7 };
    return function (u) {
      u = clamp(u, 0, 1);
      if (u < 0.22) return bez2(S, C1, H0, u / 0.22);
      if (u < 0.78) return helix(f, (u - 0.22) / 0.56, turns, R, phase);
      return bez2(H1, C2, E, (u - 0.78) / 0.22);
    };
  }

  function drawKoi(ctx, pts, cell, pal, fade) {
    var n = pts.length;
    if (n < 3) return;
    var i;
    var hw = function (k) {              // k：0 尾 → 1 头
      var q = 1 - k;
      if (q < 0.14) return cell * (0.06 + 0.22 * Math.sqrt(q / 0.14));
      if (q < 0.5) return cell * 0.28;
      return cell * 0.28 * (1 - (q - 0.5) / 0.5 * 0.8);
    };
    ctx.save();
    ctx.globalAlpha = fade;

    // 尾鳍
    var tp = pts[0], tq = pts[1];
    var ta = Math.atan2(tp.y - tq.y, tp.x - tq.x);
    var tl = cell * 0.5;
    ctx.save();
    ctx.translate(tp.x, tp.y);
    ctx.rotate(ta);
    ctx.fillStyle = pal.fin;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(tl * 0.5, -tl * 0.78, tl, -tl * 0.5);
    ctx.quadraticCurveTo(tl * 0.55, 0, tl, tl * 0.5);
    ctx.quadraticCurveTo(tl * 0.5, tl * 0.78, 0, 0);
    ctx.fill();
    ctx.restore();

    // 身体
    ribbonPath(ctx, pts, hw);
    ctx.fillStyle = pal.body;
    ctx.fill();

    // 斑纹（裁剪在身体内）
    ctx.save();
    ribbonPath(ctx, pts, hw);
    ctx.clip();
    for (var j = 0; j < 3; j++) {
      var idx = clamp(Math.round(n * (0.78 - j * 0.24)), 0, n - 1);
      var pp = pts[idx];
      ctx.fillStyle = pal.patch;
      ctx.beginPath();
      ctx.ellipse(pp.x + (j % 2 ? cell * 0.05 : -cell * 0.04), pp.y + (j % 2 ? cell * 0.05 : -cell * 0.04), cell * 0.2, cell * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 胸鳍
    var fp = pts[clamp(Math.round(n * 0.68), 0, n - 1)];
    var fq = pts[clamp(Math.round(n * 0.68) - 1, 0, n - 1)];
    var fa = Math.atan2(fp.y - fq.y, fp.x - fq.x);
    ctx.save();
    ctx.translate(fp.x, fp.y);
    ctx.rotate(fa);
    ctx.fillStyle = pal.fin;
    ctx.beginPath();
    ctx.ellipse(-cell * 0.05, -cell * 0.22, cell * 0.16, cell * 0.07, -0.9, 0, Math.PI * 2);
    ctx.ellipse(-cell * 0.05, cell * 0.22, cell * 0.16, cell * 0.07, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 眼睛
    var hp = pts[n - 1], hq = pts[n - 2];
    var ha = Math.atan2(hp.y - hq.y, hp.x - hq.x);
    ctx.save();
    ctx.translate(hp.x, hp.y);
    ctx.rotate(ha);
    ctx.fillStyle = '#1a1410';
    ctx.beginPath();
    ctx.arc(-cell * 0.08, -cell * 0.09, Math.max(0.8, cell * 0.035), 0, Math.PI * 2);
    ctx.arc(-cell * 0.08, cell * 0.09, Math.max(0.8, cell * 0.035), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  var KOI = [
    { body: '#fff7ec', patch: '#e2402a', fin: 'rgba(255,238,222,0.92)' },
    { body: '#ee5a3a', patch: '#fff4e4', fin: 'rgba(255,196,170,0.92)' }
  ];

  function drawFish(ctx, st, t) {
    var cell = st.cell, dur = st.dur, f = st.frame;
    var bodyLen = 0.16;
    var p = clamp(t / (dur * 0.86), 0, 1);
    var headU = (0.2 * smooth(p) + 0.8 * p) * (1 + bodyLen);
    var tailU = Math.max(0, headU - bodyLen);
    var fade = 1 - smooth((t - (dur - 0.3)) / 0.28);
    if (fade <= 0) return;
    var i;

    // 入场水纹
    var rip = clamp(t / 0.9, 0, 1);
    if (rip < 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(190,232,255,' + (0.55 * (1 - rip)) + ')';
      ctx.lineWidth = Math.max(1, cell * 0.05);
      for (i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.arc(f.p0.x, f.p0.y, cell * (0.6 + 1.4 * easeOut(rip) + i * 0.4), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (i = 0; i < 2; i++) {
      var fn = st.paths ? st.paths[i] : null;
      if (!fn) {
        st.paths = st.paths || [];
        fn = st.paths[i] = fishPathFn(f, cell, i * Math.PI);
      }
      if (headU - tailU < 0.01) continue;
      var pts = samplePath(fn, tailU, Math.min(headU, 1), 30);
      drawKoi(ctx, pts, cell, KOI[i], fade);
    }

    // 跃出水面：水柱 + 水珠
    var leap = clamp((t - dur * 0.55) / (dur * 0.34), 0, 1);
    if (leap > 0) {
      var a = (1 - smooth((leap - 0.6) / 0.4)) * fade;
      if (a > 0) {
        var hgt = cell * 3.2 * easeOut(leap);
        var base = { x: f.p4.x + f.ux * cell * 0.55, y: f.p4.y + f.uy * cell * 0.55 };
        ctx.save();
        var g = ctx.createLinearGradient(base.x, base.y, base.x + f.ux * hgt, base.y + f.uy * hgt);
        g.addColorStop(0, 'rgba(60,150,235,' + (0.72 * a) + ')');
        g.addColorStop(0.6, 'rgba(110,190,250,' + (0.4 * a) + ')');
        g.addColorStop(1, 'rgba(150,215,255,0)');
        // 水柱：下宽上尖
        var w0 = cell * 0.52;
        var tipx = base.x + f.ux * hgt, tipy = base.y + f.uy * hgt;
        var midx = base.x + f.ux * hgt * 0.55, midy = base.y + f.uy * hgt * 0.55;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(base.x - f.nx * w0, base.y - f.ny * w0);
        ctx.quadraticCurveTo(midx - f.nx * w0 * 0.62, midy - f.ny * w0 * 0.62, tipx, tipy);
        ctx.quadraticCurveTo(midx + f.nx * w0 * 0.62, midy + f.ny * w0 * 0.62, base.x + f.nx * w0, base.y + f.ny * w0);
        ctx.quadraticCurveTo(base.x - f.ux * w0 * 0.9, base.y - f.uy * w0 * 0.9, base.x - f.nx * w0, base.y - f.ny * w0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.85 * a) + ')';
        ctx.lineWidth = cell * 0.16;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(base.x, base.y);
        ctx.lineTo(base.x + f.ux * hgt * 0.62, base.y + f.uy * hgt * 0.62);
        ctx.stroke();
        for (var s = 0; s < 14; s++) {
          var sa = s * 2.39996;
          var sr = cell * (0.4 + 0.9 * ((s * 37) % 10) / 10) * easeOut(leap);
          var along = hgt * (0.25 + 0.75 * ((s * 13) % 10) / 10);
          var dx = base.x + f.ux * along + f.nx * Math.cos(sa) * sr;
          var dy = base.y + f.uy * along + f.ny * Math.cos(sa) * sr;
          ctx.fillStyle = 'rgba(70,160,240,' + (0.9 * a) + ')';
          ctx.beginPath();
          ctx.arc(dx, dy, Math.max(1.2, cell * 0.075), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,' + (0.9 * a) + ')';
          ctx.beginPath();
          ctx.arc(dx - cell * 0.02, dy - cell * 0.02, Math.max(0.6, cell * 0.03), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  // ---------------- 墨染连珠：毛笔沿五子一笔扫过 ----------------
  function drawInk(ctx, st, t) {
    var cell = st.cell, dur = st.dur, f = st.frame;
    var prog = easeInOut(clamp(t / (dur * 0.5), 0, 1));
    var fade = 1 - smooth((t - (dur - 0.85)) / 0.75);
    var lift = smooth((t - dur * 0.5) / (dur * 0.3));
    var i, s, b, wob, x, y, r, g;

    // 墨迹
    var N = 48;
    for (i = 0; i <= N; i++) {
      s = i / N;
      if (s > prog) break;
      b = f.at(s);
      wob = cell * 0.2 * Math.sin(s * 7.5);
      x = b.x + f.nx * wob;
      y = b.y + f.ny * wob;
      r = cell * (0.5 + 0.08 * Math.sin(i * 1.3)) * (0.72 + 0.28 * Math.min(1, s * 6)) * (1 - 0.42 * smooth((s - 0.78) / 0.22));
      g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
      g.addColorStop(0, 'rgba(18,14,12,' + (0.94 * fade) + ')');
      g.addColorStop(0.7, 'rgba(26,20,16,' + (0.84 * fade) + ')');
      g.addColorStop(1, 'rgba(26,20,16,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 飞白
    ctx.save();
    ctx.strokeStyle = 'rgba(12,9,8,' + (0.35 * fade) + ')';
    ctx.lineCap = 'round';
    for (i = -2; i <= 2; i++) {
      var off = cell * 0.22 * i;
      ctx.lineWidth = Math.max(1, cell * 0.05);
      ctx.beginPath();
      for (var j = 0; j <= 24; j++) {
        s = j / 24;
        if (s > prog) break;
        b = f.at(s);
        wob = cell * 0.2 * Math.sin(s * 7.5) + off;
        x = b.x + f.nx * wob;
        y = b.y + f.ny * wob;
        if (j === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();

    // 毛笔
    var head = f.at(prog);
    wob = cell * 0.2 * Math.sin(prog * 7.5);
    var bx = head.x + f.nx * (wob + cell * 2.6 * lift) + f.ux * cell * 1.8 * lift;
    var by = head.y + f.ny * (wob + cell * 2.6 * lift) + f.uy * cell * 1.8 * lift;
    var hx = f.ux + f.nx * 0.85, hy = f.uy + f.ny * 0.85;
    var hx2 = f.ux - f.nx * 0.85, hy2 = f.uy - f.ny * 0.85;
    if (hy2 < hy - 0.001) { hx = hx2; hy = hy2; }   // 笔杆始终朝屏幕上方
    var hl = Math.sqrt(hx * hx + hy * hy) || 1;
    hx /= hl;
    hy /= hl;
    var ang = Math.atan2(-hy, -hx);
    var u = cell;
    ctx.save();
    ctx.globalAlpha = (1 - smooth((lift - 0.6) / 0.4)) * fade;
    ctx.translate(bx, by);
    ctx.rotate(ang);
    ctx.fillStyle = '#17110d';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-u * 0.3, -u * 0.24, -u * 0.75, -u * 0.2);
    ctx.lineTo(-u * 0.75, u * 0.2);
    ctx.quadraticCurveTo(-u * 0.3, u * 0.24, 0, 0);
    ctx.fill();
    ctx.fillStyle = '#f4ecd8';
    ctx.fillRect(-u * 1.18, -u * 0.21, u * 0.44, u * 0.42);
    var hg = ctx.createLinearGradient(0, -u * 0.18, 0, u * 0.18);
    hg.addColorStop(0, '#a5d583');
    hg.addColorStop(0.5, '#5e9a52');
    hg.addColorStop(1, '#3b6b38');
    ctx.fillStyle = hg;
    ctx.fillRect(-u * 3.4, -u * 0.17, u * 2.24, u * 0.34);
    ctx.strokeStyle = 'rgba(30,60,30,0.55)';
    ctx.lineWidth = Math.max(1, u * 0.03);
    ctx.beginPath();
    ctx.moveTo(-u * 1.8, -u * 0.17);
    ctx.lineTo(-u * 1.8, u * 0.17);
    ctx.moveTo(-u * 2.6, -u * 0.17);
    ctx.lineTo(-u * 2.6, u * 0.17);
    ctx.stroke();
    ctx.restore();
  }

  // ---------------- 花雨连珠：粉色花瓣绕着五子旋舞 ----------------
  function drawPetal(ctx, st, t) {
    var cell = st.cell, dur = st.dur, f = st.frame;
    var fade = 1 - smooth((t - (dur - 0.6)) / 0.5);
    if (fade <= 0) return;
    var i, k, u, a, R, base, x, y, sc;

    // 粉色光带
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var g = ctx.createLinearGradient(f.p0.x, f.p0.y, f.p4.x, f.p4.y);
    g.addColorStop(0, 'rgba(255,170,205,0)');
    g.addColorStop(0.5, 'rgba(255,196,220,' + (0.26 * fade) + ')');
    g.addColorStop(1, 'rgba(255,170,205,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = cell * 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(f.p0.x, f.p0.y);
    ctx.lineTo(f.p4.x, f.p4.y);
    ctx.stroke();
    ctx.restore();

    for (i = 0; i < 40; i++) {
      k = clamp((t - 0.1 - i * 0.04) / 0.5, 0, 1);
      if (k <= 0) continue;
      u = (i / 40) * 1.06;
      base = f.at(clamp(u, 0, 1));
      a = t * 1.5 + i * 1.37;
      R = cell * (0.3 + 0.5 * ((i * 7) % 5) / 5);
      x = base.x + f.nx * Math.cos(a) * R + f.ux * Math.sin(t * 0.9 + i) * cell * 0.22;
      y = base.y + f.ny * Math.cos(a) * R + f.uy * Math.sin(t * 0.9 + i) * cell * 0.22;
      sc = (0.45 + 0.55 * smooth(k)) * fade;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a * 0.8);
      ctx.fillStyle = (i % 3 === 0) ? 'rgba(255,150,196,' + (0.9 * sc) + ')'
        : (i % 3 === 1) ? 'rgba(255,196,220,' + (0.9 * sc) + ')' : 'rgba(255,236,244,' + (0.9 * sc) + ')';
      ctx.beginPath();
      ctx.ellipse(0, 0, cell * 0.3 * sc, cell * 0.16 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,' + (0.55 * sc) + ')';
      ctx.beginPath();
      ctx.ellipse(-cell * 0.06 * sc, -cell * 0.03 * sc, cell * 0.13 * sc, cell * 0.07 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ---------------- 莲华连珠：五子依次绽开粉白莲花 ----------------
  function drawLotus(ctx, st, t) {
    var cell = st.cell, dur = st.dur, cells = st.cells;
    var fade = 1 - smooth((t - (dur - 0.65)) / 0.5);
    if (fade <= 0) return;
    var i, j, p, x, y, ring, a, len;

    for (i = 0; i < cells.length; i++) {
      var t0 = 0.12 + i * 0.14;
      p = smooth(clamp((t - t0) / 0.55, 0, 1)) * fade;
      if (p <= 0) continue;
      x = cells[i].x;
      y = cells[i].y;
      ring = clamp((t - t0) / 1.15, 0, 1);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var halo = ctx.createRadialGradient(x, y, 0, x, y, cell * 1.5);
      halo.addColorStop(0, 'rgba(160,255,230,' + (0.3 * p) + ')');
      halo.addColorStop(1, 'rgba(90,210,190,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y, cell * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(140,235,215,' + (0.55 * (1 - ring) * fade) + ')';
      ctx.lineWidth = Math.max(1, cell * 0.05);
      ctx.beginPath();
      ctx.arc(x, y, cell * (0.5 + 1.5 * easeOut(ring)), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      for (j = 0; j < 8; j++) {
        a = j * Math.PI * 2 / 8 + t * 0.45;
        len = cell * 0.6 * p;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.fillStyle = (j % 2) ? 'rgba(255,224,238,' + (0.92 * p) + ')' : 'rgba(255,192,218,' + (0.92 * p) + ')';
        ctx.beginPath();
        ctx.ellipse(0, -len * 0.58, len * 0.32, len * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(255,210,96,' + (0.95 * p) + ')';
      ctx.beginPath();
      ctx.arc(x, y, cell * 0.17 * p, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---------------- 灯火连珠：暖灯沿五子缓缓升起 ----------------
  function drawLantern(ctx, st, t) {
    var cell = st.cell, dur = st.dur, cells = st.cells;
    var fade = 1 - smooth((t - (dur - 0.6)) / 0.5);
    if (fade <= 0) return;
    var i, p, x, y, r;

    for (i = 0; i < cells.length; i++) {
      var t0 = 0.12 + i * 0.16;
      p = smooth(clamp((t - t0) / 0.6, 0, 1)) * fade;
      if (p <= 0) continue;
      x = cells[i].x + Math.sin(t * 1.2 + i * 1.7) * cell * 0.26;
      y = cells[i].y - cell * (0.45 + 0.1 * Math.sin(t * 1.1 + i)) * p;
      r = cell * 0.36 * p;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.8);
      g.addColorStop(0, 'rgba(255,240,190,' + (0.9 * p) + ')');
      g.addColorStop(0.45, 'rgba(255,190,90,' + (0.42 * p) + ')');
      g.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(x, y);
      var lg = ctx.createLinearGradient(0, -r, 0, r);
      lg.addColorStop(0, 'rgba(255,150,90,' + (0.96 * p) + ')');
      lg.addColorStop(0.5, 'rgba(232,86,60,' + (0.96 * p) + ')');
      lg.addColorStop(1, 'rgba(255,170,90,' + (0.96 * p) + ')');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.78, r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,232,170,' + (0.55 * p) + ')';
      ctx.lineWidth = Math.max(1, cell * 0.025);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.4, r, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(120,62,30,' + (0.95 * p) + ')';
      ctx.fillRect(-r * 0.5, -r * 1.12, r, r * 0.2);
      ctx.fillRect(-r * 0.5, r * 0.92, r, r * 0.2);
      ctx.strokeStyle = 'rgba(255,214,120,' + (0.85 * p) + ')';
      ctx.beginPath();
      ctx.moveTo(0, r * 1.12);
      ctx.lineTo(0, r * 1.62);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ---------------- 月华连珠：霜银月色沿五子流转 ----------------
  function drawMoon(ctx, st, t) {
    var cell = st.cell, dur = st.dur, f = st.frame, cells = st.cells;
    var fade = 1 - smooth((t - (dur - 0.6)) / 0.5);
    if (fade <= 0) return;
    var i, p, x, y, s, sa, u, mp, ang, r;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var g = ctx.createLinearGradient(f.p0.x, f.p0.y, f.p4.x, f.p4.y);
    g.addColorStop(0, 'rgba(180,215,255,0)');
    g.addColorStop(0.5, 'rgba(210,232,255,' + (0.24 * fade) + ')');
    g.addColorStop(1, 'rgba(180,215,255,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = cell * 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(f.p0.x, f.p0.y);
    ctx.lineTo(f.p4.x, f.p4.y);
    ctx.stroke();
    ctx.restore();

    for (i = 0; i < cells.length; i++) {
      p = smooth(clamp((t - 0.12 - i * 0.12) / 0.5, 0, 1)) * fade;
      if (p <= 0) continue;
      x = cells[i].x;
      y = cells[i].y;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var halo = ctx.createRadialGradient(x, y, 0, x, y, cell * 1.25);
      halo.addColorStop(0, 'rgba(225,240,255,' + (0.55 * p) + ')');
      halo.addColorStop(0.5, 'rgba(180,215,255,' + (0.22 * p) + ')');
      halo.addColorStop(1, 'rgba(150,195,245,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y, cell * 1.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(235,245,255,' + (0.7 * p) + ')';
      ctx.lineWidth = Math.max(1, cell * 0.045);
      ctx.beginPath();
      ctx.arc(x, y, cell * 0.95, 0, Math.PI * 2);
      ctx.stroke();
      for (s = 0; s < 4; s++) {
        sa = t * 0.9 + s * 1.57 + i;
        ctx.fillStyle = 'rgba(255,255,255,' + (0.7 * p * (0.5 + 0.5 * Math.sin(t * 6 + s))) + ')';
        ctx.beginPath();
        ctx.arc(x + Math.cos(sa) * cell * 0.8, y + Math.sin(sa) * cell * 0.8, Math.max(0.8, cell * 0.045), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 沿连线滑过的新月
    u = clamp(t / (dur * 0.78), 0, 1);
    mp = f.at(u);
    ang = Math.atan2(f.uy, f.ux);
    r = cell * 0.6;
    ctx.save();
    ctx.translate(mp.x, mp.y);
    ctx.rotate(ang);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(245,250,255,' + (0.95 * fade) + ')';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0.65, Math.PI * 2 - 0.65);
    ctx.quadraticCurveTo(r * 0.15, 0, r * Math.cos(0.65), r * Math.sin(0.65));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  var DRAW = {
    default: drawDefault, dragon: drawDragon, fish: drawFish, ink: drawInk,
    petal: drawPetal, lotus: drawLotus, lantern: drawLantern, moon: drawMoon
  };

  function makeState(cells, cell, fx, color) {
    var key = DUR[fx] ? fx : 'default';
    return {
      fx: key,
      cells: cells,
      cell: cell,
      color: color || '#f0c060',
      dur: DUR[key],
      t: 0,
      frame: makeFrame(cells)
    };
  }

  function spawn(cells, opts) {
    if (!cells || cells.length < 2) return null;
    var st = makeState(cells, (opts && opts.cell) || 30, (opts && opts.fx) || 'default', opts && opts.color);
    acts.push(st);
    return st;
  }

  function update(dt) {
    for (var i = acts.length - 1; i >= 0; i--) {
      acts[i].t += dt;
      if (acts[i].t >= acts[i].dur) acts.splice(i, 1);
    }
  }

  function draw(ctx) {
    for (var i = 0; i < acts.length; i++) {
      var st = acts[i];
      (DRAW[st.fx] || drawDefault)(ctx, st, st.t);
    }
  }

  function clear() { acts.length = 0; }
  function active() { return acts.length > 0; }
  function durOf(fx) { return DUR[fx] || DUR.default; }

  // 商店卡片实时循环预览：五颗黑子 + 同一套特效
  function paintPreview(cv, fx) {
    if (!cv) return;
    var key = DUR[fx] ? fx : 'default';
    var size = 114;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(size * dpr);
    cv.height = Math.round(size * dpr);
    var ctx = cv.getContext('2d');
    var cell = 15;
    var cells = [];
    for (var i = 0; i < 5; i++) cells.push({ x: size / 2, y: size / 2 + (2 - i) * cell });
    var st = makeState(cells, cell, key);
    var loop = st.dur + 0.7;
    var t0 = performance.now();

    function stone(x, y) {
      var r = cell * 0.46;
      var g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.42, r * 0.08, x, y, r);
      g.addColorStop(0, '#6b625a');
      g.addColorStop(0.6, '#26201c');
      g.addColorStop(1, '#120e0c');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    function frame(now) {
      if (!cv.isConnected) return;
      if (cv.offsetParent === null) { requestAnimationFrame(frame); return; }
      var t = ((now - t0) / 1000) % loop;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      for (var i = 0; i < cells.length; i++) stone(cells[i].x, cells[i].y);
      if (t < st.dur) (DRAW[key] || drawDefault)(ctx, st, t);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  window.WinFX = {
    DUR: DUR,
    spawn: spawn,
    update: update,
    draw: draw,
    clear: clear,
    active: active,
    durOf: durOf,
    paintPreview: paintPreview
  };
})();
