// 포코 로딩 얼굴: 알약 모양 눈 두 개가 제자리에서 통·통·통 튀어요(사용자가 준 loading-face.html 그대로).
// 쓰는 법: <poco-loading></poco-loading> — 크기는 CSS width 로 정해요(높이는 비율대로).
(() => {
  if (customElements.get('poco-loading')) return;
  const SEG = [[0.78, 135], [0.40, 42], [0.30, 20]];
  const TOTAL = SEG.reduce((a, s) => a + s[0], 0);
  const offset = t => {
    t %= TOTAL;
    for (const [d, h] of SEG) {
      if (t < d) {
        const u = t / d, c = Math.cos(Math.PI * u);
        return -4 * h * u * (1 - u) + (5 + h * 0.07) * Math.pow(c * c, 14);
      }
      t -= d;
    }
    return 0;
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  class PocoLoading extends HTMLElement {
    connectedCallback() {
      if (!this.firstChild) {
        this.innerHTML = '<svg viewBox="150 100 1210 800" aria-hidden="true" style="display:block;width:100%;height:auto;overflow:visible"><g><rect x="226" y="361" width="183" height="320" rx="91.5"/><rect x="1099" y="371" width="183" height="320" rx="91.5"/></g></svg>';
      }
      this.setAttribute('role', 'img');
      if (!this.hasAttribute('aria-label')) this.setAttribute('aria-label', '불러오는 중');
      const face = this.querySelector('g');
      this.t0 = performance.now();
      const frame = now => {
        if (!this.isConnected) return;
        if (!reduce.matches) face.setAttribute('transform', `translate(0 ${offset((now - this.t0) / 1000).toFixed(2)})`);
        this.raf = requestAnimationFrame(frame);
      };
      this.raf = requestAnimationFrame(frame);
    }
    // 처음 튐부터 다시 시작해요(로딩 길이를 루프 단위로 맞출 때 써요).
    restart() { this.t0 = performance.now(); }
    disconnectedCallback() { cancelAnimationFrame(this.raf); }
  }
  PocoLoading.LOOP_MS = Math.round(TOTAL * 1000); // 한 바퀴(통·통·통) = 1480ms
  customElements.define('poco-loading', PocoLoading);
})();
