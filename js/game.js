(function () {
  'use strict';

  const GC = window.GC;
  const SIZE = GC.SIZE;
  const canvas = document.getElementById('gameCanvas');
  const mainCtx = canvas.getContext('2d');
  let ctx = mainCtx;
  const stage = document.getElementById('stage');

  const els = {
    hud: document.getElementById('hud'),
    cover: document.getElementById('cover'),
    winOverlay: document.getElementById('winOverlay'),
    turnChip: document.getElementById('turnChip'),
    winTitle: document.getElementById('winTitle'),
    winMeta: document.getElementById('winMeta'),
    btnAuto: document.getElementById('btnAuto'),
    btnExitGame: document.getElementById('btnExitGame'),
    btnUndo: document.getElementById('btnUndo'),
    btnRestart: document.getElementById('btnRestart'),
    btnGameSettings: document.getElementById('btnGameSettings'),
    settingsPanel: document.getElementById('settingsPanel'),
    btnAgain: document.getElementById('btnAgain'),
    btnBackWin: document.getElementById('btnBackWin'),
    btnMuteGame: document.getElementById('btnMuteGame')
  };

  let SW = 0, SH = 0;   // 全屏画布尺寸
  let W = 0, H = 0;     // 竖版舞台尺寸
  let SX = 0, SY = 0;   // 舞台偏移
  let DPR = 1;
  let time = 0;
  let last = performance.now();
  let scene = 'cover';
  // 封面只保留静态背景，画布上的装饰粒子会在图标附近形成圆形光斑
  canvas.style.visibility = 'hidden';
  let game = null;
  let cover = null;
  let activeAmbient = null;
  let options = {};
  let aiWorker = null;
  let aiWorkerBroken = false;
  let aiReqSeq = 0;

  function inB(r, c) {
    return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
  }

  function withAlpha(hex, a) {
    const h = hex.replace('#', '');
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function easeInOut(p) {
    return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  }

  function easeOutBack(p) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
  }

  function show(el) {
    if (el) el.classList.remove('hidden');
  }

  function hide(el) {
    if (el) el.classList.add('hidden');
  }

  function toastAt(text, x, y, color, small) {
    window.FX.toast(text, x + SX, y + SY, color, small);
  }

  // ---------------- 模拟与规则 ----------------

  function createSim() {
    const board = [];
    for (let r = 0; r < SIZE; r++) {
      const row = [];
      for (let c = 0; c < SIZE; c++) row.push(0);
      board.push(row);
    }
    return {
      board: board,
      current: 1,
      winner: 0,
      winLine: null,
      lastMove: null,
      moves: 0,
      history: []
    };
  }

  function analyzeMove(board, r, c, p) {
    const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
    const patterns = [];
    for (let d = 0; d < 4; d++) {
      const dr = dirs[d][0];
      const dc = dirs[d][1];
      let len = 1;
      for (let rr = r + dr, cc = c + dc; inB(rr, cc) && board[rr][cc] === p; rr += dr, cc += dc) len++;
      for (let rr = r - dr, cc = c - dc; inB(rr, cc) && board[rr][cc] === p; rr -= dr, cc -= dc) len++;
      const e1 = inB(r + dr, c + dc) && board[r + dr][c + dc] === 0 ? 1 : 0;
      const e2 = inB(r - dr, c - dc) && board[r - dr][c - dc] === 0 ? 1 : 0;
      patterns.push({ dir: d, len: len, open: e1 + e2 });
    }
    let five = patterns.find(function (x) { return x.len >= 5; });
    if (five) {
      return { tier: 6, len: five.len, open: five.open, dir: five.dir, patterns: patterns, strong: 1 };
    }
    let maxTier = 0;
    let maxLen = 0;
    let maxOpen = 0;
    let maxDir = 0;
    for (const ptn of patterns) {
      let tier = 0;
      if (ptn.len === 4) tier = ptn.open >= 1 ? 4 : 0;
      else if (ptn.len === 3) tier = ptn.open === 2 ? 3 : ptn.open === 1 ? 2 : 0;
      else if (ptn.len === 2 && ptn.open >= 1) tier = 1;
      if (tier > maxTier) {
        maxTier = tier;
        maxLen = ptn.len;
        maxOpen = ptn.open;
        maxDir = ptn.dir;
      }
    }
    const strong = patterns.filter(function (x) { return x.len >= 3 && x.open >= 1; }).length;
    if (strong >= 2 && maxTier >= 3) maxTier = 5;
    return { tier: maxTier, len: maxLen, open: maxOpen, dir: maxDir, patterns: patterns, strong: strong };
  }

  function findWinLine(board, r, c, p) {
    const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
    for (let d = 0; d < 4; d++) {
      const dr = dirs[d][0];
      const dc = dirs[d][1];
      let len = 1;
      for (let rr = r + dr, cc = c + dc; inB(rr, cc) && board[rr][cc] === p; rr += dr, cc += dc) len++;
      for (let rr = r - dr, cc = c - dc; inB(rr, cc) && board[rr][cc] === p; rr -= dr, cc -= dc) len++;
      if (len >= 5) {
        let r1 = r;
        let c1 = c;
        while (inB(r1 - dr, c1 - dc) && board[r1 - dr][c1 - dc] === p) {
          r1 -= dr;
          c1 -= dc;
        }
        let r2 = r;
        let c2 = c;
        while (inB(r2 + dr, c2 + dc) && board[r2 + dr][c2 + dc] === p) {
          r2 += dr;
          c2 += dc;
        }
        return { r1: r1, c1: c1, r2: r2, c2: c2 };
      }
    }
    return null;
  }

  function isBreakingMove(board, r, c, opp) {
    const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
    let best = 0;
    for (let d = 0; d < 4; d++) {
      const dr = dirs[d][0];
      const dc = dirs[d][1];
      let a = 0;
      let rr = r + dr;
      let cc = c + dc;
      while (inB(rr, cc) && board[rr][cc] === opp) {
        a++;
        rr += dr;
        cc += dc;
      }
      const openA = inB(rr, cc) && board[rr][cc] === 0;
      let b = 0;
      rr = r - dr;
      cc = c - dc;
      while (inB(rr, cc) && board[rr][cc] === opp) {
        b++;
        rr -= dr;
        cc -= dc;
      }
      const openB = inB(rr, cc) && board[rr][cc] === 0;
      const total = a + b;
      let tier = 0;
      if (total >= 5) tier = 5;
      else if (total === 4 && (openA || openB)) tier = 4;
      else if (total === 3 && openA && openB) tier = 3;
      if (tier > best) best = tier;
    }
    return best;
  }

  function luminance(hex) {
    const h = hex.replace('#', '');
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return 0.299 * r + 0.587 * g + 0.114 * b;
  }

  // ---------------- 棋盘几何（舞台坐标） ----------------

  function boardGeom() {
    const top = 104;
    const bottom = 96;
    // 棋盘占满可用宽度（左右各留 6px），比原来更大，更接近参考图
    const side = Math.max(200, Math.min(W - 12, H - top - bottom));
    const skin = (window.Shop && window.Shop.equipped) ? window.Shop.equipped('board').board : null;
    const pr = (window.BoardPaint && skin) ? window.BoardPaint.padRatio(skin) : 0.045;
    const pad = Math.max(8, side * pr);
    const cell = (side - pad * 2) / (SIZE - 1);
    const ox = (W - side) / 2;
    const oy = top + (H - top - bottom - side) / 2;
    return { pad: pad, side: side, cell: cell, ox: ox, oy: oy };
  }

  function ix(c) {
    const g = boardGeom();
    return g.ox + g.pad + c * g.cell;
  }

  function iy(r) {
    const g = boardGeom();
    return g.oy + g.pad + r * g.cell;
  }

  function cellAt(px, py) {
    const g = boardGeom();
    if (px < g.ox - 8 || px > g.ox + g.side + 8 || py < g.oy - 8 || py > g.oy + g.side + 8) return null;
    const c = Math.round((px - g.ox - g.pad) / g.cell);
    const r = Math.round((py - g.oy - g.pad) / g.cell);
    if (!inB(r, c)) return null;
    return { r: r, c: c };
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---------------- 对局控制 ----------------

  function uiThemeId() {
    return window.UiSkin ? window.UiSkin.currentSkin().theme : 'guofeng';
  }

  function setUiSkin(themeId) {
    const next = window.Theme.byId(themeId) || window.Theme.byId('guofeng');
    if (cover) {
      cover.theme = next;
      window.PS.clear();
      cover.ambient = window.Theme.createAmbient(next, window.PS, SW, SH);
      activeAmbient = cover.ambient;
    }
    if (game) {
      game.theme = next;
      window.PS.clear();
      game.ambient = window.Theme.createAmbient(next, window.PS, SW, SH);
      activeAmbient = game.ambient;
      applyThemeLight();
    }
  }

  function startGame(settings) {
    if (game && game.aiTimer) clearTimeout(game.aiTimer);
    resetAiWorker();
    game = {
      settings: settings || { mode: 'pvp' },
      sim: createSim(),
      theme: window.Theme.byId(uiThemeId()),
      stoneAnims: [],
      autoTimer: 0,
      aiThinking: false,
      aiAwaiting: false,
      aiReqId: 0,
      aiTimer: null,
      ghost: null,
      lock: null,
      switching: null,
      ambient: null
    };
    game.aiPlayer = settings && settings.mode === 'ai'
      ? (settings.humanSide === 0 ? 2 : 1)
      : 0;
    applyThemeLight();
    window.FX.clear();
    if (window.InkFX) window.InkFX.clear();
    if (window.WinFX) window.WinFX.clear();
    window.PS.clear();
    game.ambient = window.Theme.createAmbient(game.theme, window.PS, SW, SH);
    activeAmbient = game.ambient;
    canvas.style.visibility = 'visible';
    scene = 'game';
    hide(els.cover);
    hide(els.winOverlay);
    hide(els.settingsPanel);
    show(els.hud);
    window.Shop.refresh();
    refreshAutoChip();
    updateHud();
    if (game.aiPlayer && game.sim.current === game.aiPlayer) scheduleAi();
  }

  function backToMenu() {
    if (game && game.aiTimer) clearTimeout(game.aiTimer);
    resetAiWorker();
    game = null;
    scene = 'cover';
    canvas.style.visibility = 'hidden';
    if (window.InkFX) window.InkFX.clear();
    if (window.WinFX) window.WinFX.clear();
    if (cover) {
      window.PS.clear();
      cover.ambient = window.Theme.createAmbient(cover.theme, window.PS, SW, SH);
    }
    activeAmbient = cover ? cover.ambient : null;
    hide(els.hud);
    hide(els.winOverlay);
    hide(els.settingsPanel);
    show(els.cover);
    window.Cover.show();
  }

  // 我方执子颜色：人机对战按所选执子，玩家对战固定黑方（先手）
  function playerSide() {
    if (!game) return 1;
    if (game.settings && game.settings.mode === 'ai') return game.settings.humanSide === 1 ? 2 : 1;
    return 1;
  }

  // 对手只用原皮：不继承我方棋子 / 落子 / 五连特效
  function isRival(p) {
    return p !== playerSide();
  }

  function stoneSkinFor(p) {
    const idx = p === 1 ? 0 : 1;
    if (isRival(p)) {
      const base = window.Shop.getItem('stone', 'classic');
      if (base && base.pieces) return base.pieces[idx];
    }
    return window.Shop.equipped('stone').pieces[idx];
  }

  // 点击落子：第一下锁定、第二下落子，避免误触/手快
  function lockAt(r, c) {
    if (!game || !canPlace() || game.sim.board[r][c] !== 0) return;
    const p = game.sim.current;
    game.lock = { r: r, c: c, p: p, t0: time };
    game.ghost = null;
    if (window.SFX && window.SFX.lock) window.SFX.lock();
    else if (window.SFX) window.SFX.click();
    updateHud();
  }

  // 当前锁定是否仍然有效（轮到己方、格子仍空、未分胜负）
  function lockCell() {
    if (!game || !game.lock) return null;
    const lk = game.lock;
    if (game.sim.winner || game.sim.board[lk.r][lk.c] !== 0 || game.sim.current !== lk.p) {
      game.lock = null;
      return null;
    }
    return lk;
  }

  function canPlace() {
    return !!game &&
      scene === 'game' &&
      !game.sim.winner &&
      !game.switching &&
      !game.aiThinking &&
      !(els.settingsPanel && !els.settingsPanel.classList.contains('hidden')) &&
      !(game.aiPlayer && game.sim.current === game.aiPlayer);
  }

  function placeMove(r, c) {
    const sim = game.sim;
    const p = sim.current;
    game.lock = null;
    sim.board[r][c] = p;
    sim.moves++;
    sim.history.push({ r: r, c: c, p: p });
    sim.lastMove = { r: r, c: c };
    game.stoneAnims.push({ r: r, c: c, t0: time });
    if (window.InkFX) {
      const dropFx = isRival(p)
        ? (window.Shop.getItem('drop', 'default') || { fx: 'default', color: '#c99a4e' })
        : window.Shop.equipped('drop');
      window.InkFX.spawn(ix(c), iy(r), dropFx.fx, dropFx.color, boardGeom().cell);
    }
    window.SFX.place();
    const info = analyzeMove(sim.board, r, c, p);
    // 二连/三连/四连与封堵不触发任何连招特效，仅五连获胜时播放特效
    if (info.tier === 6) {
      sim.winner = p;
      sim.winLine = findWinLine(sim.board, r, c, p);
      handleWin(p);
      return;
    }
    sim.current = 3 - p;
    updateHud();
    if (game.aiPlayer && sim.current === game.aiPlayer) scheduleAi();
  }

  // ---------------- 悔棋 ----------------

  // 需要回退的步数：人机对战下一次退掉「自己一手 + AI 的应手」
  function undoSteps(sim) {
    const human = game.aiPlayer ? 3 - game.aiPlayer : 0;
    const h = sim.history;
    if (!h.length) return 0;
    if (!human) return 1;
    for (let i = h.length - 1, n = 1; i >= 0; i--, n++) {
      if (h[i].p === human) return n;
    }
    return 0;
  }

  function undoMove() {
    if (!game || scene !== 'game') return false;
    const sim = game.sim;
    if (sim.winner) return false;
    const steps = undoSteps(sim);
    if (!steps) return false;
    for (let i = 0; i < steps; i++) {
      const m = sim.history.pop();
      if (!m) break;
      sim.board[m.r][m.c] = 0;
      if (sim.moves > 0) sim.moves--;
      sim.current = m.p;
      sim.winner = 0;
      sim.winLine = null;
    }
    if (game.aiTimer) {
      clearTimeout(game.aiTimer);
      game.aiTimer = null;
    }
    resetAiWorker();
    game.aiThinking = false;
    game.aiAwaiting = false;
    game.lock = null;
    game.stoneAnims.length = 0;
    const last = sim.history[sim.history.length - 1];
    sim.lastMove = last ? { r: last.r, c: last.c } : null;
    updateHud();
    return true;
  }

  // ---------------- AI 思考：放到后台线程，主线程动画/特效不受影响 ----------------

  function getAiWorker() {
    if (aiWorker) return aiWorker;
    if (aiWorkerBroken) return null;
    if (!window.__AI_WORKER_SRC || typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
      aiWorkerBroken = true;
      return null;
    }
    try {
      const url = URL.createObjectURL(new Blob([window.__AI_WORKER_SRC], { type: 'text/javascript' }));
      const w = new Worker(url);
      w.onmessage = onAiWorkerMessage;
      w.onerror = function () {
        aiWorkerBroken = true;
        aiWorker = null;
        const g = game;
        if (g && g.aiAwaiting) runAiOnMain(g);
      };
      aiWorker = w;
    } catch (err) {
      aiWorkerBroken = true;
      aiWorker = null;
    }
    return aiWorker;
  }

  function clearAiWatch() {
    if (game && game.aiWatch) {
      clearTimeout(game.aiWatch);
      game.aiWatch = null;
    }
  }

  function resetAiWorker() {
    if (game) clearAiWatch();
    if (aiWorker) {
      try { aiWorker.terminate(); } catch (err) { /* ignore */ }
      aiWorker = null;
    }
    if (game) game.aiAwaiting = false;
  }

  function onAiWorkerMessage(e) {
    const d = e.data || {};
    const g = game;
    if (!g || scene !== 'game' || !g.aiAwaiting || g.aiReqId !== d.id) return;
    clearAiWatch();
    g.aiAwaiting = false;
    if (g.sim.winner) return;
    const r = d.r, c = d.c;
    if (typeof r === 'number' && typeof c === 'number' && inB(r, c) && g.sim.board[r][c] === 0) {
      g.aiThinking = false;
      placeMove(r, c);
    } else {
      // 工作线程没有给出合法着法：退回主线程同步计算
      runAiOnMain(g);
    }
  }

  function runAiOnMain(g) {
    if (!g || game !== g || scene !== 'game' || g.sim.winner) return;
    clearAiWatch();
    g.aiAwaiting = false;
    const move = window.AI.chooseMove(g.sim.board, g.aiPlayer, g.settings.difficulty || 'normal');
    g.aiThinking = false;
    if (move) placeMove(move.r, move.c);
    else updateHud();
  }

  function scheduleAi() {
    if (game.aiTimer) clearTimeout(game.aiTimer);
    game.aiThinking = true;
    game.aiAwaiting = false;
    updateHud();
    const g = game;
    const delay = 110 + Math.random() * 110;
    game.aiTimer = setTimeout(function () {
      if (!g || game !== g || scene !== 'game' || g.sim.winner) return;
      const reqId = ++aiReqSeq;
      g.aiReqId = reqId;
      const w = getAiWorker();
      if (w) {
        try {
          const board = g.sim.board.map(function (row) { return row.slice(); });
          g.aiAwaiting = true;
          clearAiWatch();
          g.aiWatch = setTimeout(function () {
            // 工作线程迟迟不回应（异常情况）：弃用它并改在主线程算
            const cur = game;
            if (!cur || cur !== g || !cur.aiAwaiting || cur.aiReqId !== reqId) return;
            cur.aiAwaiting = false;
            aiWorkerBroken = true;
            if (aiWorker) {
              try { aiWorker.terminate(); } catch (err) { /* ignore */ }
              aiWorker = null;
            }
            runAiOnMain(cur);
          }, 9000);
          w.postMessage({ id: reqId, board: board, ai: g.aiPlayer, difficulty: g.settings.difficulty || 'normal' });
          return;
        } catch (err) {
          g.aiAwaiting = false;
        }
      }
      runAiOnMain(g);
    }, delay);
  }

  function handleWin(p) {
    const name = p === 1 ? GC.PLAYER_NAMES[0] : GC.PLAYER_NAMES[1];
    const sim = game.sim;
    const playerStone = game.settings && game.settings.mode === 'ai' && game.settings.humanSide === 1 ? 2 : 1;
    const won = p === playerStone;
    const winCoins = won ? 100 : 30;
    window.Shop.recordResult(won);
    const rank = window.Shop.applyRank(won);
    updateHud();
    if (won || !window.SFX.lose) window.SFX.win();
    else window.SFX.lose();
    window.Shop.addCoins(winCoins);
    window.Shop.refresh();

    // 五连特效：按连线五子播放（对手固定用默认款），播完再弹结算
    let winDelay = 420;
    if (window.WinFX && sim.winLine) {
      const wl = sim.winLine;
      const cells = [];
      for (let i = 0; i <= 4; i++) {
        cells.push({
          x: ix(wl.c1 + (wl.c2 - wl.c1) * i / 4),
          y: iy(wl.r1 + (wl.r2 - wl.r1) * i / 4)
        });
      }
      // 竖线自下而上、横线自左向右
      const vertical = Math.abs(wl.r2 - wl.r1) >= Math.abs(wl.c2 - wl.c1);
      if (vertical ? wl.r1 < wl.r2 : wl.c1 > wl.c2) cells.reverse();
      const winSkin = isRival(p)
        ? (window.Shop.getItem('win', 'default') || window.Shop.equipped('win'))
        : window.Shop.equipped('win');
      const fx = (winSkin && winSkin.fx) || 'default';
      window.WinFX.spawn(cells, { cell: boardGeom().cell, fx: fx, color: winSkin && winSkin.color });
      winDelay = Math.round(window.WinFX.durOf(fx) * 1000) + 120;
    }

    const g = game;
    setTimeout(function () {
      if (!g || game !== g || scene !== 'game') return;
      const dTxt = rank.applied > 0 ? '+' + rank.applied : String(rank.applied);
      let rankHtml = '<div class="win-rank">段位积分 <b class="' + (won ? 'up' : 'down') + '">' + dTxt + '</b> · 当前 ' +
        rank.after.name + ' ' + rank.after.points + ' 分</div>';
      if (rank.promoted) rankHtml += '<div class="win-promo up">段位晋升 · ' + rank.after.name + '</div>';
      else if (rank.demoted) rankHtml += '<div class="win-promo down">段位跌落 · ' + rank.after.name + '</div>';
      els.winTitle.textContent = name + '获胜';
      els.winMeta.innerHTML = '共 ' + sim.moves + ' 手 · 金币 +' + winCoins + rankHtml;
      hide(els.hud);
      show(els.winOverlay);
    }, winDelay);
  }

  function updateHud() {
    if (!game) return;
    const sim = game.sim;
    const thinking = game.aiThinking;
    let label;
    if (thinking) {
      const df = game.settings && game.settings.difficulty;
      label = df === 'supergod' ? 'AI 超神推演中…' : df === 'nightmare' ? 'AI 深度推演中…' : 'AI 思考中…';
    }
    else if (sim.winner) label = sim.winner === 1 ? GC.PLAYER_NAMES[0] + '胜' : GC.PLAYER_NAMES[1] + '胜';
    else if (game.lock && canPlace()) label = '已锁定';
    else label = (sim.current === 1 ? GC.PLAYER_NAMES[0] : GC.PLAYER_NAMES[1]) + '回合';
    els.turnChip.textContent = label;
    els.turnChip.classList.toggle('thinking', !!thinking);
    els.turnChip.classList.toggle('locked', !!(game.lock && canPlace() && !sim.winner));
    els.btnUndo.disabled = !sim.history.length || !!sim.winner;
  }

  // ---------------- 场景切换 ----------------

  function switchTheme() {
    if (scene !== 'game' || !game || game.switching) return;
    const snap = document.createElement('canvas');
    snap.width = canvas.width;
    snap.height = canvas.height;
    snap.getContext('2d').drawImage(canvas, 0, 0);
    const next = window.Theme.random(game.theme.id);
    game.theme = next;
    window.PS.clear();
    game.ambient = window.Theme.createAmbient(next, window.PS, SW, SH);
    activeAmbient = game.ambient;
    game.switching = {
      snap: snap,
      from: performance.now(),
      dur: clamp(GC.settings.duration, 0.5, 2.5) * 1000,
      p: 0,
      burst: false,
      flashed: false
    };
    game.autoTimer = 0;
    applyThemeLight();
    window.SFX.whoosh();
  }

  function applyThemeLight() {
    if (!game) return;
    const light = ['sakura', 'ink', 'candy', 'guofeng'].indexOf(game.theme.bgType) >= 0;
    document.body.dataset.themeLight = light ? '1' : '0';
  }

  function drawPortal(sw) {
    const eased = easeInOut(sw.p);
    const cx = W / 2;
    const cy = H / 2;
    const R = Math.hypot(W, H) * 0.72;
    ctx.save();
    if (sw.snap) {
      ctx.globalAlpha = 1 - eased * 0.9;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(6, R * (1 - eased)), 0, Math.PI * 2);
      ctx.clip();
      const zoom = 1 + (1 - sw.p) * 0.04;
      const zw = SW * zoom;
      const zh = SH * zoom;
      ctx.drawImage(sw.snap, (SW - zw) / 2, (SH - zh) / 2, zw, zh);
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'lighter';
    const a = Math.sin(sw.p * Math.PI);
    const th = game.theme;
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = withAlpha(i % 2 ? th.accent2 : th.accent, 0.8 * a);
      ctx.lineWidth = Math.max(1.5, 7 * (1 - sw.p) + 1);
      ctx.shadowColor = i % 2 ? th.accent2 : th.accent;
      ctx.shadowBlur = 26;
      ctx.beginPath();
      const start = sw.p * Math.PI * 6 + i * 2.1;
      const span = 1.7 + (1 - sw.p) * 4.4;
      ctx.arc(cx, cy, R * (0.38 + i * 0.07) * (1 - sw.p * 0.75), start, start + span);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  // ---------------- 绘制 ----------------

  function drawMotif(motif, x, y, r, dark) {
    if (!motif) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = dark ? 'rgba(255,246,220,0.35)' : 'rgba(120,95,55,0.35)';
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineWidth = Math.max(1, r * 0.08);
    if (motif === 'star') {
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5);
        ctx.lineTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82);
        ctx.stroke();
      }
    } else if (motif === 'cloud') {
      ctx.beginPath();
      ctx.arc(-r * 0.22, 0, r * 0.18, 0, Math.PI * 2);
      ctx.arc(0, -r * 0.08, r * 0.22, 0, Math.PI * 2);
      ctx.arc(r * 0.24, 0, r * 0.17, 0, Math.PI * 2);
      ctx.stroke();
    } else if (motif === 'diamond') {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.42);
      ctx.lineTo(r * 0.42, 0);
      ctx.lineTo(0, r * 0.42);
      ctx.lineTo(-r * 0.42, 0);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPiece(x, y, p, scale, alpha) {
    const st = stoneSkinFor(p);
    const r = boardGeom().cell * 0.46 * scale;
    if (window.StonePaint) {
      window.StonePaint.draw(ctx, x, y, r, st, alpha !== undefined ? alpha : 1);
      return;
    }
    ctx.save();
    ctx.globalAlpha = alpha !== undefined ? alpha : 1;
    ctx.fillStyle = 'rgba(40,24,10,0.32)';
    ctx.beginPath();
    ctx.ellipse(x + r * 0.1, y + r * 0.14, r * 0.95, r * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.42, r * 0.08, x, y, r);
    grad.addColorStop(0, st.hi);
    grad.addColorStop(0.58, st.core);
    grad.addColorStop(1, st.edge);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function stoneScale(r, c) {
    for (let i = game.stoneAnims.length - 1; i >= 0; i--) {
      const a = game.stoneAnims[i];
      if (a.r === r && a.c === c) {
        const p = (time - a.t0) / 0.24;
        if (p >= 1) {
          game.stoneAnims.splice(i, 1);
          return 1;
        }
        return Math.max(0.02, easeOutBack(p));
      }
    }
    return 1;
  }

  // 棋盘静态底图（棋盘面、棋盘框、网格、星位）只画一次并缓存到离屏画布，
  // 之后每帧直接贴图，避免 60fps 反复绘制整块装饰棋盘导致的掉帧。
  let boardBase = null;
  let boardBaseKey = '';

  function ensureBoardBase(skin) {
    const key = [Math.round(W), Math.round(H), DPR, SIZE, skin.style || skin.grain || '', skin.fill, skin.fill2, skin.frame, skin.line, skin.star].join('|');
    if (boardBase && boardBaseKey === key) return boardBase;
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(W * DPR));
    cv.height = Math.max(1, Math.round(H * DPR));
    const bctx = cv.getContext('2d');
    bctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const prev = ctx;
    ctx = bctx;
    try {
      paintBoardBase(skin);
    } finally {
      ctx = prev;
    }
    boardBase = cv;
    boardBaseKey = key;
    return cv;
  }

  function paintBoardBase(skin) {
    const g = boardGeom();
    const customBoard = !!(window.BoardPaint && window.BoardPaint.has(skin));
    ctx.save();
    if (customBoard) {
      // 荷塘月色 / 花影轻语 / 红木墨韵 / 竹影清风：专用绘制
      window.BoardPaint.paint(ctx, g.ox, g.oy, g.side, skin, { pad: g.pad, size: SIZE });
    } else {
    ctx.shadowColor = skin.glow;
    ctx.shadowBlur = 18;
    roundRect(g.ox, g.oy, g.side, g.side, 8);
    const bg = ctx.createLinearGradient(g.ox, g.oy, g.ox + g.side, g.oy + g.side);
    bg.addColorStop(0, skin.fill);
    bg.addColorStop(1, skin.fill2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.shadowBlur = 0;

    // 木纹
    ctx.save();
    roundRect(g.ox, g.oy, g.side, g.side, 8);
    ctx.clip();
    ctx.strokeStyle = 'rgba(100, 58, 22, 0.09)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 38; i++) {
      const yy = g.oy + (i + 0.5) * g.side / 38;
      ctx.beginPath();
      ctx.moveTo(g.ox, yy);
      ctx.bezierCurveTo(g.ox + g.side * 0.33, yy + Math.sin(i * 1.7) * 3, g.ox + g.side * 0.66, yy - Math.cos(i * 1.3) * 3, g.ox + g.side, yy);
      ctx.stroke();
    }
    if (skin.grain === 'gold') {
      ctx.strokeStyle = 'rgba(255, 224, 130, 0.25)';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(g.ox, g.oy + (i + 1) * g.side / 6);
        ctx.lineTo(g.ox + g.side, g.oy + (i + 1) * g.side / 6);
        ctx.stroke();
      }
    }
    if (skin.grain === 'dragon') {
      ctx.strokeStyle = 'rgba(210, 150, 40, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(g.ox + g.side / 2, g.oy + g.side / 2, g.side * 0.34, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (skin.grain === 'ink') {
      ctx.fillStyle = 'rgba(70, 65, 55, 0.06)';
      ctx.beginPath();
      ctx.arc(g.ox + g.side * 0.78, g.oy + g.side * 0.22, g.side * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = skin.frame;
    ctx.lineWidth = 3;
    roundRect(g.ox, g.oy, g.side, g.side, 8);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 238, 200, 0.45)';
    ctx.lineWidth = 1;
    roundRect(g.ox + 3, g.oy + 3, g.side - 6, g.side - 6, 6);
    ctx.stroke();

    ctx.strokeStyle = skin.line;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < SIZE; i++) {
      ctx.moveTo(ix(0), iy(i));
      ctx.lineTo(ix(SIZE - 1), iy(i));
      ctx.moveTo(ix(i), iy(0));
      ctx.lineTo(ix(i), iy(SIZE - 1));
    }
    ctx.stroke();

    ctx.fillStyle = skin.star;
    for (const s of GC.STARS) {
      ctx.beginPath();
      ctx.arc(ix(s[1]), iy(s[0]), Math.max(2.2, g.cell * 0.11), 0, Math.PI * 2);
      ctx.fill();
    }
    }
    ctx.restore();
  }

  // 锁定标记：只有一圈旋转的虚线环（不预览棋子）
  function drawLock(lk) {
    const x = ix(lk.c);
    const y = iy(lk.r);
    const cell = boardGeom().cell;
    const age = Math.max(0, time - lk.t0);
    const a = Math.min(1, age / 0.16);
    const pulse = 0.5 + 0.5 * Math.sin(time * 5.5);
    const accent = '#e8a02c';
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * 0.9);
    ctx.globalAlpha = a;
    ctx.strokeStyle = withAlpha(accent, 0.95);
    ctx.lineWidth = Math.max(1.6, cell * 0.085);
    ctx.setLineDash([cell * 0.22, cell * 0.15]);
    ctx.beginPath();
    ctx.arc(0, 0, cell * (0.42 + 0.02 * pulse), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawBoard() {
    const skin = window.Shop.equipped('board').board;
    const sim = game.sim;
    const winSkin = (sim.winner && isRival(sim.winner))
      ? (window.Shop.getItem('win', 'default') || window.Shop.equipped('win'))
      : window.Shop.equipped('win');
    const g = boardGeom();
    const base = ensureBoardBase(skin);
    ctx.save();
    ctx.drawImage(base, 0, 0, W, H);

    // 棋盘动态层：流光、飘瓣、水光、浮尘等逐帧小动效（静态底图仍走缓存）
    if (window.BoardPaint && window.BoardPaint.paintLive) {
      window.BoardPaint.paintLive(ctx, g.ox, g.oy, g.side, skin, { pad: g.pad, size: SIZE, t: time });
    }

    // 落子水墨晕染：铺在棋盘上、棋子下，棋子始终清晰
    if (window.InkFX) window.InkFX.draw(ctx);

    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const v = sim.board[r][c];
        if (v === 0) continue;
        drawPiece(ix(c), iy(r), v, stoneScale(r, c), 1);
      }
    }

    const lk = canPlace() ? lockCell() : null;
    if (lk) {
      drawLock(lk);
    } else if (game.ghost && canPlace() && sim.board[game.ghost.r][game.ghost.c] === 0) {
      drawPiece(ix(game.ghost.c), iy(game.ghost.r), sim.current, 1, 0.36);
    }

    if (sim.lastMove && !sim.winner) {
      const pulse = 0.6 + 0.4 * Math.sin(time * 5);
      ctx.strokeStyle = withAlpha('#d94b32', pulse);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(ix(sim.lastMove.c), iy(sim.lastMove.r), g.cell * 0.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (sim.winner && sim.winLine) {
      const wl = sim.winLine;
      if (window.WinFX) {
        // 五连特效（默认光圈 / 金龙连珠 / 鱼跃连珠 / 墨染连珠）绘制在棋子之上
        window.WinFX.draw(ctx);
      } else {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = withAlpha(winSkin.color, 0.95);
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.shadowColor = winSkin.color;
        ctx.shadowBlur = 18;
        ctx.setLineDash([16, 12]);
        ctx.lineDashOffset = -time * 60;
        ctx.beginPath();
        ctx.moveTo(ix(wl.c1), iy(wl.r1));
        ctx.lineTo(ix(wl.c2), iy(wl.r2));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawCoverDust() {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14; i++) {
      const x = SX + W * ((i * 37 + 13) % 100) / 100;
      const y = SY + H * ((i * 53 + 7) % 100) / 100;
      const tw = 0.5 + 0.5 * Math.sin(time * 1.4 + i * 1.8);
      const r = 2 + tw * 3;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r * 2.6);
      grad.addColorStop(0, 'rgba(255, 224, 140, ' + (0.45 + tw * 0.4) + ')');
      grad.addColorStop(1, 'rgba(255, 224, 140, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawVignette() {
    const g = ctx.createRadialGradient(SW / 2, SH / 2, Math.min(SW, SH) * 0.42, SW / 2, SH / 2, Math.max(SW, SH) * 0.78);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(30,40,25,0.22)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, SW, SH);
  }

  function draw() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, SW, SH);
    const off = window.FX.shakeOffset();
    const zoom = window.FX.getZoomScale(performance.now());
    ctx.save();
    ctx.translate(SW / 2, SH / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-SW / 2, -SH / 2);
    ctx.translate(off.x, off.y);

    if (scene === 'cover' && cover) {
      window.Theme.drawBackground(ctx, cover.theme, SW, SH, time);
      if (cover.crossAlpha > 0) {
        ctx.globalAlpha = cover.crossAlpha;
        window.Theme.drawBackground(ctx, cover.theme2, SW, SH, time);
        ctx.globalAlpha = 1;
      }
      drawCoverDust();
      window.PS.draw(ctx, time, 'bg');
    } else if (game) {
      window.Theme.drawBackground(ctx, game.theme, SW, SH, time);
      window.PS.draw(ctx, time, 'bg');
      ctx.save();
      ctx.translate(SX, SY);
      drawBoard();
      if (game.switching) drawPortal(game.switching);
      ctx.restore();
      window.PS.draw(ctx, time, 'fg');
    }
    ctx.restore();
    drawVignette();
    window.FX.draw(ctx);
  }

  // ---------------- 封面状态 ----------------

  function initCover() {
    cover = {
      theme: window.Theme.byId(uiThemeId()),
      theme2: window.Theme.byId('ink'),
      crossAlpha: 0,
      mode: 'hold',
      t: 0,
      ambient: null
    };
    cover.ambient = window.Theme.createAmbient(cover.theme, window.PS, SW, SH);
    activeAmbient = cover.ambient;
  }

  function updateCover(dt) {
    if (!cover || !GC.settings.auto) return;
    cover.t += dt;
    if (cover.mode === 'hold' && cover.t > 8) {
      cover.mode = 'cross';
      cover.t = 0;
    }
    if (cover.mode === 'cross') {
      cover.crossAlpha = Math.min(1, cover.crossAlpha + dt / 1.3);
      if (cover.crossAlpha >= 1) {
        cover.theme = cover.theme2;
        cover.theme2 = window.Theme.random(cover.theme.id);
        cover.crossAlpha = 0;
        cover.mode = 'hold';
        window.PS.clear();
        cover.ambient = window.Theme.createAmbient(cover.theme, window.PS, SW, SH);
        activeAmbient = cover.ambient;
      }
    }
    if (cover.ambient) cover.ambient.update(dt);
  }

  // ---------------- 主循环 ----------------

  function update(dt) {
    window.FX.update(dt, performance.now());
    if (window.InkFX) window.InkFX.update(dt);
    if (window.WinFX) window.WinFX.update(dt);
    if (scene === 'cover') {
      updateCover(dt);
    } else if (game) {
      if (game.ambient) game.ambient.update(dt);
      if (game.switching) {
        game.switching.p = Math.min(1, (performance.now() - game.switching.from) / game.switching.dur);
        if (game.switching.p >= 0.5 && !game.switching.burst) {
          game.switching.burst = true;
          window.FX.burst(SX + W / 2, SY + H / 2, [game.theme.accent, game.theme.accent2, '#fff6dc'], 26, {
            speed: 300,
            size: 3,
            life: 0.65
          });
          window.SFX.effect(3);
        }
        if (game.switching.p >= 0.86 && !game.switching.flashed) {
          game.switching.flashed = true;
          window.FX.flash(game.theme.accent, 0.14, 0.28);
        }
        if (game.switching.p >= 1) {
          game.switching = null;
        }
      }
      if (GC.settings.auto && !game.sim.winner && !game.switching) {
        game.autoTimer = (game.autoTimer || 0) + dt;
        if (game.autoTimer >= GC.settings.interval) {
          game.autoTimer = 0;
          switchTheme();
        }
      }
    }
    window.PS.update(dt, time);
  }

  function loop(now) {
    requestAnimationFrame(loop);
    let dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const ts = window.FX.getTimeScale(now);
    time += dt * ts;
    update(dt * ts);
    draw();
  }

  // ---------------- 事件 ----------------

  function syncStage() {
    const rect = stage.getBoundingClientRect();
    if (Math.abs(rect.left - SX) < 0.5 && Math.abs(rect.top - SY) < 0.5 &&
        Math.abs(rect.width - W) < 0.5 && Math.abs(rect.height - H) < 0.5) return;
    SX = rect.left;
    SY = rect.top;
    W = rect.width;
    H = rect.height;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    SW = window.innerWidth;
    SH = window.innerHeight;
    if (dpr !== DPR || canvas.width !== Math.round(SW * dpr) || canvas.height !== Math.round(SH * dpr)) {
      DPR = dpr;
      canvas.width = Math.round(SW * DPR);
      canvas.height = Math.round(SH * DPR);
      canvas.style.width = SW + 'px';
      canvas.style.height = SH + 'px';
    }
  }

  function isUiTarget(e) {
    return !!(e.target && e.target.closest &&
      e.target.closest('button, .config, .shop-frame, .win-panel, .profile, .hud-player'));
  }

  function onPointerMove(e) {
    if (scene !== 'game' || !game) return;
    syncStage();
    const pt = cellAt(e.clientX - SX, e.clientY - SY);
    game.ghost = (game.lock || !canPlace()) ? null : pt;
  }

  // 第一下锁定预览，再点同一格才落子；点其他空位则把锁定移过去
  function onPointerDown(e) {
    if (scene !== 'game' || !game) return;
    if (isUiTarget(e)) return;
    if (typeof e.button === 'number' && e.button !== 0) return;
    syncStage();
    const pt = cellAt(e.clientX - SX, e.clientY - SY);
    if (!pt || !canPlace()) return;
    if (game.sim.board[pt.r][pt.c] !== 0) return;
    const lk = lockCell();
    if (lk && lk.r === pt.r && lk.c === pt.c) {
      placeMove(pt.r, pt.c);
      return;
    }
    lockAt(pt.r, pt.c);
  }

  function onKey(e) {
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (scene === 'game' && game) switchTheme();
    } else if (e.key === 'Escape' || e.key === 'Esc') {
      if (scene === 'game') backToMenu();
    } else if ((e.key === 'r' || e.key === 'R') && scene === 'game' && game) {
      startGame(game.settings);
    }
  }

  function onResize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    SW = window.innerWidth;
    SH = window.innerHeight;
    const rect = stage.getBoundingClientRect();
    W = rect.width;
    H = rect.height;
    SX = rect.left;
    SY = rect.top;
    canvas.width = Math.round(SW * DPR);
    canvas.height = Math.round(SH * DPR);
    canvas.style.width = SW + 'px';
    canvas.style.height = SH + 'px';
    for (const t of window.Theme.ALL) window.Theme.clearDecor(t);
    if (scene === 'game' && game) {
      window.PS.clear();
      game.ambient = window.Theme.createAmbient(game.theme, window.PS, SW, SH);
      activeAmbient = game.ambient;
    } else if (cover) {
      window.PS.clear();
      cover.ambient = window.Theme.createAmbient(cover.theme, window.PS, SW, SH);
      activeAmbient = cover.ambient;
    }
  }

  function updateMuteIcons() {
    els.btnMuteGame.textContent = (window.BGM && window.BGM.isSilent()) ? '🔇' : '🔊';
  }

  function refreshAutoChip() {
    els.btnAuto.textContent = '自动:' + (GC.settings.auto ? '开' : '关');
    els.btnAuto.classList.toggle('on', GC.settings.auto);
  }

  function wireButtons() {
    els.btnAuto.addEventListener('click', function () {
      GC.settings.auto = !GC.settings.auto;
      GC.saveSettings();
      refreshAutoChip();
      if (game) game.autoTimer = 0;
      window.SFX.click();
    });
    els.btnExitGame.addEventListener('click', function () {
      window.SFX.click();
      backToMenu();
    });
    els.btnUndo.addEventListener('click', function () {
      window.SFX.click();
      if (!undoMove()) window.FX.toast('没有可悔的棋', W / 2 + SX, H - 150 + SY, '#fff3d6', true);
    });
    els.btnGameSettings.addEventListener('click', function () {
      window.SFX.click();
      if (window.Cover && window.Cover.openSettings) window.Cover.openSettings();
      else if (els.settingsPanel) els.settingsPanel.classList.remove('hidden');
    });
    els.btnRestart.addEventListener('click', function () {
      window.SFX.click();
      if (game) startGame(game.settings);
    });
    els.btnAgain.addEventListener('click', function () {
      window.SFX.click();
      if (game) startGame(game.settings);
    });
    els.btnBackWin.addEventListener('click', function () {
      window.SFX.click();
      backToMenu();
    });
    els.btnMuteGame.addEventListener('click', function () {
      if (window.BGM) window.BGM.open();
      updateMuteIcons();
    });
  }

  window.Gomoku = {
    init: function (opts) {
      options = opts || {};
      wireButtons();
      onResize();
      initCover();
      updateMuteIcons();
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('resize', onResize);
      window.addEventListener('keydown', onKey);
      document.addEventListener('pointerdown', function () {
        window.SFX.unlock();
      }, { once: false });
      last = performance.now();
      requestAnimationFrame(loop);
    },
    startGame: function (settings) {
      startGame(settings);
    },
    backToMenu: backToMenu,
    refreshAutoChip: refreshAutoChip,
    setUiSkin: setUiSkin
  };
})();
