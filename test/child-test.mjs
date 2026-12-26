// 포코 아이 성향 테스트(poco_child_scenario_5_v2). 문항·선택지·분류·문구는 모두 플러그인 규칙(child_temperament.md)의 고정 값이에요.
// 모델을 부르지 않으니 기다림 없이 바로 이어져요.
export const VERSION = 'poco_child_scenario_5_v2';
const UNKNOWN = '잘 모르겠어.';

export const QUESTIONS = [
  { id: 'C1', scene: '/poco-portfolio/test/poco-scenes/q1.jpg', title: '신나는 쉬는 시간', text: '쉬는 시간이야! 친구들이랑 마음껏 놀 수 있어. 너라면 어떻게 놀 것 같아?',
    options: ['앉아서 블록이나 보드게임을 할래.', '앉아서도 놀고, 뛰어다니면서도 놀래.', '술래잡기처럼 뛰어다니며 놀래.', UNKNOWN],
    explain: '가만히 앉아서 하는 놀이랑 몸을 움직이는 놀이 중에, 너는 어떻게 놀고 싶을지 골라 줘.' },
  { id: 'C2', scene: '/poco-portfolio/test/poco-scenes/q2.jpg', title: '내 마음대로 만드는 블록 집', text: '블록으로 네가 살고 싶은 집을 만들어도 된대! 너라면 맨 먼저 뭘 할 것 같아?',
    options: ['블록부터 쌓아보면서 생각할래.', '어떤 집을 만들지 잠깐 생각하고 쌓을래.', '무엇부터 쌓을지 정하고 시작할래.', UNKNOWN],
    explain: '먼저 만들어보면서 생각할지, 만들기 전에 어떤 집을 만들지 생각할지 묻는 거야.' },
  { id: 'C3', scene: '/poco-portfolio/test/poco-scenes/q3.jpg', title: '우르르 무너진 블록 집', text: '네가 블록 집을 거의 다 만들었어. 그런데 지붕을 올리다가 우르르 무너졌어! 너라면 얼마나 화가 날 것 같아?',
    options: ['별로 화나지 않을 것 같아.', '조금 화날 것 같아.', '많이 화날 것 같아.', UNKNOWN],
    explain: '열심히 만든 게 무너진 상황이야. 그때 네 마음이 얼마나 화날 것 같은지 골라 줘.' },
  { id: 'C4', scene: '/poco-portfolio/test/poco-scenes/q4.jpg', title: '비가 와서 못 가는 놀이터', text: '놀이터에 가려는데 비가 와서 오늘은 못 간대. 만약 속상해졌다면, 마음이 다시 괜찮아지기까지 얼마나 걸릴 것 같아?',
    options: ['금방 괜찮아질 것 같아.', '조금 지나면 괜찮아질 것 같아.', '한참 지나야 괜찮아질 것 같아.', UNKNOWN],
    explain: '속상한 마음이 줄어서 다시 다른 걸 하거나 이야기할 수 있게 되는 데 얼마나 걸릴 것 같은지 묻는 거야.' },
  { id: 'C5', scene: '/poco-portfolio/test/poco-scenes/q5.jpg', title: '숙제하는데 들리는 친구들 이야기', text: '학교가 끝나고 교실에서 숙제를 하고 있어. 옆자리 친구들이 큰 소리로 이야기하네. 너라면 어떻게 할 것 같아?',
    options: ['말소리가 들려도 숙제를 계속할 것 같아.', '친구들을 잠깐 봤다가 다시 숙제할 것 같아.', '친구들 쪽에 자꾸 눈이 가서 숙제를 멈출 것 같아.', UNKNOWN],
    explain: '옆에서 친구들이 이야기할 때, 네가 숙제를 계속할지 잠깐 멈출지 생각해 봐.' },
];
export const ACKS = ['그렇구나!', '알려줘서 고마워!', '좋아, 잘 들었어!', '응, 알겠어!'];
export const LAST_HELP = '아직 잘 모르겠으면 마지막 답을 골라도 돼.';
export const RETRY = '이 이야기에서는 어떤 답이 너랑 가장 비슷해?';
export const NAME_ASK = '안녕! 나는 포코야. 너는 이름이 뭐야?';
export const NAME_RETRY = '포코가 뭐라고 불러주면 좋을까?';

const hasFinal = text => { const c = text.charCodeAt(text.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 !== 0; };
export const callName = name => (/[가-힣]$/.test(name) ? name + (hasFinal(name) ? '아' : '야') : name);
export const topic = name => name + (/[가-힣]$/.test(name) ? (hasFinal(name) ? '은' : '는') : '는');
export const greeting = name => `${/[가-힣]$/.test(name) ? callName(name) + ',' : '안녕, ' + name + '!'} 만나서 반가워! 내가 들려주는 이야기를 듣고, 너라면 어떨 것 같은지 골라 줘. 정답은 없어!`.replace('안녕, ' + name + '!,', '안녕, ' + name + '!');

export function extractName(raw) {
  const text = String(raw || '').trim();
  if (!text) return '';
  if (/(말하고\s*싶지|싫어|비밀|안\s*알려)/.test(text)) return '친구';
  let name = text.replace(/^(내\s*)?이름(은|이)?\s*/, '').replace(/^나는\s*/, '').replace(/(이?라고\s*(해|불러)\s*\S*|이?야|이?에요|입니다|이?예요)\s*[.!?]*$/, '').replace(/[.!?~\s]+$/g, '').trim();
  if (!/^[가-힣A-Za-z]{1,10}$/.test(name)) return '';
  return name;
}

// 자유 응답 → 선택지(번호나 의미가 분명할 때만)
export function matchOption(raw, options) {
  const text = String(raw || '').trim();
  const num = text.match(/^[①-④1-4]\s*번?$/);
  if (num) return '①②③④'.indexOf(text[0]) >= 0 ? '①②③④'.indexOf(text[0]) : Number(text[0]) - 1;
  const bigrams = s => { const t = s.replace(/[^가-힣]/g, ''); const set = new Set(); for (let i = 0; i < t.length - 1; i += 1) set.add(t.slice(i, i + 2)); return set; };
  const mine = bigrams(text);
  const scores = options.map(option => { let n = 0; for (const g of bigrams(option)) if (mine.has(g)) n += 1; return n; });
  const best = Math.max(...scores);
  return best >= 2 && scores.filter(s => s === best).length === 1 ? scores.indexOf(best) : -1;
}

// ── 분류 (규칙 10~11절) ──
const AXIS = {
  C1: ['한자리 활동 선택', '앉는 활동과 움직이는 활동 모두 선택', '움직이는 활동 선택', '미확인'],
  C2: ['활동', '숙고', '숙고', '미확인'],
  C3: ['차분', '차분', '민감', '미확인'],
  C4: ['빠른 회복 예상', '시간이 조금 필요할 것으로 예상', '시간이 더 필요할 것으로 예상', '미확인'],
  C5: ['집중', '집중', '주변반응', '미확인'],
};
export const AXIS_NAME = { C1: '활동 선호', C2: '시작 방식', C3: '감정 반응', C4: '회복', C5: '주의 특성' };
const TYPES = {
  '활동·차분·집중': { card: '직접 해보며 답을 찾는 탐험가', name: '실천 탐험가형', head: '실험하며 발견하기',
    activity: '아이가 하나의 대상을 직접 조작하고, 조건을 바꿔 다시 시험하는 실험 활동으로 구성해요.', steps: ['첫 시도', '조건 하나 변경', '결과 비교', '발견 설명'],
    teaching: '시도한 결과를 나란히 남겨 비교하게 하고, 무엇을 바꾸었을 때 결과가 달라졌는지 아이가 찾아 설명하도록 도와요.' },
  '활동·차분·주변반응': { card: '주변에 반응하며 나아가는 모험가', name: '열린 모험가형', head: '여러 단서를 모아 답 찾기',
    activity: '하나의 목표에 연결된 탐색 장소나 과제 2~3개를 고르게 하고, 발견을 모으는 활동으로 구성해요.', steps: ['탐색 장소 선택', '발견 하나 기록', '다른 장소 탐색', '발견 묶어 설명'],
    teaching: '아이의 관심이 옮겨가는 경로를 목표 안의 탐색에 활용해요. 발견한 내용을 한 화면에 모으고, 공통점이나 차이를 찾아 결론을 만들도록 도와요.' },
  '활동·민감·집중': { card: '마음을 담아 시도하는 도전자', name: '열정 도전자형', head: '한 작품을 고쳐 완성하기',
    activity: '아이가 만든 하나의 결과물을 유지하며, 수정 전후를 확인하는 활동으로 구성해요.', steps: ['만들기', '결과 확인', '바꿀 부분 선택', '수정', '전후 비교'],
    teaching: '잘 안 됐다고 처음부터 모두 다시 하게 하지 않아요. 유지할 부분과 바꿀 부분을 함께 찾고, 수정이 결과에 어떤 영향을 주었는지 확인하게 해요.' },
  '활동·민감·주변반응': { card: '경험을 생생하게 느끼는 탐험가', name: '생생 탐험가형', head: '작은 완성을 연결하기',
    activity: '전체 결과물을 구성하는 작은 과제를 하나씩 완성하고, 마지막에 합치는 활동으로 구성해요.', steps: ['작은 과제 해결', '결과 보관', '다음 과제 해결', '전체 결과 완성'],
    teaching: '각 과제가 전체 목표에서 어떤 역할을 하는지 보여 줘요. 어려운 부분은 필요한 도움으로 해결하고, 이미 완성한 결과를 활용해 다음 과제에 참여하도록 도와요.' },
  '숙고·차분·집중': { card: '생각을 차곡차곡 쌓는 설계자', name: '차근차근 설계자형', head: '계획을 세워 검증하기',
    activity: '아이의 예상과 설계를 먼저 기록하고, 실행 결과로 검증하는 활동으로 구성해요.', steps: ['예상', '설계', '실행', '예상과 비교', '설계 수정'],
    teaching: '아이가 선택한 이유를 먼저 기록해요. 결과가 예상과 달라도 바로 정답을 알려 주지 않고, 어떤 부분을 다시 확인해야 할지 찾도록 도와요.' },
  '숙고·차분·주변반응': { card: '주변을 살피며 방법을 생각하는 탐색가', name: '생각 탐색가형', head: '경로를 골라 해결하기',
    activity: '목표까지 가는 과정을 그림 지도로 보여 주고, 아이가 조사할 순서를 고르는 활동으로 구성해요.', steps: ['목표 확인', '탐색 순서 선택', '단계별 조사', '지도에 기록', '전체 정리'],
    teaching: '아이의 탐색 순서를 존중하면서 현재 위치와 다음 단계를 표시해요. 마지막에는 각 단계의 발견이 최종 판단에 어떻게 연결됐는지 정리해요.' },
  '숙고·민감·집중': { card: '곰곰이 생각하며 시도하는 도전자', name: '곰곰 도전자형', head: '방법을 비교해 자기 계획 만들기',
    activity: '방법이 다른 예시 2개를 먼저 살펴보고, 아이가 사용할 방법을 선택하거나 조합해 설계하는 활동으로 구성해요.', steps: ['예시 비교', '내 방법 선택', '실행', '결과 확인', '계획 조정'],
    teaching: '예시를 그대로 따라야 한다고 요구하지 않아요. 각 방법의 차이를 찾아 자기 선택의 이유를 설명하게 하고, 어려운 부분은 선택한 계획 안에서 함께 수정해요.' },
  '숙고·민감·주변반응': { card: '생각과 느낌으로 자기 길을 찾는 탐색가', name: '섬세 탐색가형', head: '함께 익힌 방법을 혼자 써보기',
    activity: '첫 과제에서 사용할 방법을 함께 확인하고, 다음의 비슷한 과제에서 아이가 직접 적용하는 활동으로 구성해요.', steps: ['방법 함께 확인', '첫 과제 수행', '비슷한 과제 직접 시도', '사용한 방법 설명'],
    teaching: '아이에게 먼저 할 수 있는 부분을 맡기고 필요한 부분에만 도움을 드려요. 다음 과제에서는 같은 도움을 자동으로 반복하지 않고, 아이가 방법을 떠올려 사용할 기회를 줘요.' },
};
const SENTENCE = {
  C2: { 활동: '먼저 시도하며 방법을 찾아가는 쪽에 가까워요.', 숙고: '시작 전에 방법이나 순서를 생각하는 쪽에 가까워요.' },
  C3: { 차분: '뜻대로 되지 않을 때도 크게 화나지 않을 것으로 생각했어요.', 민감: '뜻대로 되지 않을 때 답답함을 크게 느낄 수 있어요.' },
  C5: { 집중: '주변 자극이 있어도 하던 일에 집중하려는 모습이 보여요.', 주변반응: '주변 자극에 따라 관심과 활동의 흐름이 달라질 수 있어요.' },
};
const C5_SECOND = '주변에 잠깐 관심을 보인 뒤 다시 집중할 것으로 생각했어요.';

export function classify(answers, name) {
  const idx = answers.map(a => (a == null ? 3 : a));
  const axis = Object.fromEntries(QUESTIONS.map((q, i) => [q.id, AXIS[q.id][idx[i]]]));
  const confirmed = ['C2', 'C3', 'C5'].filter(id => axis[id] !== '미확인');
  const code = confirmed.length === 3 ? `${axis.C2}·${axis.C3}·${axis.C5}` : '';
  const type = TYPES[code] || null;
  let sentences = [];
  if (axis.C2 !== '미확인') sentences.push(SENTENCE.C2[axis.C2]);
  if (axis.C3 !== '미확인') sentences.push(SENTENCE.C3[axis.C3]);
  if (axis.C5 !== '미확인') sentences.push(idx[4] === 1 ? C5_SECOND : SENTENCE.C5[axis.C5]);
  let card, display;
  if (type) { card = type.card; display = type.name; }
  else if (confirmed.length === 0) { card = '성향 추가 확인 필요'; display = ''; }
  else { card = `지금까지 알아본 ${name}의 모습`; display = ''; }
  const teach = [];
  if (type) {
    teach.push(`${name}의 시작 방식·감정 반응·주의 특성 응답을 고려해, ${type.activity}`);
    teach.push(`진행은 ${type.steps.join(' → ')} 순서로 이어져요. ${type.teaching}`);
  } else {
    teach.push('확인된 응답만으로 활동 구조를 정하고, 실제 활동에서 아이의 이해와 수행을 보며 조정해요.');
  }
  const extra = [];
  if (idx[0] === 0) extra.push('같은 화면 안에서 관찰·비교·조작하는 구성을 후보로 써요');
  if (idx[0] === 1) extra.push('관찰과 이동·배치 과정을 섞어 구성해요');
  if (idx[0] === 2) extra.push('화면 속 대상을 옮기고 모으고 분류하는 구성을 후보로 써요');
  if (idx[1] === 1) extra.push('시작 전에 무엇을 할지 잠깐 생각하는 시간을 드려요');
  if (idx[1] === 2) extra.push('시작 전에 방법이나 순서를 정하는 과정을 드려요');
  if (idx[3] === 1 || idx[3] === 2) extra.push('속상함을 표현하면 쉬거나 다시 참여할 방법을 고르게 해요');
  if (idx[4] === 1) extra.push('주변에 눈이 가더라도 돌아올 수 있게 목표와 진행 상태를 화면에 남겨 둬요');
  if (extra.length) teach.push(`세부 응답은 이렇게 반영해요. ${extra.join(', ')}.`);
  return { name, code, typeIndex: type ? Object.keys(TYPES).indexOf(code) + 1 : 0, axis, extra, activity: type ? type.activity : '', teaching: type ? type.teaching : '', card, display, description: sentences, teach, steps: type ? type.steps : [], head: type ? type.head : '', answers: idx,
    unconfirmed: Object.keys(axis).filter(id => axis[id] === '미확인') };
}

export function reasonRows(result) {
  return QUESTIONS.map((q, i) => {
    const pick = result.answers[i];
    return { n: i + 1, id: q.id, title: q.title, answer: q.options[pick], axisName: AXIS_NAME[q.id], axisValue: AXIS[q.id][pick], unknown: pick === 3 };
  });
}

export const NOTICE = 'CBQ의 기질 영역을 참고해 만든 포코의 성향 탐색이에요. 상상한 상황에서 고른 답을 바탕으로 작성했으며, 실제 모습과 다를 수 있어요. 이후 활동에서 알아가는 모습을 함께 반영해요.';

export const EVIDENCE = [
  { group: '기질 영역의 근거', title: 'Rothbart 외(2001) · Investigations of Temperament at Three to Seven Years: The Children’s Behavior Questionnaire', url: 'https://doi.org/10.1111/1467-8624.00355' },
  { group: '기질 영역의 근거', title: '임지영·배윤진(2015) · 한국판 Rothbart 유아용 기질 척도(CBQ)의 타당화', url: 'https://kjhe.or.kr/_PR/view/?aidx=4984&bidx=392' },
  { group: '기질 영역의 근거', title: 'CBQ 개발팀의 영역 정의(Bowdoin College)', url: 'https://research.bowdoin.edu/rothbart-temperament-questionnaires/instrument-descriptions/the-childrens-behavior-questionnaire/' },
  { group: '아동 직접 응답 형식의 참고 자료', title: 'Measelle 외(1998) · Assessing Young Children’s Views of Their Academic, Social, and Emotional Lives: An Evaluation of the Self-Perception Scales of the Berkeley Puppet Interview', url: 'https://doi.org/10.1111/j.1467-8624.1998.tb06177.x', note: '아동에게 구체적인 내용을 보여 주고 직접 응답을 받는 면담 방식의 참고 자료예요.' },
  { group: '아동 직접 응답 형식의 참고 자료', title: 'Tetens 외(2025) · Measuring child perspectives: ethical and methodological considerations on the development and validation of a self-report questionnaire for children aged 5–10', url: 'https://doi.org/10.1080/1350293X.2025.2578690', note: '쉬운 문장과 시각 자료를 쓰는 질문 설계의 참고 자료예요.' },
  { group: '교육 방식의 참고 자료', title: '미국 IES·WWC(2007) · Organizing Instruction and Study to Improve Student Learning', url: 'https://ies.ed.gov/ncee/wwc/PracticeGuide/1', note: '경험과 개념을 연결하고 이유를 설명하게 하는 교육 원칙을 참고했어요.' },
  { group: '교육 방식의 참고 자료', title: '영국 EEF · Scaffolding', url: 'https://educationendowmentfoundation.org.uk/early-years/high-quality-interactions/scaffolding', note: '실제 수행에 맞춰 필요한 도움을 제공하는 원칙을 참고했어요.' },
  { group: '교육 방식의 참고 자료', title: '영국 EEF · Promoting pupil independence through scaffolding', url: 'https://educationendowmentfoundation.org.uk/news/what-goes-up-must-come-down-promoting-pupil-independence-through-scaffolding/', note: '스스로 수행할 수 있게 되면 도움을 줄이는 원칙을 참고했어요.' },
];
export const EVIDENCE_NOTES = [
  'CBQ는 보호자 보고형 척도예요. 포코는 기질 영역을 참고해 아이가 가상 상황에서 예상 반응을 고르는 문항을 새로 구성했어요. 문항은 논문 문항의 번역이 아니에요.',
  '가상 상황에서의 선택은 실제 행동 관찰과 구분해요. 8개 유형명, 분류 기준, 활동 구조, 부모 결과와의 조정 규칙은 포코 자체 설계예요.',
  '위 자료들이 포코의 5문항이나 설명 방식을 검증했다는 뜻은 아니에요. 문항의 신뢰도와 타당도, 유형별 교육 효과는 별도로 확인해야 해요.',
];

// 문항별 ‘해석’ 문장(고정 문구)과 ‘포코의 반영’(규칙 13절). 규칙에 반영이 정해진 응답만 반영 문장이 있어요.
export const INTERPRET = {
  C1: ['앉아서 하는 놀이를 고른 답이에요.', '앉는 놀이와 움직이는 놀이를 모두 고른 답이에요.', '움직이는 놀이를 고른 답이에요.', '해석에서 제외했어요.'],
  C2: ['먼저 시도하며 방법을 찾아가는 쪽에 가까워요.', '시작 전에 방법이나 순서를 생각하는 쪽에 가까워요.', '시작 전에 방법이나 순서를 생각하는 쪽에 가까워요.', '해석에서 제외했어요.'],
  C3: ['뜻대로 되지 않을 때도 크게 화나지 않을 것으로 생각했어요.', '뜻대로 되지 않을 때도 크게 화나지 않을 것으로 생각했어요.', '뜻대로 되지 않을 때 답답함을 크게 느낄 수 있어요.', '해석에서 제외했어요.'],
  C4: ['마음이 금방 가라앉을 것으로 예상했어요.', '마음이 가라앉는 데 시간이 조금 필요할 것으로 예상했어요.', '마음이 가라앉는 데 시간이 더 필요할 것으로 예상했어요.', '해석에서 제외했어요.'],
  C5: ['주변 자극이 있어도 하던 일에 집중하려는 모습이 보여요.', '주변에 잠깐 관심을 보인 뒤 다시 집중할 것으로 생각했어요.', '주변 자극에 따라 관심과 활동의 흐름이 달라질 수 있어요.', '해석에서 제외했어요.'],
};
export const APPLY = {
  C1: ['같은 화면 안에서 관찰·비교·조작하는 구성을 후보로 써요.', '관찰과 이동·배치 과정을 섞어 구성해요.', '화면 속 대상을 옮기고 모으고 분류하는 구성을 후보로 써요.', ''],
  C2: ['', '시작 전에 무엇을 할지 잠깐 생각하는 과정을 드려요.', '시작 전에 방법이나 순서를 정하는 과정을 드려요.', ''],
  C3: ['', '', '', ''],
  C4: ['회복이 빠를 것으로 예상한 응답을 설명에 반영해요.', '속상함을 표현하면 쉬거나 다시 참여할 방법을 고르게 해요.', '속상함을 표현하면 쉬거나 다시 참여할 방법을 고르게 해요.', ''],
  C5: ['', '다시 돌아올 수 있도록 목표와 진행 상태를 화면에 남겨요.', '', ''],
};
export const AXIS_CARD = { C2: ['시작 방식', '활동형', '숙고형'], C3: ['감정 반응', '차분형', '민감형'], C5: ['주의 특성', '집중형', '주변반응형'] };
// 문항 도출(규칙 19절)
export const DERIVE = [
  ['활동 수준', '쉬는 시간에 어떤 놀이를 할까?'],
  ['행동을 시작하는 방식', '블록 집을 만들 때 무엇부터 할까?'],
  ['화·좌절', '블록 집이 무너지면 얼마나 화가 날까?'],
  ['감정이 가라앉는 속도', '속상한 마음이 언제쯤 괜찮아질까?'],
  ['주의 집중', '주변에서 친구들이 떠들면 어떻게 할까?'],
];
// 보호자가 고른 학습 목표 ↔ 교육과정(poco_parenting_onboarding_design.md 연결표)
export const GOAL_ACTIVITY = {
  '자기 이해·표현': ['2슬01-02', '좋아하는 도구를 골라 그 이유를 말해요.'],
  '경청·대화': ['2국01-03', '활동에서 알아낸 점을 번갈아 이야기해요.'],
  '배려·관계': ['2바01-03', '함께 쓰는 재료를 어떤 순서로 쓸지 의논해요.'],
  '협력': ['2바04-03', '함께 할 일의 역할을 정하고 결과를 합쳐요.'],
  '상상·창작': ['2슬04-02', '상상한 도구나 장면을 원하는 재료로 만들어 봐요.'],
  '표현·공유': ['2즐04-03', '작품을 두고 짧은 전시나 발표를 해 봐요. 아이가 동의할 때만 해요.'],
  '생활 습관': ['2바01-01', '준비·사용·정리 순서를 확인하고 실천해요.'],
  '글 읽기': ['2국02-03', '짧은 안내문을 읽고 꼭 기억할 내용을 한 가지 골라요.'],
  '생활 속 수학': ['2수01-05', '재료를 더하거나 덜어 낸 상황을 물건이나 식으로 나타내요.'],
};

// 결과지 추가 분석(포코가 응답을 바탕으로 정리한 제안이에요. 규칙 문서의 문구가 아니고 진단도 아니에요)
export function guideRows(answers) {
  const a = (answers || []).map(v => (v == null ? 3 : v));
  const scenes = [], talk = [];
  if (a[1] === 0) { scenes.push(['새로운 활동을 시작할 때', '먼저 해 보게 하고, 하면서 바꿔도 된다고 알려 주세요. 시작 후에 “어땠어?”로 방법을 함께 돌아봐요.']); talk.push(['시작할 때', '“일단 해 보자. 해 보면서 바꿔도 돼.”', '“먼저 계획부터 말해 봐.”']); }
  if (a[1] === 1 || a[1] === 2) { scenes.push(['새로운 활동을 시작할 때', '바로 시키기보다 “어떻게 해 볼지” 생각할 시간을 주세요. 순서를 하나 정하고 시작하면 편안해해요.']); talk.push(['시작할 때', '“어떻게 해 볼지 생각해 보자. 준비되면 말해 줘.”', '“빨리 시작해, 뭐 해?”']); }
  if (a[2] === 2) { scenes.push(['뜻대로 안 될 때', '결과보다 마음을 먼저 읽어 주세요. 잠깐 숨을 고른 뒤 “한 가지만 바꿔 다시 해 볼까?”로 작게 다시 시작해요.']); talk.push(['잘 안 될 때', '“답답했구나. 한 가지만 바꿔서 다시 해 볼까?”', '“그 정도로 화낼 일 아니야.”']); }
  if (a[2] === 0 || a[2] === 1) { scenes.push(['뜻대로 안 될 때', '다시 해 볼 수 있는 여지를 열어 주세요. “이번에는 뭘 바꿔 볼까?”처럼 스스로 고르게 하면 좋아요.']); talk.push(['잘 안 될 때', '“이번엔 뭘 바꿔 볼까?”', '“거봐, 이렇게 하라고 했지.”']); }
  if (a[3] === 1 || a[3] === 2) { scenes.push(['속상한 마음이 남을 때', '바로 풀어 주려 하기보다 쉬었다 올지, 다른 걸 할지 고르게 해 주세요. 가라앉는 데 시간이 걸릴 수 있어요.']); talk.push(['속상해 보일 때', '“잠깐 쉬었다 할까, 다른 걸 해 볼까?”', '“이제 그만 풀어.”']); }
  if (a[3] === 0) { scenes.push(['속상한 마음이 남을 때', '마음을 짧게 알아 주고 곧바로 다시 도전할 기회를 주세요. 금방 회복하는 편이라고 답했어요.']); }
  if (a[4] === 1 || a[4] === 2) { scenes.push(['주변이 시끄럽거나 눈길 갈 것이 많을 때', '목표와 진행 상태를 눈에 보이게 남겨 두세요. 딴 곳을 봤다면 “지금 어디까지 했지?”로 돌아오게 도와요.']); talk.push(['딴 곳에 눈이 갈 때', '“지금 어디까지 했지? 목표는 여기였어.”', '“집중 좀 해.”']); }
  if (a[4] === 0) { scenes.push(['주변이 시끄럽거나 눈길 갈 것이 많을 때', '하던 일에 몰입하는 편이에요. 끝나는 지점까지 기다려 주고, 갑자기 끊지 않도록 미리 알려 주세요.']); talk.push(['몰입해 있을 때', '“다 하면 알려 줘. 그다음에 이야기하자.”', '“지금 당장 이리 와.”']); }
  return { scenes, talk };
}

// 아이가 “다르게 말할래”로 한 말 → 0~2(가장 가까운 답), 3(모르겠어 = 공백). 다시 묻지 않고 항상 하나를 돌려줘요.
export const UNKNOWN_WORDS = /(모르|몰라|몰르|글쎄|생각\s*(이\s*)?안\s*(나|난)|기억\s*안|아무거나|잘\s*못)/;
export function guessOption(raw, options) {
  const text = String(raw || '').trim();
  if (UNKNOWN_WORDS.test(text)) return 3;
  const num = text.match(/^[①-③1-3]\s*번?$/);
  if (num) return '①②③'.indexOf(text[0]) >= 0 ? '①②③'.indexOf(text[0]) : Number(text[0]) - 1;
  const bigrams = s => { const t = s.replace(/[^가-힣]/g, ''); const set = new Set(); for (let i = 0; i < t.length - 1; i += 1) set.add(t.slice(i, i + 2)); return set; };
  const mine = bigrams(text);
  const scores = options.slice(0, 3).map(option => { let n = 0; for (const g of bigrams(option)) if (mine.has(g)) n += 1; return n; });
  const best = Math.max(...scores);
  return best >= 1 ? scores.indexOf(best) : 3;
}
