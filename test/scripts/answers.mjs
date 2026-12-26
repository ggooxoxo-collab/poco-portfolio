const CAREGIVER_OPTIONS = Object.freeze([
  "전혀 아니다",
  "별로 아니다",
  "보통이다",
  "대체로 그렇다",
  "매우 그렇다"
]);
const CAREGIVER_QUESTIONS = Object.freeze(
  Array.from({ length: 9 }, (_, index) => `Q${index + 1}`)
);
function createAnswerState(questions) {
  const allowedOptions = new Map(
    Object.entries(questions).map(([id, options]) => [id, new Set(options)])
  );
  const answers = /* @__PURE__ */ new Map();
  function get(questionId) {
    var _a;
    return (_a = answers.get(questionId)) != null ? _a : null;
  }
  function set(questionId, option) {
    if (!allowedOptions.has(questionId)) throw new RangeError("Unknown question");
    if (option === null) {
      answers.delete(questionId);
      return;
    }
    if (!allowedOptions.get(questionId).has(option)) {
      throw new RangeError("Invalid option for question");
    }
    answers.set(questionId, option);
  }
  return {
    get,
    set,
    canAdvance(questionId = null) {
      return questionId === null || answers.has(questionId);
    },
    snapshot() {
      return Object.fromEntries(answers);
    }
  };
}
export {
  CAREGIVER_OPTIONS,
  CAREGIVER_QUESTIONS,
  createAnswerState
};
