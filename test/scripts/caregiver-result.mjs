import { AREAS } from "./situations.mjs";
const COMMON = "아이의 안전과 휴식, 중단 의사와 현재 도움 요청을 먼저 살필게요.";
const SUPPORT = {
  Q1: { situation: "아이의 노력을 구체적으로 말해 주는", low: "감정에 따뜻하게 반응하고 시도한 행동을 짚을게요.", high: "관찰한 노력과 선택을 짧고 구체적으로 인정할게요." },
  Q2: { situation: "규칙이나 제한의 이유를 설명하는", low: "규칙이나 방법의 이유를 1~2문장으로 설명할게요.", high: "이유를 짧게 설명하고 아이가 선택하고 직접 해 볼 기회를 드릴게요." },
  Q3: { situation: "속상한 이야기를 먼저 들어주는", low: "아이의 기분을 먼저 묻고 이야기를 들을게요.", high: "감정을 들은 뒤 더 이야기할지, 활동을 이어갈지 아이가 고르게 할게요." },
  Q4: { situation: "쉬는 시점을 함께 정하는", low: "아이가 쉬고 싶다고 하면 바로 멈추고, 이어 할 위치를 화면에 남길게요.", high: "지금 단계와 다음 단계를 보여 주고, 쉴지 이어 할지 아이가 고르게 할게요." },
  Q5: { situation: "아이가 만든 방법을 묻는", low: "해낸 부분을 먼저 짚고 다음에 해 볼 것 한 가지를 제안할게요.", high: "아이가 써 본 방법을 들은 뒤, 유지할 것과 바꿔 볼 것을 아이가 고르게 할게요." },
  Q6: { situation: "아이가 고른 방법을 먼저 해 보게 하는", low: "안전한 방법이라면 아이가 자기 방식으로 먼저 해 볼 시간을 드릴게요.", high: "아이가 먼저 시도하게 하고, 도움이 필요하면 방법을 최대 두 가지만 제안할게요." },
  Q7: { situation: "막혔을 때 필요한 도움을 먼저 묻는", low: "어디가 어려운지 먼저 묻고, 원하면 힌트 하나를 드릴게요.", high: "필요한 곳에만 힌트 하나를 주고 아이의 다음 시도를 기다릴게요." },
  Q8: { situation: "약속을 잊었을 때 지금 할 행동을 안내하는", low: "지금 할 행동 한 가지를 차분히 알려 드릴게요.", high: "할 행동을 한 문장으로 알려 주고 다시 해 볼 기회를 드릴게요." },
  Q9: { situation: "같은 상황에서 앞서 정한 기준을 적용하는", low: "같은 약속을 적용하고, 기준이 달라지면 이유를 설명할게요.", high: "전에 정한 약속을 짧게 상기시키고 같은 기준으로 안내할게요." }
};
const TYPE_DIRECTION = {
  "다정한 동행자형": "아이의 감정과 시도에 먼저 귀 기울이고, 이유를 나누며 활동을 함께 이어 갈게요.",
  "성장 길잡이형": "아이가 자기 속도로 도전하고 써 본 방법을 돌아볼 수 있게, 단계와 쉬는 시점을 함께 살필게요.",
  "든든한 울타리형": "아이가 자기 방법으로 먼저 해 볼 시간을 드리고, 필요한 순간에만 알맞게 도울게요.",
  "방향 안내자형": "약속은 짧고 차분하게, 같은 기준으로 안내할게요."
};
const NEUTRAL = {
  "정서적 소통": "활동 중 아이가 감정을 이야기하거나 도움을 요청할 때, 그 이야기를 먼저 살필게요.",
  "성취 지향": "활동 중 아이가 쉬고 싶다고 하거나 결과가 달라 보일 때, 그 요청을 먼저 살필게요.",
  "행동 개입": "활동 중 아이가 도움을 요청하거나 쉬고 싶다고 할 때 그 요청을 먼저 살필게요.",
  "훈육 방식": "활동 중 약속이 필요한 순간에는 아이의 상태를 먼저 살피고 차분히 안내할게요."
};
function rank(picksOfArea) {
  const groups = /* @__PURE__ */ new Map();
  picksOfArea.forEach((pick, index) => {
    const group = groups.get(pick.source) || { source: pick.source, first: pick, count: 0, index };
    group.count += 1;
    groups.set(pick.source, group);
  });
  return [...groups.values()].sort((x, y) => y.count - x.count || x.index - y.index);
}
function buildResultText(picks, representativeType) {
  const reasons = [];
  const interventions = [];
  for (const area of AREAS) {
    const mine = picks.filter((pick) => pick.area === area.key);
    if (!mine.length) {
      reasons.push([area.name, `${area.name}에 해당하는 선택지는 고르지 않으셨어요. 포코는 ${NEUTRAL[area.name]}`]);
      continue;
    }
    const top2 = rank(mine).slice(0, 2);
    const quote = top2.map(({ first }) => `‘${first.scene}’에서 ‘${first.text}’`).join(", ");
    const action = top2.map(({ source }) => SUPPORT[source].high).join(" ");
    reasons.push([area.name, `${quote}를 고르셨어요. 포코는 ${action}`]);
    interventions.push(SUPPORT[top2[0].source].high);
  }
  const counts = AREAS.map((area) => ({ name: area.name, type: area.type, n: picks.filter((pick) => pick.area === area.key).length }));
  const second = [...counts].sort((x, y) => y.n - x.n).find((item) => item.type !== representativeType && item.n >= 2);
  const direction = [TYPE_DIRECTION[representativeType] || "", second ? TYPE_DIRECTION[second.type] || "" : "", COMMON].filter(Boolean).join(" ");
  const intervention = (interventions.length ? interventions : [COMMON]).join(" ");
  const top = counts.find((item) => item.type === representativeType);
  const tied = counts.filter((item) => item.n === top.n).length > 1;
  const note = tied ? `‘${top.name}’ 영역을 고른 횟수가 다른 영역과 같아, 문항 순서에서 먼저 고른 쪽인 ‘${representativeType}’으로 표시했어요.` : `9개 상황 중 ${top.n}번을 ‘${top.name}’ 영역의 행동으로 골라 ‘${representativeType}’으로 표시했어요.`;
  return { direction, intervention, reasons, note };
}
const EVIDENCE = [
  {
    title: "부모양육태도검사 PAT-2 공개 안내 · 마인드프레스",
    body: "PAT-2 공개 안내에서 소개하는 지지표현과 합리적 설명, 성취 압력과 과잉기대, 간섭, 처벌과 비일관성을 문항 주제를 정할 때 참고했어요. 포코는 이를 노력 인정과 약속의 이유, 아이의 속도와 시도 과정, 직접 해보는 시간과 도움의 시점, 차분하고 일관된 안내처럼 가정에서 떠올리기 쉬운 상황으로 구성했어요.",
    label: "PAT-2 공개 안내",
    url: "https://mindpress.co.kr/m/product_detail.html?brand_uid=18"
  },
  {
    title: "6~8세 긍정적 양육 안내 · 미국 CDC",
    body: "이 자료는 아이가 실제로 한 행동을 중심으로 격려하고, 분명한 규칙을 일관되게 적용하며, 다음에 할 행동을 알려 주도록 권해요. 포코는 아이가 직접 해낸 행동을 구체적으로 짚고, 약속을 잊었을 때 지금 할 행동 한 가지를 짧게 안내하는 데 참고했어요.",
    label: "CDC 안내문 1~2쪽",
    url: "https://stacks.cdc.gov/view/cdc/155268/cdc_155268_DS1.pdf"
  },
  {
    title: "메타인지와 자기조절 학습 가이드 · 영국 EEF",
    body: "이 교실용 가이드는 학습자가 스스로 계획을 세우고, 진행을 살피고, 써 본 방법을 돌아볼 수 있도록 말이나 시각 자료로 돕는 방식을 제시해요. 포코는 활동의 현재 단계와 다음 단계를 보여 주고, 아이가 막힌 곳에 힌트 하나를 준 뒤 다음 시도를 기다리는 방식에 참고했어요.",
    label: "EEF 가이드 2판",
    url: "https://educationendowmentfoundation.org.uk/education-evidence/guidance-reports/metacognition"
  }
];
const EVIDENCE_NOTE = "네 유형과 지표는 포코 제품에서 쓰는 분류이며, PAT-2는 공개된 하위요인을 문항 주제 선정에 참고한 자료예요. ‘힌트 하나’, ‘다음 시도 기다리기’ 같은 구체적 행동은 CDC와 EEF 자료를 활동에 옮기며 정한 포코의 운영 규칙이에요.";
const SITUATION_NOTE = "9개 상황의 선택지는 공식 검사 문항이 아니에요. 포코 설계안이 정한 네 영역의 행동(노력 인정·이유 설명·감정 듣기 / 쉬는 시점·시도 과정 / 아이의 방법 존중·필요한 도움 묻기 / 차분한 행동 안내·일관된 약속)을 상황에 맞게 풀어 쓴 포코의 문장이고, 상황마다 네 영역의 행동이 하나씩 들어 있어요. 가장 많이 고른 영역이 대표 유형이 돼요.";
export {
  EVIDENCE,
  EVIDENCE_NOTE,
  SITUATION_NOTE,
  SUPPORT,
  buildResultText
};
