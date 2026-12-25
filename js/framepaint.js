/*
 * FramePaint —— 复刻头像框
 *   瑞兽呈祥 / 竹影垂苏 / 灯渡星河 / 凤仪宫阙 / 青檐听雨 / 铂光映月 / 岁暖梅香
 * 输出 64×64 内联 SVG；带 fr-* 类名的元素由 styles.css 驱动轻微动效（摆动、雨落、闪烁、流光）。
 */
(function () {
  'use strict';

  function rrPath(x, y, s, r) {
    return 'M' + (x + r) + ' ' + y + ' H' + (x + s - r) + ' A' + r + ' ' + r + ' 0 0 1 ' + (x + s) + ' ' + (y + r) +
      ' V' + (y + s - r) + ' A' + r + ' ' + r + ' 0 0 1 ' + (x + s - r) + ' ' + (y + s) +
      ' H' + (x + r) + ' A' + r + ' ' + r + ' 0 0 1 ' + x + ' ' + (y + s - r) +
      ' V' + (y + r) + ' A' + r + ' ' + r + ' 0 0 1 ' + (x + r) + ' ' + y + ' Z';
  }

  // 框体环（外圆角矩形 + 内开孔，evenodd 填充）
  function band(ix, ro, ri) {
    return rrPath(1, 1, 62, ro) + ' ' + rrPath(ix, ix, 64 - ix * 2, ri);
  }

  function rect(x, y, w, h, rx, fill, stroke, sw, op) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '" fill="' + fill + '"' +
      (stroke ? ' stroke="' + stroke + '" stroke-width="' + (sw || 0.8) + '"' : '') +
      (op != null ? ' opacity="' + op + '"' : '') + '/>';
  }

  function circle(cx, cy, r, fill, stroke, sw, op, cls, delay) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"' +
      (stroke ? ' stroke="' + stroke + '" stroke-width="' + (sw || 0.8) + '"' : '') +
      (op != null ? ' opacity="' + op + '"' : '') +
      (cls ? ' class="' + cls + '"' + (delay != null ? ' style="animation-delay:' + delay + 's"' : '') : '') + '/>';
  }

  function path(d, fill, stroke, sw, op, cls, delay) {
    return '<path d="' + d + '" fill="' + (fill || 'none') + '"' +
      (stroke ? ' stroke="' + stroke + '" stroke-width="' + (sw || 1) + '" stroke-linecap="round" stroke-linejoin="round"' : '') +
      (op != null ? ' opacity="' + op + '"' : '') +
      (cls ? ' class="' + cls + '"' + (delay != null ? ' style="animation-delay:' + delay + 's"' : '') : '') + '/>';
  }

  // 五瓣梅花
  function blossom(cx, cy, r, petal, core, rot) {
    let s = '<g transform="translate(' + cx + ' ' + cy + ') rotate(' + (rot || 0) + ')">';
    for (let i = 0; i < 5; i++) {
      const a = (i * 72 - 90) * Math.PI / 180;
      s += '<circle cx="' + (Math.cos(a) * r * 0.56).toFixed(2) + '" cy="' + (Math.sin(a) * r * 0.56).toFixed(2) +
        '" r="' + (r * 0.46).toFixed(2) + '" fill="' + petal + '"/>';
    }
    s += '<circle cx="0" cy="0" r="' + (r * 0.3).toFixed(2) + '" fill="' + core + '"/>';
    for (let i = 0; i < 5; i++) {
      const a = (i * 72 - 60) * Math.PI / 180;
      s += '<circle cx="' + (Math.cos(a) * r * 0.26).toFixed(2) + '" cy="' + (Math.sin(a) * r * 0.26).toFixed(2) +
        '" r="' + (r * 0.08).toFixed(2) + '" fill="#ffd47a"/>';
    }
    return s + '</g>';
  }

  // 金边云纹（小卷云）
  function curl(x, y, s, color, rot) {
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ') scale(' + s + ')">' +
      '<path d="M-4 1 Q-4 -3 0 -3 Q4 -3 4 1 Q4 4 1 4" fill="none" stroke="' + color + '" stroke-width="1.5" stroke-linecap="round"/>' +
      '<circle cx="1" cy="4" r="1" fill="' + color + '"/></g>';
  }

  function wrap(style, inner) {
    return '<svg class="frame-svg fr-' + style + '" viewBox="0 0 64 64" aria-hidden="true">' + inner + '</svg>';
  }

  // ---------------- 瑞兽呈祥：黑金兽面 + 青玉宝石 + 卷云 ----------------
  function svgRuishou() {
    let s = '';
    s += '<path d="' + band(7.2, 13.5, 9.6) + '" fill-rule="evenodd" fill="#2b1a13"/>';
    // 框体木纹暗线
    s += rect(2.2, 2.2, 59.6, 59.6, 12.6, 'none', '#7a4e26', 0.6, 0.55);
    s += rect(1.6, 1.6, 60.8, 60.8, 13.4, 'none', '#e0a94a', 1.5, 0.95);
    s += rect(4.6, 4.6, 54.8, 54.8, 11.2, 'none', '#f6d898', 0.5, 0.5);
    s += rect(8, 8, 48, 48, 9, 'none', '#5c3a1c', 1.1, 0.9);
    // 四角金包角
    s += '<g fill="none" stroke="#efc470" stroke-width="2.2" stroke-linecap="round">' +
      '<path d="M2.6 12.5 V5.4 Q2.6 2.6 5.4 2.6 H12.5"/>' +
      '<path d="M61.4 12.5 V5.4 Q61.4 2.6 58.6 2.6 H51.5"/>' +
      '<path d="M2.6 51.5 V58.6 Q2.6 61.4 5.4 61.4 H12.5"/>' +
      '<path d="M61.4 51.5 V58.6 Q61.4 61.4 58.6 61.4 H51.5"/></g>';
    // 左右朱红嵌条 + 金钉
    s += rect(1.6, 25.5, 4.4, 13, 2.2, '#b23a30', '#f0c674', 0.7);
    s += rect(58, 25.5, 4.4, 13, 2.2, '#b23a30', '#f0c674', 0.7);
    s += circle(3.8, 28.2, 0.8, '#ffe2a0') + circle(3.8, 35.8, 0.8, '#ffe2a0');
    s += circle(60.2, 28.2, 0.8, '#ffe2a0') + circle(60.2, 35.8, 0.8, '#ffe2a0');
    // 青玉宝石（下中 + 左右下角）
    function jade(cx, cy, r) {
      return circle(cx, cy, r, '#3fa986', '#1a5c48', 0.9) +
        circle(cx - r * 0.28, cy - r * 0.3, r * 0.36, '#c9f5e2', null, null, 0.85, 'fr-tw', -(cx * 0.07));
    }
    s += jade(32, 59.4, 2.8) + jade(9.2, 56.4, 2.2) + jade(54.8, 56.4, 2.2);
    s += jade(9.2, 7.6, 1.8) + jade(54.8, 7.6, 1.8);
    // 卷云
    s += curl(15, 4.2, 0.78, '#e8b85c', 12) + curl(49, 4.2, 0.78, '#e8b85c', -12);
    s += curl(15.5, 59.8, 0.72, '#e8b85c', 190) + curl(48.5, 59.8, 0.72, '#e8b85c', 170);
    // 顶部瑞兽面
    s += '<g transform="translate(32 6.6)">';
    s += path('M-9.6 -3.4 Q-15 -8.6 -11.6 -12.6 Q-8.2 -8.4 -6 -6.8 Z', '#e8b85c', '#7a4a1a', 0.7);
    s += path('M9.6 -3.4 Q15 -8.6 11.6 -12.6 Q8.2 -8.4 6 -6.8 Z', '#e8b85c', '#7a4a1a', 0.7);
    s += path('M-9 -3 Q-13.6 -5.6 -12.3 -9.2', 'none', '#ffe2a0', 0.6, 0.7);
    s += path('M9 -3 Q13.6 -5.6 12.3 -9.2', 'none', '#ffe2a0', 0.6, 0.7);
    s += '<ellipse cx="0" cy="0" rx="10.2" ry="8.6" fill="#dda94c" stroke="#6b4318" stroke-width="1.2"/>';
    s += '<path d="M-10 0 Q-10.6 -7.6 -3.4 -7.8 Q-5 -3.4 -5.4 0 Z" fill="#f6d68e" opacity="0.75"/>';
    // 眉纹
    s += path('M-8 -2.6 Q-4.4 -5.6 -1.6 -3.2', 'none', '#7a4a1a', 1.1);
    s += path('M8 -2.6 Q4.4 -5.6 1.6 -3.2', 'none', '#7a4a1a', 1.1);
    s += circle(-4.3, -1, 1.75, '#2b1410') + circle(4.3, -1, 1.75, '#2b1410');
    s += circle(-4.7, -1.5, 0.55, '#ffe9b8', null, null, 0.95, 'fr-tw', -0.6);
    s += circle(3.9, -1.5, 0.55, '#ffe9b8', null, null, 0.95, 'fr-tw', -1.4);
    s += path('M-2.8 2.2 Q0 1.2 2.8 2.2 Q0 4.6 -2.8 2.2 Z', '#b23a30');
    s += path('M-5.6 4.2 Q0 7.6 5.6 4.2', 'none', '#7a4a1a', 1.2);
    s += path('M-3.2 5.6 L-3.2 6.8 M0 6.2 L0 7.4 M3.2 5.6 L3.2 6.8', 'none', '#7a4a1a', 0.9);
    s += circle(0, -7.2, 1.5, '#3fa986', '#1a5c48', 0.6);
    s += '</g>';
    // 底部小如意
    s += path('M28.6 59.9 Q30.6 57.6 32 59.9 Q33.4 57.6 35.4 59.9', 'none', '#efc470', 1.3);
    return wrap('ruishou', s);
  }

  // ---------------- 竹影垂苏：木框竹节 + 竹叶 + 垂苏流苏 ----------------
  function svgZhuying() {
    let s = '';
    s += '<path d="' + band(7.2, 13.5, 9.6) + '" fill-rule="evenodd" fill="#5a3b22"/>';
    s += rect(1, 1, 62, 62, 13.8, 'none', '#e2b877', 1.3, 0.9);
    s += rect(2.6, 2.6, 58.8, 58.8, 12.4, 'none', '#8a6238', 1.2, 0.95);
    s += rect(8, 8, 48, 48, 9, 'none', '#356b4a', 1.6, 0.95);
    s += rect(4.6, 4.6, 54.8, 54.8, 11.2, 'none', '#f0d6a0', 0.5, 0.45);
    // 竹节刻线
    s += '<g stroke="#c89a5e" stroke-width="0.8" opacity="0.6">' +
      '<path d="M1.6 20 H7.4 M1.6 44 H7.4 M56.6 26 H62.4 M56.6 50 H62.4 M20 1.6 V7.4 M44 1.6 V7.4 M26 56.6 V62.4 M50 56.6 V62.4"/></g>';
    // 四角竹青包角
    s += '<g fill="none" stroke="#3f8058" stroke-width="2.4" stroke-linecap="round">' +
      '<path d="M2.6 11.5 V5 Q2.6 2.6 5 2.6 H11.5"/>' +
      '<path d="M52.5 2.6 H59 Q61.4 2.6 61.4 5 V11.5"/>' +
      '<path d="M2.6 52.5 V59 Q2.6 61.4 5 61.4 H11.5"/>' +
      '<path d="M61.4 52.5 V59 Q61.4 61.4 59 61.4 H52.5"/></g>';
    // 右上竹枝竹叶（轻摆）
    s += '<g transform="translate(62 1)"><g class="fr-sw" style="animation-duration:4.2s">';
    s += path('M0 0 Q-4 3 -7 8', 'none', '#3d6b4a', 1.4);
    s += '<path d="M-2 1.6 Q-9 -1.6 -13 1 Q-8 3.4 -4.6 4 Z" fill="#5da56e" stroke="#2c5c3c" stroke-width="0.5"/>';
    s += '<path d="M-3.6 3.4 Q-10 3.6 -12.6 7.8 Q-7.6 7.6 -4.4 6 Z" fill="#3f8058" stroke="#2c5c3c" stroke-width="0.5"/>';
    s += '<path d="M-1 0.6 Q3.4 -3.6 7.6 -3 Q4.2 0.4 1.4 2.2 Z" fill="#6cb37a" stroke="#2c5c3c" stroke-width="0.5"/>';
    s += '</g></g>';
    // 右上垂苏流苏
    s += '<g class="fr-sw" style="animation-duration:3.6s;transform-origin:50% 12%">';
    s += path('M57.6 6.2 Q58.4 10 57.8 15.4', 'none', '#d9a64a', 1.1);
    s += circle(57.8, 16.6, 2.1, '#e8d5a4', '#7a5a2a', 0.6);
    s += circle(57.8, 16.2, 0.8, '#fff6dc', null, null, 0.9);
    s += path('M57.8 18.6 L57.8 20.4', 'none', '#d9a64a', 1);
    s += path('M56.4 20.4 H59.2 L60 32.6 Q57.8 34.4 55.6 32.6 Z', '#2f8068', '#1d5745', 0.5);
    s += path('M56.6 22 V32 M57.4 22 V33.4 M58.2 22 V33.4 M59 22 V32', 'none', '#59b394', 0.45, 0.8);
    s += '</g>';
    // 左下小竹叶
    s += '<g transform="translate(2 62)"><g class="fr-sw" style="animation-duration:4.8s;animation-delay:-1.2s">';
    s += path('M0 0 Q-0.6 -4 -0.2 -7.4', 'none', '#3d6b4a', 1.2);
    s += '<path d="M0 -2 Q5 -4.4 8.6 -2.2 Q4.6 0.6 1 -0.2 Z" fill="#4c9662" stroke="#2c5c3c" stroke-width="0.5"/>';
    s += '<path d="M-0.4 -4 Q4.4 -7.6 8.6 -6.6 Q4.4 -3.2 -0.2 -2.4 Z" fill="#63a86e" stroke="#2c5c3c" stroke-width="0.5"/>';
    s += '</g></g>';
    return wrap('zhuying', s);
  }

  // ---------------- 灯渡星河：夜蓝框 + 灯笼 + 弯月 + 宝塔 + 水波 ----------------
  function svgDengxing() {
    let s = '';
    s += '<path d="' + band(7.2, 13.5, 9.6) + '" fill-rule="evenodd" fill="#22336d"/>';
    s += rect(1, 1, 62, 62, 13.8, 'none', '#8ea6e8', 1.2, 0.95);
    s += rect(3.4, 3.4, 57.2, 57.2, 11.8, 'none', '#0f1a42', 1.6, 0.9);
    s += rect(8, 8, 48, 48, 9, 'none', '#d9b36a', 0.9, 0.85);
    // 星点
    const stars = [[18, 3.4, 0.8], [26, 8.4, 0.5], [38, 3.8, 0.7], [44, 8.6, 0.5], [3.6, 30, 0.7], [60.4, 24, 0.6],
      [4.2, 44, 0.55], [60, 46, 0.7], [22, 60, 0.6], [40, 60, 0.5], [13, 56.6, 0.7], [50, 9.8, 0.45]];
    for (let i = 0; i < stars.length; i++) {
      s += circle(stars[i][0], stars[i][1], stars[i][2] + 0.2, i % 2 ? '#fff2c2' : '#cfe0ff', null, null, 0.9, 'fr-tw', -(i * 0.45));
    }
    // 云纹（淡紫蓝）
    s += '<g fill="#9fb2e8" opacity="0.85">' +
      '<path d="M31 4.6 Q33 1.8 36.4 2.8 Q38 0.6 41.4 1.6 Q44.4 2.4 43.4 4.8 Z"/>' +
      '<path d="M2.2 35 Q4 32.6 7 33.4 Q9 31.4 12 32.6 Q14 34 12.6 35.6 H2.8 Z"/>' +
      '<path d="M50.6 33.8 Q52.4 31.4 55.4 32.2 Q57.6 30.4 60.4 31.8 Q62.4 33 61 34.6 H51 Z"/>' +
      '</g>';
    // 弯月（右上）
    s += circle(54.4, 10.4, 7.2, '#ffe9a8', null, null, 0.22, 'fr-glow', -0.4);
    s += circle(54.4, 10.4, 4.8, '#fff2c2');
    s += circle(56.8, 8.4, 4.2, '#22336d');
    // 宝塔（右下，剪影 + 檐角金点）
    s += '<g>';
    s += path('M51.6 39.4 L55.4 39.4 L54 36.4 H53 Z', '#f0c060');
    s += rect(52.2, 39.4, 2.6, 3.2, 0.4, '#3d5099');
    s += path('M48.4 46.8 Q52 41.8 54.8 42.8 Q57.6 41.8 61.2 46.8 Z', '#3a4c94');
    s += rect(50.2, 46.8, 8.8, 5, 0.4, '#4b61b2');
    s += path('M45.6 55.4 Q52 49.4 54.8 50.4 Q57.6 49.4 64 55.4 Z', '#33458c');
    s += rect(48.4, 55.4, 12.4, 6, 0.4, '#4258a6');
    s += path('M49.4 55.4 H59.8', 'none', '#9fb2e8', 0.6, 0.7);
    s += path('M51.2 46.8 H58', 'none', '#9fb2e8', 0.6, 0.7);
    s += circle(48.6, 47, 0.7, '#ffe2a0') + circle(61, 47, 0.7, '#ffe2a0');
    s += circle(46, 55.4, 0.75, '#ffe2a0') + circle(63.4, 55.4, 0.75, '#ffe2a0');
    // 塔窗暖光
    s += rect(53.8, 52, 1.8, 2.6, 0.9, '#ffd27a', null, null, 0.95, 'fr-tw', -1.1);
    s += '</g>';
    // 底部水波
    s += path('M1.8 58.4 Q6 55.6 10.4 58.2 Q14.6 55.8 18.8 58.2 Q22.6 55.8 26.4 58 Q30 55.8 33.6 58.2', 'none', '#6fc4e6', 1.3, 0.9);
    s += path('M2 61 Q6.6 58.6 11 61 Q15.6 58.8 19.8 61', 'none', '#bfe9f8', 0.8, 0.75);
    s += path('M40 60.6 Q44.4 58.6 48.6 60.6', 'none', '#bfe9f8', 0.8, 0.7);
    // 左上灯笼（摇曳）
    s += '<g><g class="fr-sw" style="animation-duration:3.8s;transform-origin:50% 10%">';
    s += circle(9.6, 12.4, 8.6, '#ffb04a', null, null, 0.26, 'fr-glow', -0.2);
    s += path('M5.6 3.6 Q7.4 6 8.4 7.4', 'none', '#e8c07a', 0.9);
    s += rect(7, 7.4, 5, 1.6, 0.7, '#d9a64a', '#7a4a1a', 0.4);
    s += '<ellipse cx="9.5" cy="12.4" rx="4.7" ry="4.6" fill="#ff9c3a" stroke="#b35a14" stroke-width="0.7"/>';
    s += '<ellipse cx="9.5" cy="12.2" rx="2.7" ry="3.5" fill="#ffd27a"/>';
    s += path('M7.2 9.6 Q9.5 8.6 11.8 9.6 M6.9 12.4 H12.1 M7.2 15.2 Q9.5 16.2 11.8 15.2', 'none', '#c96f1a', 0.6, 0.75);
    s += rect(7.4, 16.6, 4.2, 1.4, 0.6, '#d9a64a', '#7a4a1a', 0.4);
    s += path('M9.5 18 L9.5 19.4', 'none', '#e05a3a', 0.9);
    s += '<path d="M9.5 19.4 L11 22.6 L9.5 24.6 L8 22.6 Z" fill="#e05a3a" stroke="#8a2f1e" stroke-width="0.4"/>';
    s += '</g></g>';
    return wrap('dengxing', s);
  }

  // ---------------- 凤仪宫阙：朱红宫框 + 凤冠 + 珠串垂饰 ----------------
  function svgFengyi() {
    let s = '';
    s += '<path d="' + band(7.2, 13.5, 9.6) + '" fill-rule="evenodd" fill="#a8303a"/>';
    s += rect(1, 1, 62, 62, 13.8, 'none', '#f2b6b4', 1.2, 0.95);
    s += rect(3.2, 3.2, 57.6, 57.6, 12, 'none', '#7c1f2a', 1.8, 0.9);
    s += rect(4.8, 4.8, 54.4, 54.4, 10.8, 'none', '#f0c67a', 0.9, 0.9);
    s += rect(8, 8, 48, 48, 9, 'none', '#ffe9d2', 1.3, 0.9);
    // 四角金卷草
    s += '<g fill="none" stroke="#f0c67a" stroke-width="1.9" stroke-linecap="round">' +
      '<path d="M2.6 11.6 V5.2 Q2.6 2.6 5.2 2.6 H11.6"/>' +
      '<path d="M52.4 2.6 H58.8 Q61.4 2.6 61.4 5.2 V11.6"/>' +
      '<path d="M2.6 52.4 V58.8 Q2.6 61.4 5.2 61.4 H11.6"/>' +
      '<path d="M61.4 52.4 V58.8 Q61.4 61.4 58.8 61.4 H52.4"/></g>';
    s += curl(15.6, 4.4, 0.74, '#ffe0a8', 10) + curl(48.4, 4.4, 0.74, '#ffe0a8', -10);
    s += curl(15.8, 59.6, 0.7, '#ffe0a8', 190) + curl(48.2, 59.6, 0.7, '#ffe0a8', 170);
    // 两侧粉霞晕带
    s += path('M9.4 23 Q11 32 9.4 41', 'none', '#f2a8aa', 1.4, 0.55);
    s += path('M54.6 23 Q53 32 54.6 41', 'none', '#f2a8aa', 1.4, 0.55);
    // 顶部凤冠
    s += '<g transform="translate(32 6.2)">';
    // 展开的双翼（外金内粉）
    s += path('M-2.6 1 Q-10.6 -8.4 -19 -4.4 Q-12.6 -2.6 -8.6 0.6 Q-13.6 0.4 -16.6 3.8 Q-9.6 4.2 -4.4 3.4 Z', '#f0b968', '#8a3a1e', 0.7);
    s += path('M2.6 1 Q10.6 -8.4 19 -4.4 Q12.6 -2.6 8.6 0.6 Q13.6 0.4 16.6 3.8 Q9.6 4.2 4.4 3.4 Z', '#ffd79e', '#8a3a1e', 0.7);
    s += path('M-5 0 Q-10.6 -5.4 -14.6 -3.6 M-5.6 2.2 Q-10 0.6 -13.4 2.6', 'none', '#c9573a', 0.6, 0.8);
    s += path('M5 0 Q10.6 -5.4 14.6 -3.6 M5.6 2.2 Q10 0.6 13.4 2.6', 'none', '#d97a4a', 0.6, 0.8);
    // 凤首
    s += path('M0 -7.8 Q3.4 -5.4 2.6 -1.6 Q1.6 1.8 0 2.2 Q-1.6 1.8 -2.6 -1.6 Q-3.4 -5.4 0 -7.8 Z', '#f6c680', '#8a3a1e', 0.7);
    s += path('M0 -8.6 L1.6 -11.4 L0 -10.2 L-1.6 -11.4 Z', '#ffd87a', '#8a3a1e', 0.5);
    s += path('M0 -7.2 L0 -9.6 M-2 -8.4 L-4.6 -10.4 M2 -8.4 L4.6 -10.4', 'none', '#ffe2a0', 0.9);
    s += circle(-1.1, -2.4, 0.55, '#7c1f2a') + circle(1.1, -2.4, 0.55, '#7c1f2a');
    s += path('M-1.2 0.4 L0 1.8 L1.2 0.4', 'none', '#c95a2a', 0.6);
    s += circle(0, 3.4, 1.9, '#ffd87a', '#8a3a1e', 0.5);
    s += circle(0, 3.4, 0.8, '#fff6dc');
    s += '</g>';
    // 左右垂珠（轻摆）
    function tassel(x, dir) {
      let t = '<g><g class="fr-sw" style="animation-duration:4s;animation-delay:' + (dir > 0 ? '-1.3s' : '-0.5s') + ';transform-origin:50% 30%">';
      t += path('M' + x + ' 21 V26.6', 'none', '#f0c67a', 0.9);
      t += circle(x, 28.4, 1.9, '#fff2dc', '#b98a4a', 0.5);
      t += circle(x, 32, 1.5, '#f6c2c0', '#b98a4a', 0.45);
      t += circle(x, 35.2, 1.2, '#fff2dc', '#b98a4a', 0.4);
      t += path('M' + x + ' 36.6 L' + x + ' 41.4', 'none', '#f0c67a', 0.9);
      t += '<path d="M' + (x - 1.6) + ' 41.4 H' + (x + 1.6) + ' L' + x + ' 46.4 Z" fill="#e8a04a" stroke="#8a3a1e" stroke-width="0.4"/>';
      return t + '</g></g>';
    }
    s += tassel(4.9, -1) + tassel(59.1, 1);
    // 底部中心金菱
    s += '<path d="M32 56.4 L34.6 59.2 L32 62 L29.4 59.2 Z" fill="#f0c67a" stroke="#8a3a1e" stroke-width="0.5"/>';
    s += circle(32, 59.2, 0.9, '#fff6dc');
    return wrap('fengyi', s);
  }

  // ---------------- 青檐听雨：青瓦飞檐 + 雨丝 + 小荷 ----------------
  function svgQingyan() {
    let s = '';
    s += '<path d="' + band(7.2, 13.5, 9.6) + '" fill-rule="evenodd" fill="#2e7280"/>';
    s += rect(1, 1, 62, 62, 13.8, 'none', '#7fd0d8', 1.1, 0.95);
    s += rect(3.2, 3.2, 57.6, 57.6, 12, 'none', '#1c4b58', 2, 0.95);
    s += rect(5, 5, 54, 54, 10.4, 'none', '#e8c07a', 0.8, 0.85);
    s += rect(8, 8, 48, 48, 9, 'none', '#bfe8ee', 1.1, 0.7);
    // 四角金瓦当
    s += '<g fill="#e8c07a" stroke="#7a5a20" stroke-width="0.5">' +
      '<path d="M1.4 12 Q1.4 1.4 12 1.4 L12 5.2 Q4.8 5.2 5 12 Z"/>' +
      '<path d="M62.6 12 Q62.6 1.4 52 1.4 L52 5.2 Q59.2 5.2 59 12 Z"/>' +
      '<path d="M1.4 52 Q1.4 62.6 12 62.6 L12 58.8 Q4.8 58.8 5 52 Z"/>' +
      '<path d="M62.6 52 Q62.6 62.6 52 62.6 L52 58.8 Q59.2 58.8 59 52 Z"/></g>';
    // 顶部青瓦飞檐（左右各一段）
    s += '<g>';
    s += path('M13 4.6 Q19 -0.8 31.4 0.4 L29.6 4.2 Q21.6 3.4 17.4 6.6 Z', '#4f9eae', '#18414c', 0.7);
    s += path('M32 0.6 Q44 -0.8 51 4.6 L46.6 6.6 Q42.4 3.4 34.4 4.2 Z', '#5fb4c4', '#18414c', 0.7);
    s += path('M17.6 3.8 Q22 1.8 27.4 2.2', 'none', '#bfe8ee', 0.7, 0.8);
    s += path('M36.6 2.2 Q42 1.8 46.4 3.8', 'none', '#d8f4f8', 0.7, 0.8);
    // 瓦当圆头
    s += circle(15.2, 5, 1.4, '#e8c07a', '#7a5a20', 0.4) + circle(19.4, 3.4, 1.3, '#e8c07a', '#7a5a20', 0.4) +
      circle(27.6, 2.6, 1.3, '#e8c07a', '#7a5a20', 0.4) + circle(34.4, 2.6, 1.3, '#e8c07a', '#7a5a20', 0.4) +
      circle(42.6, 3.4, 1.3, '#e8c07a', '#7a5a20', 0.4) + circle(48.8, 5, 1.4, '#e8c07a', '#7a5a20', 0.4);
    s += '</g>';
    // 檐下水珠 + 雨丝
    const drops = [
      [6.2, 15, -0.2], [7.6, 27, -0.8], [6, 39, -1.5], [58.4, 14, -0.5], [59.6, 25, -1.1],
      [58.2, 37, -1.9], [22, 9.4, -0.35], [42.4, 9, -0.9], [31, 6.8, -1.3], [6.8, 50, -0.65]
    ];
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      s += '<g class="fr-rain" style="animation-delay:' + d[2] + 's">' +
        '<path d="M' + d[0] + ' ' + d[1] + ' l-1.3 4.6" stroke="#d6f2f8" stroke-width="0.85" stroke-linecap="round" opacity="0.9"/>' +
        '<circle cx="' + (d[0] - 1.0) + '" cy="' + (d[1] + 4.2) + '" r="0.55" fill="#e8fbff" opacity="0.85"/></g>';
    }
    // 左下小荷
    s += '<g transform="translate(10 57)">';
    s += path('M-6.4 2 Q-4 -3.4 2.6 -1.2 Q-1 -0.4 -2.4 2.2 Z', '#4e9a78', '#235a44', 0.5);
    s += path('M0.6 2 Q4.4 -2 9 1 Q4.4 0.6 2.4 2.4 Z', '#63ab86', '#235a44', 0.5);
    s += path('M-1.6 -1.6 Q-2.4 -5.4 -0.4 -7.4 Q1.4 -5.2 0.6 -1.8 Z', '#f6a8c0', '#b5537a', 0.5);
    s += circle(-0.4, -6.4, 0.55, '#ffe0ea');
    s += '</g>';
    // 右下小水纹
    s += path('M46.6 57.4 Q50 55.6 53.4 57.4 Q56.8 55.8 60 57.4', 'none', '#a8e2ee', 0.9, 0.75);
    s += path('M48.4 60.2 Q51.4 58.8 54.4 60.2', 'none', '#a8e2ee', 0.8, 0.55);
    return wrap('qingyan', s);
  }

  // ---------------- 铂光映月：铂银框 + 双弯月 + 流光 ----------------
  function svgBoyue() {
    let s = '';
    s += '<path d="' + band(7, 14, 10) + '" fill-rule="evenodd" fill="#cfd9e6"/>';
    s += rect(1, 1, 62, 62, 14, 'none', '#f6f9ff', 1.5, 0.95);
    s += rect(2.8, 2.8, 58.4, 58.4, 12.6, 'none', '#8fa1b8', 1.6, 0.95);
    s += rect(5, 5, 54, 54, 11, 'none', '#eef4ff', 0.9, 0.85);
    s += rect(8.4, 8.4, 47.2, 47.2, 8.6, 'none', '#6f85a0', 1.1, 0.85);
    // 银蓝内晕线
    s += rect(6.4, 6.4, 51.2, 51.2, 10, 'none', '#a9c6ea', 0.8, 0.9);
    // 左上高光弧
    s += path('M6 15 Q6.4 6.4 15 6', 'none', '#ffffff', 2.1, 0.9);
    s += path('M49 58 Q58 57.4 58 48.4', 'none', '#ffffff', 1.6, 0.55);
    // 顶部流光
    s += '<rect class="fr-sheen" x="13" y="2.4" width="11" height="2.4" rx="1.2" fill="#ffffff" opacity="0.9"/>';
    // 右上弯月
    s += circle(53.6, 11, 7.4, '#fff3c0', null, null, 0.35, 'fr-glow', -0.3);
    s += circle(53.6, 11, 4.8, '#fff8dc');
    s += circle(56, 9.2, 4.2, '#cfd9e6');
    // 左下小弯月
    s += circle(10.2, 53.6, 4.2, '#e8f1ff', null, null, 0.9, 'fr-tw', -1.6);
    s += circle(11.8, 52.4, 3.5, '#cfd9e6');
    // 星芒
    const pts = [[15.6, 10.2, 1.5], [48.6, 21, 1.2], [12.4, 27, 1.1], [52.4, 46.4, 1.3], [24, 56.8, 1.2], [42.6, 57.4, 1]];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      s += '<g class="fr-tw" style="animation-delay:' + (-i * 0.5) + 's;transform-box:fill-box;transform-origin:center">' +
        '<path d="M' + p[0] + ' ' + (p[1] - p[2] * 1.8) + ' Q' + p[0] + ' ' + p[1] + ' ' + (p[0] + p[2] * 1.8) + ' ' + p[1] +
        ' Q' + p[0] + ' ' + p[1] + ' ' + p[0] + ' ' + (p[1] + p[2] * 1.8) + ' Q' + p[0] + ' ' + p[1] + ' ' + (p[0] - p[2] * 1.8) + ' ' + p[1] +
        ' Q' + p[0] + ' ' + p[1] + ' ' + p[0] + ' ' + (p[1] - p[2] * 1.8) + ' Z" fill="#ffffff" opacity="0.95"/></g>';
    }
    // 四角银铆钉
    s += circle(4.4, 4.4, 1.3, '#f6f9ff', '#7f93ad', 0.5) + circle(59.6, 4.4, 1.3, '#f6f9ff', '#7f93ad', 0.5) +
      circle(4.4, 59.6, 1.3, '#f6f9ff', '#7f93ad', 0.5) + circle(59.6, 59.6, 1.3, '#f6f9ff', '#7f93ad', 0.5);
    return wrap('boyue', s);
  }

  // ---------------- 岁暖梅香：朱红框 + 梅枝梅花 + 暖灯 ----------------
  function svgSuinuan() {
    let s = '';
    s += '<path d="' + band(7.2, 13.5, 9.6) + '" fill-rule="evenodd" fill="#a53a34"/>';
    s += rect(1, 1, 62, 62, 13.8, 'none', '#e8b45e', 1.3, 0.95);
    s += rect(3.2, 3.2, 57.6, 57.6, 12, 'none', '#7a241f', 1.8, 0.92);
    s += rect(5, 5, 54, 54, 10.4, 'none', '#f0c67a', 0.8, 0.9);
    s += rect(8, 8, 48, 48, 9, 'none', '#f8dcc0', 1.2, 0.85);
    // 四角金包角
    s += '<g fill="none" stroke="#f0c67a" stroke-width="2.1" stroke-linecap="round">' +
      '<path d="M2.6 11.6 V5.2 Q2.6 2.6 5.2 2.6 H11.6"/>' +
      '<path d="M52.4 2.6 H58.8 Q61.4 2.6 61.4 5.2 V11.6"/>' +
      '<path d="M2.6 52.4 V58.8 Q2.6 61.4 5.2 61.4 H11.6"/>' +
      '<path d="M61.4 52.4 V58.8 Q61.4 61.4 58.8 61.4 H52.4"/></g>';
    // 左上梅枝
    s += path('M1.6 19 Q7.4 13.6 12.8 8.4 Q15.4 5.6 18.6 4.6', 'none', '#5c3320', 1.7);
    s += path('M8.6 12 Q11.4 12.6 14.4 10.6 M13.4 8 Q16 9.2 19 8.4 M6 14.6 Q6.6 18 4.6 20.6', 'none', '#5c3320', 1.1);
    // 梅花（带轻微呼吸闪动）
    s += '<g class="fr-bloom" style="transform-origin:50% 50%">' +
      blossom(8.4, 14.6, 3.6, '#f7a6bc', '#fbd9e2', 12) +
      blossom(15, 7.6, 3.2, '#ffc2d2', '#fff0f4', -20) +
      blossom(4.6, 20.6, 2.4, '#f28aa6', '#fbd9e2', 30) +
      blossom(19.4, 12, 2.2, '#ffd0dc', '#fff6f8', 58) +
      '</g>';
    // 花苞
    s += circle(20, 4.6, 1.2, '#f08fa8') + circle(11.2, 12.2, 1, '#f7b0c2') + circle(5.4, 9.4, 0.9, '#f08fa8');
    // 右上暖灯（摇曳）
    s += '<g><g class="fr-sw" style="animation-duration:3.9s;animation-delay:-0.7s;transform-origin:50% 14%">';
    s += circle(56.6, 11.4, 8.2, '#ffb35a', null, null, 0.26, 'fr-glow', -0.5);
    s += path('M55.2 4.4 Q56 6.4 56.4 8', 'none', '#f0c67a', 0.9);
    s += rect(53.6, 7.8, 5.6, 1.6, 0.7, '#e8b45e', '#7a4a1a', 0.4);
    s += '<ellipse cx="56.4" cy="12.6" rx="4.2" ry="4.2" fill="#ffa64a" stroke="#b35a14" stroke-width="0.65"/>';
    s += '<ellipse cx="56.4" cy="12.4" rx="2.4" ry="3.1" fill="#ffdf9a"/>';
    s += path('M56.4 8.6 V16.6 M53.6 12.4 H59.2', 'none', '#d07a22', 0.55, 0.7);
    s += rect(54.4, 16.6, 4, 1.4, 0.6, '#e8b45e', '#7a4a1a', 0.4);
    s += path('M56.4 18 V19.4', 'none', '#f0c67a', 0.9);
    s += '<path d="M56.4 19.2 L57.8 22.4 L56.4 24.4 L55 22.4 Z" fill="#e8b45e" stroke="#8a5a1e" stroke-width="0.4"/>';
    s += '</g></g>';
    // 飘落小花瓣
    s += '<g class="fr-drift"><path d="M22.4 15.4 Q25.8 13.8 26.2 16 Q24.2 18.2 22.4 15.4 Z" fill="#ffc2d2"/></g>';
    s += '<g class="fr-drift" style="animation-delay:-3s"><path d="M40.6 5.8 Q43.8 4.6 44 6.8 Q42.2 8.6 40.6 5.8 Z" fill="#f7a6bc"/></g>';
    s += '<g class="fr-drift" style="animation-delay:-4.6s"><path d="M45.4 54.4 Q48.4 53 48.8 55.2 Q46.8 57.2 45.4 54.4 Z" fill="#ffd0dc"/></g>';
    // 底部金梅小印
    s += blossom(32, 59.4, 2.6, '#e8b45e', '#7a241f', 0);
    return wrap('suinuan', s);
  }

  const PAINTERS = {
    ruishou: svgRuishou,
    zhuying: svgZhuying,
    dengxing: svgDengxing,
    fengyi: svgFengyi,
    qingyan: svgQingyan,
    boyue: svgBoyue,
    suinuan: svgSuinuan
  };

  window.FramePaint = {
    has: function (style) { return !!PAINTERS[style]; },
    svg: function (style, size) {
      const fn = PAINTERS[style];
      if (!fn) return '';
      let out = fn();
      if (size) out = out.replace('<svg class="frame-svg', '<svg width="' + size + '" height="' + size + '" class="frame-svg');
      else out = out.replace('<svg class="frame-svg', '<svg width="64" height="64" class="frame-svg');
      return out;
    }
  };
})();
