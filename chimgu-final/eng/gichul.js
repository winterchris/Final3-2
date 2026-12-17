/* 시험핵심 + 기출통합 공용 엔진 v1
   과목 페이지가 window.GICHUL = {id, questions:[...]} 를 넣고 이 파일을 불러 씀.
   - 단원 자리: <div class="gq-slot" data-chapter="c1"></div>
   - 진행상황(고른 답·채점·주관식 답·별표·메모·보기 설정)은 브라우저 localStorage 에 과목별로 저장 */
(function () {
  'use strict';
  var G = window.GICHUL || {};
  var Q = G.questions || [];
  var KEY = 'gichul:' + (G.id || location.pathname) + ':v1';
  var CIRC = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳';
  var canStore = true;
  var S = { q: {}, ui: {} };
  try { var raw = localStorage.getItem(KEY); if (raw) S = JSON.parse(raw) || S; S.q = S.q || {}; S.ui = S.ui || {}; }
  catch (e) { canStore = false; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { canStore = false; } }
  function st(uid) { return S.q[uid] || (S.q[uid] = {}); }
  function clean(o) { Object.keys(o).forEach(function (k) { var v = o[k]; if (v === undefined || v === null || (k !== 'r' && k !== 'txt' && (v === '' || v === false)) || (Array.isArray(v) && !v.length)) delete o[k]; }); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var byUid = {}; Q.forEach(function (q) { byUid[q.uid] = q; });
  function label(q) { return (q.cohort ? q.cohort + '학번 ' : '') + (q.exam || '') + ' ' + q.qnum + '번'; }
  function need(q) { return q.pickCount || (q.answer || []).length || 1; }
  function isMC(q) { return q.choices && q.choices.length && q.qType !== 'subj'; }

  /* ---------- 채점 ---------- */
  function gradeMC(q, sel) {
    var key = sel.slice().sort(function (a, b) { return a - b; }).join(',');
    var sets = [q.answer || []].concat(q.altAnswers || []);
    if (sets.some(function (a) { return a.slice().sort(function (x, y) { return x - y; }).join(',') === key; })) return true;
    if (q.validSet && q.validSet.length) return sel.every(function (n) { return q.validSet.indexOf(n) >= 0; });
    return false;
  }
  function norm(t) { return String(t || '').toLowerCase().replace(/\([^)]*\)/g, '').replace(/[\s.,·/、，;:'"‘’“”\[\]{}()\-–—~]/g, ''); }
  function autoSubj(q, txt) {
    if (q.subjItems && q.subjItems.length) {
      var tt = norm(txt); if (!tt) return false;
      var hit = q.subjItems.filter(function (it) { return it.some(function (a) { a = norm(a); return a && (tt.indexOf(a) >= 0 || (a.indexOf('수') >= 0 && tt.indexOf(a.replace(/수/g, '유')) >= 0)); }); }).length;
      q._hit = hit;
      return hit >= (q.subjNeed || q.subjItems.length);
    }
    var ans = (q.subjAns || '').split(/[,，/·]|\s또는\s/).map(norm).filter(Boolean);
    var t = norm(txt);
    return ans.length > 0 && t.length > 0 && ans.every(function (a) { return t.indexOf(a) >= 0; });
  }

  /* ---------- 카드 ---------- */
  function expLine(line, i) {
    var cls = 'gq-l';
    if (i === 0 && /^(✔|정답|답)/.test(line)) cls += ' ans';
    else if (/^\s*(※|⚠|\*|주의|참고)/.test(line)) cls += ' note';
    else if (/^\s*([0-9]{1,2}|[①-⑳➀-➉]|[A-Z]\.?)\s*[.)]?\s*(O|ⓞ|⭕|\[O\])/.test(line) || /\[O\]/.test(line)) cls += ' o';
    else if (/^\s*([0-9]{1,2}|[①-⑳➀-➉]|[A-Z]\.?)\s*[.)]?\s*(X|ⓧ|\[X\])/.test(line) || /\[X\]/.test(line)) cls += ' x';
    return '<div class="' + cls + '">' + esc(line) + '</div>';
  }
  function buildCard(q) {
    var c = el('article', 'gq-card'); c.id = 'q-' + q.uid; c.dataset.uid = q.uid;
    var b = '<span class="gq-b ex">' + esc(label(q)) + '</span>';
    if (q.topic) b += '<span class="gq-b tp">' + esc(q.topic) + '</span>';
    if (q.times > 1) b += '<span class="gq-b tm">🔁 ' + q.times + '회 출제</span>';
    if (q.inRange === false) b += '<span class="gq-b out">범위 밖</span>';
    if (q.warn) b += '<span class="gq-b wn">⚠ ' + esc(q.warn) + '</span>';
    b += '<span class="gq-b gq-res"></span>';
    var h = '<div class="gq-top"><div class="gq-badges">' + b + '</div><button class="gq-star" type="button" aria-label="별표">☆</button></div>';
    if (q.caseText) h += '<div class="gq-case">' + esc(q.caseText) + '</div>';
    h += '<div class="gq-stem">' + esc(q.stem) + '</div>';
    if (q.figData) h += '<img class="gq-fig" loading="lazy" alt="문제 그림" src="' + q.figData + '">';
    if (isMC(q)) {
      if (need(q) > 1) h += '<div class="gq-need">' + need(q) + '개 고르면 바로 채점됩니다</div>';
      h += '<div class="gq-ch">' + q.choices.map(function (t, i) {
        return '<button type="button" class="gq-c" data-n="' + (i + 1) + '"><span class="n">' + (CIRC[i] || (i + 1) + '.') + '</span><span>' + esc(t) + '</span></button>';
      }).join('') + '</div>';
    } else {
      h += '<div class="gq-subj"><input type="text" enterkeyhint="done" placeholder="답을 입력하고 Enter"><button type="button" class="gq-btn pri gq-sub">확인</button></div>' +
        '<div class="gq-self"><button type="button" class="gq-btn gq-peek">👀 정답 보기</button><button type="button" class="gq-btn gq-sok" data-self="1">⭕ 맞음</button><button type="button" class="gq-btn gq-sx" data-self="0">❌ 틀림</button><button type="button" class="gq-btn ghost gq-kb">⌨</button></div>';
    }
    var lines = String(q.exp || '').split('\n').filter(function (l) { return l.trim(); });
    var ex = lines.map(expLine).join('');
    var meta = [];
    if (q.yp) meta.push('📖 야마 p.' + esc(q.yp));
    if (q.concept) meta.push('💡 ' + esc(q.concept));
    if (meta.length) ex += '<div class="gq-meta">' + meta.join(' · ') + '</div>';
    if (q.links && q.links.length) {
      ex += '<div class="gq-meta">같은 주제 기출: ' + q.links.map(function (l) {
        var o = byUid[l.uid || l]; return o ? '<button type="button" class="gq-link" data-go="' + esc(o.uid) + '">' + esc(label(o)) + '</button>' : '';
      }).join('') + '</div>';
    }
    h += '<div class="gq-exp">' + ex + '</div>';
    h += '<div class="gq-foot"><button type="button" class="gq-btn gq-show">정답·해설 보기</button>' +
      '<button type="button" class="gq-btn gq-memo-btn">📝 메모</button>' +
      '<button type="button" class="gq-btn ghost gq-retry">다시 풀기</button></div>' +
      '<div class="gq-memo"><textarea placeholder="이 문제 메모 (이 브라우저에 자동 저장)"></textarea><small class="gq-saved"></small></div>';
    c.innerHTML = h;
    return c;
  }
  function paint(c) {
    var q = byUid[c.dataset.uid], s = st(q.uid), res = c.querySelector('.gq-res');
    c.classList.toggle('starred', !!s.star);
    c.querySelector('.gq-star').textContent = s.star ? '★' : '☆';
    c.classList.toggle('has-memo', !!s.memo);
    c.classList.remove('ok', 'bad', 'pending');
    res.className = 'gq-b gq-res'; res.textContent = ''; res.style.display = 'none';
    var graded = s.r === true || s.r === false;
    if (isMC(q)) {
      var okAll = [].concat(q.answer || [], q.validSet || []); (q.altAnswers || []).forEach(function (a) { okAll = okAll.concat(a); });
      [].forEach.call(c.querySelectorAll('.gq-c'), function (b) {
        var n = +b.dataset.n, sel = (s.sel || []).indexOf(n) >= 0;
        b.className = 'gq-c' + (sel ? ' sel' : '');
        b.disabled = graded;
        if (graded) { if (okAll.indexOf(n) >= 0) b.classList.add('c-ok'); else if (sel) b.classList.add('c-bad'); }
      });
    } else {
      var inp = c.querySelector('.gq-subj input');
      if (document.activeElement !== inp) inp.value = s.txt || '';
      if (s.txt != null && !graded) c.classList.add('pending');
    }
    if (graded) { c.classList.add(s.r ? 'ok' : 'bad'); res.textContent = s.r ? '⭕ 정답' : '❌ 오답'; res.classList.add(s.r ? 'res-o' : 'res-x'); res.style.display = ''; }
  }
  function open(c, on) { c.classList.toggle('open', on); c.querySelector('.gq-show').textContent = on ? '해설 접기' : '정답·해설 보기'; }

  function wire(c) {
    var q = byUid[c.dataset.uid];
    c.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      var s = st(q.uid);
      if (t.classList.contains('gq-star')) { s.star = !s.star; clean(s); save(); paint(c); stats(); applyFilter(); return; }
      if (t.classList.contains('gq-c')) {
        if (s.r === true || s.r === false) return;
        var n = +t.dataset.n; s.sel = s.sel || [];
        var i = s.sel.indexOf(n); if (i >= 0) s.sel.splice(i, 1); else s.sel.push(n);
        if (need(q) === 1 && s.sel.length > 1) s.sel = [n];
        if (s.sel.length >= need(q)) { s.r = gradeMC(q, s.sel); open(c, true); }
        clean(s); save(); paint(c); stats(); return;
      }
      if (t.classList.contains('gq-sub')) { submitSubj(c); return; }
      if (t.dataset.self != null) { s.r = t.dataset.self === '1'; clean(s); save(); open(c, true); paint(c); stats(); return; }
      if (t.classList.contains('gq-peek')) { open(c, !c.classList.contains('open')); return; }
      if (t.classList.contains('gq-kb')) { c.classList.toggle('kb-on'); if (c.classList.contains('kb-on')) c.querySelector('.gq-subj input').focus(); return; }
      if (t.classList.contains('gq-show')) { open(c, !c.classList.contains('open')); return; }
      if (t.classList.contains('gq-memo-btn')) { c.classList.toggle('memo-open'); if (c.classList.contains('memo-open')) c.querySelector('textarea').focus(); return; }
      if (t.classList.contains('gq-retry')) { delete s.sel; delete s.r; delete s.txt; clean(s); save(); var inp = c.querySelector('.gq-subj input'); if (inp) inp.value = ''; open(c, false); paint(c); stats(); return; }
      if (t.dataset.go) { go(t.dataset.go); }
    });
    var inp = c.querySelector('.gq-subj input');
    if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submitSubj(c); } });
    var ta = c.querySelector('.gq-memo textarea'), tm;
    ta.value = st(q.uid).memo || '';
    if (ta.value) c.classList.add('memo-open');
    ta.addEventListener('input', function () {
      clearTimeout(tm);
      tm = setTimeout(function () { var s = st(q.uid); s.memo = ta.value.trim() ? ta.value : ''; clean(s); save(); paint(c); stats(); c.querySelector('.gq-saved').textContent = canStore ? '저장됨' : '저장 안 됨 (이 브라우저는 저장을 막고 있어요)'; }, 350);
    });
  }
  function submitSubj(c) {
    var q = byUid[c.dataset.uid], s = st(q.uid), v = c.querySelector('.gq-subj input').value;
    s.txt = v;
    if (autoSubj(q, v)) s.r = true; else delete s.r;
    if (q.subjItems) { var hb = c.querySelector('.gq-hit'); if (!hb) { hb = document.createElement('div'); hb.className = 'gq-hit'; c.querySelector('.gq-subj').after(hb); }
      var tt = norm(v), miss = q.subjItems.filter(function (it) { return !it.some(function (a) { a = norm(a); return a && (tt.indexOf(a) >= 0 || tt.indexOf(a.replace(/수/g, '유')) >= 0); }); });
      hb.innerHTML = '맞힌 것 <b>' + (q.subjItems.length - miss.length) + '</b> / 필요 ' + (q.subjNeed || q.subjItems.length) + (miss.length ? ' · <span style="color:#b91c1c">안 쓴 것: ' + miss.map(function (it) { return it.join('(') + (it.length > 1 ? ')' : ''); }).join(', ') + '</span>' : ''); }
    clean(s);
    save(); open(c, true); paint(c); stats();
  }
  function go(uid) {
    var c = document.getElementById('q-' + uid); if (!c) return;
    if (c.classList.contains('gq-hide')) setFilter('all');
    c.scrollIntoView({ block: 'center', behavior: 'smooth' });
    c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash');
  }

  /* ---------- 단원 자리에 문항 넣기 ---------- */
  var cards = [];
  function mount() {
    var slots = document.querySelectorAll('.gq-slot');
    var used = {};
    [].forEach.call(slots, function (slot) {
      var ch = slot.dataset.chapter;
      var qs = Q.filter(function (q) { return q.chapter === ch; });
      if (!qs.length) return;
      slot.appendChild(el('div', 'gq-head', '📝 이 단원 기출 (' + qs.length + '문항)'));
      var list = el('div', 'gq-list'); slot.appendChild(list);
      qs.forEach(function (q) { var c = buildCard(q); list.appendChild(c); wire(c); paint(c); cards.push(c); used[q.uid] = 1; });
    });
    var rest = Q.filter(function (q) { return !used[q.uid]; });
    if (rest.length) {
      var main = document.querySelector('main') || document.body;
      var sec = el('section', 'sec-card'); sec.id = 'sec-etc';
      sec.innerHTML = '<div class="sec-head"><div class="sec-num">+</div><div><div class="sec-title">기타 기출</div></div></div><div class="sec-body"><div class="gq-list"></div></div>';
      main.appendChild(sec);
      var l = sec.querySelector('.gq-list');
      rest.forEach(function (q) { var c = buildCard(q); l.appendChild(c); wire(c); paint(c); cards.push(c); });
    }
    cards.forEach(function (c) { var s = st(c.dataset.uid); if (s.r === true || s.r === false || s.txt != null) open(c, true); });
  }

  /* ---------- 상단 바: 통계 · 필터 · 보기 설정 · 기록 ---------- */
  var F = S.ui.filter || 'all';
  var bar;
  function stats() {
    var done = 0, ok = 0, star = 0, memo = 0, wrong = 0;
    Q.forEach(function (q) { var s = S.q[q.uid] || {}; if (s.r === true || s.r === false) { done++; if (s.r) ok++; else wrong++; } if (s.star) star++; if (s.memo) memo++; });
    if (!bar) return;
    bar.querySelector('.gq-stat').innerHTML = '푼 문항 <b>' + done + '</b>/' + Q.length + ' · 정답률 <b>' + (done ? Math.round(ok / done * 100) : 0) + '%</b>';
    bar.querySelector('[data-f=star]').textContent = '★ 별표 ' + star;
    bar.querySelector('[data-f=wrong]').textContent = '✗ 틀린 문제 ' + wrong;
    bar.querySelector('[data-f=memo]').textContent = '📝 메모 ' + memo;
    bar.querySelector('[data-f=todo]').textContent = '○ 안 푼 문제 ' + (Q.length - done);
  }
  function match(q) {
    var s = S.q[q.uid] || {};
    if (F === 'star') return !!s.star;
    if (F === 'wrong') return s.r === false;
    if (F === 'memo') return !!s.memo;
    if (F === 'todo') return !(s.r === true || s.r === false);
    return true;
  }
  function applyFilter() {
    var any = false;
    document.body.classList.toggle('gq-filtering', F !== 'all');
    cards.forEach(function (c) { var m = match(byUid[c.dataset.uid]); c.classList.toggle('gq-hide', !m); if (m) any = true; });
    [].forEach.call(document.querySelectorAll('.sec-card'), function (sec) {
      if (F === 'all') { sec.classList.remove('gq-hide'); return; }
      var has = sec.querySelector('.gq-card:not(.gq-hide)');
      sec.classList.toggle('gq-hide', !has);
    });
    var em = document.getElementById('gq-empty');
    if (em) em.style.display = (F !== 'all' && !any) ? '' : 'none';
    if (bar) [].forEach.call(bar.querySelectorAll('[data-f]'), function (b) { b.classList.toggle('on', b.dataset.f === F); });
  }
  function setFilter(f) { F = (F === f && f !== 'all') ? 'all' : f; S.ui.filter = F; save(); applyFilter(); window.scrollTo({ top: 0 }); }
  function setTog(name, cls, on) { document.body.classList.toggle(cls, on); S.ui[name] = on; clean(S.ui); save(); var b = bar.querySelector('[data-t=' + name + ']'); if (b) b.classList.toggle('on', on); }

  function buildBar() {
    bar = el('div', 'gq-bar');
    var chips = [].map.call(document.querySelectorAll('main .sec-card[id]'), function (sec) {
      var t = sec.querySelector('.sec-title'); if (!t || sec.style.display === 'none') return '';
      var num = sec.querySelector('.sec-num'); var txt = (t.textContent || '').split(/[—·]/)[0].trim();
      return '<a href="#' + sec.id + '">' + esc(txt.length > 22 ? txt.slice(0, 22) + '…' : txt) + '</a>';
    }).join('');
    var hasPred = !!document.querySelector('.pred-box, .pred-list');
    bar.innerHTML = '<div class="gq-bar-in">' +
      (canStore ? '' : '<div class="gq-warn-store">이 브라우저는 저장을 막고 있어서, 닫으면 푼 기록·별표·메모가 사라집니다.</div>') +
      '<div class="gq-row"><span class="gq-stat"></span>' +
      '<button class="gq-pill" data-f="all">전체</button><button class="gq-pill" data-f="star"></button><button class="gq-pill" data-f="wrong"></button><button class="gq-pill" data-f="memo"></button><button class="gq-pill" data-f="todo"></button></div>' +
      '<div class="gq-row"><button class="gq-pill tog" data-t="examOnly">🎯 기출만 보기</button><button class="gq-pill tog" data-t="blank">🙈 형광펜 빈칸 암기</button>' +
      (hasPred ? '<button class="gq-pill tog" data-t="hidePred">🔮 예상 숨기기</button>' : '') +
      '<span class="gq-menu"><button class="gq-pill" data-m="1">⚙ 기록</button><span class="gq-menu-pop">' +
      '<button data-a="export">⬇ 기록 파일로 내보내기</button><button data-a="import">⬆ 기록 파일 불러오기</button><button data-a="reset">↺ 푼 기록 지우기 (별표·메모 유지)</button><button data-a="wipe">🗑 별표·메모까지 모두 지우기</button></span></span></div>' +
      (chips ? '<div class="gq-chips">' + chips + '</div>' : '') + '</div>';
    var hero = document.querySelector('.hero');
    if (hero && hero.parentNode) hero.parentNode.insertBefore(bar, hero.nextSibling); else document.body.insertBefore(bar, document.body.firstChild);
    var main = document.querySelector('main') || document.body;
    var em = el('div', 'gq-empty', '해당하는 문제가 없어요.'); em.id = 'gq-empty'; em.style.display = 'none'; main.insertBefore(em, main.firstChild);
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.f) setFilter(b.dataset.f);
      if (b.dataset.t === 'examOnly') setTog('examOnly', 'exam-only-mode', !document.body.classList.contains('exam-only-mode'));
      if (b.dataset.t === 'blank') setTog('blank', 'blank-mode', !document.body.classList.contains('blank-mode'));
      if (b.dataset.t === 'hidePred') setTog('hidePred', 'hide-pred', !document.body.classList.contains('hide-pred'));
      if (b.dataset.m) { b.parentNode.classList.toggle('open'); return; }
      if (b.dataset.a) { b.closest('.gq-menu').classList.remove('open'); action(b.dataset.a); }
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.gq-menu')) [].forEach.call(document.querySelectorAll('.gq-menu.open'), function (m) { m.classList.remove('open'); }); });
    if (S.ui.examOnly) setTog('examOnly', 'exam-only-mode', true);
    if (S.ui.blank) setTog('blank', 'blank-mode', true);
    if (S.ui.hidePred && hasPred) setTog('hidePred', 'hide-pred', true);
  }
  function rerender() { cards.forEach(function (c) { var s = st(c.dataset.uid); c.querySelector('.gq-memo textarea').value = s.memo || ''; c.classList.toggle('memo-open', !!s.memo); paint(c); open(c, s.r === true || s.r === false || s.txt != null); }); stats(); applyFilter(); }
  function action(a) {
    if (a === 'export') {
      var blob = new Blob([JSON.stringify({ key: KEY, saved: new Date().toISOString(), data: S }, null, 1)], { type: 'application/json' });
      var u = URL.createObjectURL(blob), l = document.createElement('a');
      l.href = u; l.download = (G.id || 'gichul') + '-기록.json'; document.body.appendChild(l); l.click(); setTimeout(function () { URL.revokeObjectURL(u); l.remove(); }, 500);
    }
    if (a === 'import') {
      var f = document.createElement('input'); f.type = 'file'; f.accept = 'application/json,.json';
      f.onchange = function () {
        var r = new FileReader();
        r.onload = function () {
          try { var d = JSON.parse(r.result); d = d.data || d; Object.keys(d.q || {}).forEach(function (k) { S.q[k] = Object.assign(S.q[k] || {}, d.q[k]); }); save(); rerender(); alert('불러왔어요.'); }
          catch (e) { alert('이 파일은 기록 파일이 아니에요.'); }
        };
        r.readAsText(f.files[0]);
      };
      f.click();
    }
    if (a === 'reset' && confirm('푼 기록(고른 답·채점·주관식 답)을 지울까요? 별표와 메모는 남습니다.')) { Object.keys(S.q).forEach(function (k) { var s = S.q[k]; delete s.sel; delete s.r; delete s.txt; clean(s); }); save(); rerender(); }
    if (a === 'wipe' && confirm('이 과목의 푼 기록·별표·메모를 모두 지울까요? 되돌릴 수 없어요.')) { S = { q: {}, ui: {} }; save(); rerender(); }
  }

  function init() { buildBar(); mount(); stats(); applyFilter(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
