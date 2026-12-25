(function () {
  'use strict';
  // 各模块独立启动：任何一个出错都不影响其它部分（旧手机浏览器兼容）
  try {
    window.Cover.init({ start: function (settings) { window.Gomoku.startGame(settings); } });
  } catch (e) { if (window.console) console.error(e); }
  try {
    window.Gomoku.init({});
  } catch (e) { if (window.console) console.error(e); }
})();
