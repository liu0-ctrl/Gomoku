/*
 * 兼容旧版手机浏览器 / WebView 的最小补丁
 * 只使用 ES5 语法，确保老内核也能执行到这里。
 */
(function () {
  'use strict';

  if (!window.NodeList || !NodeList.prototype.forEach) {
    NodeList.prototype.forEach = Array.prototype.forEach;
  }
  if (window.HTMLCollection && !HTMLCollection.prototype.forEach) {
    HTMLCollection.prototype.forEach = Array.prototype.forEach;
  }
  if (!Element.prototype.matches) {
    Element.prototype.matches =
      Element.prototype.msMatchesSelector || Element.prototype.webkitMatchesSelector;
  }
  if (!Element.prototype.closest) {
    Element.prototype.closest = function (sel) {
      var el = this;
      while (el && el.nodeType === 1) {
        if (el.matches && el.matches(sel)) return el;
        el = el.parentElement || el.parentNode;
      }
      return null;
    };
  }
  if (!Object.assign) {
    Object.assign = function (target) {
      for (var i = 1; i < arguments.length; i++) {
        var src = arguments[i];
        if (!src) continue;
        for (var k in src) {
          if (Object.prototype.hasOwnProperty.call(src, k)) target[k] = src[k];
        }
      }
      return target;
    };
  }
  if (!Array.prototype.includes) {
    Array.prototype.includes = function (v) {
      return this.indexOf(v) !== -1;
    };
  }
  if (!String.prototype.includes) {
    String.prototype.includes = function (v) {
      return this.indexOf(v) !== -1;
    };
  }
  if (!Array.from) {
    Array.from = function (list) {
      var out = [];
      for (var i = 0; i < list.length; i++) out.push(list[i]);
      return out;
    };
  }
  if (!window.requestAnimationFrame) {
    window.requestAnimationFrame = function (fn) {
      return window.setTimeout(function () { fn(Date.now()); }, 16);
    };
    window.cancelAnimationFrame = function (id) { window.clearTimeout(id); };
  }
  if (!Number.isFinite) {
    Number.isFinite = function (v) { return typeof v === 'number' && isFinite(v); };
  }

  // 出错时在底部显示一行提示，方便定位（正常情况不显示）
  window.addEventListener('error', function (e) {
    try {
      var box = document.getElementById('jsErrorTip');
      if (!box) {
        box = document.createElement('div');
        box.id = 'jsErrorTip';
        box.style.cssText =
          'position:fixed;left:0;right:0;bottom:0;z-index:99999;padding:6px 10px;' +
          'background:rgba(120,20,20,.92);color:#fff;font:12px/1.5 sans-serif;' +
          'max-height:30%;overflow:auto;white-space:pre-wrap;';
        document.body.appendChild(box);
      }
      box.textContent += (e.message || '脚本错误') + ' @' +
        String(e.filename || '').split('/').pop() + ':' + (e.lineno || 0) + '\n';
    } catch (err) { /* ignore */ }
  }, true);
})();
