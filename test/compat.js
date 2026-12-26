// 구형 브라우저(스탠바이미 같은 TV 브라우저)에서 로봇 화면이 돌도록 빠진 기능을 채워 줘요.
// 이 파일은 다른 스크립트보다 먼저 실행돼야 해서 일반 <script>로 불러와요.
(function () {
  if (typeof AbortSignal !== 'undefined' && !AbortSignal.timeout) {
    AbortSignal.timeout = function (ms) { var c = new AbortController(); setTimeout(function () { c.abort(); }, ms); return c.signal; };
  }
  if (window.crypto && !crypto.randomUUID) {
    crypto.randomUUID = function () {
      var b = crypto.getRandomValues(new Uint8Array(16));
      b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
      var h = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
    };
  }
  if (!String.prototype.replaceAll) {
    String.prototype.replaceAll = function (a, b) { return typeof a === 'string' ? this.split(a).join(b) : this.replace(a, b); };
  }
  if (!Object.hasOwn) Object.hasOwn = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  // TV에는 개발자 도구가 없어서, 스크립트 오류가 나면 화면 아래에 이유를 보여 줘요(탭하면 사라져요).
  window.addEventListener('error', function (e) {
    if (!e || !e.message || /ResizeObserver/.test(e.message)) return;
    var ua = (navigator.userAgent.match(/Chrom(?:e|ium)\/(\d+)/) || [])[1];
    var d = document.getElementById('compatError');
    if (!d) {
      d = document.createElement('pre'); d.id = 'compatError';
      d.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;margin:0;padding:8px 10px;background:#5a1010e6;color:#fff;font:13px/1.4 monospace;white-space:pre-wrap;z-index:99999;max-height:40vh;overflow:auto';
      d.onclick = function () { d.remove(); };
      document.documentElement.appendChild(d);
    }
    d.textContent = '오류: ' + e.message + (e.filename ? '\n' + String(e.filename).split('/').pop() + ':' + e.lineno : '') + (ua ? '\n(브라우저 Chrome ' + ua + ')' : '');
  });
})();
