(function () {
  'use strict';

  const KEY = 'gmx_ui_skin';

  const SKINS = [
    {
      id: 'blossom',
      name: '绯樱笺',
      desc: '奶油粉笺 · 金线花影',
      theme: 'sakura',
      icon: '🌸',
      swatch: 'linear-gradient(180deg,#fff8f4,#ffd9e4)'
    },
    {
      id: 'guofeng',
      name: '国风原皮',
      desc: '宣纸山水 · 原木雕花棋牌',
      theme: 'guofeng',
      icon: '🏮',
      swatch: 'linear-gradient(180deg,#f5ecd8,#b7d5bd)'
    },
    {
      id: 'christmas',
      name: '圣诞树',
      desc: '雪夜松绿 · 彩灯圣诞树与飘雪',
      theme: 'christmas',
      icon: '🎄',
      swatch: 'linear-gradient(180deg,#164a38,#c8e4dc)'
    },
    {
      id: 'inknight',
      name: '墨夜流金',
      desc: '深墨夜色 · 金纹雅致',
      theme: 'inknight',
      icon: '🌙',
      swatch: 'linear-gradient(180deg,#1e2a3a,#607270)'
    }
  ];

  // 默认使用最早那版「国风原皮」，不再默认切到绯樱笺
  let current = 'guofeng';
  try {
    const saved = window.localStorage.getItem(KEY);
    if (saved && SKINS.some(function (s) { return s.id === saved; })) current = saved;
  } catch (e) { /* ignore */ }

  function get(id) {
    return SKINS.find(function (s) { return s.id === id; }) || SKINS[0];
  }

  function currentSkin() {
    return get(current);
  }

  function render() {
    const wrap = document.getElementById('skinCards');
    if (!wrap) return;
    wrap.innerHTML = SKINS.map(function (s) {
      const active = s.id === current;
      return '<div class="skin-row' + (active ? ' active' : '') + '">' +
        '<div class="skin-swatch" style="background:' + s.swatch + '">' + s.icon + '</div>' +
        '<div class="skin-info"><b>' + s.name + '</b><small>' + s.desc + '</small></div>' +
        '<button class="skin-pick' + (active ? ' using' : '') + '" data-skin-id="' + s.id + '">' +
          (active ? '使用中' : '换此皮肤') +
        '</button>' +
        '</div>';
    }).join('');
  }

  function apply(id, silent) {
    const skin = get(id);
    current = skin.id;
    document.body.dataset.skin = skin.id;
    try { window.localStorage.setItem(KEY, skin.id); } catch (e) { /* ignore */ }
    if (window.Gomoku && window.Gomoku.setUiSkin) window.Gomoku.setUiSkin(skin.theme);
    if (window.Shop && window.Shop.refresh) window.Shop.refresh();
    if (!silent && window.SFX) window.SFX.click();
    render();
  }

  function init() {
    apply(current, true);
    const wrap = document.getElementById('skinCards');
    if (wrap) {
      wrap.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-skin-id]');
        if (btn) apply(btn.dataset.skinId);
      });
    }
  }

  window.UiSkin = {
    SKINS: SKINS,
    init: init,
    apply: apply,
    current: function () { return current; },
    currentSkin: currentSkin,
    get: get
  };
})();
