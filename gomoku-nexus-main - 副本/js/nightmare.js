(function () {
  'use strict';

  // ============================================================
  // 噩梦级 AI（超神）：棋型评分 + 迭代加深 Alpha-Beta + VCF 算杀
  // ============================================================
  const N = 15;
  const SZ = N * N;
  const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];

  const FIVE = 10000000;
  const OPEN4 = 1000000;
  const FOUR = 100000;
  const OPEN3 = 60000;
  const CLOSED3 = 1800;
  const WIN = 1e9;

  const now = (typeof performance !== 'undefined' && performance.now)
    ? function () { return performance.now(); }
    : function () { return Date.now(); };

  // ---------------- 棋型线性评分 ----------------
  const scoreCache = new Map();
  const WIN_W = [0, 2, 14, 90, 700];
  const P_FOUR = ['011112', '211110', '11011', '10111', '11101'];
  const P_CLOSED3 = ['001112', '211100', '010112', '211010', '011012', '210110', '10011', '11001', '10101'];
  const P_OPEN3 = ['01110', '010110', '011010'];

  function countOcc(s, pat) {
    let cnt = 0;
    let i = 0;
    for (;;) {
      i = s.indexOf(pat, i);
      if (i < 0) break;
      cnt++;
      i++;
    }
    return cnt;
  }

  function scoreLine(s) {
    const hit = scoreCache.get(s);
    if (hit !== undefined) return hit;
    let sc = 0;
    if (s.indexOf('11111') >= 0) {
      sc = FIVE;
    } else {
      const L = s.length;
      for (let i = 0; i + 5 <= L; i++) {
        let ones = 0;
        let bad = false;
        for (let k = 0; k < 5; k++) {
          const ch = s.charCodeAt(i + k);
          if (ch === 50) { bad = true; break; }
          if (ch === 49) ones++;
        }
        if (!bad) sc += WIN_W[ones];
      }
      sc += countOcc(s, '011110') * OPEN4;
      for (let i = 0; i < P_FOUR.length; i++) sc += countOcc(s, P_FOUR[i]) * FOUR;
      for (let i = 0; i < P_OPEN3.length; i++) sc += countOcc(s, P_OPEN3[i]) * OPEN3;
      for (let i = 0; i < P_CLOSED3.length; i++) sc += countOcc(s, P_CLOSED3[i]) * CLOSED3;
    }
    if (scoreCache.size > 400000) scoreCache.clear();
    scoreCache.set(s, sc);
    return sc;
  }

  // ---------------- 盘面线集合 ----------------
  const lines = [];
  const cellLines = new Int16Array(SZ * 4);
  (function buildLines() {
    for (let d = 0; d < 4; d++) {
      const dr = DIRS[d][0];
      const dc = DIRS[d][1];
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const pr = r - dr;
          const pc = c - dc;
          if (pr >= 0 && pr < N && pc >= 0 && pc < N) continue;
          const cells = [];
          let rr = r;
          let cc = c;
          while (rr >= 0 && rr < N && cc >= 0 && cc < N) {
            cells.push(rr * N + cc);
            rr += dr;
            cc += dc;
          }
          const id = lines.length;
          lines.push(cells);
          for (let i = 0; i < cells.length; i++) cellLines[cells[i] * 4 + d] = id;
        }
      }
    }
  })();

  // ---------------- 9 格形状表（中心固定为己方） ----------------
  const offs = new Int16Array(SZ * 4 * 9);
  (function buildOffs() {
    for (let idx = 0; idx < SZ; idx++) {
      const r = (idx / N) | 0;
      const c = idx % N;
      for (let d = 0; d < 4; d++) {
        const dr = DIRS[d][0];
        const dc = DIRS[d][1];
        for (let k = -4; k <= 4; k++) {
          const rr = r + dr * k;
          const cc = c + dc * k;
          offs[(idx * 4 + d) * 9 + (k + 4)] = (rr >= 0 && rr < N && cc >= 0 && cc < N) ? rr * N + cc : -1;
        }
      }
    }
  })();

  const shapeTable = new Float64Array(19683);
  (function buildShapeTable() {
    const chars = new Array(9);
    for (let code = 0; code < 19683; code++) {
      let v = code;
      for (let k = 8; k >= 0; k--) {
        const t = v % 3;
        v = (v / 3) | 0;
        chars[k] = t === 0 ? '0' : (t === 1 ? '1' : '2');
      }
      shapeTable[code] = scoreLine(chars.join(''));
    }
    scoreCache.clear();
  })();

  // ---------------- 运行时盘面状态 ----------------
  const B = new Int8Array(SZ);
  const near = new Int16Array(SZ);
  const ls1 = new Float64Array(lines.length);
  const ls2 = new Float64Array(lines.length);
  let tot1 = 0;
  let tot2 = 0;
  let stopped = false;
  let nodes = 0;

  function incNear(idx, delta) {
    const r = (idx / N) | 0;
    const c = idx % N;
    const r0 = r > 2 ? r - 2 : 0;
    const r1 = r < N - 3 ? r + 2 : N - 1;
    const c0 = c > 2 ? c - 2 : 0;
    const c1 = c < N - 3 ? c + 2 : N - 1;
    for (let rr = r0; rr <= r1; rr++) {
      for (let cc = c0; cc <= c1; cc++) {
        if (rr === r && cc === c) continue;
        near[rr * N + cc] += delta;
      }
    }
  }

  function lineScoresForLine(li) {
    const cells = lines[li];
    let a = '2';
    let b = '2';
    for (let i = 0; i < cells.length; i++) {
      const v = B[cells[i]];
      if (v === 0) {
        a += '0';
        b += '0';
      } else if (v === 1) {
        a += '1';
        b += '2';
      } else {
        a += '2';
        b += '1';
      }
    }
    return [scoreLine(a + '2'), scoreLine(b + '2')];
  }

  function doMove(idx, p) {
    B[idx] = p;
    incNear(idx, 1);
    for (let d = 0; d < 4; d++) {
      const li = cellLines[idx * 4 + d];
      const sc = lineScoresForLine(li);
      const o1 = ls1[li];
      const o2 = ls2[li];
      if (o1 !== sc[0]) { tot1 += sc[0] - o1; ls1[li] = sc[0]; }
      if (o2 !== sc[1]) { tot2 += sc[1] - o2; ls2[li] = sc[1]; }
    }
    return makesFive(idx, p);
  }

  function undoMove(idx) {
    B[idx] = 0;
    incNear(idx, -1);
    for (let d = 0; d < 4; d++) {
      const li = cellLines[idx * 4 + d];
      const sc = lineScoresForLine(li);
      const o1 = ls1[li];
      const o2 = ls2[li];
      if (o1 !== sc[0]) { tot1 += sc[0] - o1; ls1[li] = sc[0]; }
      if (o2 !== sc[1]) { tot2 += sc[1] - o2; ls2[li] = sc[1]; }
    }
  }

  function makesFive(idx, p) {
    const r = (idx / N) | 0;
    const c = idx % N;
    for (let d = 0; d < 4; d++) {
      const dr = DIRS[d][0];
      const dc = DIRS[d][1];
      let n = 1;
      let rr = r + dr;
      let cc = c + dc;
      while (rr >= 0 && rr < N && cc >= 0 && cc < N && B[rr * N + cc] === p) { n++; rr += dr; cc += dc; }
      rr = r - dr;
      cc = c - dc;
      while (rr >= 0 && rr < N && cc >= 0 && cc < N && B[rr * N + cc] === p) { n++; rr -= dr; cc -= dc; }
      if (n >= 5) return true;
    }
    return false;
  }

  function pointShape(idx, p) {
    let total = 0;
    const base = idx * 36;
    for (let d = 0; d < 4; d++) {
      let code = 0;
      const off = base + d * 9;
      for (let k = 0; k < 9; k++) {
        let t;
        if (k === 4) {
          t = 1;
        } else {
          const ci = offs[off + k];
          if (ci < 0) {
            t = 2;
          } else {
            const v = B[ci];
            t = v === 0 ? 0 : (v === p ? 1 : 2);
          }
        }
        code = code * 3 + t;
      }
      total += shapeTable[code];
    }
    return total;
  }

  function loadBoard(board) {
    B.fill(0);
    near.fill(0);
    ls1.fill(0);
    ls2.fill(0);
    tot1 = 0;
    tot2 = 0;
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) B[r * N + c] = board[r][c];
    }
    for (let idx = 0; idx < SZ; idx++) if (B[idx] !== 0) incNear(idx, 1);
    for (let li = 0; li < lines.length; li++) {
      if (lines[li].length < 5) continue;
      const sc = lineScoresForLine(li);
      ls1[li] = sc[0];
      ls2[li] = sc[1];
      tot1 += sc[0];
      tot2 += sc[1];
    }
  }

  function evaluate(p) {
    return p === 1 ? tot1 - tot2 * 1.05 : tot2 - tot1 * 1.05;
  }

  // 生成候选着法：返回 { win: 立即成五点或 -1, list: [{idx, atk, def, key}] }
  // 若对手有立即成五威胁且己方无立即成五，则只保留封堵点
  function genMoves(p) {
    const q = 3 - p;
    const arr = [];
    const blocks = [];
    for (let idx = 0; idx < SZ; idx++) {
      if (B[idx] !== 0 || near[idx] === 0) continue;
      const atk = pointShape(idx, p);
      if (atk >= FIVE) return { win: idx, list: [] };
      const def = pointShape(idx, q);
      if (def >= FIVE) blocks.push(idx);
      const key = atk * 1.1 + def;
      arr.push({ idx: idx, atk: atk, def: def, key: key });
    }
    if (blocks.length) {
      const out = [];
      for (let i = 0; i < arr.length; i++) {
        if (arr[i].def >= FIVE) out.push(arr[i]);
      }
      return { win: -1, list: out };
    }
    return { win: -1, list: arr };
  }

  function findFiveCells(p) {
    const out = [];
    for (let idx = 0; idx < SZ; idx++) {
      if (B[idx] !== 0 || near[idx] === 0) continue;
      if (pointShape(idx, p) >= FIVE) out.push(idx);
    }
    return out;
  }

  function branchLimit(depth) {
    if (depth >= 6) return 12;
    if (depth >= 4) return 10;
    if (depth >= 2) return 8;
    return 6;
  }

  let deadline = 0;

  function negamax(depth, alpha, beta, p, ply) {
    if (stopped) return 0;
    nodes++;
    if ((nodes & 255) === 0 && now() > deadline) {
      stopped = true;
      return 0;
    }
    if (depth <= 0) return evaluate(p);
    const gm = genMoves(p);
    if (gm.win >= 0) return WIN - ply;
    const list = gm.list;
    if (!list.length) return evaluate(p);
    list.sort(function (a, b) { return b.key - a.key; });
    const limit = list.length < branchLimit(depth) ? list.length : branchLimit(depth);
    let best = -Infinity;
    for (let i = 0; i < limit; i++) {
      const idx = list[i].idx;
      const win = doMove(idx, p);
      let v;
      if (win) v = WIN - ply;
      else v = -negamax(depth - 1, -beta, -alpha, 3 - p, ply + 1);
      undoMove(idx);
      if (stopped) return 0;
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return best;
  }

  // VCF：连续冲四算杀，返回首着 idx 或 -1
  function vcf(p, depth, dline) {
    if (depth <= 0) return -1;
    if (now() > dline) { stopped = true; return -1; }
    const q = 3 - p;
    if (findFiveCells(q).length) return -1;
    const moves = [];
    for (let idx = 0; idx < SZ; idx++) {
      if (B[idx] !== 0 || near[idx] === 0) continue;
      const atk = pointShape(idx, p);
      if (atk >= FOUR) moves.push({ idx: idx, atk: atk });
    }
    moves.sort(function (a, b) { return b.atk - a.atk; });
    for (let i = 0; i < moves.length; i++) {
      const idx = moves[i].idx;
      const win = doMove(idx, p);
      if (win) { undoMove(idx); return idx; }
      if (findFiveCells(q).length) { undoMove(idx); continue; }
      const fives = findFiveCells(p);
      if (fives.length >= 2) { undoMove(idx); return idx; }
      if (fives.length === 1) {
        const b = fives[0];
        const w2 = doMove(b, q);
        let r = -1;
        if (!w2) r = vcf(p, depth - 1, dline);
        undoMove(b);
        if (r >= 0) { undoMove(idx); return idx; }
      }
      undoMove(idx);
      if (stopped) return -1;
    }
    return -1;
  }

  function xy(idx) {
    return { r: (idx / N) | 0, c: idx % N };
  }

  function chooseMove(board, ai) {
    const t0 = now();
    loadBoard(board);
    stopped = false;
    nodes = 0;
    const q = 3 - ai;

    let occ = 0;
    let last = -1;
    for (let idx = 0; idx < SZ; idx++) {
      if (B[idx] !== 0) { occ++; last = idx; }
    }
    if (occ === 0) return { r: 7, c: 7 };
    if (occ === 1) {
      // 应对第一手：贴住对方
      const lr = (last / N) | 0;
      const lc = last % N;
      const cand = [[1, 1], [-1, 0], [1, 0], [0, 1], [0, -1], [-1, -1], [1, -1], [-1, 1]];
      for (let i = 0; i < cand.length; i++) {
        const rr = lr + cand[i][0];
        const cc = lc + cand[i][1];
        if (rr >= 0 && rr < N && cc >= 0 && cc < N) return { r: rr, c: cc };
      }
    }

    // 1. 己方立即成五
    for (let idx = 0; idx < SZ; idx++) {
      if (B[idx] === 0 && near[idx] > 0 && pointShape(idx, ai) >= FIVE) return xy(idx);
    }
    // 2. 对手立即成五：必须封堵
    const oppFives = [];
    for (let idx = 0; idx < SZ; idx++) {
      if (B[idx] === 0 && near[idx] > 0 && pointShape(idx, q) >= FIVE) oppFives.push(idx);
    }
    if (oppFives.length === 1) return xy(oppFives[0]);
    if (oppFives.length > 1) {
      let pick = oppFives[0];
      let ps = -1;
      for (let i = 0; i < oppFives.length; i++) {
        const s = pointShape(oppFives[i], ai);
        if (s > ps) { ps = s; pick = oppFives[i]; }
      }
      return xy(pick);
    }

    // 3. 己方 VCF 连续冲四算杀
    deadline = t0 + 1300;
    const kill = vcf(ai, 14, t0 + 300);
    stopped = false;
    if (kill >= 0) return xy(kill);

    // 4. 根节点迭代加深 Alpha-Beta
    let root = genMoves(ai).list;
    if (!root.length) {
      for (let idx = 0; idx < SZ; idx++) if (B[idx] === 0 && near[idx] > 0) return xy(idx);
      return { r: 7, c: 7 };
    }
    root.sort(function (a, b) { return b.key - a.key; });
    if (root.length > 16) root = root.slice(0, 16);

    let bestIdx = root[0].idx;
    let bestVal = -Infinity;
    deadline = t0 + 850;
    const scores = new Float64Array(root.length);
    for (let d = 2; d <= 8; d += 2) {
      let localBest = -Infinity;
      let localIdx = -1;
      let alpha = -Infinity;
      let fully = true;
      for (let i = 0; i < root.length; i++) {
        const idx = root[i].idx;
        const win = doMove(idx, ai);
        let v;
        if (win) v = WIN - 1;
        else v = -negamax(d - 1, -Infinity, -alpha, q, 1);
        undoMove(idx);
        if (stopped) { fully = false; break; }
        scores[i] = v;
        if (v > localBest) { localBest = v; localIdx = idx; }
        if (v > alpha) alpha = v;
      }
      if (!fully || localIdx < 0) break;
      bestIdx = localIdx;
      bestVal = localBest;
      const paired = [];
      for (let i = 0; i < root.length; i++) paired.push([root[i], scores[i]]);
      paired.sort(function (a, b) { return b[1] - a[1]; });
      for (let i = 0; i < paired.length; i++) root[i] = paired[i][0];
      if (bestVal >= WIN - 1000) break;
      if (now() > deadline) break;
    }

    // 5. 防守校验：优先选不会让对手形成 VCF 杀棋的着法
    const tryN = root.length < 6 ? root.length : 6;
    let chosen = bestIdx;
    for (let i = 0; i < tryN; i++) {
      const idx = root[i].idx;
      const win = doMove(idx, ai);
      if (win) { undoMove(idx); chosen = idx; break; }
      let bad = false;
      if (findFiveCells(q).length) {
        bad = true;
      } else {
        const r = vcf(q, 12, now() + 80);
        if (stopped) { stopped = false; }
        else if (r >= 0) bad = true;
      }
      undoMove(idx);
      if (!bad) { chosen = idx; break; }
      if (now() > t0 + 1400) break;
    }
    return xy(chosen);
  }

  window.NightmareAI = { chooseMove: chooseMove };
})();
