// 놀이 고정 시나리오: 학교 리포트(STEP1)까지만 AI가 하고, 놀이 편성(STEP2)부터 보호자 리포트(STEP5)까지는
// 모델을 부르지 않고 이 대본으로 답해요(비용 0). 아이에게는 왜 이 놀이인지 말하지 않아요.
// 편성 기준: ① 학교 리포트에서 뽑은 유형(6가지)·핵심어 ② 보호자 돌봄 유형(4가지) → 막힐 때 포코가 돕는 방식
// ③ 아이 성향(활동형·숙고형, 차분·민감) → 시작 선택지 순서·말투 ④ 최우선 학습 목표(9가지) → 마지막 ‘다음엔 어떻게?’ 질문과 리포트 연결.
// 그림 장면 문장은 고정이라 한 번 그린 그림을 저장소에서 다시 써요.

import s1 from './poco-stories-1.mjs';
import s2 from './poco-stories-2.mjs';
import s3 from './poco-stories-3.mjs';
import s4 from './poco-stories-4.mjs';
import m3a from './poco-stories-m3.mjs';
import m3b from './poco-stories-m3b.mjs';

const has = word => { const c = String(word).trim().slice(-1).charCodeAt(0); return c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : -1; };
const j = (word, pair) => { const f = has(word); const [a, b] = pair.split('/'); return word + (f > 0 ? a : b); }; // 받침 있으면 앞, 없으면 뒤
const eul = w => j(w, '을/를'), i_ = w => j(w, '이/가'), eun = w => j(w, '은/는');
const call = name => (has(name) > 0 ? name + '아' : has(name) === 0 ? name + '야' : name);

export const TYPES = ['math', 'korean', 'nature', 'art', 'body', 'life'];

// 1) 학교 리포트 유형별 놀이 대본은 poco-stories-1~4.mjs 에 있어요(6가지 + 세부 5가지 = 11개).
const S = { ...s1, ...s2, ...s3, ...s4 };
for (const [key, m3] of Object.entries({ ...m3a, ...m3b })) { S[key].m3 = m3; S[key].r3 = m3.after; }
// 정답이 늘 첫 번째 보기에 있지 않도록, 문제마다 보기 순서를 한 번 섞어 둬요(글자 수로 정한 고정 순서라 매번 같아요).
function shuffleBeat(b) {
  let seed = [...b.q].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const idx = b.opts.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i -= 1) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  b.opts = idx.map(i => b.opts[i]); b.bad = idx.map(i => b.bad[i]); b.ok = idx.indexOf(b.ok);
}
for (const sc of Object.values(S)) { [].concat(sc.b2).forEach(shuffleBeat); sc.m3.rounds.forEach(shuffleBeat); shuffleBeat(sc.b4); }

// 1-1) 범위가 넓은 유형의 세부 놀이: 핵심어에 맞는 놀이를 골라요(없으면 기본 놀이).
const VARIANT = {
  math: [['math_clock', /시계|시각|시간|몇 ?시/], ['math_shape', /도형|모양|세모|네모|동그라미|삼각형|사각형/]],
  korean: [['korean_letter', /받아쓰기|글자|낱말|단어|받침|자음|모음|한글|쓰기|일기|편지/]],
  nature: [['nature_bug', /곤충|벌레|개미|나비|무당|동물|생물|애벌레|거미|달팽이/], ['nature_weather', /날씨|^비$|비가|눈이|^눈$|바람|구름|계절|봄|여름|가을|겨울|더위|추위|장마/]],
};
const scenarioOf = play => S[(VARIANT[play.type] || []).find(([, re]) => re.test(play.keyword))?.[0] || play.type];

// 2) 보호자 돌봄 유형 → 막혔을 때(‘포코 도와줘’) 포코가 돕는 방식. 결과지의 구체적 개입 방식과 같은 결.
const CARE = {
  E: { name: '다정한 동행자형', help: '괜찮아, 어려울 수 있어. 포코가 옆에 있을게.', how: '먼저 마음을 알아주고 이유를 짧게 나눴어요' },
  A: { name: '성장 길잡이형', help: '좋아, 같이 해 보자. 이번엔 네 방법대로 한 번 더 해 볼까?', how: '방법을 바꿔 볼 기회를 주고 아이가 직접 고르게 했어요' },
  B: { name: '든든한 울타리형', help: '좋아, 힌트 하나만 줄게.', how: '힌트를 하나만 주고 아이가 다시 시도하도록 기다렸어요' },
  D: { name: '방향 안내자형', help: '좋아, 다음에 할 일 하나만 알려 줄게.', how: '다음에 할 행동 한 가지를 짧고 차분하게 안내했어요' },
};
const careOf = ctx => { const t = `${ctx?.type || ''} ${ctx?.description || ''}`; return Object.keys(CARE).find(k => t.includes(CARE[k].name)) || 'E'; };

// 3) 아이 성향 → 시작 선택지 순서와 말투
const TEMPER = { active: ['실천 탐험가형', '열린 모험가형', '열정 도전자형', '생생 탐험가형'], sensitive: ['열정 도전자형', '생생 탐험가형', '곰곰 도전자형', '섬세 탐색가형'] };
const temperOf = ctx => { const t = String(ctx?.child?.type || ''); return { active: TEMPER.active.some(n => t.includes(n)) || !t, sensitive: TEMPER.sensitive.some(n => t.includes(n)) }; };

// 4) 최우선 학습 목표 → 마지막 ‘다음엔 어떻게?’ 질문
const GOAL = {
  '자기 이해·표현': ['‘{t}’ 놀이를 해내고 나니 기분이 어때? 그 기분을 어떻게 말해 볼래?', ['“나 이거 잘했어!”라고 말할래', '그림으로 기분을 그릴래', '가족한테 자랑할래']],
  '경청·대화': ['‘{t}’ 놀이에서 있었던 일을 친구에게 들려준다면, 어떻게 말해 볼래?', ['처음부터 차례대로 말할래', '제일 재밌던 걸 먼저 말할래', '친구가 궁금해하게 물어볼래']],
  '배려·관계': ['‘{t}’ 놀이를 친구가 어려워하면 어떻게 도와줄래?', ['괜찮냐고 물어볼래', '내 것을 나눠 줄래', '같이 하자고 할래']],
  '협력': ['‘{t}’ 놀이를 친구랑 같이 한다면 일을 어떻게 나눠 볼래?', ['역할을 나눠 맡을래', '번갈아 가며 할래', '같이 정해 볼래']],
  '상상·창작': ['‘{t}’ 놀이를 다음엔 어떻게 바꿔서 만들어 볼래?', ['새 인물을 넣을래', '다른 장소로 바꿀래', '끝을 바꿔 볼래']],
  '표현·공유': ['오늘 한 ‘{t}’ 놀이를 누구에게 어떻게 소개해 볼래?', ['엄마 아빠한테 말로 할래', '그림으로 보여 줄래', '친구한테 알려 줄래']],
  '생활 습관': ['‘{t}’ 놀이가 끝났어. 쓴 물건과 자리는 무엇부터 정리해 볼래?', ['쓴 물건 제자리에 둘래', '손부터 씻을래', '다음 할 일 정할래']],
  '글 읽기': ['‘{t}’ 이야기를 한 번 더 읽는다면 어떻게 읽어 볼래?', ['소리 내어 읽을래', '그림부터 볼래', '끝까지 읽고 이야기할래']],
  '생활 속 수학': ['‘{t}’ 놀이에서처럼 집에서도 세어 볼 수 있을까? 어디서 세어 볼래?', ['시계에서 찾을래', '간식 개수를 셀래', '계단 수를 셀래']],
};

// 놀이 내용과 직접 이어져야 하는 두 목표(생활 속 수학, 글 읽기)는 놀이마다 질문과 선택지를 따로 둬요.
const GOALX = {
  '생활 속 수학': {
    math: ['‘{t}’ 놀이에서 쓴 계산, 집에서도 해 볼 수 있을까? 어디서 해 볼래?', ['심부름 가서 물건 값 더해 볼래', '저금통 동전을 세어 볼래', '과일 개수를 나눠 볼래']],
    math_clock: ['‘{t}’ 놀이에서 본 시계, 집에서도 찾아볼 수 있을까? 언제 읽어 볼래?', ['일어나는 시각 읽어 볼래', '밥 먹는 시각을 적어 볼래', '자러 가는 시각을 정해 볼래']],
    math_shape: ['‘{t}’ 놀이에서 찾은 모양, 집에서도 찾아볼 수 있을까? 어디서 찾아볼래?', ['창문이랑 문 모양을 찾을래', '과자 모양을 살펴볼래', '접시랑 컵 모양을 찾을래']],
    korean: ['‘{t}’ 놀이처럼 순서를 세어 볼 수 있을까? 어디서 순서를 찾아볼래?', ['줄 서는 순서를 말해 볼래', '하루 일을 순서대로 말할래', '책 쪽수를 순서대로 세어 볼래']],
    korean_letter: ['‘{t}’ 놀이에서 본 글자, 집에서도 세어 볼 수 있을까? 어디서 세어 볼래?', ['간판 글자 수를 세어 볼래', '내 이름 글자 수를 세어 볼래', '책 제목 글자를 세어 볼래']],
    nature: ['‘{t}’ 놀이에서 본 씨앗, 집에서도 세어 볼 수 있을까? 무엇을 세어 볼래?', ['과일 속 씨앗을 세어 볼래', '화분 잎 수를 세어 볼래', '매일 키가 얼마나 컸나 재어 볼래']],
    nature_bug: ['‘{t}’ 놀이에서 센 다리 수, 집에서도 세어 볼 수 있을까? 무엇을 세어 볼래?', ['의자 다리 수를 세어 볼래', '내 손가락 발가락을 세어 볼래', '장난감 동물 다리를 세어 볼래']],
    nature_weather: ['‘{t}’ 놀이에서 본 날씨, 집에서도 세어 볼 수 있을까? 어떻게 기록해 볼래?', ['이번 주 맑은 날을 세어 볼래', '비 온 날을 표로 그려 볼래', '아침 온도를 적어 볼래']],
    art: ['‘{t}’ 놀이에서 쓴 색, 집에서도 세어 볼 수 있을까? 무엇을 세어 볼래?', ['크레파스 색깔 수를 세어 볼래', '내 옷 색깔을 모아 볼래', '같은 색끼리 나눠 볼래']],
    body: ['‘{t}’ 놀이에서 한 동작, 집에서도 세어 볼 수 있을까? 무엇을 세어 볼래?', ['줄넘기 횟수를 세어 볼래', '숨이 가쁠 때 맥박을 세어 볼래', '계단을 몇 개 올랐나 세어 볼래']],
    life: ['‘{t}’ 놀이처럼 친구와 나눌 때 수를 세어 볼 수 있을까? 무엇을 나눠 볼래?', ['간식을 똑같이 나눠 볼래', '장난감을 몇 개씩 나눌지 세어 볼래', '스티커를 공평하게 나눠 볼래']],
  },
  '글 읽기': {
    math: ['‘{t}’ 놀이에 나온 문장을 한 번 더 읽는다면 어떻게 읽어 볼래?', ['가게 이름을 크게 읽어 볼래', '숫자와 낱말을 같이 읽을래', '가격표를 소리 내어 읽을래']],
    math_clock: ['‘{t}’ 놀이에 나온 말을 한 번 더 읽는다면 어떻게 읽어 볼래?', ['시각을 소리 내어 읽을래', '시계 이야기를 처음부터 읽을래', '모르는 낱말에 밑줄 칠래']],
    math_shape: ['‘{t}’ 놀이에 나온 말을 한 번 더 읽는다면 어떻게 읽어 볼래?', ['모양 이름을 소리 내어 읽을래', '성 이야기를 처음부터 읽을래', '모르는 낱말에 밑줄 칠래']],
    korean: ['‘{t}’ 이야기를 한 번 더 읽는다면 어떻게 읽어 볼래?', ['소리 내어 읽을래', '그림부터 보고 읽을래', '끝까지 읽고 이야기할래']],
    korean_letter: ['‘{t}’ 놀이에 나온 글자와 낱말을 한 번 더 읽는다면 어떻게 읽어 볼래?', ['글자를 또박또박 읽을래', '낱말을 이어서 읽을래', '내가 만든 낱말을 읽을래']],
    nature: ['‘{t}’ 놀이에 나온 이야기를 한 번 더 읽는다면 어떻게 읽어 볼래?', ['씨앗 관찰 글을 읽을래', '그림부터 보고 읽을래', '읽고 나서 화분을 살펴볼래']],
    nature_bug: ['‘{t}’ 놀이에 나온 곤충 이야기를 한 번 더 읽는다면 어떻게 읽어 볼래?', ['곤충 도감을 찾아 읽을래', '그림부터 보고 읽을래', '읽고 나서 곤충을 찾아볼래']],
    nature_weather: ['‘{t}’ 놀이에 나온 날씨 이야기를 한 번 더 읽는다면 어떻게 읽어 볼래?', ['날씨 안내문을 읽을래', '그림부터 보고 읽을래', '읽고 나서 하늘을 올려다볼래']],
    art: ['‘{t}’ 놀이에 나온 이야기를 한 번 더 읽는다면 어떻게 읽어 볼래?', ['색 이름을 소리 내어 읽을래', '그림부터 보고 읽을래', '읽고 나서 그림을 그려 볼래']],
    body: ['‘{t}’ 놀이에 나온 이야기를 한 번 더 읽는다면 어떻게 읽어 볼래?', ['경기 규칙을 소리 내어 읽을래', '그림부터 보고 읽을래', '읽고 나서 동작을 해 볼래']],
    life: ['‘{t}’ 놀이에 나온 이야기를 한 번 더 읽는다면 어떻게 읽어 볼래?', ['소리 내어 읽을래', '친구 마음 말부터 찾아 읽을래', '읽고 나서 이야기해 볼래']],
  },
};

// 학교 리포트 표시가 없을 때(예: 새로고침) 아이가 한 말로 유형을 골라요.
const WORDS = [
  ['math', /덧셈|뺄셈|더하기|빼기|숫자|수 ?세|세기|곱셈|구구|시계|시각|길이|도형|모양|삼각|사각|동그라|규칙|분류|그래프|돈|가게|수학/],
  ['korean', /받아쓰기|글자|낱말|단어|문장|읽기|책|동화|이야기|시를|동시|일기|편지|국어|한글|자음|모음|발표/],
  ['nature', /식물|씨앗|꽃|나무|곤충|동물|벌레|개미|나비|날씨|비|눈|봄|여름|가을|겨울|계절|바다|하늘|자연|관찰|실험|우리 ?동네/],
  ['art', /그림|색칠|색종이|만들기|미술|물감|크레파스|찰흙|접기|꾸미기|작품|오리기|붙이기/],
  ['body', /체육|줄넘기|달리기|공놀이|피구|축구|노래|음악|리코더|악기|박자|리듬|율동|춤|체조|몸/],
];
export function classify(text) {
  const s = String(text || '');
  for (const [type, re] of WORDS) { const m = s.match(re); if (m) return { type, keyword: m[0] }; }
  return { type: 'life', keyword: '' };
}

const clean = s => String(s || '').replace(/[[\]|<>`*#]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);
export function playOf(payload) {
  const p = payload?.context?.play;
  if (p && TYPES.includes(p.type)) return { type: p.type, keyword: clean(p.keyword) || S[p.type].kw };
  const users = (payload?.messages || []).filter(m => m.role === 'user').map(m => String(m.content)).join(' ');
  const c = classify(users);
  return { type: c.type, keyword: clean(c.keyword) || S[c.type].kw };
}

// 학교 리포트(STEP1_REPORT) 응답 끝의 숨은 표시 [[PLAY:유형|핵심어]]를 떼어 내요.
export function takePlayMark(text) {
  let play = null;
  const out = String(text || '').replace(/\[\[\s*PLAY\s*:\s*([a-z]+)\s*\|\s*([^\]]{0,24})\]\]/gi, (_, type, kw) => {
    const t = String(type).toLowerCase();
    if (TYPES.includes(t)) play = { type: t, keyword: clean(kw) || S[t].kw };
    return '';
  }).replace(/\n{3,}/g, '\n\n').trim();
  return { text: out, play };
}

// 미리 그려 둘 장면(같은 문장이면 저장된 그림을 다시 써요)
const scenesOf = sc => [...sc.roles.map(r => r[2]), sc.b1.scene, ...sc.b1.opts.map(o => o[2]), ...[].concat(sc.b2).map(v => v.doneScene), sc.m3.scene, ...sc.m3.rounds.map(r => r.scene).filter(Boolean), sc.finish[2]];
export const PLAY_SCENES = [...new Set(Object.values(S).flatMap(scenesOf))];
export const playScenesOf = type => (S[type] ? [...new Set(scenesOf(S[type]))] : []);

const plain = text => text.replace(/\*\*|[#|`]/g, '').replace(/\s+/g, ' ').trim();
function reply(text, { options = [], notes = [], scenes = [], phase, illustration = '', board = null, emotion = 'happy', play, speak = true } = {}) {
  const spoken = plain(text).split(/(?<=[.!?])\s/).slice(0, 2).join(' ').slice(0, 170);
  return { text, choices: options, notes, images: [], illustration, board, choiceScenes: scenes, phase, play, speech: speak ? { text: spoken, emotion } : null };
}

// 표정·무응답 신호 규칙(제스처_반응_규칙.md): 놀이 중에는 이야기를 끊지 않고 같은 장면의 선택지를 바꿔요.
// 신호를 아이에게 그대로 말하지 않아요(“표정이 슬퍼 보여” 대신 “조금 쉬어 갈까?”).
// 신호는 성격별로 나눠요: 헷갈림(쉽게) · 지루함/싫음(바꾸거나 건너뛰기) · 속상함(마음 받아 주고 쉬기) · 무응답(포코가 골라 주기) · 자리 비움(다시 부르기).
const KIND = { confused: 'confused', unsure_play: 'confused', odd_response: 'confused', bored: 'bored', reject_pick: 'bored', sad: 'upset', frustrated: 'upset', idle: 'idle', away: 'away' };
const STAGE1 = {
  confused: ['혹시 잘 모르겠어? 포코가 조금 쉽게 바꿔 볼게.', 'easy'],
  bored: ['그럼 이번엔 이렇게 해 볼까?', 'skip'],
  upset: ['괜찮아, 천천히 해도 돼.', 'rest'],
  idle: ['천천히 골라도 돼. 포코가 골라 줄 수도 있어.', 'pick'],
  away: ['어디 갔다 왔어? 우리 다시 해 볼까?', 'easy'],
};
// 같은 놀이에서 신호가 쌓이면 한 단계씩: 1번째 성격별 조정 → 2번째 포코가 같이 하기 → 3번째 짧게 마무리.
const META = { together: '포코랑 같이 할래', skip: '다음 장면으로 갈래', pick: '포코가 골라 줘', rest: '쉬어 갈래' };
const META_ACK = { [META.together]: '좋아, 포코랑 같이 해냈어!', [META.skip]: '좋아, 다음 장면으로 가 보자!', [META.pick]: '좋아, 포코가 골라 볼게. 이걸로 해 보자!' };
// 대화 기록에 남은 신호(“(아이 반응 신호: …)”)를 성격별로 세요.
const SIGNAL_WORDS = [['positive', /웃거나|끄덕/], ['confused', /헷갈|어렵|특이|어려워해/], ['bored', /지루|마음에 들지/], ['upset', /시무룩|답답/], ['idle', /응답이 없/], ['away', /벗어나/]];
// 같은 놀이에서 쌓인 단계: 부정 반응마다 +1, 그 뒤에 웃거나 끄덕이면 -1(다시 괜찮아진 것으로 봐요). 자리 비움은 세지 않아요.
function levelOf(msgs) {
  let level = 0;
  for (const m of msgs) {
    if (m.role !== 'user' || !String(m.content).startsWith('(아이 반응')) continue;
    const k = kindOfText(String(m.content));
    if (k === 'positive') level = Math.max(0, level - 1); else if (k !== 'away') level += 1;
  }
  return level;
}
const positivesOf = msgs => msgs.filter(m => m.role === 'user' && /^\(아이 반응 신호: (웃거나|끄덕)/.test(String(m.content))).length;
const kindOfText = t => (SIGNAL_WORDS.find(([, re]) => re.test(t)) || ['confused'])[0];
const isRest = s => /쉬고 싶|쉬어 갈|쉴래|잠깐 쉬/.test(s);
const isBack = s => s === '이제 할래';
const isYes = s => /맞|응|네|좋|진행|그래|웅|ㅇㅇ|yes|오케|할래|해볼래|해 볼래/i.test(s) && !/아니|아냐|다시|틀|안 ?맞|싫/.test(s);

const ENERGY = [['⚡ 힘이 넘쳐!', 'high'], ['🙂 평소랑 비슷해', 'normal'], ['😴 조금 피곤해', 'low']];

function intro(sc, play, again) {
  // 놀이 이름 다음에 무엇을 하는 놀이인지 한 문장으로 알려 주고, 역할을 고르게 해요.
  const hook = sc.intro(play.keyword).replace(/\s*어떤 역할을 해 볼래\?$/, '');
  return reply(again ? `그럼 이 중에서 다시 골라 볼까? ${sc.about} 어떤 역할이 좋아?` : `${hook} ${sc.about} 어떤 역할을 해 볼래?`, { options: sc.roles.map(r => r[0]), notes: sc.roles.map(r => r[1]), scenes: sc.roles.map(r => r[2]), phase: 'STEP2_INTEREST', play });
}

// 지금까지의 진행 상태(고른 역할, 놀이 답)를 대화 기록에서 읽어요.
// 문제 장면(2번째·4번째)에서 틀린 보기를 누르면 진행으로 세지 않고, 힌트와 함께 같은 장면을 다시 보여 줘요.
const b1Index = (sc, a) => Math.max(0, sc.b1.opts.findIndex(o => o[0] === a));
const variant = (sc, answers) => (Array.isArray(sc.b2) ? sc.b2[b1Index(sc, answers[0])] || sc.b2[0] : sc.b2);
const RN = sc => sc.m3.rounds.length; // 놀이 가운데 미니게임 판 수
const beatOf = (sc, step, answers) => (step === 1 ? variant(sc, answers) : step >= 2 && step <= RN(sc) + 1 ? sc.m3.rounds[step - 2] : step === RN(sc) + 2 ? sc.b4 : null);
function stateOf(sc, users) {
  let roleAt = -1, role = 0;
  users.forEach((u, i) => { const r = sc.roles.findIndex(([label]) => u.includes(label)); if (r >= 0) { roleAt = i; role = r; } });
  const after = roleAt >= 0 ? users.slice(roleAt + 1) : users.slice(-1);
  const acts = after.filter(u => !isRest(u) && !isBack(u)).slice(1); // 첫 번째는 미리보기의 ‘시작하기’
  const answers = [], wrongSet = {};
  let wrong = null;
  for (const u of acts) {
    const step = answers.length, b = beatOf(sc, step, answers);
    if (b) {
      const i = b.opts.indexOf(u);
      if (i >= 0 && i !== b.ok) { (wrongSet[step] ||= []); if (!wrongSet[step].includes(i)) wrongSet[step].push(i); wrong = { step, i }; continue; }
    }
    answers.push(u); wrong = null;
  }
  return { role, answers, wrong, wrongSet };
}

function turn(n, ctx) {
  const { sc, play, name, care, temper, goal, answers, role, wrong, wrongSet = {}, preface = '', adjust = '' } = ctx;
  const pre = preface ? preface + ' ' : '';
  // adjust: 'easy' → 쉬운 말로 바꾸고, 'rest' → 쉬어 가기, 'together' → 포코랑 같이(최대 선택지 수 유지).
  const tune = (options, notes) => {
    if (!adjust) return { options, notes };
    if (adjust === 'together') return { options: [META.together, META.skip, META.rest], notes: [] };
    const extra = { rest: [META.rest, '잠깐 쉬었다 해요'], skip: [META.skip, '이 장면은 넘어가요'], pick: [META.pick, '포코가 대신 골라 줘요'], easy: null }[adjust];
    if (!extra) return { options, notes };
    return { options: [...options.slice(0, 3), extra[0]], notes: [] };
  };
  const roleName = sc.roles[role][0];
  const at = b1Index(sc, answers[0]);
  if (n === 1) {
    const t = tune(sc.b1.opts.map(o => o[0]), []);
    const pace = temper.active ? '' : ' 천천히 생각해 보고 골라도 돼.';
    return reply(`${pre}${preface ? '' : `${call(name)}, 첫 번째 미션이야! `}${sc.b1.q}${pace}`, { options: t.options, notes: t.notes, phase: 'STEP4_ACTIVITY', illustration: sc.b1.scene, play });
  }
  const V = variant(sc, answers);
  if (n === 2) {
    const redo = wrong && wrong.step === 1;
    if (redo) {
      let left = V.opts.filter((_, i) => !(wrongSet[1] || []).includes(i)); if (left.length < 2) left = V.opts;
      return reply(`${V.bad[wrong.i]} ${V.hint} 다시 골라 볼까?`, { options: left, phase: 'STEP4_ACTIVITY', play, emotion: 'curious' });
    }
    const lead = preface ? '' : answers[0] && sc.b1.opts[at][0] === answers[0] ? `${sc.b1.opts[at][1]} ` : '좋아, 잘했어! ';
    const t = tune(adjust ? [...V.opts, '포코 도와줘'] : [...V.opts], []);
    return reply(`${pre}${lead}${V.q}`, { options: t.options, notes: [], phase: 'STEP4_ACTIVITY', illustration: sc.b1.opts[at][2], play, emotion: 'curious' });
  }
  const R = RN(sc);
  if (n >= 3 && n <= R + 2) {
    const k = n - 3, rd = sc.m3.rounds[k];
    if (wrong && wrong.step === n - 1) {
      let left = rd.opts.filter((_, i) => !(wrongSet[n - 1] || []).includes(i)); if (left.length < 2) left = rd.opts;
      return reply(`${rd.bad[wrong.i]} ${rd.hint} 다시 골라 볼까?`, { options: left, phase: 'STEP4_ACTIVITY', play, emotion: 'curious' });
    }
    // 앞 단계를 맞힌 뒤의 반응(점수줄 포함)을 먼저 보여 주고, 이어서 이번 문제를 내요.
    const asked = answers[n - 2] === '포코 도와줘';
    const prev = k === 0 ? V.done : sc.m3.rounds[k - 1].good;
    const help = asked ? `${CARE[care].help} ${(k === 0 ? V.hint : sc.m3.rounds[k - 1].hint)} ` : '';
    const lead = k === 0 ? `${prev}\n\n**${sc.m3.title}**\n${sc.m3.intro}\n\n` : `${prev}\n\n`;
    const t = tune(adjust ? [...rd.opts, '포코 도와줘'] : [...rd.opts], []);
    return reply(`${pre}${help}${lead}${rd.q}`, { options: t.options, notes: [], phase: 'STEP4_ACTIVITY', illustration: k === 0 ? sc.m3.scene : rd.scene || '', play, emotion: 'curious' });
  }
  if (n === R + 3) {
    const redo = wrong && wrong.step === R + 2;
    if (redo) {
      let left = sc.b4.opts.filter((_, i) => !(wrongSet[R + 2] || []).includes(i)); if (left.length < 2) left = sc.b4.opts;
      return reply(`${sc.b4.bad[wrong.i]} ${sc.b4.hint} 다시 골라 볼까?`, { options: left, phase: 'STEP4_ACTIVITY', play, emotion: 'curious' });
    }
    const t = tune(sc.b4.opts, []);
    return reply(`${pre}${sc.m3.rounds[R - 1].good}\n\n${sc.r3}\n\n**우리가 발견한 것**\n${sc.b4.facts}\n\n${sc.b4.q}`, { options: t.options, phase: 'STEP4_ACTIVITY', play });
  }
  if (n === R + 4) {
    const [q0, opts] = (GOALX[goal] && GOALX[goal][Object.keys(S).find(k => S[k] === sc)]) || GOAL[goal] || GOAL['자기 이해·표현'];
    const q = q0.replace(/\{t\}/g, sc.topic || sc.title);
    const lively = (ctx.positives || 0) >= 2 ? '신나게 하고 있으니까, 마지막 도전 질문이야! ' : '';
    return reply(`${pre}${sc.b4.done} 거의 다 왔어, ${roleName}! ${lively}${q}`, { options: tune(opts, []).options, phase: 'STEP4_ACTIVITY', play });
  }
  const [cheer, did, scene] = sc.finish, who = `${roleName}${has(roleName) > 0 ? '이' : '가'}`;
  const learn = `**오늘 알게 된 것**: ${sc.learn}`;
  if (ctx.early) return reply(`## 오늘은 여기까지!\n${call(name)}, ${who} 되어 끝까지 함께해 줘서 정말 고마워. 🏅\n\n${learn}`, { phase: 'STEP4_FINISH', illustration: scene, play, emotion: 'happy' });
  const smiled = (ctx.positives || 0) >= 2 ? ' 내내 웃으면서 해서 포코도 정말 신났어!' : '';
  const t2 = answers[1] || '', retried = Object.values(wrongSet).reduce((x, l) => x + l.length, 0);
  const praise = t2 === '포코 도와줘' ? '막혔을 때 포코한테 도와 달라고 말한 게 정말 멋졌어!' : retried ? '틀려도 힌트를 보고 다시 도전한 게 정말 멋졌어!' : '끝까지 스스로 생각해서 해결한 게 정말 멋졌어!';
  return reply(`## ${cheer}\n${eun(name)} **${roleName}** 역할로 ${did}. ${sc.end}\n${praise}${smiled} 🏅 **${sc.title}**\n\n${learn}`, { phase: 'STEP4_FINISH', illustration: scene, play, emotion: 'happy' });
}

function reactionsOf(raw) {
  const signals = raw.filter(m => m.role === 'user' && String(m.content).startsWith('(아이 반응')).map(m => kindOfText(String(m.content)));
  const count = k => signals.filter(x => x === k).length;
  const early = raw.some(m => m.role === 'assistant' && String(m.content).includes('오늘은 여기까지만 해도 충분해'));
  const neg = signals.filter(x => x !== 'positive' && x !== 'away').length;
  return { total: signals.filter(x => x !== 'positive').length, neg, positive: count('positive'), confused: count('confused'), bored: count('bored'), upset: count('upset'), idle: count('idle'), away: count('away'), early };
}
function parentReport(sc, play, payload, users) {
  const ctx = payload.context || {};
  const r = reactionsOf(Array.isArray(payload.messages) ? payload.messages : []);
  const seen = [r.confused && `헷갈려하는 반응 ${r.confused}번`, r.bored && `흥미가 떨어진 반응 ${r.bored}번`, r.upset && `속상하거나 답답해하는 반응 ${r.upset}번`, r.idle && `오래 응답이 없던 순간 ${r.idle}번`, r.away && `화면에서 벗어난 순간 ${r.away}번`].filter(Boolean);
  const done = [r.confused && '선택지를 쉽게 바꾸거나 먼저 시범을 보이고', r.bored && '다른 선택지를 주거나 다음 장면으로 넘어가고', r.upset && '마음을 먼저 받아 주며 쉬어 가기를 권하고', r.idle && '대신 골라 주며'].filter(Boolean);
  const name = String(ctx?.child?.name || '아이').slice(0, 12);
  const { role, answers, wrongSet } = stateOf(sc, users);
  const care = careOf(ctx);
  const goal = ctx.priority && GOAL[ctx.priority] ? ctx.priority : '';
  const db = payload.__db;
  const std = db?.standards?.[sc.std];
  const raw = i => (answers[i] || '').replace(/^\(놀이판\)\s*/, '').slice(0, 40);
  const pick = (i, fallback) => (answers[i] ? `“${raw(i)}”` : fallback);
  // 따옴표 뒤 조사는 따옴표 안 마지막 글자 받침에 맞춰요(“물을 줄래”를).
  const pickEul = (i, fallback) => (answers[i] ? `“${raw(i)}”${has(raw(i)) > 0 ? '을' : '를'}` : fallback);
  const helped = answers[1] === '포코 도와줘';
  const retries = Object.values(wrongSet).reduce((x, l) => x + l.length, 0), R = RN(sc);
  const firstSelf = answers[0] && answers[0] !== '포코가 먼저 보여 줘';
  const lines = [
    '## 오늘의 활동 리포트', '',
    '**한눈에 보기**', '',
    `- **좋은 포인트**: ${firstSelf ? `${pickEul(0)} 골라 스스로 먼저 시작했어요.` : '포코의 시범을 보고 차근차근 따라 해 보았어요.'}`,
    `- **발전할 방향**: ${retries ? '틀린 뒤에도 힌트를 보고 다시 도전했어요. 이 끈기를 칭찬해 주고, 다음엔 힌트 없이 한 번 더 해 보게 해 주세요.' : '고른 방법의 이유를 한 문장으로 말해 보는 연습을 이어 가요.'}`,
    `- **살펴볼 점**: ${helped ? '막힌 장면에서 도움을 요청했어요. 도움을 청하는 것도 좋은 방법이라고 말해 주세요.' : '막힌 장면에서 혼자 다시 시도했어요. 어려울 때 도움을 청해도 된다는 것도 함께 알려 주세요.'}`,
    `- **아이가 관심 가진 것**: 오늘 배운 ‘${play.keyword}’, 그리고 놀이 속 ‘${sc.roles[role][0]}’ 역할`, '',
    '### ① 학교 활동과의 연결', '',
    '| 구분 | 내용 |', '| --- | --- |',
    `| 오늘 배운 것 | ${play.keyword} |`,
    std ? `| 성취기준 | ${std.code} ${std.official_statement} |` : '',
    `| 놀이 장면 | ${sc.scene} |`,
    goal ? `| 최우선 학습 목표 | ‘${goal}’ — 마지막 장면에서 오늘 배운 것을 생활에 써 보는 질문으로 이어 갔어요 |` : '', '',
    '### ② 포코가 도운 순간', '',
    `- **${CARE[care].name}** 보호자님의 돌봄 방향에 맞춰, 막힌 장면에서 ${CARE[care].how}.`,
    `- ${helped ? '아이가 “포코 도와줘”를 고른 순간 바로 곁에서 함께 해 보고, 아이가 다시 이어 가게 했어요.' : '아이가 혼자 해결하는 동안 끼어들지 않고 기다렸어요.'}`, '',
    '### ③ 아이가 배운 것', '',
    '| 구분 | 기록 |', '| --- | --- |',
    `| 시작할 때 고른 것 | ${pick(0, '기록 없음')} |`,
    `| 문제 장면에서 고른 것 | ${pick(1, '기록 없음')}${retries ? ` (다시 도전 ${retries}번)` : ''} |`,
    answers[2] ? `| ${sc.m3.title} | ${answers.slice(2, R + 2).filter(Boolean).join(' · ')} |` : '',
    answers[R + 2] ? `| 발견한 규칙 고르기 | ${pick(R + 2)} |` : '',
    answers[R + 3] ? `| 다음에 해 볼 방법 | ${pick(R + 3)} |` : '',
    `| 알게 된 것 | ${sc.learn.replace(/!$/, '')} |`, '',
    '### ④ 아이의 생각과 성장 포인트 (포코의 해석)', '',
    `- ${pickEul(0, '시작 방법을')} 골랐어요 → 자기 방법을 정하고 움직이는 모습이 보여요 → 다음에도 시작 방법은 아이가 고르게 해 주세요.`,
    `- ${pickEul(1, '막힌 장면의 방법을')} 골랐어요 → ${helped ? '어려울 때 도움을 청할 줄 아는 모습이에요' : retries ? '틀려도 다시 도전하는 모습이에요' : '스스로 생각해 해결하는 모습이에요'} → 그 행동 자체를 구체적으로 칭찬해 주세요.`,
    `- 앞으로 키워 볼 점: 한 번의 놀이로 단정할 수는 없지만, 고른 방법을 말로 설명해 보는 경험을 늘려 가면 좋아요.`, '',
    '### ⑤ 놀이 중 반응과 조정', '',
    r.positive ? `- 놀이 중 웃거나 고개를 끄덕인 순간이 ${r.positive}번 있었어요${r.positive > r.neg ? '. 이 놀이 방식이 잘 맞았던 것 같아요. 다음에도 비슷한 놀이로 이어 가 보세요.' : '. 어려운 순간 뒤에도 다시 즐겁게 돌아왔어요.'}` : '',
    r.total ? `- 놀이 중 ${seen.join(', ')}이 있었어요. 포코는 ${done.join(', ') || '같은 장면을 다시 천천히 보여 주며'} 이야기를 이어 갔어요.` : '- 놀이 내내 큰 머뭇거림 없이 스스로 이어 갔어요.',
    r.early ? '- 반응이 이어져서 놀이를 억지로 끌지 않고 짧게 마무리했어요. 다음엔 놀이를 짧게 나누고 중간에 쉬는 시간을 넣어 보세요.' : r.total >= 2 ? '- 같은 놀이에서 반응이 두 번 이상 있었어요. 어려운 장면에서는 보호자님이 먼저 한 번 보여 주면 도움이 돼요.' : '',
    '',
    '### ⑥ 집에서 이어 가기', '',
    `- ${sc.home}`,
  ];
  return reply(lines.filter(l => l !== '').join('\n').replace(/\n(#{2,3} )/g, '\n\n$1').replace(/(\| --- \|[^\n]*\n(?:\|[^\n]*\n?)*)/g, '$1\n'), { phase: 'STEP5_PARENT_REPORT', play, speak: false });
}

// 고정 대본으로 답할 차례면 응답을, 아니면 null(→ AI)을 돌려줘요.
export function scriptedReply(payload, db) {
  const phase = payload.phase || '';
  const raw = Array.isArray(payload.messages) ? payload.messages : [];
  const users = raw.filter(m => m.role === 'user').map(m => String(m.content || '').trim()).filter(u => !u.startsWith('(아이 반응'));
  const last = users.at(-1) || '';
  // 학교 리포트가 화면에 떠 있는 상태에서 ‘맞아’를 누르면, AI가 단계 표시를 빠뜨렸어도(STEP1_INPUT) 놀이로 넘어가요.
  const lastBot = String(raw.filter(m => m.role === 'assistant').at(-1)?.content || '');
  const reportShown = phase === 'STEP1_REPORT' || (/^STEP1/.test(phase) && /오늘 (학교에서 )?배운 내용|배운 게 맞아|이 내용으로/.test(lastBot));
  const confirmReport = reportShown && !payload.signal && !payload.event && isYes(last);
  const scripted = /^STEP(2|3|4)/.test(phase) || payload.event === 'PARENT_REPORT' || confirmReport;
  if (!scripted) return null;
  const play = playOf(payload);
  const sc = scenarioOf(play);
  if (payload.event === 'PARENT_REPORT') return parentReport(sc, play, { ...payload, __db: db }, users);
  if (confirmReport) {
    const who = String(payload.context?.child?.name || '친구').slice(0, 12);
    return reply(`${call(who)}, 오늘 몸은 어때?`, { options: ENERGY.map(e => e[0]), phase: 'STEP2_ENERGY', play, emotion: 'curious' });
  }
  if (phase === 'STEP2_ENERGY') {
    // 몸 상태를 고르면 놀이 고르기로 넘어가요. 값은 놀이 기록에 남겨요(high/normal/low).
    const picked = ENERGY.find(e => last.includes(e[0].replace(/^\S+\s/, '')));
    return intro(sc, { ...play, energy: picked ? picked[1] : 'normal' });
  }

  const ctx = payload.context || {};
  const name = String(ctx?.child?.name || '친구').slice(0, 12);
  const base = { sc, play, name, care: careOf(ctx), temper: temperOf(ctx), goal: ctx.priority, positives: positivesOf(raw) };

  if (phase === 'STEP2_INTEREST' || phase === 'STEP2_ENERGY' || phase === 'STEP2_EXPERIENCE') {
    if (isRest(last)) return reply('좋아, 잠깐 쉬었다 하자. 준비되면 눌러 줘!', { options: ['이제 할래'], phase: 'STEP2_INTEREST', play, emotion: 'curious' });
    const pickSignals = raw.filter(m => m.role === 'user' && /놀이 고르기를 어려워|마음에 들지 않는/.test(String(m.content))).length;
    if ((payload.signal === 'unsure_pick' || payload.signal === 'reject_pick') && pickSignals >= 2) {
      // 두 번째부터는 포코가 하나를 골라 제안해요(고르기 부담 덜기).
      const [label, note, scene] = sc.roles[0];
      return reply(`그럼 포코가 하나 골라 볼게! 오늘은 **${label}** 어때?`, { options: [label, '쉬고 싶어'], notes: [note, '잠깐 쉬었다가 해요'], scenes: [scene], phase: 'STEP2_INTEREST', play, emotion: 'curious' });
    }
    if (payload.signal === 'unsure_pick' || payload.signal === 'reject_pick') {
      const order = [...sc.roles.slice(1), sc.roles[0]];
      const rest = ['쉬고 싶어', '잠깐 쉬었다가 해요', ''];
      const list = payload.signal === 'reject_pick' ? [rest, ...order.slice(0, 2)] : [...order.slice(0, 3), rest];
      return reply(payload.signal === 'reject_pick' ? '그럼 이런 건 어때? 쉬고 싶으면 쉬어도 돼.' : '이런 역할은 어때? 혹시 쉬고 싶으면 말해 줘.', { options: list.map(r => r[0]), notes: list.map(r => r[1]), scenes: list.map(r => r[2]).filter(Boolean), phase: 'STEP2_INTEREST', play, emotion: 'curious' });
    }
    if (payload.signal || isBack(last)) return intro(sc, play, true);
    const found = sc.roles.findIndex(([label]) => last.includes(label));
    const role = found >= 0 ? found : 0;
    const [label, , scene] = sc.roles[role];
    const t = temperOf(ctx);
    return reply(`${eun(name)} 오늘 **${label}**! ${sc.preview} 미션을 하나씩 해결하면 다음 장면이 열려! ${t.active ? '준비됐으면 바로 시작해 볼까?' : '어떻게 할지 천천히 생각하면서 시작해 볼까?'}`, { options: ['시작하기', '다른 활동 선택'], notes: ['역할을 맡아 출발해요', '다른 역할을 다시 골라요'], phase: 'STEP3_PREVIEW', illustration: scene, play });
  }
  if (phase === 'STEP3_PREVIEW') {
    if (/다른/.test(last) || payload.signal === 'reject_pick') return intro(sc, play, true);
    if (payload.signal) return reply(`${STAGE1[KIND[payload.signal] || 'confused'][0]}`, { options: ['시작하기', '다른 활동 선택'], phase: 'STEP3_PREVIEW', play, emotion: 'curious' });
    if (isRest(last)) return reply('좋아, 잠깐 쉬었다 하자. 준비되면 눌러 줘!', { options: ['시작하기'], phase: 'STEP3_PREVIEW', play, emotion: 'curious' });
    const { role } = stateOf(sc, users);
    return turn(1, { ...base, role, answers: [] });
  }
  // STEP4_ACTIVITY / STEP4_FINISH
  const { role, answers, wrong, wrongSet } = stateOf(sc, users);
  if (phase === 'STEP4_FINISH') return turn(RN(sc) + 5, { ...base, role, answers, wrongSet });
  if (isRest(last)) return reply('좋아, 잠깐 쉬었다 하자. 준비되면 눌러 줘!', { options: ['이제 할래'], phase: 'STEP4_ACTIVITY', play, emotion: 'curious' });
  if (isBack(last)) return turn(Math.min(answers.length + 1, RN(sc) + 4), { ...base, role, answers, wrongSet, preface: '좋아, 다시 해 보자!' });
  if (payload.signal) {
    // 특이한 답은 그 답을 진행으로 세지 않고 같은 장면을 다시 보여 줘요.
    const done = payload.signal === 'odd_response' ? answers.slice(0, -1) : answers;
    const kind = KIND[payload.signal] || 'confused';
    // 이번 놀이(역할을 고른 뒤)에 쌓인 신호 수. 자리 비움은 단계를 올리지 않아요.
    const since = (() => { let at = 0; raw.forEach((m, i) => { if (m.role === 'user' && sc.roles.some(([label]) => String(m.content).includes(label))) at = i; }); return raw.slice(at); })();
    const level = levelOf(since) + (payload.signal === 'odd_response' ? 1 : 0);
    if (kind !== 'away' && level >= 3) return turn(RN(sc) + 5, { ...base, role, answers: done, wrongSet, early: true });
    if (kind !== 'away' && level === 2) return turn(Math.min(done.length + 1, RN(sc) + 4), { ...base, role, answers: done, wrongSet, preface: kind === 'idle' ? '포코가 같이 할게! 하나만 골라 줘.' : '포코가 같이 할게!', adjust: 'together' });
    const [preface, adjust] = STAGE1[kind];
    return turn(Math.min(done.length + 1, RN(sc) + 4), { ...base, role, answers: done, wrongSet, preface, adjust });
  }
  const ack = META_ACK[last] || '';
  const preface = [ack, payload.mood === 'positive' ? '좋아, 신나 보여!' : ''].filter(Boolean).join(' ');
  return turn(Math.min(answers.length + 1, RN(sc) + 5), { ...base, role, answers, wrong, wrongSet, preface });
}
