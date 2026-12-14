/* 간계 기말: '증후 및 치료' 소단원만 보기 버튼 (🎯 기출만 보기와 함께 켤 수 있음) */
(function () {
  var KEY = 'gangye-final:jh-only';
  var css = document.createElement('style');
  css.textContent =
    'body.jh-mode #sec0{display:none!important}' +
    'body.jh-mode .theory-block>*:not(.jh){display:none!important}' +
    'body.jh-mode:not(.exam-only-mode) .gq-slot{display:none!important}' +
    'body.jh-mode:not(.exam-only-mode) .sec-card.no-jh{display:none!important}' +
    'body.jh-mode.exam-only-mode .theory-block{display:block!important}' +
    'body.jh-mode.exam-only-mode .theory-block:not(.has-jh){display:none!important}';
  document.head.appendChild(css);

  function mark() {
    [].forEach.call(document.querySelectorAll('.theory-block'), function (tb) {
      var on = false, any = false;
      [].forEach.call(tb.children, function (c) {
        if (c.classList.contains('sub-head')) on = /증후\s*및\s*치료/.test(c.textContent);
        if (on) { c.classList.add('jh'); any = true; }
      });
      if (any) tb.classList.add('has-jh');
    });
    [].forEach.call(document.querySelectorAll('main .sec-card'), function (sec) {
      if (!sec.querySelector('.theory-block.has-jh')) sec.classList.add('no-jh');
    });
  }
  function set(on) {
    document.body.classList.toggle('jh-mode', on);
    try { localStorage.setItem(KEY, on ? '1' : ''); } catch (e) {}
    var b = document.getElementById('jh-btn'); if (b) b.classList.toggle('on', on);
  }
  function init() {
    mark();
    var ex = document.querySelector('.gq-bar [data-t=examOnly]');
    var b = document.createElement('button');
    b.id = 'jh-btn'; b.type = 'button'; b.className = 'gq-pill tog'; b.textContent = '🌿 증후 및 치료만';
    b.addEventListener('click', function (e) { e.stopPropagation(); set(!document.body.classList.contains('jh-mode')); window.scrollTo({ top: 0 }); });
    if (ex) ex.parentNode.insertBefore(b, ex.nextSibling);
    var on = false; try { on = localStorage.getItem(KEY) === '1'; } catch (e) {}
    set(on);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* 학번(연도) 고르기: 여러 개 선택 가능, 아무것도 안 고르면 전체 */
(function () {
  var KEY = 'gangye-final:years';
  var st = document.createElement('style');
  st.textContent = '.gq-card.yr-hide{display:none!important}.yr-row .gq-pill.on{background:#0f766e;border-color:#0f766e;color:#fff}';
  document.head.appendChild(st);
  var by = {};
  ((window.GICHUL || {}).questions || []).forEach(function (q) { by[q.uid] = q; });
  var sel = [];
  try { sel = JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) {}
  function apply() {
    [].forEach.call(document.querySelectorAll('.gq-card'), function (c) {
      var q = by[c.dataset.uid];
      c.classList.toggle('yr-hide', !!(sel.length && q && sel.indexOf(q.cohort) < 0));
    });
    [].forEach.call(document.querySelectorAll('.gq-slot'), function (sl) {
      var h = sl.querySelector('.gq-head'); if (!h) return;
      var n = sl.querySelectorAll('.gq-card:not(.yr-hide)').length;
      h.textContent = h.textContent.replace(/\(\d+문항\)/, '(' + n + '문항)');
    });
    [].forEach.call(document.querySelectorAll('.yr-row [data-y]'), function (b) {
      var y = b.dataset.y; b.classList.toggle('on', y === 'all' ? !sel.length : sel.indexOf(y) >= 0);
    });
    try { localStorage.setItem(KEY, JSON.stringify(sel)); } catch (e) {}
  }
  function init() {
    var ys = {}; Object.keys(by).forEach(function (u) { if (by[u].cohort) ys[by[u].cohort] = 1; });
    var row = document.createElement('div'); row.className = 'gq-row yr-row';
    row.innerHTML = '<span class="gq-stat">학번</span><button type="button" class="gq-pill" data-y="all">전체</button>' +
      Object.keys(ys).sort().map(function (y) { return '<button type="button" class="gq-pill" data-y="' + y + '">' + y + '학번</button>'; }).join('');
    row.addEventListener('click', function (e) {
      var b = e.target.closest('[data-y]'); if (!b) return; e.stopPropagation();
      var y = b.dataset.y;
      if (y === 'all') sel = []; else { var i = sel.indexOf(y); if (i >= 0) sel.splice(i, 1); else sel.push(y); }
      apply();
    });
    var rows = document.querySelectorAll('.gq-bar .gq-row');
    var last = rows[rows.length - 1];
    if (last) last.parentNode.insertBefore(row, last.nextSibling);
    apply();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
