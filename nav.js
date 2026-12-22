(function () {
  if (window.__navLoaded) return; window.__navLoaded = true;
  var script = document.currentScript;
  var isRoot = script && script.getAttribute('data-root') === '1';
  var noSearch = script && script.getAttribute('data-nosearch') === '1';
  var key = 'navpos:' + location.pathname;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  /* 위치 기억: 화면 위쪽에 보이는 블록(문제 카드·문단·표 줄 등)을 기준점으로 저장 →
     그림이 늦게 뜨거나 레이아웃이 바뀌어도 같은 곳으로 돌아옴 (픽셀 위치는 예비) */
  var SEL = '.gq-card,.sub-head,.sec-head,figure,li,p,tr,h1,h2,h3,h4,section';
  function blocks() { return document.querySelectorAll(SEL); }
  function anchor() {
    var x = Math.round(window.innerWidth / 2), y0 = Math.round(window.innerHeight * 0.3), el = null;
    for (var y = y0; y < window.innerHeight && !el; y += 40) {
      var hit = document.elementFromPoint(x, y);
      if (hit && hit.closest) { el = hit.closest(SEL); if (el && getComputedStyle(el).position === 'fixed') el = null; }
    }
    if (!el) return null;
    return { i: Array.prototype.indexOf.call(blocks(), el), id: el.id || '', o: Math.round(el.getBoundingClientRect().top) };
  }
  var restoring = true;
  function save() {
    if (restoring) return;
    var v = { y: Math.round(window.scrollY), a: null };
    try { v.a = anchor(); } catch (e) {}
    try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {}
  }
  var userMoved = false;
  ['touchstart', 'wheel', 'keydown', 'mousedown'].forEach(function (ev) {
    window.addEventListener(ev, function () { userMoved = true; restoring = false; }, { once: true, passive: true });
  });
  function restore() {
    if (userMoved) return;
    var v = null;
    try { var raw = localStorage.getItem(key) || ''; v = raw.charAt(0) === '{' ? JSON.parse(raw) : { y: parseInt(raw, 10) || 0 }; } catch (e) {}
    if (!v) return;
    var el = null, a = v.a;
    if (a) { el = (a.id && document.getElementById(a.id)) || (a.i >= 0 ? blocks()[a.i] : null); }
    if (el && el.offsetParent !== null) window.scrollTo(0, Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY - a.o)));
    else if (v.y > 0) window.scrollTo(0, v.y);
  }
  var t = null;
  window.addEventListener('scroll', function () {
    clearTimeout(t); t = setTimeout(save, 200);
  }, { passive: true });
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') save();
  });
  function startRestore() {
    restoring = true;
    restore();
    [100, 300, 700, 1200, 2000, 3000].forEach(function (ms) { setTimeout(restore, ms); });
    /* 그림이 뜰 때마다 다시 맞춤 (처음 3.5초, 손대기 전까지) */
    var onImg = function (e) { if (e.target && e.target.tagName === 'IMG') restore(); };
    document.addEventListener('load', onImg, true);
    setTimeout(function () { document.removeEventListener('load', onImg, true); restoring = false; }, 3500);
  }
  if (document.readyState === 'complete') startRestore();
  else window.addEventListener('load', startRestore);
  window.addEventListener('pageshow', function (e) { if (e.persisted) restoring = false; });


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

  /* 문제 메모 칸: 쓰는 만큼 높이가 늘어남 */
  (function () {
    var SEL = '.gq-memo textarea';
    var st = document.createElement('style');
    st.textContent = SEL + '{overflow:hidden;resize:none}';
    document.head.appendChild(st);
    function fit(t) { if (!t.offsetParent) return; t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }
    function all() { [].forEach.call(document.querySelectorAll(SEL), fit); }
    document.addEventListener('input', function (e) { if (e.target.matches && e.target.matches(SEL)) fit(e.target); });
    document.addEventListener('focusin', function (e) { if (e.target.matches && e.target.matches(SEL)) fit(e.target); });
    document.addEventListener('click', function () { setTimeout(all, 0); });
    window.addEventListener('resize', all);
    window.addEventListener('load', function () { all(); setTimeout(all, 500); });
  })();

  if (isRoot || window.__exported) return;

  /* HTML 내보내기 · 메모 내보내기/불러오기 */
  var folder = (location.pathname.match(/\/([^\/]+)\/(?:index\.html)?$/) || [])[1] || 'page';
  var PREFIX = { sangwa: 'sangwa-', chimgu: 'chimgu9-', buingwa: 'gyn-', pibu: 'pibu_cards_', soa: 'soa-', 'sinjeong-final': 'neuropsych_final_',
    'buingwa-final': 'gichul:buingwa-final-10-14:', 'chuna-final': 'gichul:chuna-final-5-13:' }[folder] || 'gichul:' + folder + ':';
  var NOTE = 'mynote:' + location.pathname;
  function mine(k) { return k === 'mynote' || k === NOTE || (k.indexOf(PREFIX) === 0 && k.indexOf('seed') < 0); }
  function download(name, text, type) {
    var u = URL.createObjectURL(new Blob([text], { type: type })), a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1000);
  }
  function exportMemo() {
    var data = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (mine(k)) data[k === NOTE ? 'mynote' : k] = localStorage.getItem(k);
      }
    } catch (e) {}
    if (!Object.keys(data).length) { alert('내보낼 메모나 기록이 아직 없습니다.'); return; }
    download(folder + '-메모.json', JSON.stringify({ site: 'final3-2', page: folder, data: data }), 'application/json');
  }
  /* 지금 기기의 기록은 남기고 파일 내용을 합침 (겹치면 파일 쪽) */
  function merge(a, b) {
    if (Array.isArray(a) && Array.isArray(b)) return a.concat(b.filter(function (x) { return a.indexOf(x) < 0; }));
    if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
      var o = Object.assign({}, a);
      Object.keys(b).forEach(function (k) { o[k] = k in a ? merge(a[k], b[k]) : b[k]; });
      return o;
    }
    return b === '' || b == null ? a : b;
  }
  function importMemo() {
    var f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json';
    f.style.display = 'none'; document.body.appendChild(f);
    f.onchange = function () {
      var r = new FileReader();
      r.onload = function () {
        var d;
        try { d = JSON.parse(r.result); } catch (e) {}
        if (!d || d.site !== 'final3-2' || !d.data) { alert('⬇메모 버튼으로 만든 파일이 아닙니다.'); return; }
        if (d.page !== folder) { alert('다른 과목(' + d.page + ')의 메모 파일입니다.'); return; }
        try {
          Object.keys(d.data).forEach(function (k) {
            if (!mine(k)) return;
            var key = k === 'mynote' ? NOTE : k, v = d.data[k], old = localStorage.getItem(key);
            if (old != null) { try { v = JSON.stringify(merge(JSON.parse(old), JSON.parse(v))); } catch (e) {} }
            localStorage.setItem(key, v);
          });
        } catch (e) { alert('저장하지 못했습니다.'); return; }
        alert('불러왔습니다.'); location.reload();
      };
      r.readAsText(f.files[0]); f.remove();
    };
    f.click();
  }
  /* 공용 css·js 를 파일 안에 넣어 HTML 한 장으로 저장 */
  function exportHtml() {
    function get(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(); return r.text(); }); }
    get(location.href).then(function (html) {
      html = html.replace(/<script[^>]*src="\.\.\/lock\.js"[^>]*><\/script>/g, '')
        .replace(/<link[^>]*href="\.\.\/(?:favicon|apple-touch-icon)[^>]*>/g, '');
      var re = /<script[^>]*src="(\.\.\/[^"]+\.js[^"]*)"[^>]*><\/script>|<link[^>]*href="(\.\.\/[^"]+\.css[^"]*)"[^>]*>/g;
      var tags = html.match(re) || [];
      return Promise.all(tags.map(function (t) {
        var u = t.match(/(?:src|href)="([^"]+)"/)[1];
        return get(u).then(function (body) {
          var code = u.indexOf('.css') > 0 ? '<style>' + body + '</style>'
            : '<script>' + (u.indexOf('nav.js') >= 0 ? 'window.__exported=1;' : '') + body.replace(/<\/script/gi, '<\\/script') + '<\/script>';
          html = html.replace(t, function () { return code; });
        });
      })).then(function () {
        var name = (document.title || folder).replace(/[^0-9A-Za-z가-힣 ._-]/g, ' ').replace(/\s+/g, ' ').trim();
        download(name + '.html', html, 'text/html');
      });
    }).catch(function () { alert('HTML을 내보내지 못했습니다. 새로고침 후 다시 눌러 주세요.'); });
  }
  var more = document.createElement('button'), menu = document.createElement('span');
  more.type = 'button'; more.textContent = '⋯'; more.setAttribute('aria-label', '내보내기·불러오기'); more.setAttribute('aria-expanded', 'false');
  menu.style.cssText = 'display:none;position:fixed;z-index:10000;flex-direction:column;min-width:170px;padding:6px;border-radius:14px;' +
    'background:#fff;border:1px solid #1e3a8a;box-shadow:0 8px 24px rgba(0,0,0,.25);';
  function show(on) {
    if (on) {
      var r = more.getBoundingClientRect();
      menu.style.top = (r.bottom + 6) + 'px';
      menu.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 186)) + 'px';
    }
    menu.style.display = on ? 'flex' : 'none'; more.setAttribute('aria-expanded', String(on));
  }
  [['HTML 내보내기', exportHtml], ['메모 내보내기', exportMemo], ['메모 불러오기', importMemo]].forEach(function (x) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = x[0];
    b.style.cssText = 'min-height:44px;padding:0 12px;border:0;background:none;color:#1e3a8a;font:700 15px/1 "Noto Sans KR",sans-serif;text-align:left;cursor:pointer;';
    b.addEventListener('click', function (e) { e.stopPropagation(); show(false); x[1](); });
    menu.appendChild(b);
  });
  more.addEventListener('click', function (e) { e.stopPropagation(); show(menu.style.display === 'none'); });
  document.addEventListener('click', function () { show(false); });
  window.addEventListener('scroll', function () { show(false); }, { passive: true });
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
  /* 페이지 안 검색: ⋯ 왼쪽 입력칸, Enter = 다음, Shift+Enter = 이전. 한자는 달린 한글 음으로도 찾음 */
  var sbox = document.createElement('span'), sin = document.createElement('input'), scnt = document.createElement('button');
  sbox.style.cssText = 'display:flex;align-items:center;gap:4px;flex:0 1 210px;min-width:0;';
  sin.type = 'search'; sin.placeholder = '🔍 검색'; sin.setAttribute('aria-label', '페이지에서 검색'); sin.enterKeyHint = 'search';
  sin.style.cssText = 'flex:1 1 auto;min-width:0;width:100%;height:28px;padding:0 10px;border-radius:999px;border:1px solid #1e3a8a;' +
    'background:#fff;color:#1e3a8a;font:600 14px/1 "Noto Sans KR",sans-serif;outline:none;box-sizing:border-box;';
  scnt.type = 'button'; scnt.setAttribute('aria-label', '다음 검색 결과');
  scnt.style.cssText = 'display:none;flex:0 0 auto;padding:0 6px;height:28px;border:0;background:none;color:#1e3a8a;font:700 12px/1 "Noto Sans KR",sans-serif;cursor:pointer;white-space:nowrap;';
  function arrow(t, lab, step) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-label', lab);
    b.style.cssText = 'display:none;flex:0 0 auto;width:28px;height:28px;padding:0;border-radius:999px;border:1px solid #1e3a8a;background:#fff;color:#1e3a8a;font:700 13px/1 "Noto Sans KR",sans-serif;cursor:pointer;';
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });
    b.addEventListener('click', function (e) { e.stopPropagation(); go(step); });
    return b;
  }
  var sprev = arrow('◀', '이전 검색 결과', -1), snext = arrow('▶', '다음 검색 결과', 1);
  sbox.appendChild(sprev); sbox.appendChild(snext); sbox.appendChild(sin); sbox.appendChild(scnt);
  var hasHL = !!(window.CSS && CSS.highlights && window.Highlight);
  if (hasHL) {
    var hs = document.createElement('style');
    hs.textContent = '::highlight(navsAll){background:#fde047;color:#111}::highlight(navsCur){background:#fb923c;color:#111}';
    document.head.appendChild(hs);
  }
  var hits = [], hi = -1, lastQ = '';
  function skip(el) {
    for (; el && el !== document.body; el = el.parentElement) {
      var t = el.tagName;
      if (el === bar || el === menu || t === 'SCRIPT' || t === 'STYLE' || t === 'TEXTAREA' || t === 'INPUT' || t === 'NOSCRIPT' || t === 'TITLE') return true;
    }
    return false;
  }
  function collect() {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n, A = [], vis = new Map();
    while ((n = w.nextNode())) {
      var pe = n.parentElement; if (!pe || !n.nodeValue.trim()) continue;
      if (!vis.has(pe)) vis.set(pe, !skip(pe) && pe.getClientRects().length > 0 && getComputedStyle(pe).visibility !== 'hidden');
      if (vis.get(pe)) A.push(n);
    }
    return A;
  }
  /* mode 0 = 글자 그대로(한글 음 rt 제외), mode 1 = 한자 대신 한글 음 */
  function index(nodes, mode) {
    var str = '', map = [];
    nodes.forEach(function (n) {
      var pe = n.parentElement, inRt = !!pe.closest('rt,rp'), isBase = !inRt && !!pe.closest('ruby');
      if (pe.closest('rp')) return;
      if (mode === 0 && inRt) return;
      if (mode === 1 && isBase) return;
      var v = n.nodeValue;
      for (var i = 0; i < v.length; i++) { if (/\s/.test(v[i])) continue; str += v[i].toLowerCase(); map.push([n, i]); }
    });
    return { s: str, m: map };
  }
  function search(q) {
    var Q = q.replace(/\s+/g, '').toLowerCase(), out = [], seen = {};
    if (!Q) return out;
    var nodes = collect();
    [0, 1].forEach(function (mode) {
      var ix = index(nodes, mode), p = 0;
      while ((p = ix.s.indexOf(Q, p)) >= 0) {
        var a = ix.m[p], b = ix.m[p + Q.length - 1];
        var r = document.createRange(); r.setStart(a[0], a[1]); r.setEnd(b[0], b[1] + 1);
        var ra = a[0].parentElement.closest('rt') && a[0].parentElement.closest('ruby'), rb = b[0].parentElement.closest('rt') && b[0].parentElement.closest('ruby');
        if (ra) r.setStartBefore(ra); if (rb) r.setEndAfter(rb);
        var top = r.getBoundingClientRect(), k = Math.round(top.top + scrollY) + ':' + Math.round(top.left);
        if (!seen[k]) { seen[k] = 1; out.push(r); }
        p += Q.length;
      }
    });
    /* 침구의학(이): 메모 칸에 적은 글도 검색 (접어 둔 메모 포함) */
    if (/\/chimgu-i-final\//.test(location.pathname)) {
      [].forEach.call(document.querySelectorAll('.gq-card .gq-memo textarea'), function (ta) {
        if (!ta.closest('.gq-card').getClientRects().length) return;
        if (ta.value.replace(/\s+/g, '').toLowerCase().indexOf(Q) < 0) return;
        var r = document.createRange(); r.selectNode(ta); r.memo = ta; out.push(r);
      });
    }
    out.sort(function (x, y) { var c = x.compareBoundaryPoints(Range.START_TO_START, y); return c; });
    return out;
  }
  function paint() {
    if (hasHL) {
      CSS.highlights.set('navsAll', new Highlight(...hits));
      if (hits[hi]) CSS.highlights.set('navsCur', new Highlight(hits[hi])); else CSS.highlights.delete('navsCur');
    }
    [].forEach.call(document.querySelectorAll('textarea[data-navs]'), function (t) { t.removeAttribute('data-navs'); t.style.outline = ''; });
    hits.forEach(function (r, i) { if (r.memo) { r.memo.setAttribute('data-navs', '1'); r.memo.style.outline = '3px solid ' + (i === hi ? '#fb923c' : '#fde047'); } });
    scnt.style.display = sin.value.trim() ? 'block' : 'none';
    sprev.style.display = snext.style.display = hits.length > 1 ? 'block' : 'none';
    scnt.textContent = hits.length ? (hi + 1) + '/' + hits.length : '0';
  }
  function go(step) {
    var q = sin.value;
    if (!q.trim()) { clearS(); return; }
    var prev = hits[hi];
    hits = search(q);
    if (q !== lastQ || !prev) hi = hits.length ? 0 : -1;
    else if (hits.length) {
      var j = hits.findIndex(function (r) { return r.compareBoundaryPoints(Range.START_TO_START, prev) === 0; });
      hi = ((j < 0 ? 0 : j + step) % hits.length + hits.length) % hits.length;
    } else hi = -1;
    lastQ = q; paint();
    if (!hits.length && !go.tried) {
      /* 카드 한 장만 보이는 화면이면 목록(한눈에 보기)으로 바꿔서 다시 찾기 */
      var lb = [].find.call(document.querySelectorAll('button'), function (x) {
        var t = x.textContent.trim(); return (t === '목록' || t === '한눈에 보기') && x.getClientRects().length && x.getAttribute('aria-pressed') !== 'true' && !/\bon\b/.test(x.className);
      });
      if (lb) { lb.click(); go.tried = 1; setTimeout(function () { lastQ = ''; go(0); go.tried = 0; }, 200); return; }
    }
    var r = hits[hi]; if (!r) return;
    var el = r.memo || r.startContainer.parentElement;
    if (r.memo) r.memo.closest('.gq-card').classList.add('memo-open');
    if (!hasHL && !r.memo) { var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function clearS() { hits = []; hi = -1; lastQ = ''; if (hasHL) { CSS.highlights.delete('navsAll'); CSS.highlights.delete('navsCur'); } paint(); }
  var st2 = null;
  sin.addEventListener('input', function () { clearTimeout(st2); st2 = setTimeout(function () { lastQ = ''; go(0); }, 250); });
  sin.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); clearTimeout(st2); go(e.shiftKey ? -1 : 1); }
    else if (e.key === 'Escape') { sin.value = ''; clearS(); sin.blur(); }
    e.stopPropagation();
  });
  sin.addEventListener('keyup', function (e) { e.stopPropagation(); });
  sin.addEventListener('click', function (e) { e.stopPropagation(); });
  scnt.addEventListener('click', function (e) { e.stopPropagation(); go(1); });

  var ROW = 'display:flex;justify-content:flex-end;gap:8px;padding:5px 10px 3px;z-index:9999;flex:0 0 100%;width:100%;box-sizing:border-box;';
  bar.style.cssText = ROW;
  function pos(b) { b.style.cssText = base + 'position:static;background:#fff;color:#1e3a8a;'; }
  function findSticky() {
    var els = document.body.querySelectorAll('*'), n = Math.min(els.length, 4000);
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
    pos(more); pos(rbtn); pos(hbtn); btn.style.cssText = base + 'position:static;';
    if (!bar.firstChild) { if (!noSearch) bar.appendChild(sbox); bar.appendChild(more); document.body.appendChild(menu); bar.appendChild(rbtn); bar.appendChild(btn); bar.appendChild(hbtn); }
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
