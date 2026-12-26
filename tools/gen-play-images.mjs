// 덧셈·뺄셈 놀이(과일 가게) 장면 그림 10장을 OpenAI로 그려 test/play-img/ 에 저장해요. 이미 있는 그림은 건너뛰어요.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { playScenesOf } from '../test/play/poco-play.mjs';

const illustrationStyle = [
  '밝은 중립 흰색 종이(노란기 없음) 위에 색연필로 그린 어린이 그림책 삽화. 옅은 종이 결, 겹쳐 칠한 색연필 결, 부드러운 회갈색 윤곽선. 전체 색온도는 중립에 가깝게, 따뜻한 노랑·주황 기운은 약하게.',
  '세이지 그린, 하늘색, 연한 회청색을 중심으로 하고 복숭아색·살구색은 아주 조금만 쓰며 채도를 낮게 채운다.',
  '인물이 나오면 둥근 볼과 턱, 작고 짙은 점 눈, 작은 코와 짧은 입선, 살짝 붉은 볼, 짙은 갈색 머리. 표정과 몸짓은 장면에 맞게(놀람·환호·조심조심) 생생하게.',
  '그림체(색연필 질감·색감·인물 모습)는 늘 같게 유지하되, 장소·배경·구도·카메라 거리와 각도·등장 물건은 장면마다 크게 바꾼다. 인물을 화면 가운데 정면에 세우는 똑같은 구도를 반복하지 않는다. 장면 속 물건의 개수가 적혀 있으면 그 개수 그대로 또렷하게 그린다.',
  '아이를 매 장면에 넣지 않는다. 장면이 요구할 때만 넣고, 물건·장소·손만 보이는 장면도 자주 쓴다.',
  '그림 안에 글자, 숫자, 로고, 버튼을 넣지 않는다. 로봇이나 마스코트 캐릭터를 넣지 않는다.',
].join(' ');

const key = process.env.OPENAI_API_KEY;
if (!key) { console.error('OPENAI_API_KEY 비밀값이 없어요. 저장소 Settings → Secrets → Actions 에 넣어 주세요.'); process.exit(1); }
const dir = new URL('../test/play-img/', import.meta.url);
fs.mkdirSync(dir, { recursive: true });
let fail = 0;
for (const scene of playScenesOf('math')) {
  const file = new URL(crypto.createHash('sha256').update(scene).digest('hex').slice(0, 16) + '.jpg', dir);
  if (fs.existsSync(file)) { console.log('있음', scene); continue; }
  try {
    const r = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'gpt-image-2', prompt: `${illustrationStyle}\n장면: ${scene}`, size: '1024x1024', quality: process.env.QUALITY || 'low', output_format: 'jpeg', output_compression: 80, n: 1 }),
      signal: AbortSignal.timeout(120_000),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.data?.[0]?.b64_json) throw new Error(`${r.status} ${d.error?.code || ''} ${d.error?.message || ''}`);
    fs.writeFileSync(file, Buffer.from(d.data[0].b64_json, 'base64')); console.log('그림', scene);
  } catch (e) { fail += 1; console.error('실패', scene, e.message); }
}
if (fail) { console.error(`${fail}장 실패. 다시 실행하면 빠진 것만 그려요.`); process.exitCode = 1; }
