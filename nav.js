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


  /* 내 필기(.mynote) 편집: 왼쪽 ✎ 를 누르면 고칠 수 있고, 이 기기 브라우저에 저장됨 */
  function initNotes() {
    var nk = 'mynote:' + location.pathname, saved = {};
    try { saved = JSON.parse(localStorage.getItem(nk) || '{}') || {}; } catch (e) {}
    var seen = {};
    document.querySelectorAll('.mynote').forEach(function (el) {
      if (el.getAttribute('data-ed')) return;
      var orig = el.textContent.replace(/^\s*✎\s*/, '');
      seen[orig] = (seen[orig] || 0) + 1;
      var key = orig + '#' + seen[orig];
      el.setAttribute('data-ed', '1');
      el.textContent = '';
      var ico = document.createElement('span'), tx = document.createElement('span');
      ico.textContent = '✎'; ico.style.cssText = 'cursor:pointer;padding:0 4px 0 0;';
      ico.setAttribute('role', 'button'); ico.setAttribute('aria-label', '필기 수정');
      tx.textContent = (key in saved) ? saved[key] : orig;
      if (key in saved && saved[key] === '') el.style.display = 'none';
      el.appendChild(ico); el.appendChild(tx);
      function commit() {
        tx.contentEditable = 'false'; ico.textContent = '✎'; el.style.background = '';
        var v = tx.textContent.replace(/\s+/g, ' ').trim(); tx.textContent = v;
        try { var m = JSON.parse(localStorage.getItem(nk) || '{}') || {}; m[key] = v; localStorage.setItem(nk, JSON.stringify(m)); } catch (e) {}
        if (v === '') el.style.display = 'none';
      }
      ico.addEventListener('mousedown', function (e) { if (tx.isContentEditable) e.preventDefault(); });
      ico.addEventListener('click', function (e) {
        e.stopPropagation();
        if (tx.isContentEditable) { commit(); return; }
        tx.contentEditable = 'true'; ico.textContent = '✓'; el.style.background = '#fef9c3'; tx.focus();
        var r = document.createRange(); r.selectNodeContents(tx); var s2 = getSelection(); s2.removeAllRanges(); s2.addRange(r);
      });
      tx.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); commit(); } });
      tx.addEventListener('blur', function () { setTimeout(function () { if (tx.isContentEditable) commit(); }, 150); });
    });
  }
  if (document.readyState !== 'loading') initNotes(); else document.addEventListener('DOMContentLoaded', initNotes);

  if (isRoot) return;
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = '←';
  btn.setAttribute('aria-label', '이전 페이지로');
  var base = 'z-index:9999;padding:6px 11px;min-width:34px;border-radius:999px;border:1px solid #1e3a8a;' +
    'background:#1e3a8a;color:#fff;font:700 13px/1 "Noto Sans KR",sans-serif;' +
    'box-shadow:0 1px 4px rgba(0,0,0,.2);cursor:pointer;';
  btn.style.cssText = base + 'position:absolute;right:54px;top:10px;';
  btn.addEventListener('click', function () {
    save();
    if (history.length > 1) history.back();
    else location.href = new URL(script ? script.src : './', location.href).href.replace(/[^/]*$/, '');
  });
  var rbtn = document.createElement('button');
  rbtn.type = 'button';
  rbtn.textContent = '↻';
  rbtn.setAttribute('aria-label', '새로고침');
  rbtn.addEventListener('click', function () { save(); location.reload(); });
  var hbtn = document.createElement('button');
  hbtn.type = 'button';
  hbtn.textContent = '⌂';
  hbtn.setAttribute('aria-label', '홈 화면');
  hbtn.addEventListener('click', function () {
    save(); location.href = new URL('./', script ? script.src : location.href).href;
  });
  var bar = document.createElement('div');
  var ROW = 'display:flex;justify-content:flex-end;gap:8px;padding:5px 10px 3px;z-index:9999;flex:0 0 100%;width:100%;box-sizing:border-box;';
  bar.style.cssText = ROW;
  function pos(b) { b.style.cssText = base + 'position:static;background:#fff;color:#1e3a8a;'; }
  function findSticky() {
    var els = document.body.querySelectorAll('*'), n = Math.min(els.length, 400);
    for (var i = 0; i < n; i++) {
      var e = els[i];
      if (e === btn) continue;
      var cs = getComputedStyle(e);
      if ((cs.position === 'sticky' || cs.position === 'fixed') && parseFloat(cs.top) < 5 &&
          e.getBoundingClientRect().width > window.innerWidth * 0.6 && e.getBoundingClientRect().height < 400)
        return e;
    }
    return null;
  }
  function place() {
    var s = findSticky();
    pos(rbtn); pos(hbtn); btn.style.cssText = base + 'position:static;';
    if (!bar.firstChild) { bar.appendChild(rbtn); bar.appendChild(btn); bar.appendChild(hbtn); }
    if (s) {
      if (bar.parentNode !== s) {
        bar.style.cssText = ROW; s.insertBefore(bar, s.firstChild);
        var pt = parseFloat(getComputedStyle(s).paddingTop) || 0;
        s.style.paddingTop = (pt + 26) + 'px';
      }
      return true;
    }
    if (!bar.parentNode) { bar.style.cssText = ROW + 'position:absolute;top:6px;right:0;'; document.body.appendChild(bar); }
    return false;
  }
  function start() {
    var tries = 0;
    place();
    var iv = setInterval(function () { tries++; if (place() || tries > 25) clearInterval(iv); }, 200);
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
