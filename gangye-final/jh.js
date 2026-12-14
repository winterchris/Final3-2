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
