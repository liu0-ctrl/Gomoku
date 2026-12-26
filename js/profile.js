/*
 * Profile —— 个人信息面板
 *   顶部：头像（点击可直接换自定义头像）+ 昵称 + 段位 + 积分
 *   对局信息：胜 / 负 / 和 / 胜率
 *   页签：「头像」（内置预设 + 自定义上传）/「头像框」
 */
(function () {
  'use strict';

  let root = null;
  let tab = 'avatar';
  let tipTimer = null;

  function st() {
    return window.Shop.state;
  }

  function tip(msg) {
    const el = root.querySelector('#pfTip');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(tipTimer);
    tipTimer = setTimeout(function () { el.classList.add('hidden'); }, 1900);
  }

  function stats() {
    const s = st().stats || {};
    const games = s.games || 0;
    const wins = s.wins || 0;
    const draws = s.draws || 0;
    const losses = typeof s.losses === 'number' ? s.losses : Math.max(0, games - wins - draws);
    const rate = games ? Math.round(wins / games * 1000) / 10 : 0;
    return { games: games, wins: wins, losses: losses, draws: draws, rate: rate };
  }

  function renderHeader() {
    const s = st();
    const rk = window.Shop.rankInfo();
    const ss = stats();
    root.querySelector('#pfAvatarArt').innerHTML = window.Shop.avatarHtml(62);
    root.querySelector('#pfName').textContent = s.name;
    root.querySelector('#pfRank').textContent = rk.name;
    root.querySelector('#pfPoints').textContent = rk.points;
    root.querySelector('#pfWin').textContent = ss.wins;
    root.querySelector('#pfLose').textContent = ss.losses;
    root.querySelector('#pfDraw').textContent = ss.draws;
    root.querySelector('#pfRate').textContent = ss.rate + '%';
  }

  // 点击昵称就地改名：回车/失焦保存，Esc 取消
  function startEditName() {
    const el = root.querySelector('#pfName');
    if (!el || el.querySelector('input')) return;
    const input = document.createElement('input');
    input.className = 'pf-name-input';
    input.type = 'text';
    input.maxLength = 10;
    input.value = st().name || '';
    el.textContent = '';
    el.classList.add('editing');
    el.appendChild(input);
    input.focus();
    input.select();
    let done = false;
    function finish(apply) {
      if (done) return;
      done = true;
      el.classList.remove('editing');
      if (apply && window.Shop.setName(input.value)) {
        after('名字已更新');
      } else {
        renderHeader();
      }
    }
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        finish(true);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        finish(false);
      }
    });
    input.addEventListener('blur', function () { finish(true); });
  }

  function avatarTiles() {
    const cur = window.Avatar.current();
    const list = window.Avatar.customs();
    let html = '';
    list.forEach(function (src, i) {
      const act = cur.type === 'custom' && cur.index === i;
      html += '<div class="pf-tile custom' + (act ? ' active' : '') + '" data-act="custom" data-index="' + i + '" title="自定义头像 ' + (i + 1) + '">' +
        '<img class="avatar-art" src="' + src + '" alt="自定义头像 ' + (i + 1) + '">' +
        '<span class="pf-check">✓</span>' +
        '<span class="pf-del" data-act="del" data-index="' + i + '" title="删除这张">×</span></div>';
    });
    html += '<button class="pf-tile upload" data-act="upload" title="上传自定义头像">' +
      '<span class="pf-plus">＋</span><span class="pf-upload-txt">自定义</span></button>';
    window.Avatar.PRESETS.forEach(function (p) {
      const act = cur.type !== 'custom' && cur.id === p.id;
      html += '<div class="pf-tile' + (act ? ' active' : '') + '" data-act="preset" data-id="' + p.id + '" title="' + p.name + '">' +
        p.svg + '<span class="pf-check">✓</span><span class="pf-name">' + p.name + '</span></div>';
    });
    return html;
  }

  function frameInfoHtml() {
    const item = window.Shop.equipped('frame');
    return '<div class="pf-info-av">' + window.Shop.avatarHtml(52) + '</div>' +
      '<div class="pf-info-txt"><b>' + item.name + '</b>' +
      '<span>当前佩戴 · 点击下方头像框即可更换</span></div>';
  }

  function frameTiles() {
    const s = st();
    return window.Shop.ITEMS.frame.map(function (item) {
      const owned = window.Shop.isOwned('frame', item.id);
      const act = s.equipped.frame === item.id;
      const badge = item.badge ? '<span class="pf-badge b-' + item.badge.toLowerCase() + '">' + item.badge + '</span>' : '';
      const price = owned ? '' : '<span class="pf-price">' + window.Shop.coinIcon(12) + item.price + '</span>';
      return '<div class="pf-tile frame' + (act ? ' active' : '') + (owned ? '' : ' locked') + '" data-act="frame" data-id="' + item.id + '" title="' + item.name + '">' +
        '<div class="pf-frame-art">' + window.Shop.avatarInner() + window.Shop.frameSvg(item.frame.style, 68) + '</div>' +
        badge + price + '<span class="pf-check">✓</span><span class="pf-name">' + item.name + '</span></div>';
    }).join('');
  }

  function renderGrid() {
    const grid = root.querySelector('#pfGrid');
    const info = root.querySelector('#pfInfo');
    root.querySelectorAll('.pf-tab').forEach(function (b) {
      b.classList.toggle('active', b.dataset.tab === tab);
    });
    if (tab === 'frame') {
      info.classList.remove('hidden');
      info.innerHTML = frameInfoHtml();
      grid.innerHTML = frameTiles();
    } else {
      info.classList.add('hidden');
      grid.innerHTML = avatarTiles();
    }
  }

  function render() {
    if (!root) return;
    renderHeader();
    renderGrid();
  }

  function after(msg) {
    if (window.SFX) window.SFX.click();
    window.Shop.refresh();
    render();
    if (msg) tip(msg);
  }

  function upload() {
    window.Avatar.pick(function (url, err) {
      if (err || !url) {
        tip(err || '未选择图片');
        return;
      }
      window.Avatar.addCustom(url);
      after('已更换自定义头像');
    });
  }

  function onGridClick(e) {
    const del = e.target.closest('[data-act="del"]');
    if (del) {
      window.Avatar.removeCustom(parseInt(del.dataset.index, 10));
      after('已删除');
      return;
    }
    const t = e.target.closest('[data-act]');
    if (!t) return;
    const act = t.dataset.act;
    if (act === 'upload') { upload(); return; }
    if (act === 'preset') {
      window.Avatar.setPreset(t.dataset.id);
      after();
    } else if (act === 'custom') {
      window.Avatar.setCustom(parseInt(t.dataset.index, 10));
      after();
    } else if (act === 'frame') {
      const id = t.dataset.id;
      if (!window.Shop.isOwned('frame', id)) {
        if (!window.Shop.buy('frame', id)) { tip('金元宝不足，完成对局或打字领金可获得'); return; }
      } else {
        window.Shop.use('frame', id);
      }
      after();
    }
  }

  function open(which) {
    if (!root) return;
    if (which) tab = which;
    root.classList.remove('hidden');
    render();
    if (window.SFX) window.SFX.click();
  }

  function close() {
    if (!root) return;
    root.classList.add('hidden');
    if (window.SFX) window.SFX.click();
  }

  function init() {
    root = document.getElementById('profilePanel');
    if (!root) return;
    root.querySelector('#btnPfClose').addEventListener('click', close);
    const nameEl = root.querySelector('#pfName');
    if (nameEl) {
      nameEl.title = '点击修改昵称';
      nameEl.addEventListener('click', startEditName);
    }
    root.querySelector('#pfAvatarBtn').addEventListener('click', function (e) {
      e.stopPropagation();
      upload();
    });
    root.querySelectorAll('.pf-tab').forEach(function (b) {
      b.addEventListener('click', function () {
        tab = b.dataset.tab;
        if (window.SFX) window.SFX.click();
        renderGrid();
      });
    });
    root.querySelector('#pfGrid').addEventListener('click', onGridClick);
    root.querySelector('#btnPfHelp').addEventListener('click', function () {
      if (window.SFX) window.SFX.click();
      const rk = window.Shop.rankInfo();
      tip(rk.next ? '距「' + rk.next.name + '」还差 ' + (rk.next.min - rk.points) + ' 分' : '已达最高段位');
    });
    root.addEventListener('click', function (e) {
      if (e.target === root) close();
    });
    const shopAv = document.getElementById('shopAvatar');
    if (shopAv) {
      shopAv.style.cursor = 'pointer';
      shopAv.title = '个人信息 · 更换头像';
      shopAv.addEventListener('click', function () { open('avatar'); });
    }
    const nameRow = document.querySelector('.profile-name-row');
    if (nameRow) {
      nameRow.style.cursor = 'pointer';
      nameRow.title = '点击修改昵称';
      nameRow.addEventListener('click', function () {
        open('avatar');
        startEditName();
      });
    }
  }

  window.Profile = {
    init: init,
    open: open,
    close: close,
    refresh: render
  };
})();
