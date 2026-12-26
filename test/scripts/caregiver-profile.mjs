import { AREAS, picksFrom } from "./situations.mjs";
function calculateCaregiverProfile(answers) {
  const picks = picksFrom(answers);
  const counts = AREAS.map(({ key }) => picks.filter(({ area: area2 }) => area2 === key).length);
  const highest = Math.max(...counts);
  const firstPick = AREAS.map(({ key }) => picks.findIndex(({ area: area2 }) => area2 === key));
  let winner = -1;
  counts.forEach((count, index) => {
    if (count === highest && (winner < 0 || firstPick[index] < firstPick[winner])) winner = index;
  });
  const area = AREAS[winner];
  const title = `${area.type} 보호자이시네요.`;
  const description = area.introduction;
  const spectrum = AREAS.map(({ name, messages }, index) => {
    const band = counts[index] >= 4 ? 2 : counts[index] >= 2 ? 1 : 0;
    return { name, position: ["left", "middle", "right"][band], message: messages[band] };
  });
  const indexes = AREAS.map(({ name }, index) => ({ name, value: counts[index], total: picks.length }));
  return { title, description, spectrum, type: area.type, indexes, picks, counts };
}
export {
  calculateCaregiverProfile
};
