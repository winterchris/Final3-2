/* 시험 시작 시각이 지난 과목 페이지는 비밀번호를 물어봄 (가벼운 잠금) */
(function () {
  var START = {
    'sangwa': '2026-12-14T09:30', 'soa': '2026-12-16T09:30', 'sangwa-final': '2026-12-14T09:30',
    'buingwa': '2026-12-14T09:30', 'buingwa-final': '2026-12-14T09:30',
    'pibu': '2026-12-14T11:00', 'gangye-final': '2026-12-15T09:30',
    'chuna-final': '2026-12-15T11:00', 'chuna-quiz': '2026-12-15T11:00', 'singye-final': '2026-12-16T11:00', 'pyegye-final': '2026-12-17T09:30', 'yakchim-final': '2026-12-17T11:00', 'chimgu': '2026-12-18T09:30', 'simgye-final': '2026-12-20T19:40', 'sinjeong-final': '2026-12-23T09:30', 'sasang-final': '2026-12-23T13:00'
  };
  var HASH = 'ae5ce162888ee3ebe974976cac5ab94a3f55049f8515884883d579fb3fa378d2', KEY = 'final32-unlock';
  var m = location.pathname.match(/\/([^\/]+)\/(?:index\.html)?$/);
  if (!m || !START[m[1]]) return;
  var at = Date.parse(START[m[1]] + ':00+09:00'), shown = false;
  function open() { try { return localStorage.getItem(KEY) === HASH || sessionStorage.getItem(KEY) === HASH; } catch (e) { return false; } }
  function check() {
    if (shown || Date.now() < at || open()) return;
    shown = true;
    var st = document.createElement('style');
    st.textContent = 'html.locked body>*:not(#lockbox){display:none!important}' +
      '#lockbox{max-width:320px;margin:20vh auto;padding:0 16px;text-align:center;font:16px/1.6 system-ui,sans-serif}' +
      '#lockbox input,#lockbox button{width:100%;box-sizing:border-box;min-height:46px;margin-top:8px;font-size:17px;border-radius:12px;border:1px solid #999;padding:0 12px}';
    document.documentElement.appendChild(st);
    document.documentElement.classList.add('locked');
    if (document.body) box(st); else document.addEventListener('DOMContentLoaded', function () { box(st); });
  }
  function box(st) {
    var f = document.createElement('form');
    f.id = 'lockbox';
    f.innerHTML = '<p>시험이 끝난 과목입니다.<br>비밀번호를 입력하세요.</p><input type="password" aria-label="비밀번호" autocomplete="off"><button>열기</button><p role="alert"></p><a href="../">← 목차로</a>';
    document.body.appendChild(f);
    var i = f.querySelector('input');
    f.addEventListener('keydown', function (e) { e.stopPropagation(); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      crypto.subtle.digest('SHA-256', new TextEncoder().encode(i.value)).then(function (b) {
        var v = Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
        if (v !== HASH) { f.querySelector('[role=alert]').textContent = '비밀번호가 다릅니다.'; i.value = ''; return; }
        try { localStorage.setItem(KEY, HASH); } catch (err) {} try { sessionStorage.setItem(KEY, HASH); } catch (err) {}
        document.documentElement.classList.remove('locked'); f.remove(); st.remove();
      });
    });
    i.focus();
  }
  check();
  setInterval(check, 1000);
  window.addEventListener('pageshow', check);
})();
