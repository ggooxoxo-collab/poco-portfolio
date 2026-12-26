// 포코 대화 화면. 보호자 화면과 아이 화면을 나누고, 화면이 바뀔 때 ‘기기 넘기기’를 보여 줘요.
// 대화는 이 탭의 메모리에만 있고 저장하지 않아요(새로고침하면 처음부터 다시 시작해요).
import { guideRows, QUESTIONS, ACKS, LAST_HELP, RETRY, NAME_ASK, NAME_RETRY, callName, topic, greeting, extractName, matchOption, guessOption, classify, reasonRows, INTERPRET, APPLY, AXIS_CARD, AXIS_NAME, DERIVE, GOAL_ACTIVITY, NOTICE, EVIDENCE, EVIDENCE_NOTES, VERSION } from './child-test.mjs?v=5';
const $ = selector => document.querySelector(selector);
// 전체화면: 브라우저는 터치·클릭 같은 사용자 동작 직후에만 허용해서, 풀리면 다음 동작(누르기·키 입력·글 칸 선택)에서 바로 다시 켜요.
// Safari는 글 쓰는 칸을 누르면 전체화면을 풀 수 있어서, 키보드 입력을 허용하는 방식(ALLOW_KEYBOARD_INPUT)으로 먼저 켜요.
// (Esc 키나 페이지 이동으로 풀리는 것은 브라우저 규칙이라 막을 수 없어요. 다음 동작에서 다시 켜져요.)
(() => {
  const root = document.documentElement;
  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const enter = event => {
    if (isFull() || typing) return;
    if (event && event.target && /^(INPUT|TEXTAREA)$/.test(event.target.tagName || '')) return; // 글 쓰는 중에는 건드리지 않아요
    try {
      if (root.webkitRequestFullscreen && window.Element && Element.ALLOW_KEYBOARD_INPUT !== undefined) root.webkitRequestFullscreen(Element.ALLOW_KEYBOARD_INPUT);
      else { const result = (root.requestFullscreen || root.webkitRequestFullscreen).call(root); if (result && result.catch) result.catch(() => {}); }
    } catch {}
  };
  if (!(root.requestFullscreen || root.webkitRequestFullscreen) || window.top !== window) return; // 틀(/app)이 맡아요
  if (new URLSearchParams(location.search).get('nofs') === '1') return; // 진단용: ?nofs=1 이면 전체화면 기능을 끔
  for (const type of ['pointerup', 'click', 'touchend']) addEventListener(type, enter, true);
  // Safari는 전체화면 안에서 키보드 입력을 막는 경우가 있어요. 글 쓰는 칸에 들어가면 전체화면을 잠시 내려 두고,
  // 칸에서 나오면(다른 곳을 누르면) 다시 켜요. 입력이 되는 것이 전체화면 유지보다 먼저예요.
  const safari = /^((?!chrome|chromium|android|crios|fxios).)*safari/i.test(navigator.userAgent);
  let typing = false;
  if (safari) {
    addEventListener('focusin', event => { if (/^(INPUT|TEXTAREA)$/.test(event.target?.tagName || '')) { typing = true; try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch {} } }, true);
    addEventListener('focusout', event => { if (/^(INPUT|TEXTAREA)$/.test(event.target?.tagName || '')) typing = false; }, true);
  }
  for (const type of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(type, () => { if (!isFull() && !typing) setTimeout(() => enter(), 0); });
})();

const log = $('#log'), choicesBox = $('#choices'), form = $('#composer'), input = $('#input'), send = $('#send'), mic = $('#mic');

const PARENT_PHASES = new Set(['CHILD_TEST_START', 'CHILD_RESULT', 'STEP5_PARENT_REPORT']);
const audienceOf = phase => (!phase || PARENT_PHASES.has(phase) ? 'parent' : 'child');
const ROOM = /^[a-f0-9]{32}$/;

const readStore = (storage, key) => { try { return storage.getItem(key); } catch { return null; } };
let context = (() => { try { return JSON.parse(readStore(sessionStorage, 'pocoOnboarding') || 'null'); } catch { return null; } })();
// 학교 리포트에서 정해진 놀이 유형(화면에는 보이지 않아요). 새로고침해도 이어지게 보관해요.
try { const savedPlay = JSON.parse(sessionStorage.getItem('pocoPlay') || 'null'); if (savedPlay && savedPlay.type) context = { ...(context || {}), play: savedPlay }; } catch {}
// 무료 테스트 모드: 주소 뒤에 ?demo=1 (끄기 ?demo=0). 모델을 부르지 않고 미리 짠 흐름으로 답해요.
const DEMO = (() => { try { const q = new URLSearchParams(location.search).get('demo'); if (q === '1') sessionStorage.setItem('pocoDemo', '1'); if (q === '0') sessionStorage.removeItem('pocoDemo'); return sessionStorage.getItem('pocoDemo') === '1'; } catch { return false; } })();
if (DEMO) { const badge = document.createElement('div'); badge.textContent = '테스트 모드 (무료)'; badge.style.cssText = 'position:fixed;top:8px;right:8px;z-index:99;background:#141516;color:#fff;font:600 12px sans-serif;padding:5px 10px;border-radius:99px;opacity:.8;pointer-events:none'; document.body.append(badge); }
const hashRoom = new URLSearchParams(location.hash.slice(1)).get('room');
if (ROOM.test(hashRoom || '')) try { sessionStorage.setItem('pocoRoom', hashRoom); } catch {}
const robotRoom = () => [hashRoom, readStore(sessionStorage, 'pocoRoom'), readStore(localStorage, 'poco-onboarding-room')].find(value => ROOM.test(value || '')) || '';

const bootstrap = '아이 성향 테스트를 마쳤고, 보호자가 결과지에서 ‘완료하기’를 선택했어요. 웹에서 이미 확정된 부모 결과와 아이 성향 결과를 그대로 사용해 STEP1_INPUT으로 이어가 주세요.';

const trail = [];
function syncBack() { $('#back').hidden = busy || trail.length < 2; }
function mark(restore) { trail.push(restore); syncBack(); }
function goBack() {
  if (busy || trail.length < 2) return;
  trail.pop();
  const previous = trail.pop();
  $('#handoff').hidden = true;
  previous();
}
let messages = [], phase = null, audience = 'parent', busy = false, errorText = '', mode = 'llm', child = null;

// ── 알림 ──
function renderNotice() {
  const notice = $('#notice');
  const text = errorText; // 아이패드 미연결 안내는 화면에 띄우지 않아요
  notice.innerHTML = '';
  notice.append(document.createTextNode(text));
  notice.hidden = !text;
}
// 음성을 못 알아들었을 땐 안내를 띄우되, 다음 화면으로 넘어가면 지워요(show 참고).
const VOICE_NOTICE = /인식하지|들리지|알아듣|다시 말해|다시 눌러서 말해|듣고 있|말해 주세요|멈추고/;
function showNotice(text) { errorText = text; renderNotice(); }

// ── 글 꾸미기(**굵게**, 목록, 표, 링크만 지원) ──
function inline(parent, text) {
  for (const part of text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(https:\/\/[^)\s]+\))/)) {
    if (!part) continue;
    const bold = part.match(/^\*\*([^*]+)\*\*$/);
    const link = part.match(/^\[([^\]]+)\]\((https:\/\/[^)\s]+)\)$/);
    if (bold) { const node = document.createElement('strong'); node.textContent = bold[1]; parent.append(node); }
    else if (link) { const node = document.createElement('a'); node.href = link[2]; node.target = '_blank'; node.rel = 'noopener noreferrer'; node.textContent = link[1]; parent.append(node); }
    else parent.append(document.createTextNode(part));
  }
}
function renderRich(container, text) {
  container.classList.add('rich');
  container.replaceChildren();
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) continue;
    if (line.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) { rows.push(lines[i].trim()); i += 1; }
      i -= 1;
      const table = document.createElement('table');
      rows.filter(row => !/^\|[\s:|-]+\|?$/.test(row)).forEach((row, index) => {
        const tr = document.createElement('tr');
        for (const cell of row.replace(/^\||\|$/g, '').split('|')) { const td = document.createElement(index === 0 ? 'th' : 'td'); inline(td, cell.trim()); tr.append(td); }
        table.append(tr);
      });
      container.append(table);
    } else if (/^[-*]\s+/.test(line)) {
      const list = document.createElement('ul');
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) { const li = document.createElement('li'); inline(li, lines[i].trim().replace(/^[-*]\s+/, '')); list.append(li); i += 1; }
      i -= 1;
      container.append(list);
    } else if (/^#{1,4}\s+/.test(line)) {
      const heading = document.createElement('h3'); inline(heading, line.replace(/^#{1,4}\s+/, '')); container.append(heading);
    } else { const p = document.createElement('p'); inline(p, line); container.append(p); }
  }
}

// ── 아이패드로 아이에게 하는 말 보내기(분석 모니터가 쓰는 ‘직접 대사’ 통로) ──
// 로봇이 말하는 시간을 대략 재 둬요(글자 수 기준). 말하는 중에 표정 반응이나 다른 말이 끼어들어 끊기지 않게 하려는 거예요.
let robotBusyUntil = 0;
const speechMs = text => 1000 + String(text || '').length * 200;
let lastRobotVersion = '';
// 로봇이 방금 보낸 말을 다 말했다고 알려 줄 때까지 기다려요(최대 maxMs). 이 기기에서 못 알아내면 그냥 maxMs 뒤에 넘어가요.
async function waitRobotDone(version, maxMs) {
  const room = robotRoom(), end = Date.now() + maxMs;
  while (room && Date.now() < end) {
    await new Promise(r => setTimeout(r, 300));
    try {
      const { state } = await (await fetch('/api/poco-ack?room=' + room, { cache: 'no-store', signal: AbortSignal.timeout(3000) })).json();
      if (state?.version === version && ['ended', 'error', 'disabled', 'blocked'].includes(state.audioStatus)) return true;
    } catch {}
  }
  return false;
}
// 포코가 방금 보낸 말을 다 할 때까지 선택 버튼을 잠가요(먼저 눌러 말이 끊기지 않게). 로봇이 없거나 알 수 없으면 최대 maxMs 뒤에 풀려요.
function lockWhileRobotSays(maxMs = 8000) {
  return; // 버튼은 포코가 말하는 중에도 바로 눌려요(눌러서 말이 끊겨도 괜찮아요)
  if (!robotRoom() || !lastRobotVersion) return;
  const sent = lastRobotVersion;
  const buttons = [...choicesBox.querySelectorAll('button')];
  buttons.forEach(b => { b.disabled = true; });
  waitRobotDone(sent, maxMs).finally(() => buttons.forEach(b => { b.disabled = false; }));
}
async function sendToRobot(text, emotion) {
  const room = robotRoom();
  if (!room || !text) return;
  robotBusyUntil = Date.now() + speechMs(text);
  const clip = ['idle', 'thinking', 'sad', 'curious', 'happy', 'no', 'nod'].includes(emotion) ? emotion : 'happy';
  const version = 'chat:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  lastRobotVersion = version;
  try {
    await fetch('/api/poco-state?room=' + room, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version, clip, expression: 'neutral', source: 'manual', speech: text.slice(0, 900), speechVoice: 'coral' }),
    });
  } catch {}
}

// ── 이 기기에서 듣기 ──
async function listen(button, text) {
  button.disabled = true;
  const label = button.textContent;
  button.textContent = '불러오는 중…';
  try {
    const response = await fetch('/api/speech', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: text.slice(0, 1400), voice: 'coral' }) });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(response.status === 401 ? '소유자 로그인이 필요해요.' : data.error || '음성을 만들지 못했어요.');
    }
    const url = URL.createObjectURL(await response.blob());
    const audio = new Audio(url);
    const rate = Number(response.headers.get('X-POCO-Playback-Rate'));
    if (rate > 0.5 && rate < 2) { audio.preservesPitch = false; audio.playbackRate = rate; }
    audio.addEventListener('ended', () => URL.revokeObjectURL(url));
    await audio.play();
  } catch (error) { showNotice(error.message || '음성을 재생하지 못했어요.'); }
  finally { button.disabled = false; button.textContent = label; }
}

// ── 말풍선 ──
function addBubble(role, text, images = [], keep = false) {
  if (role === 'user') return document.createElement('div'); // 내 답은 무대에 쌓지 않아요
  if (!keep) { log.replaceChildren(); log.classList.remove('thinking'); } else log.classList.add('thinking');
  const bubble = document.createElement('div');
  bubble.className = 'msg bot';
  const size = (text || '').length;
  bubble.dataset.len = size <= 60 ? 'short' : size <= 140 ? 'medium' : 'long';
  if (text) { const body = document.createElement('div'); renderRich(body, text); bubble.append(body); }
  for (const image of images) {
    if (!/^(\/poco-portfolio\/test\/(?:poco-scenes\/q[1-5]|play-img\/[0-9a-f]{16})\.jpg|data:image\/jpeg;base64,[A-Za-z0-9+/=]+)$/.test(image.src)) continue;
    const img = document.createElement('img');
    img.src = image.src;
    img.alt = image.alt || '그림';
    bubble.append(img);
  }
  if (false && text && !keep) { // ‘듣기’ 버튼은 쓰지 않아요(아이패드 음성으로 대신)
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'listen';
    button.textContent = '🔈 듣기';
    button.addEventListener('click', () => listen(button, text.replace(/[*#|`]/g, '')));
    bubble.append(button);
  }
  log.append(bubble);
  log.scrollTop = log.scrollHeight;
  return bubble;
}

function showChoices(options = [], extra, notes = []) {
  const buttons = options.map((option, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = option;
    if (notes[i]) { const sub = document.createElement('small'); sub.textContent = notes[i]; button.append(sub); button.classList.add('has-note'); }
    button.addEventListener('click', () => submit(option));
    return button;
  });
  if (extra) buttons.push(extra);
  choicesBox.classList.remove('cards'); choicesBox.closest('.bar')?.classList.remove('cards');
  choicesBox.replaceChildren(...buttons);
  choicesBox.hidden = !buttons.length;
  form.hidden = buttons.length > 0; // 선택지가 있으면 선택으로, 없을 때만 직접 입력해요
}

function setAudience(value) {
  audience = value;
  document.body.dataset.audience = value;
  $('#badge').textContent = value === 'child' ? '아이 화면' : '보호자 화면';
}
const STEP_NAMES = { CHILD_TEST_START: '아이 성향 테스트', CHILD_NAME: '아이 성향 테스트', CHILD_QUESTIONS: '아이 성향 테스트', CHILD_RESULT: '아이 성향 결과', STEP1_INPUT: '오늘의 학교 이야기', STEP1_REPORT: '오늘의 학교 이야기', STEP5_PARENT_REPORT: '보호자 리포트' };
function stepName(value) {
  if (!value) return '시작';
  if (STEP_NAMES[value]) return STEP_NAMES[value];
  return /^STEP[234]/.test(value) ? '함께 놀아요' : '포코와 함께';
}
function syncSend() { send.disabled = busy || !input.value.trim(); }
function setBusy(value) { busy = value; syncBack(); syncSend(); mic.disabled = value; input.disabled = value; if (!value) input.focus(); }

// ── 기기 넘기기 ──
// 모든 기기 넘기기 화면은 같은 모양: 제목 · 한 줄 안내 · 버튼. 제목은 포코가 말해요.
function handoff(target, from, done) {
  const copy = target === 'child'
    ? ['아이에게 기기를 넘겨 주세요', '이제 아이가 직접 할 차례예요. 보호자는 옆에서 함께 지켜봐 주세요.', '아이가 준비됐어요']
    : ['보호자에게 기기를 돌려주세요', '이어서 보호자 화면이 나와요.', '보호자 확인'];
  const said = sendToRobot(copy[0] + '.', 'happy').then(() => lastRobotVersion);
  $('#handoff-title').textContent = copy[0];
  $('#handoff-text').textContent = copy[1];
  const ok = $('#handoff-ok');
  ok.textContent = copy[2];
  $('#handoff').hidden = false;
  // 포코가 말을 다 할 때까지 버튼을 잠가요(말이 끝나기 전에 넘어가면 말이 끊겨요). 못 알아내면 최대 4초 뒤에 풀려요.
  if (robotRoom()) {
    ok.disabled = true;
    said.then(v => waitRobotDone(v, 4000)).finally(() => { ok.disabled = false; ok.focus(); });
  } else ok.focus();
  ok.onclick = () => { $('#handoff').hidden = true; done(); };
}

function finishButton() {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = '보호자에게 넘기기';
  button.addEventListener('click', () => handoff('parent', 'STEP4_FINISH', () => {
    setAudience('parent');
    messages.push({ role: 'user', content: '(보호자 화면 열기)' });
    request('PARENT_REPORT');
  }));
  return button;
}

// ── 응답 보여 주기 ──
// ── 놀이 기록(실제로 잰 값만 보호자 리포트에 써요) ──
const PLAY = /^STEP[1-4]/;
const play = { t0: 0, shownAt: 0, answers: [], phases: [], signals: [], gallery: [] };
const phaseLabel = value => (/^STEP1/.test(value) ? '학교 이야기' : /^STEP2/.test(value) ? '몸·흥미 고르기' : /^STEP3/.test(value) ? '활동 소개' : '놀이하기');
function resetPlay() { schoolTold = false; lastScene = ''; Object.assign(play, { t0: 0, shownAt: 0, answers: [], phases: [], signals: [], gallery: [] }); signalCount = 0; lastSignalAt = 0; clearTimeout(idleTimer); }
let signalCount = 0, lastSignalAt = 0, idleTimer = 0, schoolTold = false;
const IDLE_MS = 30000;
const SIGNAL_TEXT = { idle: '오랫동안 응답이 없어요', sad: '표정이 시무룩해 보여요', confused: '표정이 헷갈려 보여요', bored: '표정이 지루해 보여요', frustrated: '표정이 답답해 보여요', away: '화면에서 벗어나 있어요', odd_response: '응답이 특이해요', recall: '배운 내용이 기억나지 않는 듯해요', unsure_pick: '놀이 고르기를 어려워해요', reject_pick: '제안한 놀이가 마음에 들지 않는 듯해요', unsure_play: '선택지가 어렵거나 마음에 들지 않는 듯해요' };
function playing() { return audience === 'child' && /^STEP[2-4]/.test(phase || '') && phase !== 'STEP4_FINISH'; }
function armIdle() {
  clearTimeout(idleTimer);
  if (audience === 'child' && phase === 'STEP1_INPUT' && mode === 'llm') { const stage = stageAt; idleTimer = setTimeout(() => { if (stage === stageAt && !input.value.trim()) react('tilted'); }, IDLE_MS); return; }
  if (playing()) idleTimer = setTimeout(() => { if (!input.value.trim()) fireSignal('idle'); }, IDLE_MS);
}
// 표정(웹캠)·무응답·특이 응답이 들어오면 이야기를 바로 조정해요. 웹캠 모듈은 window.pocoSignal('sad') 처럼 부르면 돼요.
function fireSignal(type) {
  if (!SIGNAL_TEXT[type] || busy || mode !== 'llm' || !playing() || !$('#handoff').hidden || $('#talk').hidden) return;
  const now = Date.now();
  if (signalCount >= 4 || now - lastSignalAt < 15000) return;
  signalCount += 1; lastSignalAt = now;
  play.signals.push({ type, at: now });
  messages.push({ role: 'user', content: `(아이 반응 신호: ${SIGNAL_TEXT[type]})` });
  request('', type, true);
}
// ── 카메라(분석 모니터)의 표정·제스처 신호 ──
// 규칙은 제스처_반응_규칙.md 에 정리했어요. 신호는 지금 화면(단계)에서 받은 것만 쓰고, 화면이 바뀌면 처음부터 다시 모아요.
let stageAt = Date.now(), reacted = false, pendingMood = '', posStage = 0;
const newStage = () => { stageAt = Date.now(); reacted = false; };
const POS = new Set(['happy', 'laugh', 'nod']);
const NEG = new Set(['tense', 'displeased', 'downturned', 'squinted']);
const stageNow = () => stageAt;
function robotSay(text, emotion) { sendToRobot(text, emotion); }
function afterSay(ms, stage, fn) { setTimeout(() => { if (stage === stageAt && !busy) fn(); }, ms); }
function chooseAffirmative() {
  const buttons = [...choicesBox.querySelectorAll('button')];
  (buttons.find(b => /맞|응|네|좋|그래|이걸로|진행|이대로/.test(b.firstChild?.textContent || b.textContent)) || buttons[0])?.click();
}
let reactDeferred = false;
function react(value) {
  if (busy || audience !== 'child' || !value) return;
  // 로봇이 말하는 중에 표정이 들어오면 말을 끊지 않고, 말이 끝난 뒤에 그 표정에 응답해요(놀이 중 반응 기록은 바로 받아요).
  if (Date.now() < robotBusyUntil && (mode === 'question' || /^STEP[12]/.test(phase || ''))) {
    if (!reactDeferred) {
      reactDeferred = true;
      const stage = stageAt;
      setTimeout(() => { reactDeferred = false; if (stage === stageAt) react(value); }, robotBusyUntil - Date.now() + 300);
    }
    return;
  }
  const unsure = value === 'tilted' || value === 'shake';
  const negative = NEG.has(value) || unsure;
  const stage = stageAt;
  if (mode === 'name' || mode === 'start' || mode === 'greet') return; // 이름 단계: 로봇 표정만 바뀌어요(말·화면은 그대로)
  if (mode === 'question') { // 질문 단계: 고개를 갸우뚱하거나 저을 때만 반응해요
    if (!unsure || reacted) return;
    reacted = true; robotSay('잘 모르겠어? 혹시 이런 뜻이야?', 'curious');
    afterSay(speechMs('잘 모르겠어? 혹시 이런 뜻이야?') + 300, stage, () => $('#helpers button')?.click());
    return;
  }
  if (mode !== 'llm' || reacted) return;
  if (phase === 'STEP1_INPUT') { // 배운 내용 말하기: 갸우뚱하면 기억 돕기
    if (value !== 'tilted') return;
    reacted = true; robotSay('기억이 잘 안 나?', 'curious');
    afterSay(speechMs('기억이 잘 안 나?') + 300, stage, () => { messages.push({ role: 'user', content: '(아이 반응 신호: 배운 내용이 기억나지 않는 듯해요)' }); request('', 'recall', true); });
    return;
  }
  if (phase === 'STEP1_REPORT') { // 학교 리포트: 끄덕이면 이대로 진행
    if (value !== 'nod') return;
    reacted = true; robotSay('알겠어. 이 내용으로 할게!', 'nod');
    afterSay(speechMs('알겠어. 이 내용으로 할게!') + 300, stage, chooseAffirmative);
    return;
  }
  if (phase === 'STEP2_INTEREST') { // 놀이 고르기
    if (value === 'tilted') {
      reacted = true; robotSay('잘 모르겠어? 혹시 쉬고 싶으면 말해줘', 'curious');
      afterSay(speechMs('잘 모르겠어? 혹시 쉬고 싶으면 말해줘') + 300, stage, () => { messages.push({ role: 'user', content: '(아이 반응 신호: 놀이 고르기를 어려워해요)' }); request('', 'unsure_pick', true); });
    } else if (value === 'shake' || value === 'squinted' || value === 'tense' || value === 'displeased') {
      reacted = true; robotSay('마음에 안 들어? 다른 걸 보여 줄게', 'no');
      afterSay(speechMs('마음에 안 들어? 다른 걸 보여 줄게') + 300, stage, () => { messages.push({ role: 'user', content: '(아이 반응 신호: 제안한 놀이가 마음에 들지 않는 듯해요)' }); request('', 'reject_pick', true); });
    }
    return;
  }
  if (/^STEP[34]/.test(phase) && phase !== 'STEP4_FINISH') { // 놀이: 긍정은 다음 선택지에 반영, 부정은 되묻고 선택지 조정
    if (POS.has(value)) {
      // 웃음·미소·끄덕임: 다음 말에 반영하고, 화면마다 한 번만 반응 기록으로 남겨요(진행 단계는 그대로).
      pendingMood = 'positive';
      if (posStage !== stageAt) { posStage = stageAt; play.signals.push({ type: 'positive', at: Date.now() }); messages.push({ role: 'user', content: '(아이 반응 신호: 웃거나 고개를 끄덕였어요)' }); }
    }
    else if (negative) {
      // 표정·제스처를 성격별 신호로 보내요: 갸우뚱·도리도리 → 헷갈림, 찡그림·불만 → 흥미 떨어짐, 시무룩 → 속상함, 긴장 → 답답함.
      const kind = unsure ? 'confused' : value === 'downturned' ? 'sad' : value === 'tense' ? 'frustrated' : 'bored';
      const line = { confused: '혹시 잘 모르겠어?', bored: '다른 걸로 해 볼까?', sad: '괜찮아? 천천히 해도 돼.', frustrated: '괜찮아, 같이 해 보자.' }[kind];
      robotSay(line, kind === 'bored' ? 'curious' : kind === 'confused' ? 'curious' : 'sad');
      fireSignal(kind);
    }
  }
}
let seenSignal = '';
setInterval(async () => {
  const room = robotRoom();
  if (!room || document.hidden || audience !== 'child') return;
  try {
    const response = await fetch('/api/poco-signal?room=' + room, { cache: 'no-store', signal: AbortSignal.timeout(4000) });
    const { state, serverTime } = await response.json();
    if (!state || state.version === seenSignal) return;
    seenSignal = state.version;
    const age = (serverTime || Date.now()) - state.updatedAt;
    if (age > 6000 || Date.now() - stageAt < 1500) return; // 오래된 신호·화면이 막 바뀐 직후의 신호는 무시
    react(String(state.value || ''));
  } catch {}
}, 1500);
window.pocoSignal = type => (SIGNAL_TEXT[type] ? fireSignal(type) : react(type));
const looksOdd = text => text.length <= 1 || /^(.)\1{2,}$/.test(text) || !/[가-힣A-Za-z0-9]/.test(text) || /^[ㄱ-ㅎㅏ-ㅣ]+$/.test(text) || text.length > 100;

// 화면 글을 소리 내 읽기 좋게: 표·기호·링크는 빼고 문장만 남겨요.
const screenSpeech = text => String(text).split('\n').filter(line => !/^\s*\|/.test(line)).join(' ')
  .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*#>`_~|·]/g, ' ').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim();
function reveal(data, nextPhase) {
  if (data.text) messages.push({ role: 'assistant', content: data.text });
  if (PLAY.test(nextPhase || '')) { const now = Date.now(); if (!play.t0) play.t0 = now; play.phases.push({ phase: nextPhase, at: now }); play.shownAt = now; }
  for (const image of data.images || []) if (image.src && !play.gallery.includes(image.src) && image.src.startsWith('data:')) play.gallery.push(image.src);
  if (nextPhase === 'STEP5_PARENT_REPORT') { showReportWithLoading(data, nextPhase, messages.length); return; }
  show(data, nextPhase, messages.length);
  if (data.illustration) loadIllustration(data);
  // 놀이 중에는 화면에 적힌 문장을 빠짐없이 그대로 말해요(요약된 speech 대신 화면 글 전체).
  // 학교 리포트(배운 내용 카드)는 항목을 하나하나 읽지 않고 “이걸로 진행할까?”만 말해요.
  const spoken = (nextPhase === 'STEP1_REPORT' || phase === 'STEP1_REPORT') ? '이걸로 진행할까?' : PLAY.test(nextPhase || '') && data.text ? screenSpeech(data.text) : data.speech?.text;
  if (spoken) { sendToRobot(spoken, data.speech?.emotion || 'happy'); lockWhileRobotSays(Math.max(8000, speechMs(spoken))); }
}
// 활동 리포트: 로딩 화면 + 안내 말이 끝난 뒤 리포트를 보여 주고 “공유드려요”를 말해요.
async function showReportWithLoading(data, nextPhase, length) {
  const name = String(context?.child?.name || child?.name || '아이').slice(0, 12);
  const overlay = loadingOverlay('활동 리포트를 정리하고 있어요···');
  await saySettled('활동 리포트를 정리하고 있어요.', 'thinking', 3200);
  overlay.remove();
  show(data, nextPhase, length);
  const last = name.charCodeAt(name.length - 1) - 0xac00;
  const who = last >= 0 && last < 11172 && last % 28 !== 0 ? name + '이는' : name + '는';
  sendToRobot(`오늘 ${who} 이런 활동을 했어요.`, 'happy');
}
// 고정 놀이 그림은 미리 만들어 파일(/play-img/해시.jpg)로 넣어 둬요. 먼저 그 파일을 찾고, 없을 때만 서버에 물어요(고정 놀이 장면은 서버도 새로 그리지 않아요).
async function sceneHash(scene) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(scene));
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}
async function fetchScene(scene) {
  try {
    const url = `/poco-portfolio/test/play-img/${await sceneHash(scene)}.jpg`;
    const r = await fetch(url);
    if (r.ok && /image/.test(r.headers.get('content-type') || '')) return url;
  } catch {}
  try {
    const response = await fetch('/api/poco/illustration', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scene, demo: DEMO }) });
    if (!response.ok) return '';
    const { src } = await response.json();
    return /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(src || '') ? src : '';
  } catch { return ''; }
}
async function loadIllustration(data) {
  const scene = data.illustration;
  data.illustration = '';
  // 그림이 올 자리를 먼저 잡아 둬서 글이 움직이지 않게 해요.
  const holder = document.createElement('div'); holder.className = 'art-loading'; holder.setAttribute('aria-hidden', 'true'); holder.append(document.createElement('poco-loading'));
  const target = log.querySelector('.msg.bot');
  if (target && !target.querySelector('img') && !target.querySelector('.board') && data === currentData) target.append(holder);
  // 최대 5초만 자리를 잡아 두고, 그 뒤엔 로딩 표시를 치워요. 그림이 늦게 오면 그때 조용히 붙여요.
  const giveUp = setTimeout(() => holder.remove(), 5000);
  try {
    const src = await fetchScene(scene);
    if (!src) return;
    data.images = [{ src, alt: '포코가 보여 주는 활동 그림' }];
    if (!play.gallery.includes(src)) play.gallery.push(src);
    lastScene = src;
    const bubble = log.querySelector('.msg.bot');
    const boardImg = bubble?.querySelector('.board-img');
    if (boardImg && data === currentData) { boardImg.style.backgroundImage = `url(${src})`; boardImg.classList.add('ready'); }
    else if (bubble && !bubble.querySelector('img') && data === currentData) {
      const img = document.createElement('img'); img.src = src; img.alt = '포코가 보여 주는 활동 그림'; bubble.append(img);
    }
  } catch {}
  finally { clearTimeout(giveUp); holder.remove(); }
}
let currentData = null, lastScene = '';
// 놀이 선택지마다 예시 그림(작은 그림)을 붙여요. 그림이 만들어지는 동안은 빈 칸이 먼저 보여요.
function loadChoiceThumbs(scenes, data) {
  const buttons = [...choicesBox.querySelectorAll('button')];
  // 5초 안에 그림이 하나도 오지 않으면 그림 칸을 접고 글 선택지로 바로 보여 줘요(기다리지 않게).
  setTimeout(() => {
    if (data !== currentData || choicesBox.querySelector('.thumb.ready')) return;
    choicesBox.querySelectorAll('.thumb').forEach(t => t.remove());
    choicesBox.querySelectorAll('button.has-thumb').forEach(b => b.classList.remove('has-thumb'));
    choicesBox.classList.remove('cards'); choicesBox.closest('.bar')?.classList.remove('cards');
  }, 5000);
  scenes.forEach((scene, i) => {
    const button = buttons[i];
    if (!button || !scene) return;
    const thumb = el('span', 'thumb'), label = el('span', 'label'); thumb.append(document.createElement('poco-loading')); button.classList.add('has-thumb'); choicesBox.closest('.bar')?.classList.add('cards'); choicesBox.classList.add('cards'); while (button.firstChild) label.append(button.firstChild); button.append(thumb, label);
    fetchScene(scene)
      .then(src => {
        if (data !== currentData || !src) { if (data === currentData) thumb.remove(); return; }
        if (!thumb.isConnected) return; const img = document.createElement('img'); img.src = src; img.alt = ''; thumb.replaceChildren(img); thumb.classList.add('ready');
      }).catch(() => { if (data === currentData) thumb.remove(); });
  });
}

// ── 학교 리포트: 글 목록 대신 ‘결과지’ 카드로 보여 줘요(과목 · 배운 내용 · 교육과정 · 성취기준 …) ──
function parseSchoolReport(text) {
  const clean = String(text || '').replace(/\*\*/g, '').replace(/^#+\s*/gm, '');
  // AI가 항목 이름 뒤에 ‘:’를 빼먹거나 줄바꿈 없이 이어 써도 알려진 항목 이름으로 나눠요.
  const KNOWN = '과목|오늘 배운 내용|교육과정 영역(?: 및 학습 내용)?|관련 성취기준|관련 내용 요소|학교에서 한 활동|오늘 알게 된 말|오늘의 한 줄|[가-힣 ]{2,16}가 말해 준 내용|학교에서 배운 내용|학습 내용';
  const re = new RegExp(`(?:^|\\s)(?:\\d+[.)]|[①-⑥])\\s*(${KNOWN})\\s*[:：]?\\s*`, 'g');
  const marks = [...clean.matchAll(re)];
  if (marks.length < 3) return null;
  const items = marks.map((m, i) => ({ label: m[1].trim(), value: clean.slice(m.index + m[0].length, i + 1 < marks.length ? marks[i + 1].index : undefined).trim() }));
  const tail = items.at(-1); let question = '';
  const q = tail.value.search(/\n\s*[^\n]*(맞아\?|진행해|진행할래\?)[^\n]*$/);
  if (q >= 0) { question = tail.value.slice(q).trim(); tail.value = tail.value.slice(0, q).trim(); }
  const labels = items.map(i => i.label).join('|');
  return /과목|성취기준/.test(labels) && /배운 내용|성취기준|교육과정/.test(labels) ? { items, question } : null;
}
const SUBJECT_ICON = [[/수학|셈|덧셈|뺄셈/, '🔢'], [/국어|한글|읽기|쓰기/, '📖'], [/통합|봄|여름|가을|겨울|자연|슬기/, '🌱'], [/즐거|미술|음악|체육|놀이/, '🎨'], [/바른|안전|도덕|생활/, '🤝']];
const subjectIcon = text => (SUBJECT_ICON.find(([re]) => re.test(text)) || [0, '🏫'])[1];
// 학교 리포트도 아이 성향 결과지와 같은 틀(.rs)로 보여 줘요: 왼쪽 카드 / 오른쪽 연결 흐름·관련 교육과정 / 아래 버튼.
function showSchoolReport(report) {
  const pick = re => report.items.find(i => re.test(i.label));
  const val = item => (item?.value || '').replace(/\s*\n\s*/g, ' ').trim().replace(/^확인\s*필요$/, '');
  const subject = pick(/과목/), learned = pick(/배운 내용|말해 준/), area = pick(/교육과정|영역/), standard = pick(/성취기준/), element = pick(/내용 요소/), activity = pick(/활동/);
  const name = String(context?.child?.name || '친구').slice(0, 12);
  const code = ((standard?.value || '').match(/\[?\s*\d[가-힣]{1,3}\d{2}-\d{2}\s*\]?/) || [''])[0].replace(/[\[\]\s]/g, '');
  const statement = (standard?.value || '').replace(/\[?\s*\d[가-힣]{1,3}\d{2}-\d{2}\s*\]?/, '').replace(/^[\s:·-]+/, '').replace(/\s*\n\s*/g, ' ').trim();

  setAudience('child');
  $('#step').textContent = '오늘의 학교 이야기';
  $('#talk').hidden = true;
  const sheet = $('#report');
  sheet.hidden = false; sheet.scrollTop = 0; sheet.classList.add('rs-mode');
  const body = $('#report-body');
  body.className = 'rs'; body.replaceChildren();

  const art = el('div', 'rs-art'); art.append(el('span', 'rs-emoji', subjectIcon(val(subject) + val(learned))));
  const title = val(learned);
  const card = el('div', 'rs-card');
  card.append(art, el('p', 'rs-sub', subject ? `${val(subject)} 시간` : '오늘의 수업'), el('p', 'rs-type' + (title.length > 9 ? ' long' : ''), title), el('div', 'rs-desc'));
  card.querySelector('.rs-desc').append(el('p', null, activity ? val(activity) : '오늘 학교에서 배운 내용을 학교에서 전달받았어요.'));

  const how = el('div', 'rs-how');
  const steps = el('div', 'rs-steps');
  [['학교 수업', ''], ['교육과정 영역', ''], ['성취기준', code], ['포코와 놀이', '']].forEach(([label, extra], i) => { const item = el('span', 'rs-step'); item.append(el('b', null, String(i + 1).padStart(2, '0')), document.createTextNode(extra ? `${label} ${extra}` : label)); steps.append(item); });
  how.append(el('p', 'rs-h', `${name}가 오늘 배운 내용이에요.`), el('p', 'rs-text', val(area)), steps);

  const dir = el('div', 'rs-dir'); const grid = el('div', 'rs-rows');
  const compact = text => { const parts = String(text || '').split(/\n|;|\s\/\s|(?=지식[·ㆍ⋅]이해|과정[·ㆍ⋅]기능|가치[·ㆍ⋅]태도)/).map(t => t.trim()).filter(Boolean); return parts.length ? parts.map(t => t.replace(/^[^:：]*[:：]\s*/, '')).join(' · ') : ''; };
  [['과목', val(subject)], ['교육과정 영역', val(area)], ['관련 성취기준', code ? `${code} ${statement}` : val(standard)], ['관련 내용 요소', compact(element?.value)], ['학교에서 한 활동', val(activity)]].filter(([, value]) => value).forEach(([label, value]) => grid.append(el('b', null, label), el('span', 'rs-clamp', value)));
  dir.append(el('p', 'rs-h', '관련 교육과정'), grid);

  const choose = text => { $('#report').hidden = true; $('#report').classList.remove('rs-mode'); $('#talk').hidden = false; submit(text); };
  const redo = button('다시하기', () => choose('다른 걸로 해보고 싶어')); redo.className = 'rs-btn';
  const go = button('진행하기', () => choose('진행해 줘')); go.className = 'rs-btn main';
  const foot = el('div', 'rs-foot');
  foot.append(el('p', 'rs-note', '학교에서 전달받은 내용이에요.\n맞지 않으면 다시하기를 눌러 다시 말해 주세요.'), redo, go);
  body.append(el('p', 'rs-name', `${name}의 학교 이야기`), el('p', 'rs-kind', '오늘 학교에서 배운 것'), card, how, el('div', 'rs-line'), dir, foot);

  // 끄덕임 반응(chooseAffirmative)이 쓰는 숨은 선택 버튼
  const hidden = [button('다시하기', () => redo.click()), button('진행하기', () => go.click())];
  choicesBox.replaceChildren(...hidden); choicesBox.hidden = true; form.hidden = true;
}
function show(data, nextPhase, length) {
  if (errorText && VOICE_NOTICE.test(errorText)) showNotice(''); // 새 화면이 뜨면 지난 화면의 음성 안내는 지워요
  newStage();
  currentData = data;
  mode = 'llm';
  phase = nextPhase;
  messages = messages.slice(0, length);
  setAudience(audienceOf(phase));
  $('#step').textContent = stepName(phase);
  $('#helpers')?.remove();
  mark(() => show(data, nextPhase, length));
  if (phase === 'STEP5_PARENT_REPORT') {
    $('#talk').hidden = true;
    $('#report').hidden = false;
    renderReport(data.text || '');
    return;
  }
  $('#talk').hidden = false;
  $('#report').hidden = true;
  // 학교 이야기·놀이(아이 화면)는 아이 성향 테스트와 같은 시스템 레이아웃을 써요.
  const kid = audience === 'child' && mode === 'llm';
  document.body.classList.toggle('child-test', kid);
  document.body.classList.toggle('kid-talk', kid);
  document.body.classList.toggle('play-finish', phase === 'STEP4_FINISH');
  document.body.classList.toggle('play-live', /^STEP4/.test(phase) && phase !== 'STEP4_FINISH'); // 마지막 ‘수고했어’ 화면은 글씨를 크게
  let images = data.images;
  if ((!images || !images.length) && !data.illustration && !data.board && audience === 'child' && /^STEP[34]/.test(phase) && phase !== 'STEP4_FINISH' && lastScene) images = [{ src: lastScene, alt: '지금 장면 그림' }];
  const schoolReport = audience === 'child' && mode === 'llm' && /^STEP1/.test(phase || '') ? parseSchoolReport(data.text) : null;
  if (schoolReport) { phase = 'STEP1_REPORT'; showSchoolReport(schoolReport); armIdle(); return; }
  document.body.classList.remove('school-report');
  const bubble = addBubble('assistant', data.text || '', images);
  if (data.board) bubble.append(buildBoard(data.board, data.images?.[0]?.src || play.gallery.at(-1) || ''));
  input.placeholder = phase === 'STEP1_INPUT' ? '오늘 배운 걸 자유롭게 말해줘' : '여기에 입력해 주세요'; // 이름 칸 안내가 남지 않게
  showChoices(data.choices, phase === 'STEP4_FINISH' ? finishButton() : undefined, data.notes || []);
  if (data.choiceScenes?.length && (data.choices || []).length) loadChoiceThumbs(data.choiceScenes, data);
  if (data.board) form.hidden = true; // 놀이판은 끌어다 놓기로 답해요(입력창 필요 없음)
  // 선택지가 있어도 직접 쓰고 싶을 때를 위해 ‘직접 쓸래’를 항상 보여 줘요.
  if (false) {
    const help = el('div', 'helpers'); help.id = 'helpers';
    const write = button('직접 쓸래', () => {
      choicesBox.hidden = true; form.hidden = false; input.placeholder = '여기에 입력해 주세요'; input.disabled = false; syncSend(); input.focus();
      write.textContent = '선택지 보기';
      write.onclick = () => { choicesBox.hidden = false; form.hidden = true; write.textContent = '직접 쓸래'; write.onclick = toggle; };
    });
    const toggle = write.onclick;
    help.append(write);
    $('#talk').append(help);
  }
  armIdle();
}

// 그림 위 놀이판: 물건을 끌어서(또는 물건을 누른 뒤 칸을 눌러서) 칸에 놓아요. 모두 놓으면 결과가 자동으로 전달돼요.
function buildBoard(spec, src) {
  const board = el('div', 'board');
  const art = el('div', 'board-img'); if (src) { art.style.backgroundImage = `url(${src})`; art.classList.add('ready'); }
  board.append(art);
  const slots = spec.targets.map((target, i) => { const slot = el('div', 'board-slot'); slot.dataset.i = i; slot.style.left = `${(i + 0.5) * 100 / spec.targets.length}%`; slot.append(el('span', null, target.label)); board.append(slot); return slot; });
  const tokens = spec.items.map((item, i) => { const token = el('button', 'board-token'); token.type = 'button'; token.dataset.i = i; token.append(el('b', null, item.emoji || '🟦'), el('span', null, item.label)); token.style.left = `${(i + 0.5) * 100 / spec.items.length}%`; board.append(token); return token; });
  const placed = new Map(); let done = false, selected = null;
  const home = token => { token.classList.remove('placed'); token.style.transform = ''; token.style.top = ''; token.style.left = `${(+token.dataset.i + 0.5) * 100 / spec.items.length}%`; };
  const place = (token, slot) => {
    if (done || [...placed.values()].includes(slot)) { home(token); return; }
    placed.set(token, slot);
    const b = board.getBoundingClientRect(), r = slot.getBoundingClientRect();
    token.classList.add('placed'); token.style.transform = 'translate(-50%, -50%)';
    token.style.left = `${(r.left + r.width / 2 - b.left) / b.width * 100}%`; token.style.top = `${(r.top + r.height / 2 - b.top) / b.height * 100}%`;
    if (placed.size === tokens.length) {
      done = true; board.classList.add('done');
      const text = '(놀이판) ' + tokens.map(t => `${spec.items[+t.dataset.i].label} → ${spec.targets[+placed.get(t).dataset.i].label}`).join(', ');
      setTimeout(() => submitModel(text), 700);
    }
  };
  const slotAt = (x, y) => slots.find(slot => { const r = slot.getBoundingClientRect(); return x >= r.left - 20 && x <= r.right + 20 && y >= r.top - 20 && y <= r.bottom + 20; });
  tokens.forEach(token => {
    token.addEventListener('pointerdown', event => {
      if (done) return;
      placed.delete(token); token.classList.remove('placed'); token.setPointerCapture(event.pointerId);
      const b = board.getBoundingClientRect(); let moved = false;
      const sx = event.clientX, sy = event.clientY;
      token.style.transform = 'translate(-50%, -50%)'; token.classList.add('drag');
      const move = e => { if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 8) moved = true; token.style.left = `${(e.clientX - b.left) / b.width * 100}%`; token.style.top = `${(e.clientY - b.top) / b.height * 100}%`; };
      const up = e => {
        token.removeEventListener('pointermove', move); token.removeEventListener('pointerup', up); token.classList.remove('drag');
        if (!moved) { // 누르기만 했으면 ‘선택’: 다음에 칸을 누르면 놓아요
          home(token); selected?.classList.remove('sel'); selected = selected === token ? null : token; selected?.classList.add('sel'); return;
        }
        const slot = slotAt(e.clientX, e.clientY); if (slot) place(token, slot); else home(token);
      };
      move(event); moved = false; token.addEventListener('pointermove', move); token.addEventListener('pointerup', up);
    });
  });
  slots.forEach(slot => slot.addEventListener('click', () => { if (selected) { const t = selected; selected.classList.remove('sel'); selected = null; place(t, slot); } }));
  return board;
}

// 시연용 임의 예시(실제 기록 아님)
const SAMPLE_PAST = ['「동물 친구 먹이 찾기」', '「블록 마을 만들기」'];
function renderReport(text) {
  const body = $('#report-body');
  $('#report').classList.remove('rs-mode');
  body.className = 'rp';
  body.replaceChildren();
  const parsed = parseParentReport(text);
  if (parsed) { renderParentRs(parsed); return; }
  body.append(reportPanel());
  const rich = el('div', 'rp-text'); renderRich(rich, text); body.append(rich);
  body.append(reportFollowup());
}
// 보호자 리포트도 결과지 틀(카드 + 아이콘)로 보여 줘요. 글이 낯선 모양이면 예전 글 표시로 돌아가요.
function parseParentReport(text) {
  const clean = String(text || '').replace(/\r/g, '');
  const parts = clean.split(/^#{2,4}\s+/m);
  const intro = parts.shift() || '';
  const sections = parts.map(part => { const [head, ...rest] = part.split('\n'); return { title: head.trim().replace(/\*\*/g, ''), body: rest.join('\n').trim() }; });
  const main = sections.filter(sec => /^[①-⑩]/.test(sec.title) || /^\d+[.)]/.test(sec.title));
  if (main.length < 3) return null;
  const summary = [];
  const titleSec = sections.find(sec => !main.includes(sec) && /리포트/.test(sec.title));
  for (const line of (intro + '\n' + (titleSec ? titleSec.body : '')).split('\n')) { const m = line.trim().match(/^[-*]\s+\*\*(.+?)\*\*\s*[:：]\s*(.+)$/); if (m) summary.push([m[1], m[2]]); }
  const title = (sections.find(sec => !main.includes(sec) && /리포트/.test(sec.title)) || { title: '오늘의 활동 리포트' }).title;
  return { title, summary, main, extra: sections.filter(sec => !main.includes(sec) && !/리포트/.test(sec.title)) };
}
const SECTION_ICON = [[/생각|성장|해석/, '🌱'], [/연결|학교/, '🔗'], [/도운|포코/, '🤝'], [/배운/, '📚'], [/반응|조정/, '👀'], [/집|이어/, '🏠']];
const SUMMARY_ICON = [[/좋은/, '👍'], [/발전/, '🌱'], [/살펴/, '👀'], [/관심/, '💡']];
// 보호자 리포트도 아이 성향 결과지와 같은 틀(.rs)로 보여 줘요: 첫 화면(요약) + 아래로 ①~⑥ 상세 + 이어 갈지 묻기.
function renderParentRs(parsed) {
  const name = String(context?.child?.name || '아이').slice(0, 12);
  const sheet = $('#report'); sheet.classList.add('rs-mode'); sheet.scrollTop = 0;
  const body = $('#report-body'); body.className = 'rs rs-parent'; body.replaceChildren();
  const find = re => (parsed.summary.find(([label]) => re.test(label)) || ['', ''])[1];
  const sec = (more, title) => { const box = el('section', 'rs-sec'); box.append(el('h3', null, title)); more.append(box); return box; };

  const now = Date.now();
  const total = Math.max(1, now - (play.t0 || now));
  const sec1 = ms => Math.round(ms / 1000);
  const mmss = ms => `${Math.floor(sec1(ms) / 60)}분 ${String(sec1(ms) % 60).padStart(2, '0')}초`;
  const avg = play.answers.length ? play.answers.reduce((sum, a) => sum + a.ms, 0) / play.answers.length : 0;
  const statLine = play.t0 ? `활동 ${mmss(total)} · 아이 응답 ${play.answers.length}회 · 평균 ${play.answers.length ? (avg / 1000).toFixed(1) + '초' : '-'} · 직접 쓴 답 ${play.answers.filter(a => a.typed).length}회` : '';
  const groups = [];
  play.phases.forEach((entry, i) => {
    const end = i + 1 < play.phases.length ? play.phases[i + 1].at : now;
    const label = phaseLabel(entry.phase);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.ms += end - entry.at; else groups.push({ label, ms: end - entry.at });
  });

  const art = el('div', 'rs-art'); art.append(el('span', 'rs-emoji', '🏅'));
  const card = el('div', 'rs-card'); const desc = el('div', 'rs-desc');
  desc.append(el('p', null, find(/관심/) || '오늘 아이와 함께한 활동을 정리했어요.'));
  card.append(art, el('p', 'rs-sub', `${name}와 함께한 오늘의 놀이`), el('p', 'rs-type', '활동 리포트'), desc);

  const how = el('div', 'rs-how');
  const steps = el('div', 'rs-steps');
  (groups.length ? groups.slice(0, 4) : [{ label: '학교 이야기' }, { label: '놀이 고르기' }, { label: '놀이하기' }]).forEach((g, i) => { const item = el('span', 'rs-step'); item.append(el('b', null, String(i + 1).padStart(2, '0')), document.createTextNode(g.label)); steps.append(item); });
  how.append(el('p', 'rs-h', '오늘 활동은 이렇게 진행됐어요.'), el('p', 'rs-text', (groups.length ? groups.slice(0, 4).map(g => `${g.label} ${mmss(g.ms)}`).join(' · ') + '\n' : '') + (statLine || '시간과 횟수는 화면에서 실제로 잰 값만 보여 드려요.')), steps);

  const dir = el('div', 'rs-dir'); const grid = el('div', 'rs-rows');
  parsed.summary.slice(0, 4).forEach(([label, value]) => grid.append(el('b', null, label), el('span', 'rs-clamp', value)));
  dir.append(el('p', 'rs-h', '한눈에 보기'), grid);

  const more = el('div', 'rs-more');
  if (play.gallery.length) { const box = sec(more, '오늘 활동 그림'); const row = el('div', 'rp-gallery'); play.gallery.slice(0, 2).forEach(src => { const img = document.createElement('img'); img.src = src; img.alt = '오늘 활동 그림'; row.append(img); }); box.append(row); }
  [...parsed.main, ...parsed.extra].forEach(secData => {
    const title = secData.title.replace(/\s*\(.*\)\s*$/, '');
    const box = sec(more, title); const rich = el('div', 'rs-rich'); renderRich(rich, secData.body); box.append(rich);
  });
  const adjusted = play.signals.filter(x => x.type !== 'positive');
  if (adjusted.length) more.append(el('p', 'rs-muted', `놀이 중 ${adjusted.length}번, 아이의 반응(${[...new Set(adjusted.map(x => SIGNAL_TEXT[x.type]))].join(', ')})에 맞춰 이야기를 조정했어요.`));
  more.append(el('p', 'rs-muted', '시간과 횟수는 화면에서 실제로 잰 값이에요.'));
  const follow = reportFollowup(); follow.classList.add('rs-sec'); more.append(follow);

  body.append(el('p', 'rs-name', `${name}의 활동 리포트`), el('p', 'rs-kind', '보호자 리포트'), card, how, el('div', 'rs-line'), dir, more);
}
function reportPanel() {
  const panel = el('section', 'rp-panel');
  if (play.gallery.length) {
    const row = el('div', 'rp-gallery');
    play.gallery.slice(0, 2).forEach(src => { const img = document.createElement('img'); img.src = src; img.alt = '오늘 활동 그림'; row.append(img); });
    panel.append(row);
  }
  if (!play.t0) return panel;
  const now = Date.now();
  const total = Math.max(1, now - play.t0);
  const sec = ms => Math.round(ms / 1000);
  const mmss = ms => `${Math.floor(sec(ms) / 60)}분 ${String(sec(ms) % 60).padStart(2, '0')}초`;
  const avg = play.answers.length ? play.answers.reduce((sum, a) => sum + a.ms, 0) / play.answers.length : 0;
  const stats = [
    ['활동 시간', mmss(total)],
    ['아이 응답', `${play.answers.length}회`],
    ['평균 응답 시간', play.answers.length ? `${(avg / 1000).toFixed(1)}초` : '-'],
    ['직접 쓴 답', `${play.answers.filter(a => a.typed).length}회`],
    ['실시간 조정', `${play.signals.filter(x => x.type !== 'positive').length}회`],
  ];
  panel.append(el('h3', null, '오늘 활동 한눈에 보기'));
  const grid = el('div', 'rp-stats');
  stats.forEach(([label, value]) => { const c = el('div', 'rp-stat'); c.append(el('span', null, label), el('b', null, value)); grid.append(c); });
  panel.append(grid);
  // 단계별 시간 도식
  const groups = [];
  play.phases.forEach((entry, i) => {
    const end = i + 1 < play.phases.length ? play.phases[i + 1].at : now;
    const label = phaseLabel(entry.phase);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.ms += end - entry.at; else groups.push({ label, ms: end - entry.at });
  });
  if (groups.length) {
    panel.append(el('h4', null, '단계별로 걸린 시간'));
    const flow = el('div', 'rp-flow');
    groups.forEach((g, i) => {
      const seg = el('div', 'rp-seg'); seg.style.flexGrow = String(Math.max(g.ms, total * 0.06));
      seg.append(el('b', null, `${i + 1}`), el('span', null, g.label), el('em', null, mmss(g.ms)));
      flow.append(seg);
    });
    panel.append(flow);
    const adjusted = play.signals.filter(x => x.type !== 'positive'); // 웃음·끄덕임은 조정이 아니라 리포트 본문에 따로 적어요
    if (adjusted.length) panel.append(el('p', 'rp-note', `놀이 중 ${adjusted.length}번, 아이의 반응(${[...new Set(adjusted.map(x => SIGNAL_TEXT[x.type]))].join(', ')})에 맞춰 이야기를 조정했어요.`));
    panel.append(el('p', 'rp-note', '시간과 횟수는 화면에서 실제로 잰 값이에요.'));
  }
  return panel;
}
function reportFollowup() {
  const box = el('section', 'rp-follow');
  box.append(el('h3', null, '이 활동 방향으로 계속 이어 갈까요?'), el('p', null, '오늘 아이의 반응을 바탕으로, 다음 활동도 이 방향으로 이어 갈지 정해 주세요.'));
  const actions = el('div', 'cr-actions');
  const answer = liked => {
    const goal = context?.priority ? `‘${context.priority}’ 목표` : '선택한 학습 목표';
    const type = context?.child?.type ? `${context.child.type}에 맞춰 ` : '';
    const lines = liked
      ? ['좋아요, 이 방향으로 이어 갈게요.', `다음 놀이는 오늘 활동의 흐름에, 이전에 했던 ${SAMPLE_PAST[0]}의 ‘고르고 짝짓기’와 ${SAMPLE_PAST[1]}의 ‘쌓고 바꿔 보기’를 섞어 구성할게요.`, `${goal}는 그대로 이어 가고, ${type}한 번에 한 가지씩만 새로 더해요.`, '오늘 아이의 반응은 기록해서 다음 제안에 반영할게요.']
      : ['알겠어요. 이 활동은 잠시 보류할게요.', '오늘 활동은 다음 제안 목록에서 잠시 빼 둘게요.', `다음에는 이전에 했던 ${SAMPLE_PAST[0]}에서 아이가 편하게 해냈던 부분만 남겨 다시 제안할게요.`, '싫어한 이유는 단정하지 않고, 다음 활동에서 아이의 반응을 다시 살펴볼게요.'];
    sendToRobot(lines[0], 'happy'); // 첫 문장만 말해요
    const result = el('div', 'rp-answer');
    lines.forEach((line, i) => result.append(el('p', i === 0 ? 'rp-lead' : null, line)));
    const home = button('포트폴리오로 돌아가기', () => { try { sessionStorage.removeItem('pocoOnboarding'); sessionStorage.removeItem('pocoChild'); sessionStorage.removeItem('pocoPlay'); } catch {} location.href = '/poco-portfolio/#results'; });
    home.className = 'rp-home';
    box.replaceChildren(el('h3', null, liked ? '계속 이어 가요' : '잠시 보류해요'), result, home);
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  actions.append(button('좋아요, 이어 가요', () => answer(true)), button('아니요, 보류해요', () => answer(false)));
  box.append(actions);
  return box;
}

async function request(event = '', signal = '', synthetic = false) {
  clearTimeout(idleTimer);
  setBusy(true);
  showChoices([]);
  form.hidden = true;
  // 학교에서 배운 내용을 처음 전달받을 때만 이 문구를 써요. 되묻는 중에는 쓰지 않아요.
  const firstSchool = phase === 'STEP1_INPUT' && !event && !schoolTold;
  if (firstSchool) schoolTold = true;
  const pending = addBubble('assistant', firstSchool ? '잠시만, 오늘 배운 내용을 학교에서 전달받을게···' : audience === 'child' ? '포코가 생각하고 있어···' : '포코가 정리하고 있어요···', [], true);
  pending.classList.add('pending');
  pending.prepend(document.createElement('poco-loading'));
  try {
    const response = await fetch('/api/poco/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages, context, phase, event, signal, mood: pendingMood, demo: DEMO || undefined }) });
    pendingMood = '';
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) { location.href = '/signin?return_to=/chat'; return; }
    if (response.status === 429) throw new Error('지금은 사용량 한도에 도달했어요. 잠시 뒤에 다시 시도해 주세요.');
    if (response.status === 503) throw new Error('서버 설정이 빠져 있어요: ' + ((data.missing || []).join(', ') || 'ANTHROPIC_API_KEY') + ' — Vercel 환경변수에 넣고 Redeploy해 주세요.');
    if (!response.ok) throw new Error('포코가 대답하지 못했어요. 잠시 뒤에 다시 시도해 주세요.' + ` (오류 ${data.status || response.status}${data.reason ? ': ' + data.reason : data.error ? ': ' + data.error : ''})`);
    pending.remove();
    showNotice('');
    if (data.play && data.play.type) { context = { ...(context || {}), play: data.play }; try { sessionStorage.setItem('pocoPlay', JSON.stringify(data.play)); } catch {} }
    const nextPhase = data.phase || phase;
    const next = audienceOf(nextPhase);
    if (messages.length > 1 && next !== audience) handoff(next, phase, () => reveal(data, nextPhase));
    else reveal(data, nextPhase);
    setBusy(false);
  } catch (error) {
    pending.remove();
    const last = messages.pop();
    if (last && last.role === 'user' && last.content !== bootstrap && event !== 'PARENT_REPORT' && !synthetic) input.value = last.content;
    if (event === 'PARENT_REPORT') showChoices([], finishButton());
    log.classList.remove('thinking');
    if (event !== 'PARENT_REPORT') { form.hidden = false; syncSend(); }
    if (synthetic) { showChoices(currentData?.choices || [], undefined, currentData?.notes || []); form.hidden = (currentData?.choices || []).length > 0; }
    showNotice(error.message);
    setBusy(false);
  }
}

function submitModel(text) {
  const content = text.trim();
  if (!content || busy) return;
  messages.push({ role: 'user', content });
  input.value = '';
  input.style.height = 'auto';
  syncSend();
  let signal = '';
  if (playing()) {
    const typed = !(currentData?.choices || []).includes(content);
    if (play.shownAt) play.answers.push({ ms: Date.now() - play.shownAt, typed });
    if (typed && looksOdd(content) && signalCount < 4) { signal = 'odd_response'; signalCount += 1; lastSignalAt = Date.now(); play.signals.push({ type: signal, at: lastSignalAt }); }
  }
  request('', signal);
}

// ── 입력: 키보드가 기본, 마이크는 선택 ──
function submit(text) {
  // 이름·자유 답은 보낸 뒤 입력 칸을 비워요(다음 화면에 남지 않게).
  const clear = () => { input.value = ''; input.style.height = 'auto'; syncSend(); };
  if (mode === 'name') { const result = submitName(text); clear(); return result; }
  if (mode === 'free') { const result = submitFree(text); clear(); return result; }
  return submitModel(text);
}
form.addEventListener('submit', event => { event.preventDefault(); submit(input.value); });
input.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) { event.preventDefault(); submit(input.value); }
});
input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 180) + 'px'; syncSend(); });

let recorder, recordTimer, silenceWatch, heardVoice = false, manualStop = false;
const SILENCE_MS = 2000; // 말한 뒤 이만큼 조용하면 바로 끊고 인식해요
const NO_VOICE_MS = 7000; // 아무 말도 안 하면 이만큼 뒤에 그만둬요
async function transcribe(blob) {
  mic.disabled = true;
  try {
    const type = (blob.type || 'audio/webm').split(';')[0];
    const form = new FormData();
    form.append('file', blob, 'voice.' + (type.includes('mp4') ? 'mp4' : type.includes('ogg') ? 'ogg' : 'webm'));
    const response = await fetch('/api/transcribe', { method: 'POST', body: form });
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) { location.href = '/signin?return_to=/chat'; return; }
    if (!response.ok) throw new Error(data.error || '음성을 인식하지 못했어요. 다시 말해 주세요.');
    if (form.hidden) { showNotice(''); return; } // 그새 다른 화면으로 넘어갔으면 이전 화면에서 들은 말은 넣지 않아요
    input.value = (input.value ? input.value + ' ' : '') + data.text;
    input.dispatchEvent(new Event('input'));
    input.focus();
  } catch (error) { showNotice(error.message); }
  finally { mic.disabled = busy; }
}
// 이 화면에서 마이크를 못 쓰면(스탠바이미 같은 TV 브라우저) 연결된 아이패드(로봇 화면)가 대신 듣고 받아써 줘요.
let remoteMicId = '';
async function remoteListen() {
  const room = robotRoom();
  if (!room) { showNotice('마이크를 사용할 수 없어요. 로봇(아이패드)과 연결하면 로봇이 대신 들어 줘요.'); return; }
  if (remoteMicId) { // 듣는 중에 마이크를 다시 누르면 거기서 멈추고 바로 인식해요
    fetch('/api/poco-mic?room=' + room, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'stop', id: remoteMicId }) }).catch(() => {});
    showNotice('멈추고 알아듣는 중이에요…');
    return;
  }
  const id = 'mic-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  remoteMicId = id;
  mic.dataset.recording = '1';
  const post = body => fetch('/api/poco-mic?room=' + room, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  try {
    if (!(await post({ kind: 'request', id })).ok) throw new Error('로봇에게 듣기를 부탁하지 못했어요.');
    showNotice('포코(아이패드)에게 말해 주세요 👂 다 말했으면 마이크를 다시 눌러 주세요.');
    const end = Date.now() + 45000;
    let heard = false;
    while (Date.now() < end) {
      await new Promise(r => setTimeout(r, 700));
      const { state } = await (await fetch('/api/poco-mic?room=' + room, { cache: 'no-store' })).json().catch(() => ({}));
      if (!heard && state?.status?.id === id && state.status.value === 'listening') heard = true;
      const result = state?.result;
      if (result?.id !== id) continue;
      if (result.error || !result.text) throw new Error(result.error || '목소리가 들리지 않았어요. 다시 눌러서 말해 주세요.');
      if (form.hidden) { showNotice(''); return; }
      input.value = (input.value ? input.value + ' ' : '') + result.text;
      input.dispatchEvent(new Event('input'));
      input.focus();
      return;
    }
    throw new Error('음성을 인식하지 못했어요. 마이크를 눌러 다시 말해 주세요.');
  } catch (error) { showNotice(error.message); }
  finally { remoteMicId = ''; mic.removeAttribute('data-recording'); }
}
mic.addEventListener('click', async () => {
  if (recorder?.state === 'recording') { manualStop = true; recorder.stop(); return; } // 다시 누르면 거기서 멈추고 바로 인식해요
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { remoteListen(); return; }
  try {
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { remoteListen(); return; }
    const type = ['audio/webm', 'audio/mp4', 'audio/ogg'].find(candidate => MediaRecorder.isTypeSupported(candidate));
    const chunks = [];
    recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    recorder.onstop = () => {
      clearTimeout(recordTimer); clearInterval(silenceWatch);
      stream.getTracks().forEach(track => track.stop());
      mic.removeAttribute('data-recording');
      // 녹음이 끝나면 파동 아이콘을 다시 보여요(아이콘은 그대로 두고 CSS로 상태만 바꿔요)
      const blob = new Blob(chunks, { type: recorder.mimeType || type || 'audio/webm' });
      if (blob.size && (heardVoice || manualStop)) transcribe(blob);
      manualStop = false;
    };
    recorder.start();
    mic.dataset.recording = '1';
    // 말이 끊기면 자동으로 멈춰요: 소리 크기를 0.1초마다 보고, 말한 뒤 SILENCE_MS 동안 조용하면 녹음을 끝내요.
    heardVoice = false;
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = audioCtx.createAnalyser(); analyser.fftSize = 1024; analyser.smoothingTimeConstant = 0.3;
      audioCtx.createMediaStreamSource(stream).connect(analyser);
      const bins = new Uint8Array(analyser.frequencyBinCount);
      // 사람 말소리 대역(약 300~3400Hz)의 세기만 봐요. 낮게 웅웅대는 소리나 에어컨 소리에 속지 않게요.
      const hz = audioCtx.sampleRate / analyser.fftSize, lo = Math.max(1, Math.round(300 / hz)), hi = Math.min(bins.length - 1, Math.round(3400 / hz));
      const startedAt = performance.now(); let lastVoice = startedAt, floor = 0, run = 0, calib = 0, calibN = 0, peak = 0;
      silenceWatch = setInterval(() => {
        analyser.getByteFrequencyData(bins);
        const band = Array.prototype.slice.call(bins, lo, hi + 1).sort((x, y) => y - x), top = Math.max(3, Math.round(band.length * 0.12));
        let sum = 0; for (let i = 0; i < top; i++) sum += band[i];
        const level = sum / top, now = performance.now(); // 말소리는 몇몇 높은 소리 덩어리로 나타나서, 가장 센 부분들의 평균을 봐요
        if (now - startedAt < 500) { calib += level; calibN++; floor = calib / calibN; return; } // 처음 0.5초는 주변 소음 크기를 재요
        // 주변 소음 크기는 계속 따라가요: 내려가면 바로, 올라가면 천천히(말소리에 끌려 올라가지 않게).
        floor = level < floor ? level : heard ? floor : floor + (level - floor) * 0.02; // 말이 시작된 뒤엔 주변 소음 기준을 올리지 않아요(배경음악이 소음으로 굳지 않게)
        const voiced = level > floor * 1.3 + 6;
        run = voiced ? run + 1 : 0;
        if (!heardVoice && run >= 3) heardVoice = true; // 0.3초 넘게 이어지는 소리가 있어야 말로 쳐요(툭 하는 소리는 무시)
        if (voiced) peak = Math.max(level, peak * 0.995); // 내 목소리의 가장 큰 크기(천천히만 줄어들어요)
        // 내 목소리 크기의 일정 비율보다 작은 소리(주변 음악·TV·웅성거림)는 말이 아닌 것으로 봐요.
        if (heardVoice && level > floor + Math.max(6, (peak - floor) * 0.35)) lastVoice = now;
        const quiet = now - lastVoice, waited = now - startedAt;
        if (recorder.state !== 'recording') { clearInterval(silenceWatch); audioCtx.close().catch(() => {}); return; }
        if ((heardVoice && quiet > SILENCE_MS) || (!heardVoice && waited > NO_VOICE_MS)) { recorder.stop(); clearInterval(silenceWatch); audioCtx.close().catch(() => {}); if (!heardVoice) showNotice('목소리가 들리지 않았어요. 다시 눌러서 말해 주세요.'); }
      }, 100);
    } catch { heardVoice = true; } // 소리 크기를 못 재는 기기에서는 예전처럼 직접 눌러서 끝내요
    // 녹음 중: data-recording 이 켜지면 파동이 움직여요
    recordTimer = setTimeout(() => { if (recorder.state === 'recording') recorder.stop(); }, 20000);
  } catch { showNotice('마이크를 사용할 수 없어요. 브라우저의 마이크 권한을 확인해 주세요.'); }
});


// ── 아이 성향 테스트: 모델을 부르지 않는 고정 화면(문항·문구는 규칙 poco_child_scenario_5_v2 그대로) ──
const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text != null) node.textContent = text; return node; };
function screen({ who, step, text, images, choices, speak, emotion, free, placeholder, note }) {
  newStage();
  $('#helpers')?.remove();
  document.body.classList.remove('child-test');
  setAudience(who);
  $('#step').textContent = step;
  $('#talk').hidden = false;
  $('#report').hidden = true;
  const bubble = addBubble('assistant', text, images || []);
  if (note) bubble.append(note);
  choicesBox.classList.toggle('long', (choices || []).some(label => label.length > 10));
  showChoices(choices || []);
  form.hidden = !free;
  // 앞 화면(이름 입력 등)에서 쓰던 글자·안내 문구가 다음 화면까지 남지 않게 매번 비워요.
  input.placeholder = placeholder || '여기에 입력해 주세요'; input.value = ''; input.style.height = 'auto'; input.disabled = false; syncSend();
  if (free) setTimeout(() => input.focus(), 50);
  if (speak) sendToRobot(speak, emotion || 'happy');
  return bubble;
}
const button = (label, onClick) => { const b = el('button', null, label); b.type = 'button'; b.addEventListener('click', onClick); return b; };

const START_TEXT = '이제 아이 성향 테스트를 시작할게요.\n아이가 평소 어떻게 생각하고 행동하는지 알아보는 시간이에요. 질문은 총 5개이고, 약 3분이 걸려요. 아이가 자기 모습과 가장 비슷한 답을 직접 고르게 해주세요. 질문을 어려워하면 포코가 쉽게 설명해 줄게요.';
function startScreen() {
  mark(startScreen);
  mode = 'start';
  phase = 'CHILD_TEST_START';
  child = { name: '', answers: [], index: 0 };
  screen({ who: 'parent', step: '아이 성향 테스트', text: START_TEXT, choices: [], speak: '이제 아이 성향 테스트를 시작할게요.', emotion: 'happy' });
  const go = button('아이 성향 테스트 시작하기', () => handoff('child', 'CHILD_TEST_START', nameScreen));
  showChoices([], go);
  lockWhileRobotSays();
}

function nameScreen(retry) {
  mark(() => nameScreen(false));
  setTimeout(() => { if (mode === 'name' && !child.name) { input.value = ''; syncSend(); } }, 0); // 브라우저 자동완성이 채운 글자는 지워요
  mode = 'name';
  phase = 'CHILD_NAME';
  const text = retry ? NAME_RETRY : NAME_ASK;
  child.name = '';
  input.value = ''; input.style.height = 'auto';
  screen({ who: 'child', step: '아이 성향 테스트', text, free: true, placeholder: '이름을 알려줘', speak: text, emotion: 'happy' });
}
function submitName(raw) {
  const text = raw.trim();
  if (!text) return;
  const name = extractName(text);
  if (!name) { nameScreen(true); return; }
  child.name = name;
  greetScreen();
}
function greetScreen() {
  mark(greetScreen);
  mode = 'greet';
  const text = greeting(child.name);
  screen({ who: 'child', step: '아이 성향 테스트', text, choices: [], speak: text, emotion: 'happy' });
  showChoices([], button('좋아!', () => questionScreen(0)));
  lockWhileRobotSays();
}

function questionScreen(i, ack) {
  mark(() => questionScreen(i, ack));
  mode = 'question';
  phase = 'CHILD_QUESTIONS';
  child.index = i;
  const q = QUESTIONS[i];
  const text = (ack ? ack + '\n' : '') + q.text;
  // ‘잘 모르겠어’는 화면에서 빼고(답 번호 0~2는 그대로), 부모 테스트처럼 카드 3개로 보여 줘요.
  const bubble = screen({ who: 'child', step: `아이 성향 테스트 · ${i + 1}/5`, text, images: [{ src: q.scene, alt: q.title }], choices: q.options.filter(o => o !== '잘 모르겠어.'), speak: text, emotion: 'curious' });
  document.body.classList.add('child-test');
  // 선택지: 번호 순서 그대로, 같은 크기. 고르면 바로 다음 문항으로.
  [...choicesBox.children].forEach((b, idx) => { b.onclick = null; b.replaceWith(b.cloneNode(true)); });
  [...choicesBox.children].forEach((b, idx) => b.addEventListener('click', () => answer(idx)));
  // 포코가 문제를 끝까지 읽는 동안에는 선택지를 잠가요(로봇이 말을 끝냈다고 알려 줄 때까지, 최대 8초).
  lockWhileRobotSays();
  const help = el('div', 'helpers'); help.id = 'helpers';
  const explain = button('무슨 뜻이야?', () => {
    let note = bubble.querySelector('.explain');
    if (!note) { note = el('p', 'explain'); bubble.append(note); }
    note.hidden = false;
    note.textContent = q.explain + (i === 4 ? '' : '') + ' ' + LAST_HELP;
    sendToRobot(q.explain, 'nod');
  });
  const other = button('다르게 말할래', () => {
    mode = 'free';
    choicesBox.hidden = true;
    form.hidden = false;
    input.placeholder = '네 말로 알려줘';
    input.value = '';
    input.disabled = false;
    syncSend();
    input.focus();
  });
  help.append(explain, other);
  $('#talk').append(help);
}
let freePicking = false;
async function submitFree(raw) {
  const text = raw.trim();
  if (!text || freePicking) return;
  const index = child.index;
  const q = QUESTIONS[index];
  freePicking = true;
  input.disabled = true;
  let pick = -1;
  try {
    const response = await fetch('/api/poco/child-pick', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ situation: q.text, said: text, options: q.options.slice(0, 3) }), signal: AbortSignal.timeout(7000) });
    if (response.ok) { const data = await response.json(); if (Number.isInteger(data.pick) && data.pick >= 0 && data.pick <= 3) pick = data.pick; }
  } catch {}
  if (pick < 0) pick = guessOption(text, q.options);
  freePicking = false;
  input.disabled = false;
  if (child.index !== index) return;
  answer(pick);
}
function answer(pick) {
  child.answers[child.index] = pick;
  if (child.index < QUESTIONS.length - 1) questionScreen(child.index + 1, ACKS[child.index % ACKS.length]);
  else finishChildTest();
}

function finishChildTest() {
  const result = classify(child.answers, child.name);
  child.result = result;
  mode = 'result';
  $('#helpers')?.remove();
  phase = 'CHILD_RESULT';
  handoff('parent', 'CHILD_TEST_END', () => analyzeThenResult(result));
}

// 로딩 화면(포코 로딩 + 한 줄 글)
function loadingOverlay(text) {
  const overlay = el('div');
  overlay.style.cssText = 'position:fixed;inset:0;z-index:60;display:grid;place-content:center;justify-items:center;gap:28px;background:#fbfcfe;';
  const face = document.createElement('poco-loading');
  face.style.width = 'min(34vw, 300px)';
  const label = el('p', null, text);
  label.style.cssText = 'margin:0;font-size:clamp(18px,2.2vw,26px);font-weight:600;color:#3a3f48;';
  overlay.append(face, label);
  document.body.append(overlay);
  face.restart?.();
  return overlay;
}
// 말을 보내고, 로봇이 다 말할 때까지(최대 12초, 최소 minMs) 기다려요. 말이 끝나기 전에 다음 말이 끼어들면 앞말이 끊겨요.
async function saySettled(text, emotion, minMs) {
  const started = Date.now();
  await sendToRobot(text, emotion);
  if (robotRoom()) { await waitRobotDone(lastRobotVersion, 12000); await new Promise(r => setTimeout(r, 250)); }
  const rest = minMs - (Date.now() - started);
  if (rest > 0) await new Promise(r => setTimeout(r, rest));
}
// 결과 분석 로딩: “결과를 분석하고 있어요.”를 다 말할 때까지 보여 주고, 결과지가 뜨면 바로 “결과가 나왔어요”를 말해요.
async function analyzeThenResult(result) {
  const overlay = loadingOverlay('결과를 분석하고 있어요···');
  await saySettled('결과를 분석하고 있어요.', 'thinking', 3200);
  overlay.remove();
  showChildResult(result);
  sendToRobot(result.display ? `아이의 유형은 ${result.display}이에요.` : `${result.name}의 성향은 조금 더 알아봐야 해요.`, 'happy');
}

// 유형 삽화(배경 없는 PNG): source/illustrations/child-1.png ~ child-8.png 를 넣으면 결과지에 나와요. 없으면 그림 칸을 비워요.
function heroArt(result) {
  const wrap = el('div', 'cr-art');
  if (!result.typeIndex) { wrap.hidden = true; return wrap; }
  const img = document.createElement('img');
  img.alt = '';
  img.addEventListener('error', () => { wrap.hidden = true; });
  img.src = `/poco-portfolio/test/illustrations/child-${result.typeIndex}.png`;
  wrap.append(img);
  return wrap;
}
const table2 = (headA, headB, rows) => {
  const table = el('table', 'cr-table');
  const head = el('tr'); head.append(el('th', null, headA), el('th', null, headB)); table.append(head);
  rows.forEach(([a, b]) => { const tr = el('tr'); tr.append(el('td', null, a), el('td', null, b)); table.append(tr); });
  return table;
};

function showChildResult(result) {
  mark(() => showChildResult(result));
  mode = 'result';
  phase = 'CHILD_RESULT';
  messages = [];
  setAudience('parent');
  $('#step').textContent = '아이 성향 결과';
  $('#talk').hidden = true;
  const sheet = $('#report');
  sheet.hidden = false;
  sheet.scrollTop = 0;
  const body = $('#report-body');
  body.className = 'cr';
  body.replaceChildren();
  const name = result.name;
  const rows = reasonRows(result);

  // 결과지: Figma ‘듀듀듀’ 프레임 배치(왼쪽 유형 카드 / 오른쪽 교육 방식·맞춤 교육 방향)
  sheet.classList.add('rs-mode');
  body.className = 'rs';
  const goals = Array.isArray(context?.goals) ? context.goals : [];
  const priority = context?.priority;
  const ordered = priority ? [priority, ...goals.filter(g => g !== priority)] : goals;
  const dirRows = [];
  ordered.forEach(goal => { const g = GOAL_ACTIVITY[goal]; if (g) dirRows.push([goal, g[1]]); });
  rows.forEach((row, i) => { const t = APPLY[row.id][result.answers[i]]; if (t) dirRows.push([row.axisName, t.replace(/\.$/, '')]); });
  const firstSentence = t => (String(t || '').match(/^.*?[요다]\./) || [''])[0];

  const art = heroArt(result); art.className = 'rs-art';
  const desc = el('div', 'rs-desc'); if (result.description.length) desc.append(el('p', null, result.description.join(' '))); // 한 문단으로 흘려 카드 안에 들어가게
  if (!result.description.length) desc.append(el('p', null, '아직 확인되지 않은 영역은 이후 활동에서 더 알아볼게요.'));
  const card = el('div', 'rs-card');
  card.append(art, el('p', 'rs-sub', result.card || ''), el('p', 'rs-type', result.display || ''), desc);

  const how = el('div', 'rs-how');
  const text = el('p', 'rs-text', result.activity ? `${name}의 성향에 맞춰, ${result.activity.replace(/^아이가 /, '')}` : (result.teach[0] || '')); // 디자인처럼 두 줄 안쪽으로
  const steps = el('div', 'rs-steps' + (result.steps.length > 4 ? ' many' : ''));
  result.steps.forEach((step, i) => { const item = el('span', 'rs-step'); item.append(el('b', null, String(i + 1).padStart(2, '0')), document.createTextNode(step)); steps.append(item); });
  how.append(el('p', 'rs-h', '포코는 이렇게 교육할게요.'), text, steps);

  const dir = el('div', 'rs-dir');
  const grid = el('div', 'rs-rows');
  dirRows.slice(0, 5).forEach(([label, value]) => { grid.append(el('b', null, label), el('span', null, value)); });
  dir.append(el('p', 'rs-h', `${name}에게 맞는 교육 방향`), grid);

  const over = el('section', 'rs-over cr'); over.hidden = true;
  const detail = el('div', 'cr-detail'); over.append(detail);
  const open = (label, build) => {
    detail.replaceChildren(); build(detail);
    // 닫기 버튼 대신, 내용 아래에 결과지 버튼 줄이 이어져요.
    over.hidden = false; requestAnimationFrame(() => sheet.scrollTo({ top: over.getBoundingClientRect().top - sheet.getBoundingClientRect().top + sheet.scrollTop, behavior: 'auto' }));
  };
  const toggle = (label, build) => { const b = button(label, () => open(label, build)); b.className = 'rs-btn'; return b; };

  const reasonBtn =
    toggle('해석 이유', box => {
      box.append(el('p', 'cr-label', '아이 성향 해석 근거'), el('h3', null, result.display ? `왜 ${topic(name)} ${result.display}일까요?` : `${name}의 응답은 이렇게 읽었어요`),
        el('p', null, `${name}가 다섯 가지 상황에서 직접 선택한 답을 바탕으로 성향과 교육 방식을 구성했어요.`));
      rows.forEach((row, i) => {
        const q = el('div', 'cr-why');
        q.append(el('p', 'cr-muted', `Q${row.n}. ${row.axisName}`), el('p', 'cr-quote', row.unknown ? '“잘 모르겠어.”' : `“${row.answer}”`),
          el('p', 'cr-arrow', `↘ ${INTERPRET[row.id][result.answers[i]]}`));
        const apply = APPLY[row.id][result.answers[i]];
        if (apply) q.append(el('p', null, apply));
        box.append(q);
      });
      if (result.display) {
        box.append(el('h3', null, '성향 유형의 결정'));
        const cards = el('div', 'cr-axes');
        ['C2', 'C3', 'C5'].forEach(id => {
          const [label, a, b] = AXIS_CARD[id];
          const v = result.axis[id];
          const c = el('div', 'cr-axis'); c.append(el('span', null, label), el('b', null, v === '활동' || v === '차분' || v === '집중' ? a : b)); cards.append(c);
        });
        box.append(cards, el('p', 'cr-typebig', `↓ ${result.display}`), el('p', 'cr-muted', result.card));
        box.append(el('p', 'cr-muted', '대표 유형은 시작 방식·감정 반응·주의 특성으로 결정하고, 활동 선호와 정서 회복은 세부 교육 방식에 반영해요. 포코 자체 분류 기준이며, 검증된 심리 진단이나 실제 행동 관찰 결과는 아니에요.'));
      }
      const linkRows = [];
      if (context?.direction) linkRows.push(['보호자 결과에서 확정된 지원 방향', context.direction]);
      if (context?.intervention) linkRows.push(['보호자 결과에서 확정된 개입 방식', context.intervention]);
      if (result.teaching) linkRows.push([`${name}의 성향에 맞춘 교육 방식`, result.teaching]);
      if (linkRows.length) {
        box.append(el('h3', null, '보호자님의 양육관과는 어떻게 연결되나요?'), table2('구분', '내용', linkRows));
        box.append(el('p', 'cr-muted', '두 결과는 다시 계산하지 않고 그대로 읽어요. 보호자 결과를 그대로 적용하면 아이가 시작하거나 다시 참여하기 어려울 때는, 순서·분량·선택 범위·도움을 조정해요.'));
      }
    });
  const evidBtn =
    toggle('연구 근거 보기', box => {
      box.append(el('h3', null, '포코 아이 성향 테스트의 연구 근거'),
        el('p', null, '포코는 아동의 기질을 연구하는 CBQ(Children’s Behavior Questionnaire)를 참고해 다섯 가지 상황형 질문을 구성했어요.'),
        el('p', null, '기존 기질 검사를 그대로 쓰는 것이 아니라, 아이가 직접 이해하고 응답할 수 있도록 일상적인 상황으로 다시 만든 방식이에요.'));
      box.append(el('h4', null, '1. 아동 기질 연구와 문항 설계'), table2('기질 연구 영역', '포코의 질문', DERIVE));
      let group = '', n = 0;
      EVIDENCE.forEach(item => {
        if (item.group !== group) { group = item.group; n += 1; if (n > 1 || group !== '기질 영역의 근거') box.append(el('h4', null, `${n}. ${group}`)); }
        const p = el('p'); const a = el('a', null, item.title); a.href = item.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; p.append(a);
        if (item.note) p.append(el('span', 'cr-muted', ' — ' + item.note));
        box.append(p);
      });
      box.append(el('h4', null, '연구 근거의 적용 범위'));
      EVIDENCE_NOTES.forEach(t => box.append(el('p', 'cr-muted', t)));
    });
  reasonBtn.classList.add('rs-b1'); evidBtn.classList.add('rs-b2');
  const done = button('완료하기', completeChildTest); done.className = 'rs-btn main rs-b3';
  const redo = button('다시 하기', () => { child.answers = []; handoff('child', 'CHILD_TEST_START', () => questionScreen(0)); }); redo.className = 'rs-btn rs-b0';

  // 첫 화면 아래(스크롤): 비율 때문에 줄였던 기존 결과지 내용을 빠짐없이 보여 줘요.
  const more = el('div', 'rs-more');
  const sec = title => { const box = el('section', 'rs-sec'); box.append(el('h3', null, title)); more.append(box); return box; };
  const planSec = sec('포코는 이렇게 교육할게요');
  if (result.head) planSec.append(el('h4', null, result.head));
  if (result.activity) planSec.append(el('p', null, `${name}의 시작 방식·감정 반응·주의 특성 응답을 고려해, ${result.activity} ${result.teaching}`));
  else result.teach.forEach(line => planSec.append(el('p', null, line)));
  if (result.steps.length) { const ol = el('ol', 'rs-steplist'); result.steps.forEach(step => ol.append(el('li', null, step))); planSec.append(ol); }
  const guide = guideRows(result.answers);
  if (guide.scenes.length) {
    const daily = sec(`${name}를 일상에서 이렇게 도와주세요`);
    daily.append(table2('장면', '이렇게 해 보세요', guide.scenes));
    if (guide.talk.length) { daily.append(el('h4', null, '이럴 땐 이렇게 말해 주세요'), table2('상황', '도움이 되는 말 · 줄이면 좋은 말', guide.talk.map(([when, good, avoid]) => [when, `도움이 되는 말: ${good}\n줄이면 좋은 말: ${avoid}`]))); }
    daily.append(el('p', 'rs-muted', '고른 답을 바탕으로 포코가 정리한 제안이에요. 진단이 아니고, 아이가 달라지는 모습을 보며 바꿔 가요.'));
  }
  const fullRows = [];
  rows.forEach((row, i) => { const t = APPLY[row.id][result.answers[i]]; if (t) fullRows.push([row.axisName, t]); });
  ordered.forEach((goal, i) => { const g = GOAL_ACTIVITY[goal]; if (g) fullRows.push([`학습 목표 · ${goal}${i === 0 ? ' (최우선)' : ''}`, `[${g[0]}] ${g[1]}`]); });
  if (fullRows.length) {
    const dirSec = sec(`${name}에게 맞춘 교육 방향`);
    dirSec.append(table2('교육 방향', '적용 방법', fullRows));
    if (ordered[0]) dirSec.append(el('p', 'rs-muted', `${name}의 응답과 보호자님이 고른 학습 목표(최우선: ${ordered[0]})를 함께 고려해요. 성취기준 코드는 2022 개정 교육과정 연결표를 따랐어요.`));
  }

  // 결과를 끝까지 본 뒤 맨 아래에서 안내 문구와 버튼을 만나요.
  const foot = el('div', 'rs-foot');
  foot.append(el('p', 'rs-note', NOTICE.replace(/(요\.) /g, '$1\n')), redo, reasonBtn, evidBtn, done);
  body.append(el('p', 'rs-name', `${name}의 성향`), el('p', 'rs-kind', '아이 성향 프로필'), card, how, el('div', 'rs-line'), dir,
    more, over, foot);
}

function completeChildTest() {
  const result = child.result;
  $('#report').classList.remove('rs-mode');
  const summary = { name: result.name, type: result.display || result.card, code: result.code, answers: result.answers, axis: result.axis, description: result.description.join(' '), teach: result.teach.join(' '), version: VERSION };
  context = { ...(context || {}), child: summary };
  try { sessionStorage.setItem('pocoChild', JSON.stringify(summary)); } catch {}
  $('#report').hidden = true;
  $('#talk').hidden = false;
  resetPlay();
  mode = 'llm';
  messages = [{ role: 'user', content: bootstrap }];
  // 첫 인사는 매번 같은 문장이라 모델을 부르지 않고 바로 보여 줘요(비용 0, 기다림 0). 다음 답부터 포코(모델)가 이어받아요.
  const greet = `${callName(result.name)}, 어서 와! 오늘 학교에서 뭘 배웠는지 말해줘!`;
  handoff('child', 'CHILD_RESULT', () => reveal({ text: greet, choices: ['덧셈이랑 뺄셈 배웠어'], notes: ['이 체험에서는 ‘덧셈과 뺄셈’ 대화만 할 수 있어요'], images: [], speech: { text: greet, emotion: 'happy' } }, 'STEP1_INPUT'));
}

// ── 시작과 처음부터 다시 ──
function start() {
  trail.length = 0;
  resetPlay();
  messages = [];
  phase = null;
  mode = 'start';
  $('#talk').hidden = false;
  $('#report').hidden = true;
  $('#handoff').hidden = true;
  log.replaceChildren();
  showNotice(context && context.type ? '' : '온보딩 결과 없이 시작해요. 결과를 반영하려면 온보딩을 마치고 결과 화면의 ‘진행하기’를 눌러 주세요.');
  startScreen();
}
$('#back').addEventListener('click', goBack);
// '처음으로'는 부모 온보딩 맨 처음으로 돌아가요(이 탭에 저장된 온보딩 결과·아이 결과는 지워요).
$('#restart').addEventListener('click', () => { try { sessionStorage.removeItem('pocoOnboarding'); sessionStorage.removeItem('pocoChild'); } catch {} location.href = '/poco-portfolio/test/'; });
start();

// ── 한글 고정 입력: 스탠바이미에 꽂은 키보드가 영어 상태여도 입력 칸에는 항상 한글(두벌식)로 써져요 ──
// 키보드가 이미 한글 상태면(조합 중 입력) 건드리지 않아요. 영어 글자는 들어가지 않고 항상 한글로 바뀌어요.
(() => {
  const KEY = { q: 'ㅂ', w: 'ㅈ', e: 'ㄷ', r: 'ㄱ', t: 'ㅅ', y: 'ㅛ', u: 'ㅕ', i: 'ㅑ', o: 'ㅐ', p: 'ㅔ', a: 'ㅁ', s: 'ㄴ', d: 'ㅇ', f: 'ㄹ', g: 'ㅎ', h: 'ㅗ', j: 'ㅓ', k: 'ㅏ', l: 'ㅣ', z: 'ㅋ', x: 'ㅌ', c: 'ㅊ', v: 'ㅍ', b: 'ㅠ', n: 'ㅜ', m: 'ㅡ', Q: 'ㅃ', W: 'ㅉ', E: 'ㄸ', R: 'ㄲ', T: 'ㅆ', O: 'ㅒ', P: 'ㅖ' };
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
  const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  const VV = { 'ㅗㅏ': 'ㅘ', 'ㅗㅐ': 'ㅙ', 'ㅗㅣ': 'ㅚ', 'ㅜㅓ': 'ㅝ', 'ㅜㅔ': 'ㅞ', 'ㅜㅣ': 'ㅟ', 'ㅡㅣ': 'ㅢ' };
  const CC = { 'ㄱㅅ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅎ': 'ㄶ', 'ㄹㄱ': 'ㄺ', 'ㄹㅁ': 'ㄻ', 'ㄹㅂ': 'ㄼ', 'ㄹㅅ': 'ㄽ', 'ㄹㅌ': 'ㄾ', 'ㄹㅍ': 'ㄿ', 'ㄹㅎ': 'ㅀ', 'ㅂㅅ': 'ㅄ' };
  const vowel = j => JUNG.includes(j);
  function assemble(jamos) {
    let out = '', c = '', v = '', f = [];
    const flush = () => {
      if (c && v) out += String.fromCharCode(0xAC00 + (CHO.indexOf(c) * 21 + JUNG.indexOf(v)) * 28 + JONG.indexOf(f.length === 2 ? CC[f.join('')] : (f[0] || '')));
      else out += c + v;
      c = ''; v = ''; f = [];
    };
    for (const j of jamos) {
      if (!vowel(j)) {
        if (c && v) {
          if (!f.length && JONG.includes(j)) f = [j];
          else if (f.length === 1 && CC[f[0] + j]) f = [f[0], j];
          else { flush(); c = j; }
        } else { if (c || v) flush(); c = j; }
      } else if (c && v && f.length) { const moved = f.pop(); flush(); c = moved; v = j; }
      else if (v && !f.length && VV[v + j]) v = VV[v + j];
      else if (c && !v) v = j;
      else { flush(); v = j; }
    }
    flush();
    return out;
  }
  let buf = [], start = 0, shown = 0, own = false;
  const reset = () => { buf = []; shown = 0; };
  function render() {
    const text = assemble(buf), value = input.value;
    input.value = value.slice(0, start) + text + value.slice(start + shown);
    shown = text.length;
    input.setSelectionRange(start + shown, start + shown);
    own = true; input.dispatchEvent(new Event('input', { bubbles: true })); own = false;
  }
  const toJamo = key => (typeof key === 'string' && key.length === 1 ? (KEY[key] || KEY[key.toLowerCase()] || '') : '');
  function typeJamo(jamo) {
    if (!buf.length || input.selectionStart !== start + shown) { reset(); start = input.selectionStart; input.setRangeText('', input.selectionStart, input.selectionEnd); }
    buf.push(jamo);
    render();
    // 앞 글자는 확정하고 마지막 글자만 조합 중으로 남겨요(지우기가 실제 한글 자판처럼 마지막 글자만 고치게).
    const text = assemble(buf);
    if (text.length > 1) {
      for (let k = 1; k < buf.length; k++) if (assemble(buf.slice(k)) === text.slice(-1)) { buf = buf.slice(k); start += text.length - 1; shown = 1; break; }
    }
  }
  input.addEventListener('keydown', e => {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) { reset(); return; }
    if (e.key === 'Backspace' && buf.length) { e.preventDefault(); buf.pop(); render(); if (!buf.length) reset(); return; }
    const jamo = toJamo(e.key);
    if (!jamo) { if (e.key !== 'Unidentified' && e.key !== 'Process' && e.key !== 'Shift' && e.key !== 'CapsLock') reset(); return; }
    e.preventDefault();
    typeJamo(jamo);
  });
  // TV 브라우저처럼 keydown 에 글자가 안 실려 오는 기기: 실제로 들어가려는 영어 글자를 가로채 한글로 바꿔요.
  input.addEventListener('beforeinput', e => {
    if (e.isComposing || e.inputType !== 'insertText') return;
    const jamos = [...(e.data || '')].map(toJamo);
    if (!jamos.length || jamos.some(j => !j)) return;
    e.preventDefault();
    jamos.forEach(typeJamo);
  });
  input.addEventListener('input', () => { if (!own) reset(); });
  for (const type of ['pointerdown', 'blur']) input.addEventListener(type, reset);
})();
