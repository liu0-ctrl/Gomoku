/*
 * BoardPaint —— 棋盘皮肤的高精度绘制
 *   荷塘月色（复刻录屏中的「荷风莲韵」） / 花影轻语 / 红木墨韵 / 竹影清风
 *   与对局棋盘、商店预览共用同一套绘制，保证「所见即所得」。
 */
(function () {
  'use strict';

  var TAU = Math.PI * 2;

  // 棋盘留白比例（网格到棋盘矩形边缘），对局几何与绘制共用
  var PAD_RATIO = {
    hetang: 0.045,
    huaying: 0.045,
    hongmu: 0.045,
    zhuying: 0.045,
    xinghe: 0.045,
    fengyi: 0.045,
    boyue: 0.045,
    yanbo: 0.045
  };

  // ---------------- 基础工具 ----------------

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function mkRnd(seed) {
    var s = (seed || 1) >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // 仿射局部坐标：把原点移到 (cx,cy) 并旋转 rot，再执行 fn
  function local(ctx, cx, cy, rot, fn) {
    ctx.save();
    ctx.translate(cx, cy);
    if (rot) ctx.rotate(rot);
    fn();
    ctx.restore();
  }

  // ---------------- 网格与星位 ----------------

  function drawGrid(ctx, g, opt) {
    var c = g.cell;
    var size = g.size;
    opt = opt || {};
    var lw = opt.lw || Math.max(0.8, c * 0.055);
    ctx.save();
    ctx.strokeStyle = opt.line || 'rgba(47, 90, 102, 0.88)';
    ctx.lineWidth = lw;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    for (var i = 0; i < size; i++) {
      var p = g.gx + i * c;
      var q = g.gy + i * c;
      ctx.moveTo(p, g.gy);
      ctx.lineTo(p, g.gy + g.gs);
      ctx.moveTo(g.gx, q);
      ctx.lineTo(g.gx + g.gs, q);
    }
    ctx.stroke();

    if (opt.stars !== false) {
      var stars = (window.GC && window.GC.STARS) || [[3, 3], [3, 11], [7, 7], [11, 3], [11, 11]];
      ctx.fillStyle = opt.star || '#22454f';
      for (var k = 0; k < stars.length; k++) {
        var sx = g.gx + stars[k][1] * c;
        var sy = g.gy + stars[k][0] * c;
        var center = stars[k][0] === 7 && stars[k][1] === 7;
        if (opt.starShape === 'diamond') {
          var d = c * (center ? 0.20 : 0.15);
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(Math.PI / 4);
          ctx.fillRect(-d, -d, d * 2, d * 2);
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(sx, sy, c * (center ? 0.135 : 0.085), 0, TAU);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // ---------------- 荷塘元素 ----------------

  // 荷叶轮廓（带波浪边）
  function leafPath(ctx, cx, cy, r, rot, wave) {
    var n = 84;
    ctx.beginPath();
    for (var i = 0; i <= n; i++) {
      var a = rot + i / n * TAU;
      var rr = r * (1 + (wave == null ? 0.075 : wave) * Math.cos(a * 9 + rot * 3));
      var px = cx + Math.cos(a) * rr;
      var py = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawLeaf(ctx, cx, cy, r, rot, seed, opt) {
    opt = opt || {};
    var alpha = opt.alpha == null ? 1 : opt.alpha;
    ctx.save();
    ctx.globalAlpha *= alpha;

    // 投影
    if (opt.shadow !== false) {
      ctx.save();
      ctx.shadowColor = 'rgba(4, 34, 46, 0.42)';
      ctx.shadowBlur = r * 0.26;
      ctx.shadowOffsetY = r * 0.09;
      ctx.fillStyle = '#237a52';
      leafPath(ctx, cx, cy, r, rot, 0.075);
      ctx.fill();
      ctx.restore();
    }

    var lg = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.34, r * 0.06, cx, cy, r * 1.05);
    lg.addColorStop(0, opt.c0 || '#b0e596');
    lg.addColorStop(0.32, opt.c1 || '#62c07a');
    lg.addColorStop(0.72, opt.c2 || '#31925e');
    lg.addColorStop(1, opt.c3 || '#1c6c4a');
    ctx.fillStyle = lg;
    leafPath(ctx, cx, cy, r, rot, 0.075);
    ctx.fill();

    // 亮边
    ctx.strokeStyle = 'rgba(222, 250, 196, 0.4)';
    ctx.lineWidth = Math.max(0.45, r * 0.045);
    leafPath(ctx, cx, cy, r, rot, 0.075);
    ctx.stroke();

    // 叶脉
    var rnd = mkRnd(seed || 7);
    ctx.save();
    ctx.lineCap = 'round';
    for (var i = 0; i < 10; i++) {
      var a = rot + i / 10 * TAU + (rnd() - 0.5) * 0.16;
      var bend = (i % 2 ? 1 : -1) * 0.2;
      ctx.strokeStyle = 'rgba(20, 94, 58, 0.42)';
      ctx.lineWidth = Math.max(0.45, r * 0.045);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.1, cy + Math.sin(a) * r * 0.1);
      ctx.quadraticCurveTo(
        cx + Math.cos(a + bend) * r * 0.52, cy + Math.sin(a + bend) * r * 0.52,
        cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92
      );
      ctx.stroke();
    }
    // 叶心
    ctx.fillStyle = 'rgba(232, 252, 206, 0.62)';
    ctx.beginPath();
    ctx.arc(cx - r * 0.05, cy - r * 0.06, r * 0.09, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function petalPath(ctx, len, wid) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-wid, -len * 0.32, -wid * 0.86, -len * 0.82, 0, -len);
    ctx.bezierCurveTo(wid * 0.86, -len * 0.82, wid, -len * 0.32, 0, 0);
    ctx.closePath();
  }

  // 荷花：多层花瓣 + 花心
  function drawLotus(ctx, cx, cy, r, rot, seed) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot || 0);

    // 整体投影
    ctx.save();
    ctx.shadowColor = 'rgba(6, 38, 50, 0.4)';
    ctx.shadowBlur = r * 0.34;
    ctx.shadowOffsetY = r * 0.12;
    ctx.fillStyle = '#f6a9c5';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.6, 0, TAU);
    ctx.fill();
    ctx.restore();

    var layers = [
      { n: 8, len: r, wid: r * 0.42, off: 0.12, c0: '#fff8fa', c1: '#fbc2d7', c2: '#ee7fa9' },
      { n: 7, len: r * 0.8, wid: r * 0.36, off: 0.55, c0: '#fffdfd', c1: '#fcd2e1', c2: '#f395b7' },
      { n: 5, len: r * 0.56, wid: r * 0.28, off: 0.2, c0: '#ffffff', c1: '#fde3ec', c2: '#f7adc6' }
    ];
    for (var li = 0; li < layers.length; li++) {
      var L = layers[li];
      for (var i = 0; i < L.n; i++) {
        ctx.save();
        ctx.rotate(L.off + i / L.n * TAU);
        var pg = ctx.createLinearGradient(0, 0, 0, -L.len);
        pg.addColorStop(0, L.c0);
        pg.addColorStop(0.5, L.c1);
        pg.addColorStop(1, L.c2);
        ctx.fillStyle = pg;
        ctx.strokeStyle = 'rgba(226, 122, 158, 0.5)';
        ctx.lineWidth = Math.max(0.4, r * 0.024);
        petalPath(ctx, L.len, L.wid);
        ctx.fill();
        ctx.stroke();
        // 中脉高光
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = Math.max(0.35, r * 0.02);
        ctx.beginPath();
        ctx.moveTo(0, -L.len * 0.16);
        ctx.lineTo(0, -L.len * 0.74);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 花心
    var cg = ctx.createRadialGradient(-r * 0.04, -r * 0.05, 0, 0, 0, r * 0.2);
    cg.addColorStop(0, '#fff6b4');
    cg.addColorStop(0.55, '#f8cf56');
    cg.addColorStop(1, '#d9992b');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.17, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(176, 108, 18, 0.55)';
    for (var k = 0; k < 6; k++) {
      var a = k / 6 * TAU;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.095, Math.sin(a) * r * 0.095, r * 0.028, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // 花苞
  function drawBud(ctx, cx, cy, r, rot) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot || 0);
    ctx.save();
    ctx.shadowColor = 'rgba(6, 38, 50, 0.34)';
    ctx.shadowBlur = r * 0.5;
    ctx.shadowOffsetY = r * 0.15;
    ctx.fillStyle = '#f6aac4';
    ctx.beginPath();
    ctx.ellipse(0, -r * 1.05, r * 0.7, r * 1.05, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    var offs = [-0.42, 0.42, 0];
    for (var i = 0; i < offs.length; i++) {
      ctx.save();
      ctx.rotate(offs[i]);
      var pg = ctx.createLinearGradient(0, 0, 0, -r * 2.1);
      pg.addColorStop(0, '#f4a4c2');
      pg.addColorStop(0.55, '#fbc8da');
      pg.addColorStop(1, '#fdeaf0');
      ctx.fillStyle = pg;
      ctx.strokeStyle = 'rgba(214, 108, 148, 0.55)';
      ctx.lineWidth = Math.max(0.4, r * 0.07);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-r * 0.78, -r * 0.46, -r * 0.62, -r * 1.66, 0, -r * 2.1);
      ctx.bezierCurveTo(r * 0.62, -r * 1.66, r * 0.78, -r * 0.46, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    // 花萼
    ctx.fillStyle = '#3f9a62';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.06, r * 0.52, r * 0.2, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // 飘落花瓣
  function drawPetal(ctx, cx, cy, r, rot, color, alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot || 0);
    ctx.globalAlpha *= (alpha == null ? 1 : alpha);
    ctx.fillStyle = color || '#f9b6cd';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-r * 0.95, -r * 0.35, -r * 0.8, -r * 1.35, 0, -r * 1.65);
    ctx.bezierCurveTo(r * 0.8, -r * 1.35, r * 0.95, -r * 0.35, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(228, 130, 164, 0.45)';
    ctx.lineWidth = Math.max(0.3, r * 0.06);
    ctx.stroke();
    ctx.restore();
  }

  // 小舟（乌篷船）
  function drawBoat(ctx, cx, cy, len, rot) {
    var h = len * 0.3;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot || 0);

    // 水面倒影
    ctx.save();
    ctx.globalAlpha *= 0.32;
    ctx.fillStyle = '#082a40';
    ctx.beginPath();
    ctx.ellipse(0, h * 1.5, len * 0.5, h * 0.42, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    // 船身
    var hg = ctx.createLinearGradient(0, -h * 0.4, 0, h * 0.66);
    hg.addColorStop(0, '#c08a5c');
    hg.addColorStop(0.4, '#8f5c38');
    hg.addColorStop(1, '#5b3520');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-len * 0.53, -h * 0.12);
    ctx.quadraticCurveTo(-len * 0.34, h * 0.66, 0, h * 0.66);
    ctx.quadraticCurveTo(len * 0.34, h * 0.66, len * 0.53, -h * 0.12);
    ctx.quadraticCurveTo(len * 0.3, h * 0.22, 0, h * 0.22);
    ctx.quadraticCurveTo(-len * 0.3, h * 0.22, -len * 0.53, -h * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 30, 16, 0.7)';
    ctx.lineWidth = Math.max(0.45, len * 0.018);
    ctx.stroke();

    // 船舷高光
    ctx.strokeStyle = 'rgba(255, 224, 184, 0.45)';
    ctx.lineWidth = Math.max(0.4, len * 0.014);
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, -h * 0.02);
    ctx.quadraticCurveTo(-len * 0.22, h * 0.26, 0, h * 0.26);
    ctx.quadraticCurveTo(len * 0.22, h * 0.26, len * 0.42, -h * 0.02);
    ctx.stroke();

    // 乌篷
    var cw = len * 0.28;
    var ch = h * 1.15;
    var cg = ctx.createLinearGradient(0, -ch, 0, 0);
    cg.addColorStop(0, '#e0b07c');
    cg.addColorStop(0.5, '#9a653c');
    cg.addColorStop(1, '#67401f');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(-cw, 0);
    ctx.quadraticCurveTo(-cw, -ch * 0.98, 0, -ch * 0.98);
    ctx.quadraticCurveTo(cw, -ch * 0.98, cw, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 30, 16, 0.6)';
    ctx.lineWidth = Math.max(0.4, len * 0.014);
    ctx.stroke();
    // 蓬骨
    ctx.strokeStyle = 'rgba(68, 38, 18, 0.42)';
    ctx.lineWidth = Math.max(0.35, len * 0.01);
    for (var i = -2; i <= 2; i++) {
      var u = i * 0.34;
      var topY = -ch * 0.95 * Math.sqrt(Math.max(0.06, 1 - u * u));
      ctx.beginPath();
      ctx.moveTo(u * cw * 0.6, topY);
      ctx.quadraticCurveTo(u * cw * 0.86, -ch * 0.4, u * cw, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 水面星芒
  function drawSparkle(ctx, x, y, r, a) {
    ctx.save();
    ctx.globalAlpha *= a == null ? 1 : a;
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.38, 'rgba(206, 246, 255, 0.55)');
    g.addColorStop(1, 'rgba(180, 240, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = Math.max(0.4, r * 0.15);
    ctx.beginPath();
    ctx.moveTo(x - r * 1.5, y);
    ctx.lineTo(x + r * 1.5, y);
    ctx.moveTo(x, y - r * 1.5);
    ctx.lineTo(x, y + r * 1.5);
    ctx.stroke();
    ctx.restore();
  }

  // 棋盘中央的淡雅莲花暗纹
  function drawSeal(ctx, cx, cy, r, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(0.9, r * 0.042);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = Math.max(0.6, r * 0.022);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.86, 0, TAU);
    ctx.stroke();
    for (var i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate(i / 8 * TAU);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.14);
      ctx.bezierCurveTo(-r * 0.2, -r * 0.3, -r * 0.15, -r * 0.64, 0, -r * 0.78);
      ctx.bezierCurveTo(r * 0.15, -r * 0.64, r * 0.2, -r * 0.3, 0, -r * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.12, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // ---------------- 荷塘月色 ----------------

  function paintHetang(ctx, x, y, side, skin, g) {
    var c = g.cell;
    var gx = g.gx, gy = g.gy, gs = g.gs;
    var rnd = mkRnd(20261);

    ctx.save();

    // 池水底板
    ctx.save();
    ctx.shadowColor = 'rgba(6, 40, 60, 0.5)';
    ctx.shadowBlur = side * 0.05;
    ctx.shadowOffsetY = side * 0.014;
    roundRect(ctx, x, y, side, side, side * 0.04);
    ctx.fillStyle = '#155a86';
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRect(ctx, x, y, side, side, side * 0.04);
    ctx.clip();

    // 池水渐变
    var wg = ctx.createLinearGradient(x, y, x + side * 0.55, y + side);
    wg.addColorStop(0, '#3396bd');
    wg.addColorStop(0.42, '#1f77a2');
    wg.addColorStop(1, '#0b3d66');
    ctx.fillStyle = wg;
    ctx.fillRect(x, y, side, side);

    // 水面亮斑（左中偏下，如视频中的亮水区）
    var rad = ctx.createRadialGradient(x + side * 0.2, y + side * 0.62, 0, x + side * 0.2, y + side * 0.62, side * 0.62);
    rad.addColorStop(0, 'rgba(150, 232, 244, 0.46)');
    rad.addColorStop(0.5, 'rgba(88, 196, 220, 0.16)');
    rad.addColorStop(1, 'rgba(16, 84, 124, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(x, y, side, side);

    // 深色水影
    var darks = [
      [x + side * 0.92, y + side * 0.08, side * 0.34],
      [x + side * 0.05, y + side * 0.06, side * 0.3],
      [x + side * 0.96, y + side * 0.78, side * 0.32],
      [x + side * 0.5, y + side * 0.98, side * 0.34]
    ];
    for (var di = 0; di < darks.length; di++) {
      var dg = ctx.createRadialGradient(darks[di][0], darks[di][1], 0, darks[di][0], darks[di][1], darks[di][2]);
      dg.addColorStop(0, 'rgba(6, 42, 72, 0.42)');
      dg.addColorStop(1, 'rgba(6, 42, 72, 0)');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(darks[di][0], darks[di][1], darks[di][2], 0, TAU);
      ctx.fill();
    }

    // 水下远处的大荷叶剪影（虚化，位于棋盘之后）
    function softLeaf(lx, ly, r, a, rot) {
      ctx.save();
      ctx.globalAlpha = a;
      var lg = ctx.createRadialGradient(lx - r * 0.25, ly - r * 0.3, r * 0.1, lx, ly, r);
      lg.addColorStop(0, '#2f9480');
      lg.addColorStop(1, '#0f4c65');
      ctx.fillStyle = lg;
      leafPath(ctx, lx, ly, r, rot, 0.09);
      ctx.fill();
      ctx.restore();
    }
    softLeaf(x + side * 0.07, y + side * 0.10, side * 0.17, 0.62, 0.6);
    softLeaf(x + side * 0.03, y + side * 0.52, side * 0.12, 0.5, 2.1);
    softLeaf(x + side * 0.97, y + side * 0.28, side * 0.14, 0.55, 1.3);
    softLeaf(x + side * 0.94, y + side * 0.86, side * 0.14, 0.55, 0.2);
    softLeaf(x + side * 0.22, y + side * 0.97, side * 0.14, 0.6, 1.7);
    softLeaf(x + side * 0.74, y + side * 0.03, side * 0.1, 0.45, 0.9);

    // 水波光纹
    ctx.save();
    ctx.lineCap = 'round';
    for (var i = 0; i < 30; i++) {
      var px = x + rnd() * side;
      var py = y + rnd() * side;
      var len = side * (0.05 + rnd() * 0.14);
      var ang = -0.5 + rnd() * 0.95;
      ctx.strokeStyle = 'rgba(196, 246, 255, ' + (0.05 + rnd() * 0.11).toFixed(3) + ')';
      ctx.lineWidth = Math.max(0.6, c * (0.03 + rnd() * 0.05));
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(
        px + Math.cos(ang) * len * 0.5 + side * 0.018, py + Math.sin(ang) * len * 0.5 - side * 0.014,
        px + Math.cos(ang) * len, py + Math.sin(ang) * len
      );
      ctx.stroke();
    }
    ctx.restore();

    // 水面涟漪
    ctx.save();
    ctx.strokeStyle = 'rgba(214, 250, 255, 0.16)';
    for (var ri = 0; ri < 4; ri++) {
      ctx.lineWidth = Math.max(0.5, c * 0.04);
      ctx.beginPath();
      ctx.ellipse(x + side * (0.12 + ri * 0.07), y + side * (0.7 + ri * 0.06), c * (1.2 + ri * 0.7), c * (0.42 + ri * 0.24), -0.18, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();

    // 水面星点
    for (var sp = 0; sp < 46; sp++) {
      var sx = x + rnd() * side;
      var sy = y + rnd() * side;
      var sr = Math.max(0.7, c * (0.06 + rnd() * 0.09));
      ctx.fillStyle = 'rgba(232, 252, 255, ' + (0.18 + rnd() * 0.6).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, TAU);
      ctx.fill();
    }
    drawSparkle(ctx, x + side * 0.12, y + side * 0.46, c * 0.62, 0.85);
    drawSparkle(ctx, x + side * 0.86, y + side * 0.62, c * 0.5, 0.7);
    drawSparkle(ctx, x + side * 0.3, y + side * 0.9, c * 0.46, 0.65);
    drawSparkle(ctx, x + side * 0.72, y + side * 0.2, c * 0.4, 0.55);

    // 玉质棋盘外框（象牙粉边）
    var gl = gx - c * 1.0, gt = gy - c * 1.0, gw = gs + c * 2.0;
    var pl = gl - c * 0.95, pt = gt - c * 0.95, pw = gw + c * 1.9;

    ctx.save();
    ctx.shadowColor = 'rgba(6, 36, 54, 0.55)';
    ctx.shadowBlur = c * 0.8;
    ctx.shadowOffsetY = c * 0.24;
    roundRect(ctx, pl, pt, pw, pw, c * 0.66);
    var fg = ctx.createLinearGradient(pl, pt, pl + pw, pt + pw);
    fg.addColorStop(0, '#fffdf9');
    fg.addColorStop(0.32, '#fcf3e7');
    fg.addColorStop(0.68, '#f4dfd2');
    fg.addColorStop(1, '#e5c2b6');
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.restore();

    // 外框倒角高光与阴影
    ctx.save();
    roundRect(ctx, pl, pt, pw, pw, c * 0.66);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = Math.max(0.8, c * 0.075);
    ctx.stroke();
    roundRect(ctx, pl + c * 0.1, pt + c * 0.1, pw - c * 0.2, pw - c * 0.2, c * 0.58);
    ctx.strokeStyle = 'rgba(198, 148, 128, 0.42)';
    ctx.lineWidth = Math.max(0.6, c * 0.05);
    ctx.stroke();
    roundRect(ctx, gl - c * 0.12, gt - c * 0.12, gw + c * 0.24, gw + c * 0.24, c * 0.52);
    ctx.strokeStyle = 'rgba(238, 170, 176, 0.9)';
    ctx.lineWidth = Math.max(0.7, c * 0.075);
    ctx.stroke();
    ctx.restore();

    // 青玉棋盘面板
    ctx.save();
    roundRect(ctx, gl, gt, gw, gw, c * 0.46);
    ctx.clip();
    var gg = ctx.createLinearGradient(gl, gt, gl + gw, gt + gw);
    gg.addColorStop(0, '#dff2f1');
    gg.addColorStop(0.34, '#ecf8f7');
    gg.addColorStop(0.68, '#d5edee');
    gg.addColorStop(1, '#c2e2e8');
    ctx.fillStyle = gg;
    ctx.fillRect(gl, gt, gw, gw);

    // 斜向反光带
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(gl + gw * 0.5, gt + gw * 0.5);
    ctx.rotate(-0.62);
    var band = ctx.createLinearGradient(-gw * 0.6, 0, gw * 0.6, 0);
    band.addColorStop(0, 'rgba(255,255,255,0)');
    band.addColorStop(0.44, 'rgba(255,255,255,0)');
    band.addColorStop(0.5, 'rgba(255,255,255,0.22)');
    band.addColorStop(0.56, 'rgba(255,255,255,0.05)');
    band.addColorStop(0.72, 'rgba(255,255,255,0)');
    ctx.fillStyle = band;
    ctx.fillRect(-gw, -gw, gw * 2, gw * 2);
    ctx.restore();

    // 中央淡莲暗纹
    drawSeal(ctx, gx + gs / 2, gy + gs / 2, gs * 0.29, 'rgba(72, 138, 150, 0.11)');

    // 边缘内阴影
    var vg = ctx.createLinearGradient(gl, gt, gl, gt + gw);
    vg.addColorStop(0, 'rgba(140, 194, 204, 0.3)');
    vg.addColorStop(0.1, 'rgba(140, 194, 204, 0)');
    vg.addColorStop(0.9, 'rgba(110, 172, 188, 0)');
    vg.addColorStop(1, 'rgba(110, 172, 188, 0.24)');
    ctx.fillStyle = vg;
    ctx.fillRect(gl, gt, gw, gw);
    ctx.restore();

    // 网格
    drawGrid(ctx, g, {
      line: 'rgba(42, 86, 98, 0.86)',
      lw: Math.max(0.85, c * 0.048),
      star: 'rgba(32, 68, 80, 0.95)'
    });

    // ---------------- 前景荷叶 / 荷花 / 小舟 ----------------
    var L = pl, T = pt, R = pl + pw, B = pt + pw;

    // 左上角
    drawLeaf(ctx, x + 0.95 * c, y + 1.15 * c, 1.55 * c, 0.5, 11);
    drawLeaf(ctx, x + 2.95 * c, y + 0.62 * c, 0.95 * c, 1.4, 12);
    drawLotus(ctx, x + 1.2 * c, y + 2.95 * c, 1.0 * c, 0.3, 13);
    drawBud(ctx, x + 3.85 * c, y + 0.6 * c, 0.42 * c, 0.9);

    // 左侧中段
    drawLeaf(ctx, x + 0.9 * c, y + side * 0.4, 1.22 * c, 2.2, 21);
    drawLotus(ctx, x + 1.05 * c, y + side * 0.5, 1.02 * c, 1.1, 22);

    // 左下角
    drawLeaf(ctx, x + 1.45 * c, y + side - 1.45 * c, 1.9 * c, 0.2, 31);
    drawLotus(ctx, x + 1.25 * c, y + side - 3.15 * c, 1.28 * c, 0.7, 32);
    drawBud(ctx, x + 3.3 * c, y + side - 0.78 * c, 0.5 * c, -0.4);
    drawLeaf(ctx, x + 4.15 * c, y + side - 0.7 * c, 0.98 * c, 1.0, 33);

    // 底边中段
    drawLeaf(ctx, x + side * 0.52, y + side - 0.62 * c, 1.02 * c, 0.4, 41);
    drawPetal(ctx, x + side * 0.4, y + side - 0.55 * c, 0.42 * c, 0.5, '#f9bcd2');
    drawPetal(ctx, x + side * 0.44, y + side - 0.42 * c, 0.3 * c, 1.9, '#fdd3e1');
    drawBud(ctx, x + side * 0.66, y + side - 0.55 * c, 0.44 * c, 0.3);

    // 右下角：荷叶 + 小舟
    drawLeaf(ctx, x + side - 3.75 * c, y + side - 0.68 * c, 1.38 * c, 2.6, 51);
    drawBoat(ctx, x + side - 1.95 * c, y + side - 0.98 * c, 3.5 * c, -0.2);

    // 右上角
    drawLeaf(ctx, x + side - 1.1 * c, y + 1.15 * c, 1.5 * c, 1.9, 61);
    drawLotus(ctx, x + side - 1.85 * c, y + 2.35 * c, 1.22 * c, 0.2, 62);
    drawLotus(ctx, x + side - 0.98 * c, y + 0.92 * c, 0.9 * c, 0.8, 63);
    drawBud(ctx, x + side - 3.3 * c, y + 0.6 * c, 0.44 * c, 0.4);

    // 右侧中段
    drawLeaf(ctx, x + side - 1.0 * c, y + side * 0.47, 1.28 * c, 0.9, 71);
    drawLotus(ctx, x + side - 1.15 * c, y + side * 0.575, 1.12 * c, 0.5, 72);

    // 飘落花瓣
    drawPetal(ctx, x + side * 0.16, y + side * 0.33, 0.34 * c, 2.2, '#fbc4d8', 0.95);
    drawPetal(ctx, x + side * 0.86, y + side * 0.36, 0.3 * c, 0.9, '#fbd0e0', 0.9);
    drawPetal(ctx, x + side * 0.76, y + side * 0.93, 0.34 * c, 1.3, '#f9bcd2', 0.95);

    ctx.restore(); // clip
    ctx.restore(); // save
  }

  // ---------------- 花影轻语 ----------------

  function paintHuaying(ctx, x, y, side, skin, g) {
    var c = g.cell;
    var gx = g.gx, gy = g.gy, gs = g.gs;
    var rnd = mkRnd(7719);

    ctx.save();
    ctx.save();
    ctx.shadowColor = 'rgba(110, 96, 130, 0.4)';
    ctx.shadowBlur = side * 0.05;
    ctx.shadowOffsetY = side * 0.014;
    roundRect(ctx, x, y, side, side, side * 0.04);
    ctx.fillStyle = '#efe7f0';
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRect(ctx, x, y, side, side, side * 0.04);
    ctx.clip();

    // 粉彩晕染底
    var bg = ctx.createLinearGradient(x, y, x + side, y + side);
    bg.addColorStop(0, '#e9e4f2');
    bg.addColorStop(0.35, '#f7e6ee');
    bg.addColorStop(0.68, '#e4f1ec');
    bg.addColorStop(1, '#f2e6f3');
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, side, side);

    var blobs = [
      ['rgba(246, 198, 222, 0.55)', 0.15, 0.15, 0.3], ['rgba(206, 188, 236, 0.5)', 0.88, 0.12, 0.32],
      ['rgba(180, 226, 236, 0.55)', 0.08, 0.78, 0.32], ['rgba(250, 224, 190, 0.5)', 0.85, 0.85, 0.28],
      ['rgba(200, 236, 214, 0.5)', 0.55, 0.5, 0.34], ['rgba(244, 208, 228, 0.4)', 0.5, 0.05, 0.2],
      ['rgba(226, 214, 246, 0.45)', 0.95, 0.52, 0.26]
    ];
    for (var i = 0; i < blobs.length; i++) {
      var bx = x + side * blobs[i][1];
      var by = y + side * blobs[i][2];
      var br = side * blobs[i][3];
      var bgr = ctx.createRadialGradient(bx, by, 0, bx, by, br);
      bgr.addColorStop(0, blobs[i][0]);
      bgr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = bgr;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, TAU);
      ctx.fill();
    }

    // 水彩花叶底纹
    function washFlower(fx, fy, fr, rot, col, col2) {
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(rot);
      for (var k = 0; k < 6; k++) {
        ctx.save();
        ctx.rotate(k / 6 * TAU + 0.3);
        var fg2 = ctx.createRadialGradient(0, -fr * 0.25, fr * 0.05, 0, -fr * 0.6, fr * 0.76);
        fg2.addColorStop(0, col);
        fg2.addColorStop(1, col2 || 'rgba(255,255,255,0.04)');
        ctx.fillStyle = fg2;
        ctx.beginPath();
        ctx.ellipse(0, -fr * 0.6, fr * 0.34, fr * 0.58, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(255, 246, 212, 0.75)';
      ctx.beginPath();
      ctx.arc(0, 0, fr * 0.22, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    washFlower(x + side * 0.1, y + side * 0.12, side * 0.075, 0.3, 'rgba(248, 196, 220, 0.62)');
    washFlower(x + side * 0.88, y + side * 0.1, side * 0.06, 1.1, 'rgba(214, 198, 240, 0.62)');
    washFlower(x + side * 0.06, y + side * 0.86, side * 0.08, 0.8, 'rgba(250, 206, 226, 0.62)');
    washFlower(x + side * 0.9, y + side * 0.88, side * 0.07, 1.7, 'rgba(248, 214, 190, 0.62)');
    washFlower(x + side * 0.92, y + side * 0.42, side * 0.05, 0.4, 'rgba(196, 228, 238, 0.62)');
    washFlower(x + side * 0.08, y + side * 0.5, side * 0.055, 2.1, 'rgba(210, 232, 212, 0.62)');

    // 叶片水彩笔触
    function washLeaf(lx, ly, r, rot, col) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(r * 0.5, -r * 0.5, 0, -r);
      ctx.quadraticCurveTo(-r * 0.5, -r * 0.5, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    washLeaf(x + side * 0.16, y + side * 0.22, side * 0.12, 0.7, 'rgba(168, 210, 186, 0.55)');
    washLeaf(x + side * 0.82, y + side * 0.2, side * 0.1, -0.5, 'rgba(160, 206, 196, 0.55)');
    washLeaf(x + side * 0.15, y + side * 0.8, side * 0.12, 2.3, 'rgba(164, 204, 196, 0.55)');
    washLeaf(x + side * 0.84, y + side * 0.78, side * 0.11, -2.4, 'rgba(176, 212, 190, 0.55)');
    washLeaf(x + side * 0.94, y + side * 0.62, side * 0.09, 2.9, 'rgba(190, 202, 232, 0.5)');
    washLeaf(x + side * 0.06, y + side * 0.4, side * 0.09, 0.6, 'rgba(240, 200, 214, 0.5)');

    // 细碎花点
    for (var d = 0; d < 70; d++) {
      var px = x + rnd() * side;
      var py = y + rnd() * side;
      var pr = Math.max(0.8, c * (0.05 + rnd() * 0.08));
      var cols = ['rgba(255,255,255,0.68)', 'rgba(250,196,220,0.62)', 'rgba(206,190,238,0.55)', 'rgba(168,222,214,0.55)'];
      ctx.fillStyle = cols[Math.floor(rnd() * cols.length)];
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, TAU);
      ctx.fill();
    }

    // 棋盘面板（奶金雕花边 + 浅青玉面）
    var gl = gx - c * 1.0, gt = gy - c * 1.0, gw = gs + c * 2.0;
    var pl = gl - c * 0.95, pt = gt - c * 0.95, pw = gw + c * 1.9;

    ctx.save();
    ctx.shadowColor = 'rgba(110, 92, 120, 0.42)';
    ctx.shadowBlur = c * 0.8;
    ctx.shadowOffsetY = c * 0.24;
    roundRect(ctx, pl, pt, pw, pw, c * 0.7);
    var fg = ctx.createLinearGradient(pl, pt, pl + pw, pt + pw);
    fg.addColorStop(0, '#fffbf0');
    fg.addColorStop(0.35, '#fbf0dc');
    fg.addColorStop(0.7, '#f4e4c8');
    fg.addColorStop(1, '#e8d2b0');
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.restore();

    // 金线 + 花角
    ctx.save();
    roundRect(ctx, pl, pt, pw, pw, c * 0.7);
    ctx.strokeStyle = 'rgba(214, 178, 118, 0.9)';
    ctx.lineWidth = Math.max(0.7, c * 0.06);
    ctx.stroke();
    roundRect(ctx, pl + c * 0.14, pt + c * 0.14, pw - c * 0.28, pw - c * 0.28, c * 0.58);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = Math.max(0.6, c * 0.05);
    ctx.stroke();
    // 四角花饰
    function cornerFlourish(cx, cy, sx, sy) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sx, sy);
      ctx.strokeStyle = 'rgba(204, 166, 108, 0.95)';
      ctx.lineWidth = Math.max(0.6, c * 0.055);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(c * 0.66, c * 0.66, c * 0.46, Math.PI, Math.PI * 1.5);
      ctx.stroke();
      for (var k = 0; k < 5; k++) {
        ctx.save();
        ctx.translate(c * 0.64, c * 0.64);
        ctx.rotate(k / 5 * TAU);
        var pg = ctx.createLinearGradient(0, 0, 0, -c * 0.34);
        pg.addColorStop(0, '#e9cda0');
        pg.addColorStop(1, '#c79a5e');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.ellipse(0, -c * 0.2, c * 0.1, c * 0.17, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(255, 250, 230, 0.98)';
      ctx.beginPath();
      ctx.arc(c * 0.64, c * 0.64, c * 0.085, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    cornerFlourish(pl, pt, 1, 1);
    cornerFlourish(pl + pw, pt, -1, 1);
    cornerFlourish(pl, pt + pw, 1, -1);
    cornerFlourish(pl + pw, pt + pw, -1, -1);

    roundRect(ctx, gl - c * 0.1, gt - c * 0.1, gw + c * 0.2, gw + c * 0.2, c * 0.5);
    ctx.strokeStyle = 'rgba(214, 184, 132, 0.75)';
    ctx.lineWidth = Math.max(0.6, c * 0.055);
    ctx.stroke();
    ctx.restore();

    // 浅青玉面
    ctx.save();
    roundRect(ctx, gl, gt, gw, gw, c * 0.46);
    ctx.clip();
    var gg = ctx.createLinearGradient(gl, gt, gl + gw, gt + gw);
    gg.addColorStop(0, '#eaf6f6');
    gg.addColorStop(0.4, '#f3fbfa');
    gg.addColorStop(0.72, '#ddeff0');
    gg.addColorStop(1, '#cfe7ec');
    ctx.fillStyle = gg;
    ctx.fillRect(gl, gt, gw, gw);

    // 角落淡花枝水印
    function branchWatermark(ox, oy, sx, sy) {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(sx, sy);
      ctx.strokeStyle = 'rgba(150, 170, 190, 0.22)';
      ctx.lineWidth = Math.max(0.7, c * 0.06);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(gw * 0.16, -gw * 0.04, gw * 0.3, -gw * 0.18);
      ctx.stroke();
      ctx.fillStyle = 'rgba(232, 160, 190, 0.24)';
      var pts = [[0.1, -0.02], [0.18, -0.08], [0.26, -0.14], [0.14, -0.12], [0.22, -0.05]];
      for (var k = 0; k < pts.length; k++) {
        ctx.save();
        ctx.translate(gw * pts[k][0], gw * pts[k][1]);
        ctx.rotate(k * 0.9);
        for (var j = 0; j < 5; j++) {
          ctx.save();
          ctx.rotate(j / 5 * TAU);
          ctx.beginPath();
          ctx.ellipse(0, -gw * 0.022, gw * 0.012, gw * 0.022, 0, 0, TAU);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }
      ctx.restore();
    }
    branchWatermark(gl, gt + gw, 1, 1);
    branchWatermark(gl + gw, gt, -1, -1);
    branchWatermark(gl + gw, gt + gw, -1, 1);

    // 斜向柔光
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(gl + gw * 0.5, gt + gw * 0.5);
    ctx.rotate(-0.6);
    var band = ctx.createLinearGradient(-gw * 0.6, 0, gw * 0.6, 0);
    band.addColorStop(0, 'rgba(255,255,255,0)');
    band.addColorStop(0.45, 'rgba(255,255,255,0)');
    band.addColorStop(0.52, 'rgba(255,255,255,0.2)');
    band.addColorStop(0.6, 'rgba(255,255,255,0)');
    ctx.fillStyle = band;
    ctx.fillRect(-gw, -gw, gw * 2, gw * 2);
    ctx.restore();

    // 边缘内阴影
    var vg = ctx.createLinearGradient(gl, gt, gl, gt + gw);
    vg.addColorStop(0, 'rgba(150, 190, 200, 0.26)');
    vg.addColorStop(0.1, 'rgba(150, 190, 200, 0)');
    vg.addColorStop(0.9, 'rgba(120, 170, 184, 0)');
    vg.addColorStop(1, 'rgba(120, 170, 184, 0.22)');
    ctx.fillStyle = vg;
    ctx.fillRect(gl, gt, gw, gw);
    ctx.restore();

    drawGrid(ctx, g, {
      line: 'rgba(96, 122, 132, 0.78)',
      lw: Math.max(0.8, c * 0.048),
      star: 'rgba(88, 112, 122, 0.9)'
    });

    // 飘落花瓣压边
    drawPetal(ctx, pl + c * 0.5, pt + c * 0.42, 0.42 * c, 0.8, '#f9c3d8', 0.95);
    drawPetal(ctx, pl + pw - c * 0.35, pt + pw - c * 0.35, 0.44 * c, 2.4, '#fbd2e0');
    drawPetal(ctx, pl + pw - c * 0.4, pt + c * 0.5, 0.34 * c, 3.5, '#f7b9d0', 0.9);

    ctx.restore(); // clip
    ctx.restore();
  }

  // ---------------- 红木墨韵 ----------------

  function paintHongmu(ctx, x, y, side, skin, g) {
    var c = g.cell;
    var gx = g.gx, gy = g.gy, gs = g.gs;

    ctx.save();
    // 红木底板
    ctx.save();
    ctx.shadowColor = 'rgba(28, 6, 4, 0.55)';
    ctx.shadowBlur = side * 0.045;
    ctx.shadowOffsetY = side * 0.012;
    roundRect(ctx, x, y, side, side, side * 0.035);
    var bg = ctx.createLinearGradient(x, y, x + side, y + side);
    bg.addColorStop(0, '#8c3b34');
    bg.addColorStop(0.45, '#6f2b27');
    bg.addColorStop(1, '#561f1e');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.restore();

    // 木纹
    ctx.save();
    roundRect(ctx, x, y, side, side, side * 0.035);
    ctx.clip();
    for (var i = 0; i < 46; i++) {
      var yy = y + (i + 0.5) / 46 * side;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 176, 152, 0.07)' : 'rgba(38, 8, 8, 0.15)';
      ctx.lineWidth = Math.max(0.6, c * 0.04);
      ctx.beginPath();
      ctx.moveTo(x, yy);
      ctx.bezierCurveTo(
        x + side * 0.3, yy + Math.sin(i * 1.3) * c * 0.12,
        x + side * 0.68, yy - Math.cos(i * 1.7) * c * 0.12,
        x + side, yy
      );
      ctx.stroke();
    }
    var hl = ctx.createRadialGradient(x + side * 0.4, y + side * 0.36, 0, x + side * 0.4, y + side * 0.36, side * 0.72);
    hl.addColorStop(0, 'rgba(255, 152, 122, 0.2)');
    hl.addColorStop(1, 'rgba(255, 152, 122, 0)');
    ctx.fillStyle = hl;
    ctx.fillRect(x, y, side, side);
    ctx.restore();

    // 铜金边框
    var gi = 0.5 * c;
    var wl = gx - gi, wt = gy - gi, ws = gs + gi * 2;
    var fb = (side - ws) / 2;
    var fr = fb * 0.42;
    ctx.save();
    roundRect(ctx, x + fr * 0.5, y + fr * 0.5, side - fr, side - fr, side * 0.03);
    var fgr = ctx.createLinearGradient(x, y, x + side, y + side);
    fgr.addColorStop(0, '#e6c488');
    fgr.addColorStop(0.28, '#b8915a');
    fgr.addColorStop(0.62, '#8a683c');
    fgr.addColorStop(0.85, '#b28c54');
    fgr.addColorStop(1, '#d8b477');
    ctx.fillStyle = fgr;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 236, 196, 0.5)';
    ctx.lineWidth = Math.max(0.7, c * 0.045);
    ctx.stroke();

    // 凹槽（棋盘内面）
    roundRect(ctx, wl, wt, ws, ws, c * 0.42);
    var wg = ctx.createLinearGradient(wl, wt, wl + ws, wt + ws);
    wg.addColorStop(0, '#4c1a1a');
    wg.addColorStop(0.5, '#6d2a26');
    wg.addColorStop(1, '#853431');
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(28, 8, 6, 0.68)';
    ctx.lineWidth = Math.max(0.8, c * 0.07);
    ctx.stroke();
    roundRect(ctx, wl + c * 0.08, wt + c * 0.08, ws - c * 0.16, ws - c * 0.16, c * 0.36);
    ctx.strokeStyle = 'rgba(238, 196, 156, 0.2)';
    ctx.lineWidth = Math.max(0.6, c * 0.04);
    ctx.stroke();
    ctx.restore();

    // 四角铜饰
    function cornerBracket(cx, cy, sx, sy) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sx, sy);
      var s = Math.max(c * 2.5, fb * 2.1);
      var t = Math.max(c * 0.5, fb * 0.5);
      var g2 = ctx.createLinearGradient(0, 0, s, s);
      g2.addColorStop(0, '#f0d196');
      g2.addColorStop(0.45, '#b08a52');
      g2.addColorStop(1, '#7d5c34');
      ctx.shadowColor = 'rgba(20, 4, 2, 0.55)';
      ctx.shadowBlur = c * 0.22;
      ctx.shadowOffsetY = c * 0.06;
      ctx.fillStyle = g2;
      ctx.strokeStyle = 'rgba(48, 28, 10, 0.75)';
      ctx.lineWidth = Math.max(0.6, c * 0.045);
      ctx.beginPath();
      ctx.moveTo(0, s);
      ctx.lineTo(0, t * 0.55);
      ctx.quadraticCurveTo(0, 0, t * 0.55, 0);
      ctx.lineTo(s, 0);
      ctx.lineTo(s, t);
      ctx.lineTo(t * 1.35, t);
      ctx.lineTo(t * 1.35, s - t * 0.6);
      ctx.quadraticCurveTo(t * 1.35, s, t * 0.62, s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 卷草纹
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(255, 238, 198, 0.55)';
      ctx.lineWidth = Math.max(0.5, c * 0.04);
      ctx.beginPath();
      ctx.arc(t * 0.9, t * 0.9, t * 0.42, Math.PI * 0.9, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(t * 0.7, t * 2.2, t * 0.36, -0.4, Math.PI * 0.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(t * 2.2, t * 0.7, t * 0.36, Math.PI * 0.1, Math.PI * 1.4);
      ctx.stroke();
      ctx.restore();
    }
    cornerBracket(x + fr * 0.6, y + fr * 0.6, 1, 1);
    cornerBracket(x + side - fr * 0.6, y + fr * 0.6, -1, 1);
    cornerBracket(x + fr * 0.6, y + side - fr * 0.6, 1, -1);
    cornerBracket(x + side - fr * 0.6, y + side - fr * 0.6, -1, -1);

    // 网格与菱形星位
    drawGrid(ctx, g, {
      line: 'rgba(236, 204, 172, 0.72)',
      lw: Math.max(0.85, c * 0.055),
      star: '#f2d9b2',
      starShape: 'diamond'
    });
    ctx.restore();
  }

  // ---------------- 竹影清风 ----------------

  function leafShape(ctx, len, wid) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -wid, len, 0);
    ctx.quadraticCurveTo(len * 0.5, wid, 0, 0);
    ctx.closePath();
  }

  function bambooShadow(ctx, ox, oy, size, rot) {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(122, 138, 96, 0.2)';
    // 竹枝
    ctx.strokeStyle = 'rgba(122, 138, 96, 0.22)';
    ctx.lineWidth = Math.max(0.8, size * 0.022);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(size * 0.5, -size * 0.1, size, -size * 0.42);
    ctx.stroke();
    // 竹叶
    var leaves = [
      [size * 0.32, -size * 0.05, size * 0.62, size * 0.1, -0.35],
      [size * 0.5, -size * 0.16, size * 0.7, size * 0.11, -0.75],
      [size * 0.68, -size * 0.26, size * 0.6, size * 0.1, -1.1],
      [size * 0.42, -size * 0.1, size * 0.5, size * 0.085, 0.25],
      [size * 0.8, -size * 0.34, size * 0.48, size * 0.08, -0.5]
    ];
    for (var i = 0; i < leaves.length; i++) {
      var L = leaves[i];
      ctx.save();
      ctx.translate(L[0], L[1]);
      ctx.rotate(L[4]);
      leafShape(ctx, L[2], L[3]);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function paintZhuying(ctx, x, y, side, skin, g) {
    var c = g.cell;
    var gx = g.gx, gy = g.gy, gs = g.gs;

    ctx.save();
    // 竹青外框
    ctx.save();
    ctx.shadowColor = 'rgba(16, 36, 28, 0.5)';
    ctx.shadowBlur = side * 0.045;
    ctx.shadowOffsetY = side * 0.012;
    roundRect(ctx, x, y, side, side, side * 0.03);
    var bg = ctx.createLinearGradient(x, y, x + side, y + side);
    bg.addColorStop(0, '#4a7d61');
    bg.addColorStop(0.45, '#366250');
    bg.addColorStop(1, '#234538');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.restore();

    var fb = (g.pad) - c * 0.45;
    // 纸面
    var px = x + fb, py = y + fb, pw = side - fb * 2;
    ctx.save();
    roundRect(ctx, px, py, pw, pw, c * 0.3);
    var pg = ctx.createLinearGradient(px, py, px + pw, py + pw);
    pg.addColorStop(0, '#fbf8ee');
    pg.addColorStop(0.5, '#f5f1e3');
    pg.addColorStop(1, '#ebe5d2');
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRect(ctx, px, py, pw, pw, c * 0.3);
    ctx.clip();

    // 纸面内阴影
    ctx.save();
    ctx.shadowColor = 'rgba(40, 56, 40, 0.4)';
    ctx.shadowBlur = c * 0.5;
    ctx.lineWidth = c * 0.2;
    ctx.strokeStyle = 'rgba(40, 56, 40, 0.18)';
    roundRect(ctx, px, py, pw, pw, c * 0.3);
    ctx.stroke();
    ctx.restore();

    // 竹影
    bambooShadow(ctx, px + pw * 0.72, py + pw * 0.16, pw * 0.42, 0.25);
    bambooShadow(ctx, px + pw * 0.98, py + pw * 0.78, pw * 0.34, -2.3);
    bambooShadow(ctx, px + pw * 0.1, py + pw * 0.95, pw * 0.3, 0.9);
    bambooShadow(ctx, px + pw * 0.12, py + pw * 0.3, pw * 0.24, 2.6);

    // 纸纤维
    var rnd = mkRnd(5512);
    for (var i = 0; i < 60; i++) {
      var sx = px + rnd() * pw;
      var sy = py + rnd() * pw;
      ctx.strokeStyle = 'rgba(140, 130, 104, ' + (0.04 + rnd() * 0.06).toFixed(3) + ')';
      ctx.lineWidth = Math.max(0.4, c * 0.02);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (rnd() - 0.5) * c * 1.6, sy + (rnd() - 0.5) * c * 0.5);
      ctx.stroke();
    }
    ctx.restore();

    // 框内倒角线
    ctx.save();
    roundRect(ctx, px, py, pw, pw, c * 0.3);
    ctx.strokeStyle = 'rgba(24, 48, 38, 0.75)';
    ctx.lineWidth = Math.max(0.9, c * 0.08);
    ctx.stroke();
    roundRect(ctx, px + c * 0.12, py + c * 0.12, pw - c * 0.24, pw - c * 0.24, c * 0.24);
    ctx.strokeStyle = 'rgba(196, 224, 196, 0.32)';
    ctx.lineWidth = Math.max(0.6, c * 0.045);
    ctx.stroke();
    // 外框高光
    roundRect(ctx, x + c * 0.08, y + c * 0.08, side - c * 0.16, side - c * 0.16, side * 0.028);
    ctx.strokeStyle = 'rgba(210, 236, 206, 0.33)';
    ctx.lineWidth = Math.max(0.7, c * 0.05);
    ctx.stroke();

    // 框边中点圆钉
    ctx.fillStyle = 'rgba(214, 234, 206, 0.7)';
    var mid = fb / 2 + c * 0.02;
    var dots = [
      [x + side / 2, y + mid], [x + side / 2, y + side - mid],
      [x + mid, y + side / 2], [x + side - mid, y + side / 2]
    ];
    for (var k = 0; k < dots.length; k++) {
      ctx.beginPath();
      ctx.arc(dots[k][0], dots[k][1], Math.max(1, c * 0.09), 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    drawGrid(ctx, g, {
      line: 'rgba(122, 116, 98, 0.72)',
      lw: Math.max(0.85, c * 0.045),
      star: 'rgba(44, 84, 68, 0.95)'
    });
    ctx.restore();
  }

  // ---------------- 动态层：逐帧叠加的小动效 ----------------
  // 静态底图缓存到离屏画布，这里只画少量“会动”的细节：流光、飘瓣、水光、浮尘、萤火

  function liveGeom(x, y, side, g) {
    var c = g.cell, gs = g.gs;
    return { c: c, gs: gs, gx: g.gx, gy: g.gy, gl: g.gx - c, gt: g.gy - c, gw: gs + 2 * c };
  }

  function liveSheen(ctx, gl, gt, gw, t, r, g2, b, alpha, speed) {
    var ph = ((t * (speed || 0.06)) % 1.35) - 0.18;
    var cx = gl + gw * ph;
    var half = gw * 0.17;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(gl + gw / 2, gt + gw / 2);
    ctx.rotate(-0.62);
    var x0 = cx - gl - gw / 2;
    var grad = ctx.createLinearGradient(x0 - half, 0, x0 + half, 0);
    grad.addColorStop(0, 'rgba(' + r + ',' + g2 + ',' + b + ',0)');
    grad.addColorStop(0.5, 'rgba(' + r + ',' + g2 + ',' + b + ',' + alpha + ')');
    grad.addColorStop(1, 'rgba(' + r + ',' + g2 + ',' + b + ',0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x0 - half, -gw, half * 2, gw * 2);
    ctx.restore();
  }

  function liveGlow(ctx, x, y, r, rgb, a) {
    if (!(a > 0.008)) return;
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a.toFixed(3) + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  // 荷塘月色：玉面流光 + 飘落荷瓣 + 水光闪烁 + 涟漪 + 萤火
  function liveHetang(ctx, x, y, side, g, L, t) {
    var c = L.c;
    ctx.save();
    roundRect(ctx, L.gl, L.gt, L.gw, L.gw, c * 0.46);
    ctx.clip();
    liveSheen(ctx, L.gl, L.gt, L.gw, t, 255, 255, 255, 0.11, 0.05);
    var cols = ['#f9bcd2', '#fdd3e1', '#f7b0c8', '#ffe0ea'];
    for (var i = 0; i < 7; i++) {
      var per = 10 + i * 1.9;
      var q = (t / per + i * 0.371) % 1;
      var px = L.gl + L.gw * (0.1 + 0.8 * ((i * 0.618 + 0.13) % 1)) + Math.sin(t * 0.75 + i * 1.9) * c * 1.5;
      var py = L.gt - c * 1.4 + q * (L.gw + c * 2.8);
      var a = Math.sin(q * Math.PI);
      if (a > 0.03) {
        drawPetal(ctx, px, py, c * (0.28 + (i % 3) * 0.07), t * 0.45 + i * 1.3 + Math.sin(t * 0.7 + i) * 0.7, cols[i % 4], 0.85 * a);
      }
    }
    ctx.restore();

    ctx.save();
    roundRect(ctx, x, y, side, side, side * 0.04);
    ctx.clip();
    var glints = [[0.5, 0.05, 0.5], [0.93, 0.3, 0.42], [0.07, 0.4, 0.4], [0.9, 0.74, 0.46], [0.36, 0.96, 0.4], [0.13, 0.88, 0.36], [0.72, 0.965, 0.34]];
    for (var k = 0; k < glints.length; k++) {
      var tw = Math.pow(0.5 + 0.5 * Math.sin(t * 1.5 + k * 1.7), 2);
      drawSparkle(ctx, x + side * glints[k][0], y + side * glints[k][1], c * glints[k][2], 0.3 + 0.55 * tw);
    }
    var rx = x + side * 0.17, ry = y + side * 0.845;
    for (var ri = 0; ri < 2; ri++) {
      var rq = ((t * 0.22 + ri * 0.5) % 1);
      ctx.strokeStyle = 'rgba(214, 250, 255, ' + (0.36 * (1 - rq)).toFixed(3) + ')';
      ctx.lineWidth = Math.max(0.6, c * 0.05);
      ctx.beginPath();
      ctx.ellipse(rx, ry, c * (0.7 + rq * 2.7), c * (0.26 + rq * 1.0), -0.12, 0, TAU);
      ctx.stroke();
    }
    // 萤火（池面三处游走）
    var flies = [[0.24, 0.1, 1.0, 0.7], [0.62, 0.07, 0.8, 0.55], [0.9, 0.56, 0.6, 1.3]];
    for (var fi = 0; fi < 3; fi++) {
      var fx = x + side * flies[fi][0] + Math.sin(t * flies[fi][2] * 0.55 + fi * 2.1) * c * 1.1;
      var fy = y + side * flies[fi][1] + Math.cos(t * flies[fi][2] * 0.47 + fi * 1.4) * c * 0.7;
      var fa = Math.max(0, Math.sin(t * 1.15 + fi * 2.3));
      liveGlow(ctx, fx, fy, c * 1.5, '255, 236, 150', fa * 0.5);
      liveGlow(ctx, fx, fy, c * 0.32, '255, 252, 220', fa * 0.95);
    }
    ctx.restore();
  }

  // 花影轻语：流光 + 彩晕光斑呼吸 + 飘瓣 + 星点
  function liveHuaying(ctx, x, y, side, g, L, t) {
    var c = L.c;
    ctx.save();
    roundRect(ctx, L.gl, L.gt, L.gw, L.gw, c * 0.46);
    ctx.clip();
    liveSheen(ctx, L.gl, L.gt, L.gw, t, 255, 250, 255, 0.13, 0.045);
    var orbs = [
      [0.3, 0.28, 0.3, '250, 198, 222'], [0.72, 0.36, 0.26, '208, 190, 240'], [0.5, 0.72, 0.32, '188, 232, 214'],
      [0.2, 0.66, 0.24, '252, 226, 196'], [0.84, 0.76, 0.22, '200, 228, 244']
    ];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < orbs.length; i++) {
      var ox = L.gl + L.gw * (orbs[i][0] + Math.sin(t * 0.17 + i * 1.7) * 0.05);
      var oy = L.gt + L.gw * (orbs[i][1] + Math.cos(t * 0.14 + i * 1.1) * 0.05);
      var oa = 0.09 + 0.09 * Math.sin(t * 0.55 + i * 1.3);
      liveGlow(ctx, ox, oy, L.gw * orbs[i][2], orbs[i][3], Math.max(0.02, oa));
    }
    ctx.restore();
    var cols = ['#f9c3d8', '#f7b6d2', '#ffd6e2', '#e6d4f4'];
    for (var p = 0; p < 6; p++) {
      var per = 11 + p * 2.1;
      var q = (t / per + p * 0.27) % 1;
      var px = L.gl + L.gw * (0.12 + 0.76 * ((p * 0.618 + 0.21) % 1)) + Math.sin(t * 0.7 + p * 1.5) * c * 1.3;
      var py = L.gt - c + q * (L.gw + c * 2);
      var a = Math.sin(q * Math.PI);
      if (a > 0.03) drawPetal(ctx, px, py, c * (0.26 + (p % 3) * 0.06), t * 0.5 + p * 1.9, cols[p % 4], 0.8 * a);
    }
    for (var s = 0; s < 6; s++) {
      var sa = 0.3 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.3 + s * 2.2), 2);
      drawSparkle(ctx, L.gl + L.gw * ((s * 0.37 + 0.11) % 1), L.gt + L.gw * ((s * 0.53 + 0.19) % 1), c * 0.34, sa);
    }
    ctx.restore();
  }

  // 红木墨韵：铜框流光 + 金尘上浮 + 四角暖光
  function liveHongmu(ctx, x, y, side, g, L, t) {
    var c = L.c;
    ctx.save();
    roundRect(ctx, x, y, side, side, side * 0.035);
    ctx.clip();
    liveSheen(ctx, x, y, side, t, 255, 224, 164, 0.08, 0.035);
    for (var i = 0; i < 14; i++) {
      var q = ((t * (0.035 + (i % 4) * 0.012) + i * 0.173) % 1);
      var bx = x + side * ((i * 0.618 + 0.07) % 1) + Math.sin(t * 0.5 + i * 1.9) * c * 0.8;
      var by = y + side * (0.95 - q * 0.9) + Math.sin(t * 0.8 + i) * c * 0.35;
      var a = Math.sin(q * Math.PI) * (0.3 + 0.5 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.7 + i * 2.1), 2));
      liveGlow(ctx, bx, by, c * 0.95, '255, 214, 140', a * 0.5);
      ctx.fillStyle = 'rgba(255, 236, 190, ' + (a * 0.9).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(0.5, c * 0.08), 0, TAU);
      ctx.fill();
    }
    var corners = [[0.08, 0.08], [0.92, 0.08], [0.08, 0.92], [0.92, 0.92]];
    for (var k = 0; k < 4; k++) {
      var ca = 0.09 + 0.07 * Math.sin(t * 0.9 + k * 1.6);
      liveGlow(ctx, x + side * corners[k][0], y + side * corners[k][1], c * 2.5, '255, 190, 110', Math.max(0.01, ca));
    }
    ctx.restore();
  }

  // 竹影清风：斑驳日影 + 飘落竹叶 + 纸面萤光
  function liveZhuying(ctx, x, y, side, g, L, t) {
    var c = L.c;
    var fb = g.pad - c * 0.45;
    var px = x + fb, py = y + fb, pw = side - fb * 2;
    ctx.save();
    roundRect(ctx, px, py, pw, pw, c * 0.3);
    ctx.clip();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 3; i++) {
      var lx = px + pw * (0.26 + i * 0.28 + Math.sin(t * 0.16 + i * 2.0) * 0.07);
      var ly = py + pw * (0.3 + i * 0.16 + Math.cos(t * 0.13 + i * 1.3) * 0.07);
      var la = 0.06 + 0.04 * Math.sin(t * 0.42 + i * 1.4);
      liveGlow(ctx, lx, ly, pw * 0.26, '255, 244, 200', Math.max(0.015, la));
    }
    ctx.restore();
    for (var k = 0; k < 4; k++) {
      var per = 10 + k * 2.4;
      var q = (t / per + k * 0.31) % 1;
      var ex = px + pw * (0.14 + 0.72 * ((k * 0.618 + 0.17) % 1)) + Math.sin(t * 0.6 + k * 1.8) * c * 2.2;
      var ey = py - c + q * (pw + c * 2);
      var al = Math.sin(q * Math.PI);
      if (al <= 0.03) continue;
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(Math.sin(t * 0.7 + k) * 0.9 + q * 2.4 + k);
      ctx.globalAlpha = 0.72 * al;
      ctx.fillStyle = k % 2 ? '#6a9f6e' : '#4f8a5c';
      leafShape(ctx, c * 1.05, c * 0.2);
      ctx.fill();
      ctx.restore();
    }
    for (var s = 0; s < 3; s++) {
      var sx = px + pw * (0.2 + s * 0.31) + Math.sin(t * 0.45 + s * 2.2) * c * 1.4;
      var sy = py + pw * (0.42 + s * 0.17) + Math.cos(t * 0.4 + s * 1.2) * c * 1.1;
      var sa = Math.max(0, Math.sin(t * 1.15 + s * 2.0));
      liveGlow(ctx, sx, sy, c * 1.4, '226, 255, 190', sa * 0.45);
      liveGlow(ctx, sx, sy, c * 0.3, '248, 255, 226', sa * 0.9);
    }
    ctx.restore();
  }

  // 木质等常规棋盘：柔和流光 + 灯下浮尘
  function livePlain(ctx, x, y, side, g, L, t) {
    var c = L.c;
    ctx.save();
    roundRect(ctx, x, y, side, side, 8);
    ctx.clip();
    liveSheen(ctx, L.gl, L.gt, L.gw, t, 255, 246, 214, 0.07, 0.04);
    for (var i = 0; i < 9; i++) {
      var q = ((t * (0.03 + (i % 3) * 0.012) + i * 0.21) % 1);
      var bx = x + side * ((i * 0.618 + 0.1) % 1) + Math.sin(t * 0.5 + i * 1.7) * c * 0.9;
      var by = y + side * (0.95 - q * 0.9);
      var a = Math.sin(q * Math.PI) * (0.22 + 0.42 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.4 + i * 2.3), 2));
      liveGlow(ctx, bx, by, c * 0.85, '255, 238, 196', a * 0.45);
      ctx.fillStyle = 'rgba(255, 246, 218, ' + (a * 0.8).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(0.45, c * 0.07), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function paintLive(ctx, x, y, side, skin, opt) {
    if (!ctx || !skin) return;
    opt = opt || {};
    var t = opt.t || 0;
    var size = opt.size || (window.GC && window.GC.SIZE) || 15;
    var style = skin.style || '';
    var pad = opt.pad != null ? opt.pad : (has(skin) ? side * PAD_RATIO[style] : side * 0.055);
    var gs = side - pad * 2;
    var g = { gx: x + pad, gy: y + pad, gs: gs, pad: pad, cell: gs / (size - 1), size: size };
    var L = liveGeom(x, y, side, g);
    ctx.save();
    if (style === 'hetang') liveHetang(ctx, x, y, side, g, L, t);
    else if (style === 'huaying') liveHuaying(ctx, x, y, side, g, L, t);
    else if (style === 'hongmu') liveHongmu(ctx, x, y, side, g, L, t);
    else if (style === 'zhuying') liveZhuying(ctx, x, y, side, g, L, t);
    else if (style === 'xinghe') liveXinghe(ctx, x, y, side, g, L, t);
    else if (style === 'fengyi') liveFengyi(ctx, x, y, side, g, L, t);
    else if (style === 'boyue') liveBoyue(ctx, x, y, side, g, L, t);
    else livePlain(ctx, x, y, side, g, L, t);
    ctx.restore();
  }


  // ---------------- 星河灯渡（夜蓝 · 星河 · 河灯） ----------------

  function paintXinghe(ctx, x, y, side, skin, g) {
    var c = g.cell, gx = g.gx, gy = g.gy, gs = g.gs;
    var rnd = mkRnd(977);

    ctx.save();
    ctx.shadowColor = 'rgba(4, 8, 30, 0.6)';
    ctx.shadowBlur = side * 0.045;
    ctx.shadowOffsetY = side * 0.012;
    roundRect(ctx, x, y, side, side, side * 0.04);
    var bg = ctx.createLinearGradient(x, y, x + side * 0.35, y + side);
    bg.addColorStop(0, '#1a2460');
    bg.addColorStop(0.5, '#101745');
    bg.addColorStop(1, '#080c2a');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRect(ctx, x, y, side, side, side * 0.04);
    ctx.clip();
    // 星河带
    ctx.save();
    ctx.translate(x + side / 2, y + side / 2);
    ctx.rotate(-0.62);
    var mw = ctx.createLinearGradient(0, -side * 0.22, 0, side * 0.22);
    mw.addColorStop(0, 'rgba(150, 180, 255, 0)');
    mw.addColorStop(0.5, 'rgba(176, 200, 255, 0.24)');
    mw.addColorStop(1, 'rgba(150, 180, 255, 0)');
    ctx.fillStyle = mw;
    ctx.fillRect(-side, -side * 0.22, side * 2, side * 0.44);
    ctx.restore();
    // 星点
    for (var i = 0; i < 96; i++) {
      var sx = x + rnd() * side;
      var sy = y + rnd() * side * 0.86;
      var sr = Math.max(0.45, c * (0.025 + rnd() * 0.055));
      ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.3 + rnd() * 0.62).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
    }
    // 弯月
    var mx = x + side * 0.845, my = y + side * 0.125, mr = c * 1.55;
    var mg = ctx.createRadialGradient(mx, my, mr * 0.2, mx, my, mr * 2.4);
    mg.addColorStop(0, 'rgba(255, 244, 200, 0.42)');
    mg.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(mx, my, mr * 2.4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff3c6';
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.fill();
    ctx.fillStyle = '#131b4e';
    ctx.beginPath(); ctx.arc(mx + mr * 0.42, my - mr * 0.2, mr * 0.9, 0, TAU); ctx.fill();
    // 河面
    var wy = y + side * 0.865;
    var wg2 = ctx.createLinearGradient(0, wy, 0, y + side);
    wg2.addColorStop(0, 'rgba(46, 92, 178, 0.55)');
    wg2.addColorStop(1, 'rgba(8, 16, 52, 0.9)');
    ctx.fillStyle = wg2;
    ctx.fillRect(x, wy, side, side - (wy - y));
    for (var k = 0; k < 6; k++) {
      var ly = wy + (k + 0.6) / 6 * (side - (wy - y));
      ctx.strokeStyle = 'rgba(196, 220, 255, ' + (0.42 - k * 0.05).toFixed(2) + ')';
      ctx.lineWidth = Math.max(0.6, c * 0.05);
      ctx.beginPath();
      for (var q = 0; q <= 24; q++) {
        var px = x + q / 24 * side;
        var py = ly + Math.sin(q * 0.9 + k * 1.4) * c * 0.14;
        if (q === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    // 河灯
    var lx = x + side * 0.15, lyy = y + side * 0.845;
    var lg = ctx.createRadialGradient(lx, lyy, 0, lx, lyy, c * 2.2);
    lg.addColorStop(0, 'rgba(255, 214, 130, 0.65)');
    lg.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.arc(lx, lyy, c * 2.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffe6a6';
    ctx.beginPath();
    ctx.moveTo(lx, lyy - c * 0.72);
    ctx.quadraticCurveTo(lx + c * 0.56, lyy - c * 0.14, lx + c * 0.4, lyy + c * 0.56);
    ctx.lineTo(lx - c * 0.4, lyy + c * 0.56);
    ctx.quadraticCurveTo(lx - c * 0.56, lyy - c * 0.14, lx, lyy - c * 0.72);
    ctx.fill();
    ctx.strokeStyle = 'rgba(160, 96, 30, 0.85)';
    ctx.lineWidth = Math.max(0.5, c * 0.05);
    ctx.beginPath(); ctx.moveTo(lx - c * 0.4, lyy + c * 0.56); ctx.lineTo(lx + c * 0.4, lyy + c * 0.56); ctx.stroke();
    ctx.restore();

    // 棋盘内面 + 金线框
    var gi = 0.5 * c;
    var wl = gx - gi, wt = gy - gi, ws = gs + gi * 2;
    ctx.save();
    roundRect(ctx, wl, wt, ws, ws, c * 0.46);
    var wg = ctx.createLinearGradient(wl, wt, wl + ws, wt + ws);
    wg.addColorStop(0, '#e6edff');
    wg.addColorStop(0.55, '#cbd9fb');
    wg.addColorStop(1, '#b0c1f0');
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 210, 146, 0.9)';
    ctx.lineWidth = Math.max(0.9, c * 0.085);
    ctx.stroke();
    roundRect(ctx, wl + c * 0.1, wt + c * 0.1, ws - c * 0.2, ws - c * 0.2, c * 0.38);
    ctx.strokeStyle = 'rgba(52, 76, 170, 0.22)';
    ctx.lineWidth = Math.max(0.5, c * 0.04);
    ctx.stroke();
    ctx.restore();

    // 四角星芒
    var corners = [[wl, wt], [wl + ws, wt], [wl, wt + ws], [wl + ws, wt + ws]];
    for (var k2 = 0; k2 < 4; k2++) {
      drawSparkle(ctx, corners[k2][0], corners[k2][1], c * 0.62, 0.95);
    }

    drawGrid(ctx, g, {
      line: 'rgba(46, 68, 160, 0.55)',
      lw: Math.max(0.8, c * 0.05),
      star: '#33479e'
    });
  }

  // ---------------- 凤仪宫阙（宫墙朱红 · 琉璃瓦 · 金云） ----------------

  function paintFengyi(ctx, x, y, side, skin, g) {
    var c = g.cell, gx = g.gx, gy = g.gy, gs = g.gs;

    ctx.save();
    ctx.shadowColor = 'rgba(40, 6, 8, 0.55)';
    ctx.shadowBlur = side * 0.045;
    ctx.shadowOffsetY = side * 0.012;
    roundRect(ctx, x, y, side, side, side * 0.035);
    var bg = ctx.createLinearGradient(x, y, x + side, y + side);
    bg.addColorStop(0, '#c0424c');
    bg.addColorStop(0.5, '#9c2a36');
    bg.addColorStop(1, '#7c1c26');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRect(ctx, x, y, side, side, side * 0.035);
    ctx.clip();
    // 琉璃瓦檐（顶部）
    var rh = Math.max(c * 1.5, side * 0.085);
    var rg = ctx.createLinearGradient(0, y, 0, y + rh);
    rg.addColorStop(0, '#f7d98a');
    rg.addColorStop(0.55, '#d9a441');
    rg.addColorStop(1, '#a8741e');
    ctx.fillStyle = rg;
    ctx.fillRect(x, y, side, rh);
    var tiles = 16;
    for (var i = 0; i < tiles; i++) {
      var tx = x + (i + 0.5) / tiles * side;
      ctx.fillStyle = 'rgba(255, 246, 208, 0.55)';
      ctx.beginPath();
      ctx.moveTo(tx - side / tiles * 0.46, y + rh);
      ctx.quadraticCurveTo(tx, y + rh * 0.16, tx + side / tiles * 0.46, y + rh);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(110, 66, 14, 0.7)';
      ctx.lineWidth = Math.max(0.5, c * 0.045);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(90, 40, 10, 0.55)';
    ctx.fillRect(x, y + rh, side, Math.max(1, c * 0.1));
    // 墙面暗纹（凤羽弧）
    ctx.strokeStyle = 'rgba(255, 214, 150, 0.16)';
    ctx.lineWidth = Math.max(0.7, c * 0.07);
    for (var f = 0; f < 5; f++) {
      var fy = y + side * (0.3 + f * 0.15);
      ctx.beginPath();
      ctx.moveTo(x, fy);
      ctx.bezierCurveTo(x + side * 0.3, fy - side * 0.07, x + side * 0.7, fy + side * 0.07, x + side, fy);
      ctx.stroke();
    }
    ctx.restore();

    // 金框 + 棋盘内面
    var gi = 0.5 * c;
    var wl = gx - gi, wt = gy - gi, ws = gs + gi * 2;
    ctx.save();
    roundRect(ctx, wl - c * 0.42, wt - c * 0.42, ws + c * 0.84, ws + c * 0.84, c * 0.62);
    var fg = ctx.createLinearGradient(wl, wt, wl + ws, wt + ws);
    fg.addColorStop(0, '#fbe3a0');
    fg.addColorStop(0.35, '#d9a441');
    fg.addColorStop(0.7, '#a8741e');
    fg.addColorStop(1, '#f0cc7c');
    ctx.fillStyle = fg;
    ctx.fill();
    roundRect(ctx, wl, wt, ws, ws, c * 0.46);
    var wg = ctx.createLinearGradient(wl, wt, wl + ws, wt + ws);
    wg.addColorStop(0, '#fff8e6');
    wg.addColorStop(0.5, '#f8e7c2');
    wg.addColorStop(1, '#eed4a0');
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 40, 30, 0.55)';
    ctx.lineWidth = Math.max(0.8, c * 0.07);
    ctx.stroke();
    roundRect(ctx, wl + c * 0.1, wt + c * 0.1, ws - c * 0.2, ws - c * 0.2, c * 0.36);
    ctx.strokeStyle = 'rgba(150, 60, 40, 0.22)';
    ctx.lineWidth = Math.max(0.5, c * 0.04);
    ctx.stroke();
    ctx.restore();

    // 四角祥云金饰
    function cloudCorner(cx, cy, sx, sy) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sx, sy);
      var u = c * 0.9;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#fff3cf';
      ctx.lineWidth = Math.max(0.8, c * 0.09);
      ctx.beginPath(); ctx.arc(u * 0.9, u * 0.9, u * 0.62, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
      ctx.lineWidth = Math.max(0.7, c * 0.07);
      ctx.beginPath(); ctx.arc(u * 2.0, u * 0.62, u * 0.42, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
      ctx.beginPath(); ctx.arc(u * 0.62, u * 2.0, u * 0.42, Math.PI * 1.4, Math.PI * 2.6); ctx.stroke();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(u * 0.9, u * 0.9, u * 0.22, 0, TAU); ctx.fill();
      ctx.restore();
    }
    cloudCorner(wl - c * 0.3, wt - c * 0.3, 1, 1);
    cloudCorner(wl + ws + c * 0.3, wt - c * 0.3, -1, 1);
    cloudCorner(wl - c * 0.3, wt + ws + c * 0.3, 1, -1);
    cloudCorner(wl + ws + c * 0.3, wt + ws + c * 0.3, -1, -1);

    drawGrid(ctx, g, {
      line: 'rgba(126, 42, 36, 0.62)',
      lw: Math.max(0.85, c * 0.055),
      star: '#a8303a',
      starShape: 'diamond'
    });
  }

  // ---------------- 铂光映月（铂银 · 月相 · 霜辉） ----------------

  function paintBoyue(ctx, x, y, side, skin, g) {
    var c = g.cell, gx = g.gx, gy = g.gy, gs = g.gs;
    var rnd = mkRnd(4242);

    ctx.save();
    ctx.shadowColor = 'rgba(40, 56, 86, 0.5)';
    ctx.shadowBlur = side * 0.045;
    ctx.shadowOffsetY = side * 0.012;
    roundRect(ctx, x, y, side, side, side * 0.04);
    var bg = ctx.createLinearGradient(x, y, x + side, y + side);
    bg.addColorStop(0, '#f4f8fd');
    bg.addColorStop(0.45, '#d2dcea');
    bg.addColorStop(1, '#a3b2c8');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRect(ctx, x, y, side, side, side * 0.04);
    ctx.clip();
    // 月晕
    var hg = ctx.createRadialGradient(x + side * 0.5, y + side * 0.14, 0, x + side * 0.5, y + side * 0.14, side * 0.6);
    hg.addColorStop(0, 'rgba(255, 255, 255, 0.7)');
    hg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = hg;
    ctx.fillRect(x, y, side, side);
    // 月相（顶部一排）
    var ph = 7;
    var py = y + side * 0.062;
    var pr = Math.max(c * 0.5, side * 0.026);
    for (var i = 0; i < ph; i++) {
      var px = x + side * (0.16 + i * 0.113);
      var t = i / (ph - 1);
      ctx.save();
      ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.clip();
      ctx.fillStyle = '#6f84a8';
      ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
      ctx.fillStyle = '#fbfdff';
      if (t < 0.5) {
        var off = (0.5 - t) * 2 * pr * 1.5;
        ctx.beginPath(); ctx.arc(px + off, py, pr * 1.05, 0, TAU); ctx.fill();
        ctx.fillStyle = '#6f84a8';
        ctx.beginPath(); ctx.arc(px + off + pr * 0.55, py, pr * 1.05, 0, TAU); ctx.fill();
      } else if (t > 0.5) {
        var off2 = (t - 0.5) * 2 * pr * 1.5;
        ctx.beginPath(); ctx.arc(px - off2, py, pr * 1.05, 0, TAU); ctx.fill();
        ctx.fillStyle = '#6f84a8';
        ctx.beginPath(); ctx.arc(px - off2 - pr * 0.55, py, pr * 1.05, 0, TAU); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(px, py, pr * 1.05, 0, TAU); ctx.fill();
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(90, 110, 150, 0.55)';
      ctx.lineWidth = Math.max(0.5, c * 0.04);
      ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.stroke();
    }
    // 银尘
    for (var s2 = 0; s2 < 40; s2++) {
      var dx = x + rnd() * side, dy = y + rnd() * side;
      ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.3 + rnd() * 0.5).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(dx, dy, Math.max(0.4, c * (0.02 + rnd() * 0.04)), 0, TAU); ctx.fill();
    }
    ctx.restore();

    // 铂金框 + 棋盘内面
    var gi = 0.5 * c;
    var wl = gx - gi, wt = gy - gi, ws = gs + gi * 2;
    ctx.save();
    roundRect(ctx, wl - c * 0.4, wt - c * 0.4, ws + c * 0.8, ws + c * 0.8, c * 0.62);
    var fg = ctx.createLinearGradient(wl, wt, wl + ws, wt + ws);
    fg.addColorStop(0, '#ffffff');
    fg.addColorStop(0.35, '#c8d3e4');
    fg.addColorStop(0.7, '#8f9fb8');
    fg.addColorStop(1, '#eef3fa');
    ctx.fillStyle = fg;
    ctx.fill();
    roundRect(ctx, wl, wt, ws, ws, c * 0.46);
    var wg = ctx.createLinearGradient(wl, wt, wl + ws, wt + ws);
    wg.addColorStop(0, '#fbfdff');
    wg.addColorStop(0.55, '#e6ecf6');
    wg.addColorStop(1, '#cdd7e6');
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(86, 104, 138, 0.55)';
    ctx.lineWidth = Math.max(0.8, c * 0.07);
    ctx.stroke();
    // 月海
    ctx.save();
    roundRect(ctx, wl, wt, ws, ws, c * 0.46);
    ctx.clip();
    for (var m = 0; m < 9; m++) {
      var mxx = wl + rnd() * ws, myy = wt + rnd() * ws, mrr = c * (0.5 + rnd() * 1.3);
      var mg2 = ctx.createRadialGradient(mxx, myy, 0, mxx, myy, mrr);
      mg2.addColorStop(0, 'rgba(150, 170, 205, 0.16)');
      mg2.addColorStop(1, 'rgba(150, 170, 205, 0)');
      ctx.fillStyle = mg2;
      ctx.beginPath(); ctx.arc(mxx, myy, mrr, 0, TAU); ctx.fill();
    }
    ctx.restore();
    ctx.restore();

    // 四角铆钉
    var rv = [[wl - c * 0.2, wt - c * 0.2], [wl + ws + c * 0.2, wt - c * 0.2], [wl - c * 0.2, wt + ws + c * 0.2], [wl + ws + c * 0.2, wt + ws + c * 0.2]];
    for (var k = 0; k < 4; k++) {
      var rg2 = ctx.createRadialGradient(rv[k][0] - c * 0.08, rv[k][1] - c * 0.08, 0, rv[k][0], rv[k][1], c * 0.26);
      rg2.addColorStop(0, '#ffffff');
      rg2.addColorStop(1, '#7f90ac');
      ctx.fillStyle = rg2;
      ctx.beginPath(); ctx.arc(rv[k][0], rv[k][1], c * 0.24, 0, TAU); ctx.fill();
    }

    drawGrid(ctx, g, {
      line: 'rgba(70, 92, 128, 0.72)',
      lw: Math.max(0.8, c * 0.05),
      star: '#4a6088'
    });
  }

  // ---------------- 烟波钓影 ----------------

  function paintYanbo(ctx, x, y, side, skin, g) {
    var c = g.cell, gx = g.gx, gy = g.gy, gs = g.gs;

    // 外框投影 + 青灰纸底
    ctx.save();
    ctx.shadowColor = 'rgba(28, 52, 54, 0.42)';
    ctx.shadowBlur = side * 0.045;
    ctx.shadowOffsetY = side * 0.012;
    roundRect(ctx, x, y, side, side, side * 0.035);
    var bg = ctx.createLinearGradient(x, y, x + side * 0.3, y + side);
    bg.addColorStop(0, '#eef5f0');
    bg.addColorStop(0.4, '#d3e2dc');
    bg.addColorStop(1, '#a9c4be');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.restore();

    // 远山与雾带
    ctx.save();
    roundRect(ctx, x, y, side, side, side * 0.035);
    ctx.clip();
    function hill(cx, cy, w, h, col) {
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.5, cy);
      ctx.quadraticCurveTo(cx - w * 0.26, cy - h * 0.92, cx - w * 0.04, cy - h * 0.34);
      ctx.quadraticCurveTo(cx + w * 0.08, cy - h * 0.78, cx + w * 0.26, cy);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    }
    hill(x + side * 0.2, y + side * 0.3, side * 0.66, side * 0.23, 'rgba(58, 88, 85, 0.28)');
    hill(x + side * 0.74, y + side * 0.28, side * 0.72, side * 0.27, 'rgba(48, 76, 74, 0.21)');
    hill(x + side * 0.47, y + side * 0.31, side * 0.52, side * 0.17, 'rgba(40, 66, 64, 0.19)');
    for (var m = 0; m < 3; m++) {
      var my = y + side * (0.28 + m * 0.055);
      var mg = ctx.createLinearGradient(x, my, x + side, my);
      mg.addColorStop(0, 'rgba(255, 255, 255, 0)');
      mg.addColorStop(0.5, 'rgba(255, 255, 255, ' + (0.34 - m * 0.08).toFixed(2) + ')');
      mg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = mg;
      ctx.fillRect(x, my, side, side * 0.035);
    }
    ctx.restore();

    // 墨青外框 + 内窗
    var gi = 0.55 * c;
    var wl = gx - gi, wt = gy - gi, ws = gs + gi * 2;
    ctx.save();
    roundRect(ctx, wl - c * 0.42, wt - c * 0.42, ws + c * 0.84, ws + c * 0.84, c * 0.6);
    var fg = ctx.createLinearGradient(wl, wt, wl + ws, wt + ws);
    fg.addColorStop(0, '#7b9a92');
    fg.addColorStop(0.3, '#416360');
    fg.addColorStop(0.7, '#2c4a49');
    fg.addColorStop(1, '#5f7f78');
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(214, 188, 140, 0.45)';
    ctx.lineWidth = Math.max(0.7, c * 0.05);
    ctx.stroke();

    roundRect(ctx, wl, wt, ws, ws, c * 0.45);
    var wg = ctx.createLinearGradient(wl, wt, wl + ws, wt + ws);
    wg.addColorStop(0, 'rgba(248, 252, 248, 0.97)');
    wg.addColorStop(0.5, 'rgba(229, 240, 235, 0.96)');
    wg.addColorStop(1, 'rgba(206, 224, 218, 0.96)');
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(44, 74, 72, 0.5)';
    ctx.lineWidth = Math.max(0.8, c * 0.06);
    ctx.stroke();

    // 窗内水景：远山淡影、波纹、孤舟、芦苇、印章
    ctx.save();
    roundRect(ctx, wl, wt, ws, ws, c * 0.45);
    ctx.clip();
    function inHill(cx, cy, w, h, col) {
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.5, cy);
      ctx.quadraticCurveTo(cx - w * 0.24, cy - h * 0.95, cx - w * 0.03, cy - h * 0.36);
      ctx.quadraticCurveTo(cx + w * 0.08, cy - h * 0.82, cx + w * 0.27, cy);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    }
    inHill(wl + ws * 0.24, wt + ws * 0.34, ws * 0.52, ws * 0.2, 'rgba(62, 94, 90, 0.1)');
    inHill(wl + ws * 0.7, wt + ws * 0.335, ws * 0.58, ws * 0.22, 'rgba(56, 88, 85, 0.08)');
    // 窗内雾带
    var mg2 = ctx.createLinearGradient(wl, wt + ws * 0.36, wl, wt + ws * 0.46);
    mg2.addColorStop(0, 'rgba(255, 255, 255, 0)');
    mg2.addColorStop(0.5, 'rgba(255, 255, 255, 0.34)');
    mg2.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = mg2;
    ctx.fillRect(wl, wt + ws * 0.36, ws, ws * 0.1);
    var baseY = wt + ws * 0.78;
    for (var r2 = 0; r2 < 6; r2++) {
      ctx.strokeStyle = 'rgba(58, 92, 90, ' + (0.13 - r2 * 0.012).toFixed(3) + ')';
      ctx.lineWidth = Math.max(0.5, c * 0.035);
      ctx.beginPath();
      ctx.ellipse(wl + ws * (0.5 + Math.sin(r2) * 0.12), baseY + r2 * c * 0.5, ws * (0.22 + r2 * 0.045), c * 0.16, 0, 0, TAU);
      ctx.stroke();
    }
    var bx = wl + ws * 0.3, by = wt + ws * 0.72, bl = c * 2.2;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(-0.05);
    ctx.fillStyle = 'rgba(34, 58, 56, 0.5)';
    ctx.beginPath();
    ctx.moveTo(-bl * 0.5, 0);
    ctx.quadraticCurveTo(0, bl * 0.2, bl * 0.5, 0);
    ctx.quadraticCurveTo(0, bl * 0.09, -bl * 0.5, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-bl * 0.04, -bl * 0.02, bl * 0.15, Math.PI, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(34, 58, 56, 0.4)';
    ctx.lineWidth = Math.max(0.4, c * 0.03);
    ctx.beginPath();
    ctx.moveTo(bl * 0.2, -bl * 0.03);
    ctx.quadraticCurveTo(bl * 0.55, -bl * 0.3, bl * 0.78, -bl * 0.02);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(52, 84, 78, 0.32)';
    for (var rd = 0; rd < 3; rd++) {
      ctx.lineWidth = Math.max(0.4, c * 0.028);
      ctx.beginPath();
      var rx = wl + ws * (0.84 + rd * 0.045);
      ctx.moveTo(rx, wt + ws * 0.94);
      ctx.quadraticCurveTo(rx - c * 0.5, wt + ws * 0.82, rx - c * 0.2, wt + ws * 0.7);
      ctx.stroke();
    }
    drawSeal(ctx, wl + ws * 0.9, wt + ws * 0.12, c * 0.52, 'rgba(150, 62, 46, 0.5)');
    ctx.restore();
    ctx.restore();

    drawGrid(ctx, g, {
      line: 'rgba(46, 76, 73, 0.66)',
      lw: Math.max(0.8, c * 0.048),
      star: '#365b57'
    });
  }

  // ---------------- 动态层（新增三款） ----------------

  function liveXinghe(ctx, x, y, side, g, L, t) {
    var c = L.c;
    ctx.save();
    roundRect(ctx, x, y, side, side, side * 0.04);
    ctx.clip();
    // 星光闪烁
    var sp = [[0.14, 0.1], [0.3, 0.05], [0.52, 0.07], [0.7, 0.045], [0.08, 0.5], [0.92, 0.44], [0.9, 0.7], [0.1, 0.74], [0.46, 0.94]];
    for (var i = 0; i < sp.length; i++) {
      var tw = Math.pow(0.5 + 0.5 * Math.sin(t * 1.4 + i * 1.9), 2);
      drawSparkle(ctx, x + side * sp[i][0], y + side * sp[i][1], c * (0.3 + 0.22 * tw), 0.25 + 0.65 * tw);
    }
    // 流星
    var mq = ((t * 0.16) % 1);
    if (mq < 0.22) {
      var q = mq / 0.22;
      var sx = x + side * (0.86 - q * 0.5), sy = y + side * (0.04 + q * 0.2);
      var lg = ctx.createLinearGradient(sx, sy, sx + c * 2.6, sy - c * 1.0);
      lg.addColorStop(0, 'rgba(255, 255, 255, ' + (0.9 * Math.sin(q * Math.PI)).toFixed(3) + ')');
      lg.addColorStop(1, 'rgba(180, 205, 255, 0)');
      ctx.strokeStyle = lg;
      ctx.lineWidth = Math.max(0.8, c * 0.09);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + c * 2.6, sy - c * 1.0); ctx.stroke();
    }
    // 河灯暖光摇曳
    var fa = 0.35 + 0.25 * Math.sin(t * 2.3) + 0.1 * Math.sin(t * 5.1);
    liveGlow(ctx, x + side * 0.15, y + side * 0.845, c * 2.6, '255, 206, 120', fa * 0.6);
    // 水面粼光
    for (var k = 0; k < 5; k++) {
      var q2 = (t * 0.22 + k * 0.23) % 1;
      var wx = x + side * (0.1 + 0.8 * ((k * 0.618 + 0.3) % 1));
      var wy = y + side * (0.89 + 0.08 * ((k * 0.37) % 1));
      liveGlow(ctx, wx + Math.sin(t * 0.8 + k) * c * 0.6, wy, c * 1.1, '200, 225, 255', Math.sin(q2 * Math.PI) * 0.4);
    }
    ctx.restore();
  }

  function liveFengyi(ctx, x, y, side, g, L, t) {
    var c = L.c;
    ctx.save();
    roundRect(ctx, x, y, side, side, side * 0.035);
    ctx.clip();
    // 檐上金辉
    liveSheen(ctx, x, y, side, t, 255, 232, 170, 0.1, 0.04);
    // 金尘上浮
    for (var i = 0; i < 12; i++) {
      var q = ((t * (0.04 + (i % 4) * 0.012) + i * 0.173) % 1);
      var bx = x + side * ((i * 0.618 + 0.07) % 1) + Math.sin(t * 0.5 + i * 1.9) * c * 0.8;
      var by = y + side * (0.95 - q * 0.9);
      var a = Math.sin(q * Math.PI) * (0.3 + 0.5 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.6 + i * 2.1), 2));
      liveGlow(ctx, bx, by, c * 0.95, '255, 220, 150', a * 0.5);
      ctx.fillStyle = 'rgba(255, 240, 200, ' + (a * 0.9).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(bx, by, Math.max(0.5, c * 0.08), 0, TAU); ctx.fill();
    }
    // 凤羽流光（四角云饰呼吸）
    var cs = [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]];
    for (var k = 0; k < 4; k++) {
      var ca = 0.12 + 0.1 * Math.sin(t * 1.1 + k * 1.6);
      liveGlow(ctx, x + side * cs[k][0], y + side * cs[k][1], c * 2.4, '255, 210, 130', Math.max(0.02, ca));
    }
    ctx.restore();
  }

  function liveBoyue(ctx, x, y, side, g, L, t) {
    var c = L.c;
    ctx.save();
    roundRect(ctx, x, y, side, side, side * 0.04);
    ctx.clip();
    liveSheen(ctx, L.gl, L.gt, L.gw, t, 255, 255, 255, 0.16, 0.05);
    // 月晕呼吸
    var ma = 0.16 + 0.1 * Math.sin(t * 0.8);
    liveGlow(ctx, x + side * 0.5, y + side * 0.14, side * 0.36, '255, 255, 255', ma);
    // 月相逐个点亮
    for (var i = 0; i < 7; i++) {
      var ph = 0.5 + 0.5 * Math.sin(t * 0.9 - i * 0.7);
      liveGlow(ctx, x + side * (0.16 + i * 0.113), y + side * 0.062, c * 1.1, '255, 255, 255', 0.12 + 0.3 * ph);
    }
    // 霜尘飘落
    for (var k = 0; k < 8; k++) {
      var per = 9 + k * 2.2;
      var q = (t / per + k * 0.29) % 1;
      var fx = x + side * (0.1 + 0.8 * ((k * 0.618 + 0.15) % 1)) + Math.sin(t * 0.6 + k * 1.7) * c * 1.2;
      var fy = y - c + q * (side + c * 2);
      var a = Math.sin(q * Math.PI);
      if (a > 0.03) drawSparkle(ctx, fx, fy, c * (0.26 + (k % 3) * 0.08), 0.75 * a);
    }
    ctx.restore();
  }

  // ---------------- 对外接口 ----------------

  function has(skin) {
    return !!(skin && PAD_RATIO[skin.style]);
  }

  function padRatio(skin) {
    return has(skin) ? PAD_RATIO[skin.style] : 0.055;
  }

  function paint(ctx, x, y, side, skin, opt) {
    if (!has(skin)) return false;
    opt = opt || {};
    var size = opt.size || (window.GC && window.GC.SIZE) || 15;
    var pad = opt.pad != null ? opt.pad : side * PAD_RATIO[skin.style];
    var gs = side - pad * 2;
    var g = { gx: x + pad, gy: y + pad, gs: gs, pad: pad, cell: gs / (size - 1), size: size };
    if (skin.style === 'hetang') paintHetang(ctx, x, y, side, skin, g);
    else if (skin.style === 'huaying') paintHuaying(ctx, x, y, side, skin, g);
    else if (skin.style === 'hongmu') paintHongmu(ctx, x, y, side, skin, g);
    else if (skin.style === 'zhuying') paintZhuying(ctx, x, y, side, skin, g);
    else if (skin.style === 'xinghe') paintXinghe(ctx, x, y, side, skin, g);
    else if (skin.style === 'fengyi') paintFengyi(ctx, x, y, side, skin, g);
    else if (skin.style === 'boyue') paintBoyue(ctx, x, y, side, skin, g);
    else if (skin.style === 'yanbo') paintYanbo(ctx, x, y, side, skin, g);
    return true;
  }

  function paintPreview(cv, skin) {
    if (!cv || !has(skin)) return;
    var css = 118;
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var w = Math.round(css * dpr);
    if (cv.width !== w || cv.height !== w) {
      cv.width = w;
      cv.height = w;
    }
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, css, css);
    paint(ctx, 0.5, 0.5, css - 1, skin, { pad: (css - 1) * PAD_RATIO[skin.style] });
  }

  window.BoardPaint = {
    has: has,
    padRatio: padRatio,
    paint: paint,
    paintPreview: paintPreview,
    paintLive: paintLive
  };
})();
