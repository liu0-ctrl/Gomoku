(function () {
  'use strict';

  const els = {
    cover: document.getElementById('cover'),
    btnPvp: document.getElementById('btnPvp'),
    btnVsAi: document.getElementById('btnVsAi'),
    aiConfig: document.getElementById('aiConfig'),
    segDifficulty: document.getElementById('segDifficulty'),
    segSide: document.getElementById('segSide'),
    btnAiStart: document.getElementById('btnAiStart'),
    btnAiBack: document.getElementById('btnAiBack'),
    btnSettings: document.getElementById('btnSettings'),
    settingsPanel: document.getElementById('settingsPanel'),
    segAuto: document.getElementById('segAuto'),
    sliderInterval: document.getElementById('sliderInterval'),
    intervalVal: document.getElementById('intervalVal'),
    sliderDuration: document.getElementById('sliderDuration'),
    durationVal: document.getElementById('durationVal'),
    btnSettingsClose: document.getElementById('btnSettingsClose'),
    btnShopSide: document.getElementById('btnShopSide'),
    btnProfile: document.getElementById('btnProfile'),
    btnLevel: document.getElementById('btnLevel'),
    btnRule: document.getElementById('btnRule'),
    btnSkin: document.getElementById('btnSkin'),
    skinPanel: document.getElementById('skinPanel'),
    btnSkinClose: document.getElementById('btnSkinClose'),
    infoPanel: document.getElementById('infoPanel'),
    infoTitle: document.getElementById('infoTitle'),
    infoBody: document.getElementById('infoBody'),
    btnInfoClose: document.getElementById('btnInfoClose'),
    btnMuteCover: document.getElementById('btnMuteCover'),
    btnBackBadge: document.getElementById('btnBackBadge'),
    btnPraise: document.getElementById('btnPraise'),
    praisePanel: document.getElementById('praisePanel'),
    praiseTarget: document.getElementById('praiseTarget'),
    praiseInput: document.getElementById('praiseInput'),
    praiseMsg: document.getElementById('praiseMsg'),
    praiseCount: document.getElementById('praiseCount'),
    btnPraiseSubmit: document.getElementById('btnPraiseSubmit'),
    btnPraiseClose: document.getElementById('btnPraiseClose'),
    statGames: document.getElementById('statGames'),
    statWins: document.getElementById('statWins'),
    statLevel: document.getElementById('statLevel'),
    quickGrid: document.querySelector('.quick-grid')
  };

  let callbacks = { start: function () {} };
  const selected = { difficulty: 'easy', humanSide: 0 };

  function bindSeg(el, onPick) {
    const btns = el.querySelectorAll('button');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        btns.forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        onPick(b.dataset.value);
        window.SFX.click();
      });
    });
  }

  function hidePanels() {
    els.aiConfig.classList.add('hidden');
    els.settingsPanel.classList.add('hidden');
    els.infoPanel.classList.add('hidden');
    els.skinPanel.classList.add('hidden');
    if (els.praisePanel) els.praisePanel.classList.add('hidden');
    const bgmPanel = document.getElementById('bgmPanel');
    if (bgmPanel) bgmPanel.classList.add('hidden');
  }

  function showInfo(title, html) {
    hidePanels();
    els.infoTitle.textContent = title;
    els.infoBody.innerHTML = html;
    els.infoPanel.classList.remove('hidden');
  }

  function showRankInfo() {
    const rk = window.Shop.rankInfo();
    const ranks = window.Shop.RANKS;
    const list = ranks.map(function (r, i) {
      return '<span class="rank-pill' + (i === rk.index ? ' current' : '') + '">' + r.name +
        '<i>' + r.min + '分</i></span>';
    }).join('');
    showInfo('段位',
      '<div class="info-level-row">' +
        '<span class="info-rank-name">' + rk.name + '</span>' +
        '<span class="level-badge">' + rk.points + ' 分</span>' +
      '</div>' +
      '<div style="font-size:11px;color:#7d6247">' +
        (rk.next ? '距「' + rk.next.name + '」还差 ' + (rk.next.min - rk.points) + ' 分' : '已达最高段位') +
      '</div>' +
      '<div class="info-bar"><i style="width:' + rk.pct + '%"></i></div>' +
      '<div>规则：每赢一局 <b>+10 分</b>，每输一局 <b>-10 分</b>（最低 0 分），积分达到门槛即晋升段位。</div>' +
      '<div class="level-list rank-list">' + list + '</div>'
    );
  }

  function syncSettingsUI() {
    const s = window.GC.settings;
    els.segAuto.querySelectorAll('button').forEach(function (b) {
      b.classList.toggle('active', b.dataset.value === (s.auto ? '1' : '0'));
    });
    els.sliderInterval.value = String(s.interval);
    els.intervalVal.textContent = s.interval + ' 秒';
    els.sliderDuration.value = String(s.duration);
    els.durationVal.textContent = s.duration.toFixed(1) + ' 秒';
  }

  function updateMuteLabel() {
    const silent = window.BGM ? window.BGM.isSilent() : true;
    els.btnMuteCover.querySelector('b').textContent = '选歌';
    els.btnMuteCover.classList.toggle('muted', silent);
  }

  function updateStats() {
    const st = window.Shop.state.stats || { games: 0, wins: 0 };
    if (els.statGames) els.statGames.textContent = st.games;
    if (els.statWins) els.statWins.textContent = st.wins;
    if (els.statLevel) els.statLevel.textContent = window.Shop.rankInfo().name;
    if (els.btnPraise) {
      els.btnPraise.querySelector('b').textContent = '打字';
      els.btnPraise.classList.remove('done');
    }
  }

  function showRule() {
    showInfo('玩法',
      '<div>• 点击棋盘交叉点：第一下锁定预览，再点同一位置落子；先连成五子者获胜。</div>' +
      '<div>• 商店可更换棋盘、棋子、头像框、落子与五连特效；左侧「换肤」可切换整体界面风格（含圣诞树）。</div>' +
      '<div>• 打开网页即为基础配置「竹影清风」整套（免费）；其他装扮需用金元宝兑换：S 级 20000、A 级 5000、B 级 3000，套装按未拥有部分合计。</div>' +
      '<div>• 点击左上角头像可打开「个人信息」，更换头像（含自定义上传）与头像框。</div>' +
      '<div>• 段位积分：赢一局 +10 分，输一局 -10 分，积分达标自动升段。</div>' +
      '<div>• 右侧「打字」：照着句子完整输入一遍，立得 5000 金元宝，不限次数。' +
      '<div>• 快捷键：R 重开，Esc 返回菜单，空格切换场景。</div>'
    );
  }

  // ---------------- 打字领金元宝 ----------------
  function normChar(ch) {
    if (ch === ',' || ch === '，' || ch === '、') return '，';
    if (ch === '.' || ch === '。' || ch === '!' || ch === '！') return '。';
    return ch;
  }

  function typedChars() {
    return (els.praiseInput.value || '').replace(/[\s\u3000\u200b-\u200d\ufeff]/g, '').split('');
  }

  // 目标句逐字高亮：打对的字变绿，打错/多打的字标红
  function renderPraiseTarget() {
    const info = window.Shop.praiseInfo();
    const typed = typedChars();
    let html = '';
    for (let i = 0; i < info.text.length; i++) {
      const ch = info.text[i];
      let cls = '';
      if (i < typed.length) cls = normChar(typed[i]) === normChar(ch) ? ' ok' : ' bad';
      html += '<span class="praise-ch' + cls + '">' + ch + '</span>';
    }
    els.praiseTarget.innerHTML = html;
    if (typed.length > info.text.length) {
      els.praiseTarget.classList.add('over');
    } else {
      els.praiseTarget.classList.remove('over');
    }
  }

  function setPraiseMsg(text, kind) {
    els.praiseMsg.textContent = text || '';
    els.praiseMsg.className = 'praise-msg' + (kind ? ' ' + kind : '');
  }

  function syncPraisePanel() {
    const info = window.Shop.praiseInfo();
    renderPraiseTarget();
    els.praiseCount.innerHTML = '已领 <b>' + info.count + '</b> 次 · <b>不限次数</b>，每次 +' +
      info.reward + ' 金元宝';
    els.praiseInput.disabled = false;
    els.btnPraiseSubmit.disabled = false;
    els.btnPraiseSubmit.classList.remove('disabled');
  }

  function openPraise() {
    window.SFX.click();
    hidePanels();
    setPraiseMsg('');
    els.praiseInput.value = '';
    syncPraisePanel();
    els.praisePanel.classList.remove('hidden');
    if (!els.praiseInput.disabled) {
      setTimeout(function () { els.praiseInput.focus(); }, 60);
    }
  }

  function submitPraise() {
    const val = els.praiseInput.value || '';
    if (!val.replace(/[\s\u3000]/g, '')) {
      window.SFX.lock();
      setPraiseMsg('先把上面那句话打出来，再点提交', 'warn');
      shakePraise();
      return;
    }
    const res = window.Shop.submitPraise(val);
    if (res.ok) {
      window.SFX.effect(3);
      updateStats();
      els.praiseInput.value = '';
      syncPraisePanel();
      setPraiseMsg('输入正确，+' + res.reward + ' 金元宝！可继续再领', 'good');
      if (window.FX && window.FX.toast) {
        window.FX.toast('+' + res.reward + ' 金元宝', window.innerWidth / 2, window.innerHeight / 2 - 40, '#ffd65a');
      }
    } else {
      window.SFX.lose();
      setPraiseMsg('还差一点：检查有没有漏字、错字', 'bad');
      shakePraise();
    }
  }

  function shakePraise() {
    els.praisePanel.classList.remove('shake');
    void els.praisePanel.offsetWidth;
    els.praisePanel.classList.add('shake');
  }

  window.Cover = {
    init: function (cb) {
      callbacks = cb || callbacks;
      // 视觉初始化逐项兜底：任何一项在旧手机上出错，都不影响后面按钮绑定
      function safeInit(fn) {
        try { fn(); } catch (e) { if (window.console) console.error(e); }
      }
      safeInit(function () { window.UiSkin.init(); });
      safeInit(function () { window.Shop.init({ onChange: function () { window.Shop.refresh(); } }); });
      safeInit(function () { window.Shop.refresh(); });
      safeInit(function () { if (window.Profile) window.Profile.init(); });
      safeInit(updateMuteLabel);
      safeInit(updateStats);

      // 绑定交互（整段兜底：个别元素缺失时不会导致全部按钮失效）
      try {
      els.btnPvp.addEventListener('click', function () {
        window.SFX.click();
        hidePanels();
        callbacks.start({ mode: 'pvp' });
      });
      els.btnVsAi.addEventListener('click', function () {
        window.SFX.click();
        hidePanels();
        els.aiConfig.classList.remove('hidden');
      });
      els.btnAiBack.addEventListener('click', function () {
        window.SFX.click();
        hidePanels();
      });
      els.btnSettings.addEventListener('click', function () {
        window.SFX.click();
        hidePanels();
        syncSettingsUI();
        els.settingsPanel.classList.remove('hidden');
      });
      els.btnSettingsClose.addEventListener('click', function () {
        window.SFX.click();
        hidePanels();
      });
      els.btnAiStart.addEventListener('click', function () {
        window.SFX.click();
        hidePanels();
        callbacks.start({
          mode: 'ai',
          difficulty: selected.difficulty,
          humanSide: selected.humanSide
        });
      });

      els.btnShopSide.addEventListener('click', function () {
        window.Shop.open();
      });
      els.btnProfile.addEventListener('click', function () {
        if (window.Profile) window.Profile.open('avatar');
        else window.Shop.open('frame');
      });
      els.btnLevel.addEventListener('click', function () {
        window.SFX.click();
        showRankInfo();
      });
      els.btnRule.addEventListener('click', function () {
        window.SFX.click();
        showRule();
      });
      if (els.btnBackBadge) {
        els.btnBackBadge.addEventListener('click', function () {
          window.SFX.click();
          showRule();
        });
      }
      if (els.btnPraise) els.btnPraise.addEventListener('click', openPraise);
      if (els.btnPraiseClose) {
        els.btnPraiseClose.addEventListener('click', function () {
          window.SFX.click();
          hidePanels();
        });
      }
      if (els.btnPraiseSubmit) els.btnPraiseSubmit.addEventListener('click', submitPraise);
      if (els.praiseInput) {
        els.praiseInput.addEventListener('input', function () {
          renderPraiseTarget();
          if (els.praiseMsg.classList.contains('bad') || els.praiseMsg.classList.contains('warn')) setPraiseMsg('');
        });
        els.praiseInput.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            submitPraise();
          }
        });
      }
      if (els.quickGrid) {
        els.quickGrid.querySelectorAll('.mini-plaque').forEach(function (b) {
          b.addEventListener('click', function () {
            window.SFX.click();
            window.Shop.open(b.dataset.shop);
          });
        });
      }
      els.btnInfoClose.addEventListener('click', function () {
        window.SFX.click();
        hidePanels();
      });
      els.btnMuteCover.addEventListener('click', function () {
        window.SFX.click();
        hidePanels();
        if (window.BGM) window.BGM.open();
      });
      els.btnSkin.addEventListener('click', function () {
        window.SFX.click();
        hidePanels();
        els.skinPanel.classList.remove('hidden');
      });
      els.btnSkinClose.addEventListener('click', function () {
        window.SFX.click();
        hidePanels();
      });

      bindSeg(els.segDifficulty, function (v) { selected.difficulty = v; });
      bindSeg(els.segSide, function (v) { selected.humanSide = parseInt(v, 10); });
      bindSeg(els.segAuto, function (v) {
        window.GC.settings.auto = v === '1';
        window.GC.saveSettings();
        if (window.Gomoku && window.Gomoku.refreshAutoChip) window.Gomoku.refreshAutoChip();
      });
      els.sliderInterval.addEventListener('input', function () {
        window.GC.settings.interval = parseInt(els.sliderInterval.value, 10);
        els.intervalVal.textContent = window.GC.settings.interval + ' 秒';
        window.GC.saveSettings();
      });
      els.sliderDuration.addEventListener('input', function () {
        window.GC.settings.duration = parseFloat(els.sliderDuration.value);
        els.durationVal.textContent = window.GC.settings.duration.toFixed(1) + ' 秒';
        window.GC.saveSettings();
      });
      } catch (e) { if (window.console) console.error(e); }
    },
    show: function () {
      hidePanels();
      try { window.Shop.refresh(); } catch (e) { /* ignore */ }
      try { updateStats(); } catch (e) { /* ignore */ }
      els.cover.classList.remove('hidden');
    },
    hide: function () {
      els.cover.classList.add('hidden');
    },
    // 对局中也能打开同一套设置面板
    openSettings: function () {
      hidePanels();
      syncSettingsUI();
      els.settingsPanel.classList.remove('hidden');
    }
  };
})();
