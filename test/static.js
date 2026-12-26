// 서버 없이 보여 주는 체험판: AI·로봇 연결은 부르지 않고, 대화는 ‘덧셈과 뺄셈’ 하나만 정해진 대본으로 진행해요.
(function () {
  var f = window.fetch, json = function (d) { return new Response(JSON.stringify(d), { headers: { 'Content-Type': 'application/json' } }); };
  var PLAY = { type: 'math', keyword: '덧셈' };
  var REPORT = ['**오늘 학교에서 배운 내용**', '', '1. **과목**: 수학', '2. **오늘 배운 내용**: 덧셈과 뺄셈', '3. **교육과정 영역**: 수와 연산',
    '4. **관련 성취기준**: 2수01-06 두 자리 수의 범위에서 덧셈과 뺄셈의 계산 원리를 이해하고 그 계산을 할 수 있다.',
    '5. **학교에서 한 활동**: 덧셈과 뺄셈 계산을 배움', '', '오늘 이 내용으로 놀이를 진행할래?'].join('\n');
  function chat(o) {
    var p = JSON.parse(o.body), last = (p.messages[p.messages.length - 1] || {}).content || '';
    p.context = Object.assign({}, p.context, { play: PLAY });
    return import('/poco-portfolio/test/play/poco-play.mjs').then(function (m) {
      var r = m.scriptedReply(p, { standards: {}, areas: {} });
      if (r) return json(r);
      if (/덧셈/.test(last)) return new Promise(function (ok) { setTimeout(function () { ok(json({ text: REPORT, choices: [], notes: [], images: [], phase: 'STEP1_REPORT', play: PLAY })); }, 1600); });
      return json({ text: '오늘 학교에서 뭘 배웠는지 말해줘!', choices: ['덧셈이랑 뺄셈 배웠어'], notes: ['이 체험에서는 ‘덧셈과 뺄셈’ 대화만 할 수 있어요'], images: [], phase: 'STEP1_INPUT' });
    });
  }
  window.fetch = function (u, o) {
    var s = String(u && u.url || u);
    if (/\/api\/poco\/chat/.test(s)) return chat(o);
    return /\/api\//.test(s) ? Promise.reject(new TypeError('static')) : f.call(window, u, o);
  };
})();
