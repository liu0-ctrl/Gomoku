// 生成 js/aiworker-src.js：把三个 AI 引擎打包成一段字符串，供主页面用 Blob 创建 Web Worker。
// 这样 AI 思考在后台线程进行，不阻塞主线程的动画与特效。
// 用法：node tools/gen-aiworker.js   （每次改动 js/ai.js、js/nightmare.js、js/supergod.js 后重新执行一次）
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'js');
const files = ['ai.js', 'nightmare.js', 'supergod.js'];
const parts = files.map(function (f) {
  return fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r\n/g, '\n');
});

const worker = [
  '/* 自动生成，请勿手改：运行 node tools/gen-aiworker.js 重新生成 */',
  'self.window = self;',
  parts.join('\n'),
  'self.onmessage = function (e) {',
  '  var d = e.data || {};',
  '  var out = { id: d.id, r: -1, c: -1 };',
  '  try {',
  '    var mv = self.AI.chooseMove(d.board, d.ai, d.difficulty);',
  '    if (mv) { out.r = mv.r; out.c = mv.c; }',
  '  } catch (err) { /* 引擎异常时回传非法着法，主线程会退回本地计算 */ }',
  '  self.postMessage(out);',
  '};',
  ''
].join('\n');

const outFile = path.join(dir, 'aiworker-src.js');
const out = '/* 自动生成，请勿手改：运行 node tools/gen-aiworker.js 重新生成 */\n' +
  'window.__AI_WORKER_SRC = ' + JSON.stringify(worker) + ';\n';
fs.writeFileSync(outFile, out, 'utf8');
console.log('generated ' + outFile + ' (' + (out.length / 1024).toFixed(1) + 'KB)');
