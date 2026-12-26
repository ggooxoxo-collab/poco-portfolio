var _a;
import { createAnswerState } from "./answers.mjs";
import { SITUATIONS, AREAS } from "./situations.mjs";
import { speakOnRobot, robotPaired, pairReady } from "./narration.mjs?v=25";
import { calculateCaregiverProfile } from "./caregiver-profile.mjs";
import { buildResultText, EVIDENCE, EVIDENCE_NOTE, SITUATION_NOTE } from "./caregiver-result.mjs?v=23";
const learningGoals = [
  ["자기 이해·표현", "내가 좋아하는 것과 잘하는 것을 내 말로 이야기해요."],
  ["경청·대화", "상대의 말을 끝까지 듣고 내 생각을 이어 말해요."],
  ["배려·관계", "친구의 입장을 생각하고 먼저 배려해요."],
  ["협력", "역할을 나누고 힘을 모아 함께 해내요."],
  ["상상·창작", "떠올린 생각으로 새로운 이야기나 작품을 만들어요."],
  ["표현·공유", "그림이나 말로 내가 만든 것을 소개해요."],
  ["생활 습관", "정리와 준비처럼 매일 할 일을 스스로 챙겨요."],
  ["글 읽기", "짧은 글을 읽고 무슨 이야기인지 알아봐요."],
  ["생활 속 수학", "생활 속에서 수를 세고 양이나 모양을 비교해요."]
];
const goalCurriculum = {
  "자기 이해·표현": { subject: "슬기로운 생활", code: "2슬01-02", statement: "나를 탐색하여 나에 대해 설명한다.", page: "69", activity: "좋아하는 도구를 골라 그 이유를 말해요." },
  "경청·대화": { subject: "국어", code: "2국01-03", statement: "상대의 말을 집중하여 듣고 말차례를 지키며 대화한다.", page: "107", activity: "활동에서 알아낸 점을 번갈아 이야기해요." },
  "배려·관계": { subject: "바른 생활", code: "2바01-03", statement: "가족이나 주변 사람을 배려하며 관계를 맺는다.", page: "53", extra: "즐거운 생활 2즐01-03 “가족이나 주변 사람과 소통하며 어울린다.” (86쪽)", activity: "함께 쓰는 재료를 어떤 순서로 쓸지 의논해요." },
  "협력": { subject: "바른 생활", code: "2바04-03", statement: "여럿이 하는 활동에 관심을 갖고 자발적으로 협력한다.", page: "56", activity: "함께 할 일의 역할을 정하고 결과를 합쳐요." },
  "상상·창작": { subject: "슬기로운 생활", code: "2슬04-02", statement: "상상한 것을 다양한 매체와 재료로 구현한다.", page: "72", activity: "상상한 도구나 장면을 원하는 재료로 만들어 봐요." },
  "표현·공유": { subject: "즐거운 생활", code: "2즐04-03", statement: "생각이나 느낌을 살려 전시나 공연 활동을 한다.", page: "89", activity: "작품을 두고 짧은 전시나 발표를 해 봐요. 아이가 동의할 때만 해요." },
  "생활 습관": { subject: "바른 생활", code: "2바01-01", statement: "학교 생활 습관과 학습 습관을 형성하여 안전하고 건강하게 생활한다.", page: "53", note: "학교생활·학습 습관 기준을 가정 활동에 응용한 연결이에요.", activity: "준비·사용·정리 순서를 확인하고 실천해요." },
  "글 읽기": { subject: "국어", code: "2국02-03", statement: "글을 읽고 중심 내용을 확인한다.", page: "108", activity: "짧은 안내문을 읽고 꼭 기억할 내용을 한 가지 골라요." },
  "생활 속 수학": { subject: "수학", code: "2수01-05", statement: "덧셈과 뺄셈이 이루어지는 실생활 상황과 연결하여 덧셈과 뺄셈의 의미를 이해한다.", page: "217", activity: "재료를 더하거나 덜어 낸 상황을 물건이나 식으로 나타내요." }
};
const answerState = createAnswerState(
  Object.fromEntries(SITUATIONS.map(({ id, options }) => [id, options.map(({ text }) => text)]))
);
const screens = [...document.querySelectorAll("[data-screen]")];
const stage = document.querySelector("main");
const goalScreen = screens.findIndex((screen) => screen.dataset.screen === "goals");
const priorityScreen = screens.findIndex((screen) => screen.dataset.screen === "priority");
const analysisScreen = screens.findIndex((screen) => screen.dataset.screen === "analyzing");
const analysisFirstHopMs = 780;
const resultScreen = screens.findIndex((screen) => screen.dataset.screen === "result");
const goalOptions = document.querySelector("#goal-options");
const priorityOptions = document.querySelector("#priority-options");
const goalNext = document.querySelector("#goal-next");
const priorityNext = document.querySelector("#priority-next");
const analysisStatus = document.querySelector("#analysis-status");
const analysisRetry = document.querySelector("#analysis-retry");
const resultType = document.querySelector("#result-type");
const resultDescription = document.querySelector("#result-description");
const resultSpectrum = document.querySelector("#result-spectrum");
const resultGoals = document.querySelector("#result-goal-grid");
const selectedGoals = /* @__PURE__ */ new Set();
let priorityGoal = null;
const questionNumber = document.querySelector("#question-number");
const questionText = document.querySelector("#question");
const choices = document.querySelector("#choices");
const next = document.querySelector("#survey-next");
let view = { screen: 0, question: 0 };
let analysisRequest;
let acceptedAnswers;
const pendingSubmissions = /* @__PURE__ */ new Set();
let resultReady = false;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
let pageMotion;
let activeTransition;
(() => {
  const root = document.documentElement;
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  if (!request || window.top !== window) return;
  const enter = (event) => {
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    if (event.target && event.target.closest && event.target.closest("input, textarea, #composer")) return;
    try {
      const result = request.call(root);
      if (result && result.catch) result.catch(() => {
      });
    } catch {
    }
  };
  for (const type of ["pointerup", "click", "touchend"]) addEventListener(type, enter, true);
})();
const fullscreenToggle = document.querySelector(".fullscreen-toggle");
let stopVoice;
const spokenScreens = /* @__PURE__ */ new Set(["result", "goals", "priority"]);
let analysisVoiceDone = Promise.resolve();
function speakAnalysis() {
  let finish;
  analysisVoiceDone = Promise.race([new Promise((resolve) => {
    finish = resolve;
  }), new Promise((resolve) => setTimeout(resolve, 15e3))]);
  const stop = speakOnRobot("analyzing", { end: finish, unavailable: finish });
  if (!stop) finish();
  return stop;
}
const gatedScreens = /* @__PURE__ */ new Set(["introduction", "preset", "instructions"]);
function speakThenEnable(name, screen) {
  const arrow = screen.querySelector(".arrow");
  if (!arrow) return void 0;
  arrow.disabled = true;
  const release = () => {
    arrow.disabled = false;
  };
  const failsafe = setTimeout(release, robotPaired() ? 4e4 : 4e3);
  if (!robotPaired()) return () => clearTimeout(failsafe);
  let stopRobot, predicted;
  const timer = setTimeout(() => {
    stopRobot = speakOnRobot(name, { end: release, unavailable: release, update(p) {
      if (!(p && p.durationMs > 0)) return;
      clearTimeout(predicted);
      predicted = setTimeout(release, Math.max(0, p.durationMs - (p.elapsedMs || 0)));
    } });
  }, name === "preset" ? 1600 : 0);
  return () => {
    clearTimeout(timer);
    clearTimeout(predicted);
    clearTimeout(failsafe);
    stopRobot == null ? void 0 : stopRobot();
  };
}
let surveyIntroSpoken = false;
if (window.top === window && document.fullscreenEnabled && document.documentElement.requestFullscreen) {
  fullscreenToggle.hidden = false;
  fullscreenToggle.addEventListener("click", async () => {
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      fullscreenToggle.title = "이 브라우저에서는 전체화면으로 전환할 수 없어요";
    }
  });
  document.addEventListener("fullscreenchange", () => {
    fullscreenToggle.hidden = Boolean(document.fullscreenElement);
    fullscreenToggle.title = "전체화면 보기";
  });
}
new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect;
  stage.style.setProperty("--asset-scale", Math.min(width / 2560, height / 1440));
}).observe(stage);
function questionId() {
  return SITUATIONS[view.question].id;
}
let advancing = false;
function buildOptions() {
  const situation = SITUATIONS[view.question];
  choices.replaceChildren(...situation.options.map((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "option";
    button.textContent = option.text;
    button.addEventListener("click", () => {
      if (advancing) return;
      setChoice(option.text);
      advancing = true;
      const at = view.question;
      setTimeout(() => {
        advancing = false;
        if (screens[view.screen].dataset.screen === "survey" && view.question === at) advance();
      }, 320);
    });
    return button;
  }));
}
function setChoice(text) {
  resultReady = false;
  answerState.set(questionId(), text);
  updateChoices();
}
function updateChoices() {
  const value = answerState.get(questionId());
  for (const button of choices.children) button.setAttribute("aria-pressed", String(button.textContent === value));
  next.disabled = !answerState.canAdvance(questionId());
}
function render(state, moveFocus = false, animate = false) {
  var _a2;
  const previous = view;
  const priorText = questionText.textContent;
  view = state;
  const screen = screens[view.screen];
  if (view.screen === priorityScreen && !priorityOptions.childElementCount) preparePriority();
  for (const panel of screens) panel.hidden = panel !== screen;
  if (screen.dataset.screen === "survey") {
    questionNumber.textContent = view.question + 1;
    questionText.textContent = `${SITUATIONS[view.question].scene},
보호자님은 보통 어떻게 하나요?`;
    const submitsSurvey = view.question === SITUATIONS.length - 1;
    buildOptions();
    next.setAttribute("aria-label", submitsSurvey ? "응답 제출하기" : "다음");
    updateChoices();
    if (moveFocus) questionText.focus({ preventScroll: true });
  } else if (moveFocus) {
    if (view.screen === resultScreen) screen.scrollTop = 0;
    (_a2 = screen.querySelector(".goal-title, .analysis-status, .result-label, button")) == null ? void 0 : _a2.focus({ preventScroll: true });
  }
  if (!moveFocus) return;
  pageMotion == null ? void 0 : pageMotion.cancel();
  if (!animate || reduceMotion.matches) return;
  const newScreen = previous.screen !== view.screen;
  const newQuestion = screen.dataset.screen === "survey" && priorText !== questionText.textContent;
  if (newScreen || newQuestion) {
    const incoming = newScreen ? screen : questionText;
    pageMotion = incoming.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: newScreen ? 340 : 260,
      easing: "cubic-bezier(.25,.1,.25,1)"
    });
  }
}
function navigate(state) {
  if (view.screen !== analysisScreen || state.screen !== resultScreen) stopVoice == null ? void 0 : stopVoice();
  stopVoice = void 0;
  activeTransition == null ? void 0 : activeTransition.skipTransition();
  activeTransition = void 0;
  const commit = (animate = false) => {
    render(state, true, animate);
    const screen = screens[state.screen];
    const name = screen.dataset.screen;
    if (name === "survey" && state.question === 0 && !surveyIntroSpoken) {
      surveyIntroSpoken = true;
      stopVoice = speakOnRobot("question-1");
    } else if (name === "analyzing") stopVoice = speakAnalysis();
    else if (spokenScreens.has(name)) stopVoice = speakOnRobot(name, {}, name === "result" ? { type: lastCaregiverType } : {});
    else if (gatedScreens.has(name)) stopVoice = speakThenEnable(name, screen);
    if (state.screen === analysisScreen) analyzeCaregiver();
  };
  if (reduceMotion.matches || !document.startViewTransition) {
    commit(true);
    return;
  }
  const transition = document.startViewTransition(() => {
    if (activeTransition === transition) commit();
  });
  activeTransition = transition;
  const clearTransition = () => {
    if (activeTransition === transition) activeTransition = void 0;
  };
  transition.finished.then(clearTransition, clearTransition);
}
function go(screen, question = 0) {
  var _a2, _b;
  if (((_a2 = history.state) == null ? void 0 : _a2.screen) === screen && ((_b = history.state) == null ? void 0 : _b.question) === question) return;
  const state = { screen, question };
  history.pushState(state, "");
  navigate(state);
}
for (const [index, screen] of screens.entries()) {
  (_a = screen.querySelector("[data-next]")) == null ? void 0 : _a.addEventListener("click", () => go(index + 1, 0));
}
next.addEventListener("click", advance);
function advance() {
  if (next.disabled) return;
  if (view.question < SITUATIONS.length - 1) {
    go(view.screen, view.question + 1);
    return;
  }
  go(goalScreen);
}
async function analyzeCaregiver() {
  var _a2, _b, _c;
  if (analysisRequest || !priorityGoal) return;
  const request = new AbortController();
  analysisRequest = request;
  analysisStatus.textContent = "결과를 분석 중입니다···";
  analysisRetry.hidden = true;
  const answers = answerState.snapshot();
  try {
    const face = document.querySelector('[data-screen="analyzing"] poco-loading');
    (_a2 = face == null ? void 0 : face.restart) == null ? void 0 : _a2.call(face);
    const loop = ((_b = customElements.get("poco-loading")) == null ? void 0 : _b.LOOP_MS) || 1480;
    await new Promise((resolve) => setTimeout(resolve, loop + analysisFirstHopMs));
    await analysisVoiceDone;
    if (request.signal.aborted || ((_c = history.state) == null ? void 0 : _c.screen) !== analysisScreen) return;
    renderCaregiverResult(answers);
    resultReady = true;
    const state = { screen: resultScreen, question: 0 };
    history.replaceState(state, "");
    navigate(state);
  } catch {
    if (request.signal.aborted) return;
    analysisStatus.textContent = "포코에 응답을 전달하지 못했어요. 잠시 후 다시 시도해 주세요.";
    analysisRetry.hidden = false;
  } finally {
    if (analysisRequest === request) analysisRequest = void 0;
  }
}
const ICONS = {
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  hand: '<path d="M8 12V6a1.5 1.5 0 0 1 3 0v5m0-6a1.5 1.5 0 0 1 3 0v6m0-4a1.5 1.5 0 0 1 3 0v7a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-3l-2-4a1.5 1.5 0 0 1 2.6-1.4L8 14"/>',
  pause: '<path d="M9 5v14M15 5v14"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  flag: '<path d="M6 21V4m0 0h11l-2 4 2 4H6"/>',
  steps: '<path d="M4 18h5v-5h5V8h6"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z"/>',
  shield: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>',
  ear: '<path d="M7 9a5 5 0 0 1 10 0c0 3-3 3.5-3 6a2.5 2.5 0 0 1-5 0M12 9a1.5 1.5 0 0 1 3 0"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>'
};
const iconFor = (sentence) => /안전|중단|보호/.test(sentence) ? "shield" : /쉬|휴식/.test(sentence) ? "pause" : /힌트/.test(sentence) ? "bulb" : /귀 기울|들어|경청|묻고|물어/.test(sentence) ? "ear" : /이유|설명/.test(sentence) ? "chat" : /인정|칭찬|격려/.test(sentence) ? "star" : /감정|마음|기분|따뜻/.test(sentence) ? "heart" : /시도|직접|해 볼|해볼|스스로/.test(sentence) ? "hand" : /약속|기준|안내|행동을 한 문장/.test(sentence) ? "flag" : /단계|순서/.test(sentence) ? "steps" : "check";
function svgIcon(name) {
  const wrap = document.createElement("span");
  wrap.className = "ico";
  wrap.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.check}</svg>`;
  return wrap;
}
function iconRows(host, text, titleIcon) {
  host.replaceChildren();
  host.classList.add("icon-rows");
  (text.match(/[^.]+\./g) || [text]).map((t) => t.trim()).filter(Boolean).forEach((sentence) => {
    const row = document.createElement("p");
    row.className = "icon-row";
    const span = document.createElement("span");
    span.textContent = sentence;
    row.append(svgIcon(iconFor(sentence)), span);
    host.append(row);
  });
}
for (const [id, icon] of [["result-direction-title", "flag"], ["result-intervention-title", "hand"], ["result-goals-title", "star"]]) {
  const heading = document.getElementById(id);
  if (heading && !heading.querySelector(".ico")) heading.prepend(svgIcon(icon));
}
let lastResultText = null, lastPicks = null;
function renderNumbers(indexes, picks) {
  const host = document.querySelector("#result-numbers");
  if (!host) return;
  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const bars = make("div", "num-bars");
  indexes.forEach(({ name, value, total }, index) => {
    const row = make("div", "num-row");
    const track = make("div", "num-track");
    const fill = make("i", "pos");
    fill.style.left = "0";
    fill.style.width = `${value / total * 100}%`;
    track.append(fill);
    const ids = picks.filter(({ area }) => area === AREAS[index].key).map(({ id }) => id).join("·");
    row.append(make("span", "num-name", name), track, make("span", "num-value", `${value}번`), make("span", "num-q", ids || "—"));
    bars.append(row);
  });
  const axis = make("p", "num-axis");
  axis.append(make("span", null, "0번"), make("span", null, ""), make("span", null, "9번"));
  const strip = make("div", "num-strip");
  picks.forEach(({ id, area }) => {
    const index = AREAS.findIndex((item) => item.key === area);
    const cell = make("div", "num-cell");
    cell.dataset.level = index;
    cell.append(make("b", null, id), make("span", null, AREAS[index].name), make("em", null, ""));
    strip.append(cell);
  });
  const note = make("p", "num-note", "9개 상황에서 고른 행동을 영역별로 센 결과예요. 4번 이상이면 오른쪽, 2~3번이면 가운데, 0~1번이면 왼쪽으로 표시하고, 가장 많이 고른 영역이 대표 유형이 돼요. 횟수가 같으면 먼저 고른 영역을 따라요.");
  host.replaceChildren(make("h3", "num-sub", "영역별로 고른 횟수"), bars, axis, make("h3", "num-sub", "상황별로 고른 행동의 영역"), strip, note);
}
let lastCaregiverType = "";
function renderCaregiverResult(answers) {
  document.querySelector("#result-detail").hidden = true;
  const { title, description, spectrum, type, indexes, picks } = calculateCaregiverProfile(answers);
  lastPicks = picks;
  renderNumbers(indexes, picks);
  const text = buildResultText(picks, type);
  lastResultText = text;
  iconRows(document.querySelector("#result-direction"), text.direction);
  iconRows(document.querySelector("#result-intervention"), text.intervention);
  lastCaregiverType = type;
  resultType.textContent = title;
  {
    const parentTypes = ["다정한 동행자형", "성장 길잡이형", "든든한 울타리형", "방향 안내자형"];
    let art = document.querySelector("#result-art");
    if (!art) {
      art = document.createElement("img");
      art.id = "result-art";
      art.alt = "";
      art.className = "result-art";
      resultType.before(art);
    }
    const index = parentTypes.indexOf(type);
    art.hidden = true;
    art.onload = () => {
      art.hidden = false;
    };
    art.onerror = () => {
      art.hidden = true;
    };
    if (index >= 0) art.src = `/poco-portfolio/test/illustrations/parent-${index + 1}.png`;
  }
  resultDescription.textContent = description;
  resultSpectrum.replaceChildren(...spectrum.map(({ name, position, message }) => {
    const row = document.createElement("li");
    const heading = document.createElement("h3");
    heading.textContent = name;
    const track = document.createElement("div");
    track.className = "spectrum-track";
    track.dataset.position = position;
    track.setAttribute("aria-hidden", "true");
    const detail = document.createElement("p");
    detail.textContent = message;
    row.append(heading, track, detail);
    return row;
  }));
  const orderedGoals = [priorityGoal, ...[...selectedGoals].filter((goal) => goal !== priorityGoal)];
  try {
    sessionStorage.removeItem("pocoPlay");
    sessionStorage.setItem("pocoOnboarding", JSON.stringify({ type: title, description, goals: [...selectedGoals], priority: priorityGoal, direction: text.direction, intervention: text.intervention }));
  } catch {
  }
  resultGoals.replaceChildren(...orderedGoals.map((name, index) => {
    const card = createGoalCard(learningGoals.find(([goal]) => goal === name));
    const info = goalCurriculum[name];
    if (info) {
      const how = document.createElement("span");
      how.className = "goal-card-detail goal-how";
      const label = document.createElement("b");
      label.textContent = "포코는 이렇게 교육해요";
      how.replaceChildren(label, document.createTextNode(info.activity));
      const std = document.createElement("span");
      std.className = "goal-card-detail goal-standard";
      std.textContent = `2022 개정 교육과정 · ${info.subject} [${info.code}] ${info.statement} (별책 2, ${info.page}쪽)${info.extra ? " · " + info.extra : ""}${info.note ? " · " + info.note : ""}`;
      card.append(how, std);
    }
    if (index === 0) {
      card.classList.add("result-primary-goal");
      card.querySelector(".goal-card-title").prepend("최우선 · ");
    }
    return card;
  }));
  renderParentStage({ title, type, description, spectrum, text, orderedGoals });
}
function renderParentStage({ type, description, spectrum, text, orderedGoals }) {
  const section = document.querySelector('[data-screen="result"]');
  let stage2 = section.querySelector(":scope > .rs");
  if (!stage2) {
    stage2 = document.createElement("div");
    stage2.className = "rs";
    section.prepend(stage2);
  }
  section.classList.add("rs-mode");
  const mk = (tag, cls, txt) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  };
  const index = ["다정한 동행자형", "성장 길잡이형", "든든한 울타리형", "방향 안내자형"].indexOf(type);
  const art = mk("div", "rs-art");
  if (index >= 0) {
    const img = document.createElement("img");
    img.alt = "";
    art.hidden = true;
    img.onload = () => {
      art.hidden = false;
    };
    img.onerror = () => {
      art.hidden = true;
    };
    img.src = `/poco-portfolio/test/illustrations/parent-${index + 1}.png`;
    art.append(img);
  } else art.hidden = true;
  const desc = mk("div", "rs-desc");
  (description.match(/[^.]+\./g) || [description]).map((t) => t.trim()).filter(Boolean).forEach((t) => desc.append(mk("p", null, t)));
  const card = mk("div", "rs-card");
  card.append(art, mk("p", "rs-sub", "보호자님의 돌봄 유형"), mk("p", "rs-type", type), desc);
  const how = mk("div", "rs-how");
  const steps = mk("div", "rs-steps dots");
  spectrum.forEach(({ name }, i) => {
    const item = mk("span", "rs-step");
    item.append(mk("b", null, String(i + 1).padStart(2, "0")), document.createTextNode(name));
    steps.append(item);
  });
  how.append(mk("p", "rs-h", "포코는 이렇게 도울게요."), mk("p", "rs-text", (text.direction.match(/^[^.]+\./) || [text.direction])[0]), steps);
  const dir = mk("div", "rs-dir");
  const grid = mk("div", "rs-rows");
  orderedGoals.forEach((name, i) => {
    const info = goalCurriculum[name];
    grid.append(mk("b", null, i === 0 ? `${name} · 최우선` : name), mk("span", null, info ? info.activity : (learningGoals.find(([g]) => g === name) || [])[1] || ""));
  });
  const firstIntervention = (text.intervention.match(/^[^.]+\./) || [""])[0];
  if (firstIntervention) grid.append(mk("b", null, "개입 방식"), mk("span", null, firstIntervention));
  dir.append(mk("p", "rs-h", "우리 아이의 맞춤 학습 목표"), grid);
  const redo = mk("button", "rs-btn rs-b0", "다시 하기");
  redo.type = "button";
  redo.addEventListener("click", () => go(surveyScreen, 0));
  const b1 = mk("button", "rs-btn rs-b1", "해석 이유");
  b1.type = "button";
  b1.addEventListener("click", () => document.querySelector("#reason-open").click());
  const b2 = mk("button", "rs-btn rs-b2", "연구 근거 보기");
  b2.type = "button";
  b2.addEventListener("click", () => document.querySelector("#evidence-open").click());
  const b3 = mk("a", "rs-btn main rs-b3", "진행하기");
  b3.href = "/poco-portfolio/test/chat.html";
  const more = mk("div", "rs-more");
  more.append(...section.querySelectorAll(".result-section:not(.result-detail)"));
  const foot = mk("div", "rs-foot");
  foot.append(mk("p", "rs-note", "보호자님이 고른 행동을 바탕으로 정리한 결과예요.\n실제 양육 모습이나 아이의 모습과 다를 수 있어요.\n이후 심층 질문과 피드백을 반영해 더 발전시킬 예정이에요."), redo, b1, b2, b3);
  let over = stage2.querySelector(".rs-over");
  if (!over) {
    over = mk("section", "rs-over");
    over.hidden = true;
  }
  over.hidden = true;
  stage2.replaceChildren(
    mk("p", "rs-name", "보호자님의 돌봄 가치관"),
    mk("p", "rs-kind", "보호자 성향 프로필"),
    card,
    how,
    mk("div", "rs-line"),
    dir,
    more,
    over,
    foot
  );
}
function createGoalCard([name, description], select) {
  const button = document.createElement(select ? "button" : "div");
  button.className = "goal-card";
  if (select) {
    button.type = "button";
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => select(name, button));
  }
  const title = document.createElement("span");
  title.className = "goal-card-title";
  title.textContent = name;
  const detail = document.createElement("span");
  detail.className = "goal-card-detail";
  detail.textContent = description;
  button.append(title, detail);
  return button;
}
function chooseGoal(name, button) {
  if (selectedGoals.has(name)) selectedGoals.delete(name);
  else if (selectedGoals.size < 3) selectedGoals.add(name);
  else return;
  resultReady = false;
  priorityOptions.replaceChildren();
  button.setAttribute("aria-pressed", String(selectedGoals.has(name)));
  goalNext.disabled = selectedGoals.size !== 3;
}
function choosePriority(name, button) {
  priorityGoal = name;
  resultReady = false;
  for (const card of priorityOptions.children) {
    card.setAttribute("aria-pressed", String(card === button));
  }
  priorityNext.disabled = false;
}
goalOptions.append(...learningGoals.map((goal) => createGoalCard(goal, chooseGoal)));
function preparePriority() {
  priorityGoal = null;
  priorityNext.disabled = true;
  const cards = learningGoals.filter(([name]) => selectedGoals.has(name)).map((goal) => createGoalCard(goal, choosePriority));
  priorityOptions.replaceChildren(...cards);
}
goalNext.addEventListener("click", () => {
  if (selectedGoals.size === 3) go(priorityScreen);
});
priorityNext.addEventListener("click", () => {
  if (!priorityGoal) return;
  go(analysisScreen);
});
analysisRetry.addEventListener("click", analyzeCaregiver);
const surveyScreen = screens.findIndex((screen) => screen.dataset.screen === "survey");
const detailSection = document.querySelector("#result-detail");
const detailTitle = document.querySelector("#detail-title");
const detailBody = document.querySelector("#detail-body");
function paragraph(text, className) {
  const node = document.createElement("p");
  if (className) node.className = className;
  node.textContent = text;
  return node;
}
function showDetail(title, nodes) {
  const over = document.querySelector(".rs-over");
  if (over) {
    const wrap = document.createElement("div");
    wrap.className = "rs-over-body";
    const head = document.createElement("h2");
    head.textContent = title;
    wrap.append(head, ...nodes);
    over.replaceChildren(wrap);
    over.hidden = false;
    requestAnimationFrame(() => {
      const sc = document.querySelector('[data-screen="result"]');
      sc.scrollTo({ top: over.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop, behavior: "auto" });
    });
    return;
  }
  detailTitle.textContent = title;
  detailBody.replaceChildren(...nodes);
  detailSection.hidden = false;
  detailSection.scrollIntoView({ block: "start", behavior: reduceMotion.matches ? "auto" : "smooth" });
}
document.querySelector("#reason-open").addEventListener("click", () => {
  if (!lastResultText) return;
  const table = document.createElement("table");
  table.className = "reason-table";
  const head = table.insertRow();
  ["문항", "상황", "고른 행동", "연결된 영역"].forEach((t) => {
    const th = document.createElement("th");
    th.textContent = t;
    head.append(th);
  });
  lastPicks.forEach(({ id, scene, text, area }) => {
    const row = table.insertRow();
    [id, scene, text, AREAS.find((item) => item.key === area).name].forEach((t) => row.insertCell().textContent = t);
  });
  const nodes = [table, ...lastResultText.reasons.flatMap(([area, text]) => {
    const label = document.createElement("h4");
    label.textContent = area;
    return [label, paragraph(text)];
  })];
  const notes = [paragraph("상황마다 네 영역의 행동이 하나씩 있어요. 영역별로 고른 횟수를 세어 가장 많은 영역을 대표 유형으로 정해요."), paragraph(lastResultText.note)];
  notes.forEach((n) => n.classList.add("rs-over-note"));
  nodes.push(...notes);
  showDetail("이렇게 해석한 이유", nodes);
});
document.querySelector("#evidence-open").addEventListener("click", () => {
  const nodes = EVIDENCE.flatMap(({ title, body, label, url }) => {
    const heading = document.createElement("h4");
    heading.textContent = title;
    const text = paragraph(body + " ");
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.textContent = label;
    text.append(anchor);
    return [heading, text];
  });
  const notes = [paragraph(EVIDENCE_NOTE), paragraph(SITUATION_NOTE)];
  notes.forEach((n) => n.classList.add("rs-over-note"));
  nodes.push(...notes);
  showDetail("연구 근거 보기", nodes);
});
document.querySelector("#detail-close").addEventListener("click", () => {
  detailSection.hidden = true;
  document.querySelector("#result-heading").scrollIntoView({ block: "start" });
});
document.querySelector("#edit-answers").addEventListener("click", () => go(surveyScreen, 0));
window.addEventListener("popstate", (event) => {
  var _a2;
  const state = (_a2 = event.state) != null ? _a2 : { screen: 0, question: 0 };
  analysisRequest == null ? void 0 : analysisRequest.abort();
  analysisRequest = void 0;
  if (state.screen === analysisScreen || state.screen === resultScreen && !resultReady) {
    const stage2 = selectedGoals.size === 3 ? priorityScreen : goalScreen;
    const fallback = { screen: stage2, question: 0 };
    history.replaceState(fallback, "");
    navigate(fallback);
    return;
  }
  if (state.screen === priorityScreen && selectedGoals.size !== 3) {
    navigate({ screen: goalScreen, question: 0 });
    return;
  }
  navigate(state);
});
{
  const nameOf = (index) => {
    var _a2;
    return (_a2 = screens[index]) == null ? void 0 : _a2.dataset.screen;
  };
  const instructionsScreen = screens.findIndex((screen) => screen.dataset.screen === "instructions");
  const lastQuestion = SITUATIONS.length - 1;
  const previousOf = () => {
    const name = nameOf(view.screen);
    if (name === "survey") return view.question > 0 ? { screen: view.screen, question: view.question - 1 } : { screen: instructionsScreen, question: 0 };
    if (name === "goals") return { screen: surveyScreen, question: lastQuestion };
    if (name === "priority") return { screen: goalScreen, question: 0 };
    return null;
  };
  for (const name of ["survey", "goals", "priority"]) {
    const screen = document.querySelector(`[data-screen="${name}"]`);
    if (!screen) continue;
    const back = document.createElement("button");
    back.type = "button";
    back.className = "screen-back";
    back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H4m6-6-6 6 6 6"/></svg><span>이전으로</span>';
    back.addEventListener("click", () => {
      const target = previousOf();
      if (target) go(target.screen, target.question);
    });
    screen.append(back);
  }
}
history.replaceState(view, "");
render(view);
stopVoice = speakOnRobot("welcome");
if (!stopVoice) pairReady.then(() => {
  var _a2;
  if (!stopVoice && ((_a2 = screens[view.screen]) == null ? void 0 : _a2.dataset.screen) === "welcome") stopVoice = speakOnRobot("welcome");
});
window.addEventListener("pagehide", () => {
  stopVoice == null ? void 0 : stopVoice();
});
if (new URLSearchParams(location.search).get("preview") === "result") {
  const sample = Object.fromEntries(SITUATIONS.map(({ id, options }, i) => [id, options[[0, 1, 2, 3, 0, 1, 2, 0, 3][i]].text]));
  ["생활 속 수학", "상상·창작", "협력"].forEach((goal) => selectedGoals.add(goal));
  priorityGoal = "생활 속 수학";
  renderCaregiverResult(sample);
  resultReady = true;
  const state = { screen: resultScreen, question: 0 };
  history.replaceState(state, "");
  navigate(state);
}
{
  const preset = document.querySelector('[data-screen="preset"]');
  let timer;
  if (preset) new MutationObserver(() => {
    var _a2, _b;
    if (preset.hidden) {
      clearTimeout(timer);
      preset.classList.remove("is-loading");
      return;
    }
    preset.classList.add("is-loading");
    clearTimeout(timer);
    const face = preset.querySelector("poco-loading");
    (_a2 = face == null ? void 0 : face.restart) == null ? void 0 : _a2.call(face);
    const loop = ((_b = customElements.get("poco-loading")) == null ? void 0 : _b.LOOP_MS) || 1480;
    timer = setTimeout(() => preset.classList.remove("is-loading"), loop);
  }).observe(preset, { attributes: true, attributeFilter: ["hidden"] });
}
