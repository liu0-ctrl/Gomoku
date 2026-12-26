/*
 * BGM —— 背景音乐选歌
 *   曲目：无声音（默认）/ 多远都要在一起（邓紫棋）/ 竹林听雨（内置合成，无需音频文件）
 *   选择记忆在 localStorage：gmx_bgm；刷新后沿用上次选择。
 */
(function () {
  'use strict';

  const STORE_KEY = 'gmx_bgm';

  const TRACKS = [
    { id: 'none', name: '无声音', desc: '默认 · 不播放背景音乐' },
    { id: 'duoyuan', name: '多远都要在一起', desc: 'G.E.M. 邓紫棋 · 循环播放', src: 'assets/audio/duoyuan.mp3' },
    { id: 'qingtian', name: '晴天', desc: '周杰伦 · 循环播放', src: 'assets/audio/qingtian.mp3' },
    { id: 'fanxiang', name: '反方向的钟', desc: '周杰伦 · 循环播放', src: 'assets/audio/fanfangxiang.mp3' },
    { id: 'zhulin', name: '竹林听雨', desc: '内置古琴循环 · 无需额外文件', synth: true }
  ];

  let current = 'none';
  let onChange = null;

  try {
    const saved = window.localStorage.getItem(STORE_KEY);
    if (saved && TRACKS.some(function (t) { return t.id === saved; })) current = saved;
  } catch (e) { /* ignore */ }

  function track(id) {
    const key = id || current;
    return TRACKS.filter(function (t) { return t.id === key; })[0] || TRACKS[0];
  }

  // ---------------- 音频文件曲目（每首独立播放器，切歌不互相打断） ----------------
  const players = {};

  function playerOf(id) {
    if (!players[id]) {
      const t = track(id);
      if (!t.src) return null;
      const a = new Audio(t.src);
      a.loop = true;
      a.preload = 'auto';
      a.volume = 0.32;
      players[id] = a;
    }
    return players[id];
  }

  function playAudio() {
    const t = track();
    if (!t.src) return;
    const a = playerOf(t.id);
    if (!a || !a.paused) return;
    const p = a.play();
    if (p && typeof p.catch === 'function') p.catch(function () { /* 等下一次交互 */ });
  }

  function pauseAudio() {
    Object.keys(players).forEach(function (id) {
      if (!players[id].paused) players[id].pause();
    });
  }

  // ---------------- 内置合成曲目（五声音阶循环） ----------------
  const SCALE = [293.66, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63, 293.66, 392.0, 523.25, 587.33];
  let ac = null;
  let synthGain = null;
  let synthTimer = 0;
  let step = 0;

  function ensureSynth() {
    if (!ac) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      ac = new Ctx();
      synthGain = ac.createGain();
      synthGain.gain.value = 0.5;
      synthGain.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }

  function pluck(freq, dur, vol, type) {
    const c = ensureSynth();
    if (!c) return;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.09);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(synthGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function synthTick() {
    const f = SCALE[step % SCALE.length];
    pluck(f, 1.9, 0.07);
    if (step % 4 === 0) pluck(146.83, 3.2, 0.045, 'sine');
    if (step % 8 === 5) pluck(f * 2, 1.1, 0.03);
    step += 1;
  }

  function startSynth() {
    if (synthTimer) return;
    ensureSynth();
    synthTick();
    synthTimer = window.setInterval(synthTick, 1500);
  }

  function stopSynth() {
    if (synthTimer) {
      window.clearInterval(synthTimer);
      synthTimer = 0;
    }
  }

  // ---------------- 播放控制 ----------------
  function apply() {
    const t = track();
    if (t.synth) {
      pauseAudio();
      startSynth();
    } else if (t.src) {
      stopSynth();
      playAudio();
    } else {
      pauseAudio();
      stopSynth();
    }
  }

  function select(id) {
    if (!TRACKS.some(function (t) { return t.id === id; })) return false;
    current = id;
    try { window.localStorage.setItem(STORE_KEY, id); } catch (e) { /* ignore */ }
    apply();
    render();
    // 同步封面 / 对局界面的声音图标
    const hudBtn = document.getElementById('btnMuteGame');
    if (hudBtn) hudBtn.textContent = current === 'none' ? '🔇' : '🔊';
    const coverBtn = document.getElementById('btnMuteCover');
    if (coverBtn) coverBtn.classList.toggle('muted', current === 'none');
    if (onChange) onChange(current);
    return true;
  }

  // ---------------- 选歌面板 ----------------
  function render() {
    const list = document.getElementById('bgmList');
    if (!list) return;
    list.innerHTML = TRACKS.map(function (t) {
      const act = t.id === current;
      const flag = act ? (t.id === 'none' ? '当前 · 无音乐' : '播放中') : '';
      return '<button class="bgm-item' + (act ? ' active' : '') + '" data-id="' + t.id + '">' +
        '<b>' + t.name + '</b>' +
        '<span>' + t.desc + '</span>' +
        '<i class="bgm-flag">' + flag + '</i>' +
        '</button>';
    }).join('');
  }

  function open() {
    const panel = document.getElementById('bgmPanel');
    if (!panel) return;
    render();
    panel.classList.remove('hidden');
    if (window.SFX) window.SFX.click();
  }

  function close() {
    const panel = document.getElementById('bgmPanel');
    if (!panel) return;
    panel.classList.add('hidden');
    if (window.SFX) window.SFX.click();
  }

  function init() {
    const list = document.getElementById('bgmList');
    if (list) {
      list.addEventListener('click', function (e) {
        const item = e.target.closest('.bgm-item');
        if (!item) return;
        select(item.dataset.id);
        if (window.SFX) window.SFX.click();
      });
    }
    const btnClose = document.getElementById('btnBgmClose');
    if (btnClose) btnClose.addEventListener('click', close);
    const panel = document.getElementById('bgmPanel');
    if (panel) {
      panel.addEventListener('click', function (e) {
        if (e.target === panel) close();
      });
    }
    render();
    // 浏览器禁止自动播放：首次交互后再按上次选择启动
    const evs = ['pointerdown', 'touchstart', 'keydown'];
    evs.forEach(function (n) {
      document.addEventListener(n, function () {
        if (current !== 'none') apply();
      }, true);
    });
  }

  window.BGM = {
    TRACKS: TRACKS,
    init: init,
    open: open,
    close: close,
    select: select,
    currentId: function () { return current; },
    current: function () { return track(); },
    isSilent: function () { return current === 'none'; },
    isPlaying: function () {
      if (current === 'zhulin') return !!synthTimer;
      const a = players[current];
      return !!a && !a.paused;
    },
    onChange: function (fn) { onChange = fn; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
