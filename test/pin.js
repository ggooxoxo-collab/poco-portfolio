// 연결 번호 → 방 코드. 같은 번호면 어느 기기·어느 와이파이에서든 같은 방이 돼요(서버에 번호를 보내지 않고 기기에서 계산해요).
(function () {
  window.pocoNormalizePin = function (value) { return String(value || '').trim().toLowerCase().replace(/\s+/g, ''); };
  window.pocoPinRoom = function (pin) {
    try {
      var bytes = new TextEncoder().encode('poco-pin-v1:' + window.pocoNormalizePin(pin));
      return crypto.subtle.digest('SHA-256', bytes).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf).subarray(0, 16), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      });
    } catch (e) { return Promise.reject(e); }
  };
})();
