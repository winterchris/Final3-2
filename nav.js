(function () {
  if (window.__navLoaded) return; window.__navLoaded = true;
  var script = document.currentScript;
  var isRoot = script && script.getAttribute('data-root') === '1';
  var key = 'navpos:' + location.pathname;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  function save() {
    try { localStorage.setItem(key, String(Math.round(window.scrollY))); } catch (e) {}
  }
  function restore() {
    var y = 0;
    try { y = parseInt(localStorage.getItem(key) || '0', 10) || 0; } catch (e) {}
    if (y > 0) window.scrollTo(0, y);
  }
  var t = null;
  window.addEventListener('scroll', function () {
    clearTimeout(t); t = setTimeout(save, 150);
  }, { passive: true });
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') save();
  });
  window.addEventListener('load', function () {
    restore(); setTimeout(restore, 300); setTimeout(restore, 1000);
  });

  if (isRoot) return;
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = '← 이전';
  btn.setAttribute('aria-label', '이전 페이지로');
  btn.style.cssText = 'position:absolute;right:12px;top:10px;z-index:9999;' +
    'padding:6px 12px;border-radius:999px;border:1px solid #1e3a8a;' +
    'background:#1e3a8a;color:#fff;font:700 13px/1 "Noto Sans KR",sans-serif;' +
    'box-shadow:0 1px 4px rgba(0,0,0,.2);opacity:.9;cursor:pointer;';
  btn.addEventListener('click', function () {
    save();
    if (history.length > 1) history.back();
    else location.href = new URL(script ? script.src : './', location.href).href.replace(/[^/]*$/, '') ;
  });
  function add() { document.body.appendChild(btn); }
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
})();
