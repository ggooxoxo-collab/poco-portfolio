import { CAREGIVER_OPTIONS, CAREGIVER_QUESTIONS } from "./answers.mjs";
function formatCaregiverSubmission(answers) {
  if (!answers || Object.keys(answers).length !== CAREGIVER_QUESTIONS.length || !CAREGIVER_QUESTIONS.every((id) => CAREGIVER_OPTIONS.includes(answers[id]))) {
    throw new RangeError("All nine caregiver answers are required");
  }
  return [
    "돌봄 가치관 설문 응답을 제출합니다.",
    ...CAREGIVER_QUESTIONS.map((id) => `${id}: ${answers[id]}`)
  ].join("\n");
}
export {
  formatCaregiverSubmission
};
