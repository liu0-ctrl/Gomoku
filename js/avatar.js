/*
 * Avatar —— 头像
 *   · 15 款内置国风预设（纯内联 SVG，无外部资源、无 id 冲突）
 *   · 自定义头像：本地选图 → 居中裁成正方形 → 压缩成 dataURL 存 localStorage（最多 8 张）
 *   状态放在 Shop.state：state.avatar = { type:'preset'|'custom', id, index }，state.customAvatars = [dataURL...]
 */
(function () {
  'use strict';

  const MAX_CUSTOM = 8;
  const OUT = 144;

  // ---------------- SVG 小工具 ----------------
  function svg(inner) {
    return '<svg viewBox="0 0 64 64" class="avatar-art" aria-hidden="true">' + inner + '</svg>';
  }
  function eyes(cx, cy, dx, col) {
    col = col || '#33241a';
    return '<ellipse cx="' + (cx - dx) + '" cy="' + cy + '" rx="1.5" ry="1.9" fill="' + col + '"/>' +
      '<ellipse cx="' + (cx + dx) + '" cy="' + cy + '" rx="1.5" ry="1.9" fill="' + col + '"/>';
  }
  function smile(cx, cy, w, col) {
    return '<path d="M' + (cx - w) + ' ' + cy + ' Q' + cx + ' ' + (cy + w * 0.95) + ' ' + (cx + w) + ' ' + cy +
      '" fill="none" stroke="' + (col || '#8a4b2c') + '" stroke-width="1.3" stroke-linecap="round"/>';
  }
  function blush(cx, cy, dx, col) {
    col = col || '#f5a9a0';
    return '<ellipse cx="' + (cx - dx) + '" cy="' + cy + '" rx="2.6" ry="1.5" fill="' + col + '" opacity="0.75"/>' +
      '<ellipse cx="' + (cx + dx) + '" cy="' + cy + '" rx="2.6" ry="1.5" fill="' + col + '" opacity="0.75"/>';
  }
  function head(cx, cy, r, skin) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + skin + '"/>';
  }
  function robe(color, collar) {
    return '<path d="M9 64 Q11 43 32 43 Q53 43 55 64Z" fill="' + color + '"/>' +
      '<path d="M24 44 L32 55 L40 44" fill="none" stroke="' + collar + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>';
  }
  function bangs(color, top, bottom) {
    top = top || 11;
    bottom = bottom || 25.5;
    return '<path d="M20.4 ' + bottom + ' Q19 ' + top + ' 32 ' + top + ' Q45 ' + top + ' 43.6 ' + bottom +
      ' Q40 ' + (top + 7.6) + ' 32 ' + (top + 7.6) + ' Q24 ' + (top + 7.6) + ' 20.4 ' + bottom + 'Z" fill="' + color + '"/>';
  }
  function blossom(cx, cy, r, petal, core, rot) {
    let s = '<g transform="translate(' + cx + ' ' + cy + ') rotate(' + (rot || 0) + ')">';
    for (let i = 0; i < 5; i++) {
      const a = (i * 72 - 90) * Math.PI / 180;
      s += '<circle cx="' + (Math.cos(a) * r * 0.56).toFixed(2) + '" cy="' + (Math.sin(a) * r * 0.56).toFixed(2) +
        '" r="' + (r * 0.46).toFixed(2) + '" fill="' + petal + '"/>';
    }
    s += '<circle cx="0" cy="0" r="' + (r * 0.3).toFixed(2) + '" fill="' + core + '"/>';
    return s + '</g>';
  }

  // ---------------- 内置预设 ----------------
  const PRESETS = [
    {
      id: 'shusheng', name: '书生',
      svg: svg('<rect width="64" height="64" fill="#f3dfb8"/>' +
        '<circle cx="32" cy="9.6" r="4.4" fill="#b9772f"/><rect x="28.6" y="11.4" width="6.8" height="2.4" rx="1.2" fill="#e0a838"/>' +
        head(32, 26, 11.5, '#fbe6c8') + bangs('#b9772f') + eyes(32, 27.5, 4.6) + smile(32, 32.6, 3) +
        robe('#3f6f7d', '#f0dba0'))
    },
    {
      id: 'qingshan', name: '青衫客',
      svg: svg('<rect width="64" height="64" fill="#cfe6d6"/>' +
        '<path d="M0 50 Q16 42 32 48 Q48 42 64 50 V64 H0Z" fill="#b4d6c0" opacity="0.7"/>' +
        '<circle cx="32" cy="9.4" r="4.2" fill="#2b2622"/><rect x="25" y="9" width="14" height="2" rx="1" fill="#7fd1b9"/>' +
        head(32, 26, 11.5, '#f7e2c6') + bangs('#2b2622') + eyes(32, 27.5, 4.6) + smile(32, 32.6, 3) +
        robe('#2f6f62', '#e8f2e4'))
    },
    {
      id: 'moke', name: '墨衣客',
      svg: svg('<rect width="64" height="64" fill="#565c68"/>' +
        '<circle cx="32" cy="9.6" r="4.4" fill="#1c1c20"/><rect x="28.6" y="11.4" width="6.8" height="2.4" rx="1.2" fill="#c9a35a"/>' +
        head(32, 26, 11.5, '#f3dcc0') + bangs('#1c1c20') + eyes(32, 27.5, 4.6) + smile(32, 32.6, 2.6) +
        robe('#24272c', '#c9a35a') + '<path d="M20 58 H44" stroke="#b84337" stroke-width="3"/>')
    },
    {
      id: 'hongzhuang', name: '红妆',
      svg: svg('<rect width="64" height="64" fill="#f8d9d6"/>' +
        '<path d="M16 30 Q15 10 32 10 Q49 10 48 30 L50 48 Q45 41 40 41 L24 41 Q19 41 14 48Z" fill="#2b2028"/>' +
        head(32, 27, 10.6, '#fde9d6') + bangs('#2b2028', 12.5, 26) + eyes(32, 28, 4.4) + blush(32, 31.4, 6.4) + smile(32, 32.8, 2.6, '#c2463f') +
        blossom(43, 15, 4.6, '#f79bb2', '#ffe08a', 0) +
        robe('#c8343c', '#f6d9a0'))
    },
    {
      id: 'zhulweng', name: '竹笠翁',
      svg: svg('<rect width="64" height="64" fill="#efe6cf"/>' +
        robe('#7b7f86', '#d9d2c0') +
        head(32, 31, 10.2, '#f0d2b0') + eyes(32, 31, 4.2) +
        '<path d="M23 35 Q32 54 41 35 Q32 41 23 35Z" fill="#f7f5ef"/>' +
        '<path d="M6 25 L32 8 L58 25 Z" fill="#c9a45c"/><path d="M6 25 H58" stroke="#9a7436" stroke-width="2.4" stroke-linecap="round"/>' +
        '<path d="M32 8 L20 25 M32 8 L32 25 M32 8 L44 25" stroke="#a98344" stroke-width="1" opacity="0.8"/>')
    },
    {
      id: 'yuguan', name: '玉冠公子',
      svg: svg('<rect width="64" height="64" fill="#d9e6f5"/>' +
        '<path d="M18 28 Q17 11 32 11 Q47 11 46 28 L47 50 H17Z" fill="#2a2a33"/>' +
        head(32, 27, 11, '#fbe7d0') + bangs('#2a2a33') + eyes(32, 28, 4.5) + smile(32, 33, 2.8) +
        '<rect x="26.5" y="4.5" width="11" height="8" rx="2.2" fill="#7fd1b9" stroke="#2f8f7a" stroke-width="1"/>' +
        '<circle cx="32" cy="8.4" r="1.8" fill="#fff3c4"/>' +
        robe('#f7f9fc', '#6f9fd8'))
    },
    {
      id: 'nvwu', name: '女侠',
      svg: svg('<rect width="64" height="64" fill="#dcd2ea"/>' +
        '<g transform="rotate(-38 32 32)"><rect x="30" y="0" width="4" height="36" rx="1.4" fill="#9aa3b2"/>' +
        '<rect x="25.6" y="34" width="12.8" height="3.6" rx="1.4" fill="#c9a35a"/>' +
        '<rect x="30.3" y="37.4" width="3.4" height="14" rx="1.4" fill="#5b3a22"/></g>' +
        '<path d="M38 12 Q54 9 53 27 Q50 19 42 19Z" fill="#2a2230"/><circle cx="40" cy="14" r="2.6" fill="#d8443a"/>' +
        head(31, 27, 10.8, '#fbe4d0') + bangs('#2a2230') + eyes(31, 28, 4.4) + smile(31, 33, 2.4) +
        robe('#8c2f39', '#2a2230'))
    },
    {
      id: 'xianhe', name: '仙鹤',
      svg: svg('<rect width="64" height="64" fill="#dcebe9"/>' +
        '<path d="M14 54 Q6 48 9 40 Q18 44 21 52Z" fill="#2b2b2b"/>' +
        '<ellipse cx="33" cy="51" rx="18" ry="13" fill="#ffffff"/>' +
        '<path d="M18 52 Q24 38 42 42 Q34 47 30 58Z" fill="#eef4f4"/>' +
        '<path d="M39 46 Q47 31 38 21 Q35.5 17.5 39 15.5 L43.5 16.5 Q53 29 49 47Z" fill="#2b2b2b"/>' +
        '<path d="M42 44 Q48 31 41 21" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.85"/>' +
        head(39, 15, 5, '#ffffff') + '<ellipse cx="39.6" cy="11" rx="3.3" ry="2.1" fill="#d8443a"/>' +
        '<path d="M43 13.6 L56 16.6 L43 18Z" fill="#d9a441"/>' +
        '<circle cx="40.6" cy="14.8" r="1.1" fill="#222222"/>')
    },
    {
      id: 'xiongmao', name: '熊猫',
      svg: svg('<rect width="64" height="64" fill="#cfe3c0"/>' +
        '<path d="M6 60 Q8 40 4 24 M12 62 Q14 44 12 30" stroke="#7fae72" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
        '<circle cx="19" cy="17" r="6.6" fill="#2a2a2a"/><circle cx="45" cy="17" r="6.6" fill="#2a2a2a"/>' +
        '<ellipse cx="32" cy="35" rx="19" ry="17" fill="#ffffff"/>' +
        '<ellipse cx="24" cy="32" rx="5.6" ry="6.6" transform="rotate(-20 24 32)" fill="#2a2a2a"/>' +
        '<ellipse cx="40" cy="32" rx="5.6" ry="6.6" transform="rotate(20 40 32)" fill="#2a2a2a"/>' +
        '<circle cx="24.6" cy="31" r="1.7" fill="#ffffff"/><circle cx="39.4" cy="31" r="1.7" fill="#ffffff"/>' +
        '<ellipse cx="32" cy="40" rx="3.1" ry="2.2" fill="#2a2a2a"/>' +
        '<path d="M32 42 Q29 46 26 44 M32 42 Q35 46 38 44" fill="none" stroke="#2a2a2a" stroke-width="1.3" stroke-linecap="round"/>' +
        blush(32, 43, 11, '#f7b7b0'))
    },
    {
      id: 'maomi', name: '狸奴',
      svg: svg('<rect width="64" height="64" fill="#f6dcb4"/>' +
        '<path d="M12 27 L15 8 L28 19Z" fill="#e8913c"/><path d="M52 27 L49 8 L36 19Z" fill="#e8913c"/>' +
        '<path d="M15.5 23 L17 12.5 L24 19Z" fill="#f7b9a8"/><path d="M48.5 23 L47 12.5 L40 19Z" fill="#f7b9a8"/>' +
        '<ellipse cx="32" cy="35" rx="19" ry="17" fill="#f0a64c"/>' +
        '<path d="M32 18 V25 M26 19.5 L27.5 25 M38 19.5 L36.5 25" stroke="#c97428" stroke-width="2.2" stroke-linecap="round"/>' +
        '<ellipse cx="32" cy="42" rx="10" ry="7" fill="#fff7ea"/>' +
        '<ellipse cx="24" cy="33" rx="2.6" ry="3.2" fill="#3a2a1c"/><ellipse cx="40" cy="33" rx="2.6" ry="3.2" fill="#3a2a1c"/>' +
        '<circle cx="24.8" cy="31.8" r="0.9" fill="#ffffff"/><circle cx="40.8" cy="31.8" r="0.9" fill="#ffffff"/>' +
        '<path d="M30 38.4 H34 L32 41.2Z" fill="#e88a8a"/>' +
        '<path d="M32 41.2 Q29.4 44 27.4 42.4 M32 41.2 Q34.6 44 36.6 42.4" fill="none" stroke="#7a4a2a" stroke-width="1.2" stroke-linecap="round"/>' +
        '<path d="M8 38 H17 M8 42 H17 M56 38 H47 M56 42 H47" stroke="#ffffff" stroke-width="1.1" stroke-linecap="round" opacity="0.9"/>')
    },
    {
      id: 'jinyu', name: '锦鲤',
      svg: svg('<rect width="64" height="64" fill="#bfe0dc"/>' +
        '<ellipse cx="30" cy="42" rx="26" ry="15" fill="none" stroke="#ffffff" stroke-width="1.4" opacity="0.55"/>' +
        '<circle cx="49" cy="18" r="12" fill="#5fa67a"/><path d="M49 18 L41 12 M49 18 L57 12 M49 18 L49 28 M49 18 L40 22" stroke="#3f7f58" stroke-width="1.1"/>' +
        '<path d="M15 45 Q6 39 8 30 Q14 37 19 41Z" fill="#f28b6a"/><path d="M15 45 Q8 50 12 56 Q17 51 20 46Z" fill="#f7a98d"/>' +
        '<path d="M14 44 Q22 26 40 28 Q51 30 53 38 Q49 48 35 50 Q22 50 14 44Z" fill="#fff7ee"/>' +
        '<path d="M24 34 Q30 30 34 34 Q32 40 26 40Z" fill="#e2533f"/><path d="M40 44 Q45 42 47 45 Q44 49 40 48Z" fill="#e2533f"/>' +
        '<path d="M30 49 Q34 54 40 52 Q38 48 34 48Z" fill="#f7c0a8"/>' +
        '<circle cx="46.6" cy="34.4" r="1.5" fill="#222222"/>')
    },
    {
      id: 'meihua', name: '梅花',
      svg: svg('<rect width="64" height="64" fill="#f4f1ea"/>' +
        '<path d="M3 55 Q17 45 27 37 Q38 28 51 11" fill="none" stroke="#5a3a2a" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M27 37 Q24 27 18 22 M40 26 Q48 29 55 27" fill="none" stroke="#5a3a2a" stroke-width="2.6" stroke-linecap="round"/>' +
        blossom(30, 35, 8, '#f7a6bc', '#c8343c', 0) + blossom(47, 16, 6.6, '#f9b9c9', '#c8343c', 20) +
        blossom(18, 21, 6, '#f490a8', '#d8506a', 40) +
        '<circle cx="54" cy="27" r="2.6" fill="#f7a6bc"/><circle cx="38" cy="14" r="2.2" fill="#f9b9c9"/>')
    },
    {
      id: 'chazhan', name: '茶盏',
      svg: svg('<rect width="64" height="64" fill="#4b3a2c"/>' +
        '<ellipse cx="32" cy="51" rx="23" ry="6" fill="#6f5a48"/>' +
        '<path d="M13 34 H51 Q50 52 32 52 Q14 52 13 34Z" fill="#dfe9de"/>' +
        '<ellipse cx="32" cy="34" rx="19" ry="5.4" fill="#cfe0d2"/>' +
        '<ellipse cx="32" cy="34.6" rx="15.4" ry="3.9" fill="#b5762f"/>' +
        '<path d="M26 28 Q22 20 27 14 M34 26 Q38 18 33 10 M42 28 Q46 21 41 15" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.7"/>')
    },
    {
      id: 'shanshui', name: '山水',
      svg: svg('<rect width="64" height="64" fill="#e3ebe6"/>' +
        '<circle cx="45" cy="17" r="8" fill="#fff8e0"/>' +
        '<path d="M0 44 Q14 26 26 38 Q38 22 50 36 Q58 30 64 34 V64 H0Z" fill="#9db8ae"/>' +
        '<rect x="0" y="41" width="64" height="6" fill="#ffffff" opacity="0.45"/>' +
        '<path d="M0 52 Q18 38 32 48 Q46 36 64 48 V64 H0Z" fill="#6f9b8c"/>' +
        '<path d="M0 60 Q22 50 40 58 Q54 52 64 56 V64 H0Z" fill="#3f7465"/>' +
        '<path d="M14 16 q4 -4 8 0 q4 -4 8 0" fill="none" stroke="#4a5a55" stroke-width="1.4" stroke-linecap="round"/>')
    },
    {
      id: 'yutu', name: '月兔',
      svg: svg('<rect width="64" height="64" fill="#2c3566"/>' +
        '<circle cx="32" cy="32" r="24" fill="#f6e7b4"/>' +
        '<path d="M6 50 Q16 44 26 50 Q36 44 46 50 Q54 46 60 50 V64 H6Z" fill="#ffffff" opacity="0.28"/>' +
        '<ellipse cx="32.4" cy="18" rx="2.5" ry="7.4" transform="rotate(-12 32.4 18)" fill="#ffffff"/>' +
        '<ellipse cx="38.6" cy="18" rx="2.5" ry="7.4" transform="rotate(12 38.6 18)" fill="#ffffff"/>' +
        '<ellipse cx="29" cy="41" rx="10.5" ry="9" fill="#ffffff"/>' + head(35.5, 29, 7.4, '#ffffff') +
        '<circle cx="20.5" cy="43" r="3.2" fill="#ffffff"/>' +
        '<circle cx="38" cy="28" r="1.2" fill="#c2453f"/>' + blush(35.5, 31.4, 4.6, '#f7b7b0'))
    }
  ];

  function preset(id) {
    return PRESETS.find(function (p) { return p.id === id; }) || null;
  }

  // ---------------- 状态读写 ----------------
  function state() {
    return (window.Shop && window.Shop.state) || null;
  }
  function save() {
    if (window.Shop && window.Shop.save) window.Shop.save();
  }
  function cur() {
    const s = state();
    return (s && s.avatar) || { type: 'preset', id: 'shusheng', index: 0 };
  }
  function customs() {
    const s = state();
    return (s && Array.isArray(s.customAvatars)) ? s.customAvatars : [];
  }

  // 当前头像的 HTML（预设 SVG 或自定义图片）
  function inner() {
    const av = cur();
    if (av.type === 'custom') {
      const src = customs()[av.index];
      if (src) return '<img class="avatar-art" src="' + src + '" alt="自定义头像">';
      return PRESETS[0].svg;
    }
    return (preset(av.id) || PRESETS[0]).svg;
  }

  function setPreset(id) {
    const s = state();
    if (!s || !preset(id)) return false;
    s.avatar = { type: 'preset', id: id, index: 0 };
    save();
    return true;
  }

  function setCustom(index) {
    const s = state();
    if (!s || !customs()[index]) return false;
    s.avatar = { type: 'custom', id: 'custom', index: index };
    save();
    return true;
  }

  function addCustom(dataUrl) {
    const s = state();
    if (!s || !dataUrl) return -1;
    if (!Array.isArray(s.customAvatars)) s.customAvatars = [];
    s.customAvatars.push(dataUrl);
    while (s.customAvatars.length > MAX_CUSTOM) s.customAvatars.shift();
    const idx = s.customAvatars.length - 1;
    s.avatar = { type: 'custom', id: 'custom', index: idx };
    save();
    return idx;
  }

  function removeCustom(index) {
    const s = state();
    if (!s || !customs()[index]) return false;
    s.customAvatars.splice(index, 1);
    const av = cur();
    if (av.type === 'custom') {
      if (!s.customAvatars.length) s.avatar = { type: 'preset', id: 'shusheng', index: 0 };
      else s.avatar = { type: 'custom', id: 'custom', index: Math.min(index, s.customAvatars.length - 1) };
    } else if (typeof av.index === 'number' && av.index > index) {
      av.index -= 1;
    }
    save();
    return true;
  }

  // ---------------- 本地选图 → 裁切压缩 ----------------
  let input = null;
  let pending = null;

  function cropSquare(img) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const side = Math.min(iw, ih);
    const sx = (iw - side) / 2;
    const sy = (ih - side) / 2;
    let size = OUT;
    let q = 0.86;
    let url = '';
    for (let i = 0; i < 3; i++) {
      const cv = document.createElement('canvas');
      cv.width = cv.height = size;
      const c = cv.getContext('2d');
      c.fillStyle = '#f4ecd6';
      c.fillRect(0, 0, size, size);
      c.drawImage(img, sx, sy, side, side, 0, 0, size, size);
      url = cv.toDataURL('image/jpeg', q);
      if (url.length < 90000) break;
      size = Math.round(size * 0.8);
      q = 0.78;
    }
    return url;
  }

  function handleFile(file, cb) {
    if (!file) return;
    if (file.type && !/^image\//.test(file.type)) {
      if (cb) cb(null, '请选择图片文件');
      return;
    }
    const reader = new FileReader();
    reader.onerror = function () { if (cb) cb(null, '图片读取失败'); };
    reader.onload = function () {
      const img = new Image();
      img.onerror = function () { if (cb) cb(null, '图片无法解析'); };
      img.onload = function () {
        let url = '';
        try { url = cropSquare(img); } catch (e) { url = ''; }
        if (cb) cb(url || null, url ? null : '图片处理失败');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  // 打开系统选图；cb(dataURL, err)
  function pick(cb) {
    if (!input) {
      input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.id = 'avatarFileInput';
      input.style.display = 'none';
      document.body.appendChild(input);
      input.addEventListener('change', function () {
        const file = input.files && input.files[0];
        const done = pending;
        pending = null;
        input.value = '';
        if (!file) return;
        handleFile(file, function (url, err) { if (done) done(url, err); });
      });
    }
    pending = cb || null;
    input.value = '';
    input.click();
  }

  window.Avatar = {
    PRESETS: PRESETS,
    MAX_CUSTOM: MAX_CUSTOM,
    preset: preset,
    inner: inner,
    current: cur,
    customs: customs,
    setPreset: setPreset,
    setCustom: setCustom,
    addCustom: addCustom,
    removeCustom: removeCustom,
    pick: pick
  };
})();
