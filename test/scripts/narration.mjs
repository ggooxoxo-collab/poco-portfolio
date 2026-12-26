var _a;
(_a = window.speechSynthesis) == null ? void 0 : _a.cancel();
const validRoom = (value) => /^[a-f0-9]{32}$/.test(value || "");
const fragmentRoom = new URLSearchParams(location.hash.slice(1)).get("room");
const queryRoom = new URLSearchParams(location.search).get("room");
const explicitRoom = [fragmentRoom, queryRoom].find(validRoom) || "";
const pinParam = new URLSearchParams(location.hash.slice(1)).get("pin") || new URLSearchParams(location.search).get("pin") || (() => { try { return localStorage.getItem("poco-pin") || ""; } catch { return ""; } })();
let pairedRoom = explicitRoom;
let roomLocked = false; // 주소에 코드가 붙어 있어도 같은 와이파이의 분석 화면 방을 계속 따라가요(코드 입력 없이)
try {
  if (pairedRoom) localStorage.setItem("poco-onboarding-room", pairedRoom);
  else {
    const saved = localStorage.getItem("poco-onboarding-room");
    if (validRoom(saved)) pairedRoom = saved;
  }
} catch {
}
async function findPair() {
  try {
    const response = await fetch(location.origin + "/api/poco-pair", { cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(5e3) });
    const data = await response.json();
    if (!roomLocked && validRoom(data.room)) pairedRoom = data.room;
  } catch {
  }
}
// 연결 번호(주소 끝에 #pin=번호): 와이파이 자동 인식이 안 되는 곳에서 이 기기에 한 번만 열어 두면, 그 번호의 방으로 계속 말해요.
const pinReady = !explicitRoom && pinParam && window.pocoPinRoom ? window.pocoPinRoom(pinParam).then((r) => {
  pairedRoom = r;
  roomLocked = true;
  try {
    localStorage.setItem("poco-onboarding-room", r);
  } catch {
  }
}).catch(() => {
}) : null;
const pairReady = pinReady || findPair();
if (!pinReady) setInterval(findPair, 3e3);
const analysisVoice = location.origin + "/api/onboarding-voice";
function playOnRobot(room, page, { update, end, unavailable }, extra = {}) {
  const url = new URL(analysisVoice);
  url.searchParams.set("room", room);
  url.searchParams.set("page", page);
  url.searchParams.set("id", crypto.randomUUID());
  if (extra.type) url.searchParams.set("type", extra.type);
  const control = new AbortController();
  let finished = false;
  let timer;
  const requestedAt = performance.now();
  let deadline = requestedAt + 35e3;
  let started = false;
  const timedCopy = ["introduction", "preset", "instructions"].includes(page);
  async function check() {
    if (control.signal.aborted) return;
    try {
      const sentAt = performance.now();
      const response = await fetch(url, { credentials: "omit", signal: control.signal, cache: "no-store" });
      if (!response.ok) throw new Error("robot unavailable");
      const progress = await response.json();
      if (progress.status === "playing") {
        if (!started) {
          started = true;
          const remaining = (progress.durationMs || 25e3) - progress.elapsedMs;
          deadline = performance.now() + Math.max(12e3, remaining + 8e3);
        }
        update({ ...progress, elapsedMs: progress.elapsedMs + (performance.now() - sentAt) / 2 });
      } else if (progress.status === "queued" && (["blocked", "disabled"].includes(progress.robotStatus) || progress.robotStatus === "offline" && performance.now() - requestedAt > 4500)) {
        unavailable();
      }
      if (progress.status === "ended") {
        finished = true;
        end();
      } else if (["cancelled", "error"].includes(progress.status) || performance.now() > deadline) {
        finished = true;
        unavailable();
      } else timer = setTimeout(check, timedCopy ? 160 : 400);
    } catch {
      if (!control.signal.aborted && performance.now() < deadline) timer = setTimeout(check, 650);
      else if (!control.signal.aborted) unavailable();
    }
  }
  fetch(url, { method: "POST", credentials: "omit", signal: control.signal }).then((response) => {
    if (!response.ok) throw new Error("robot unavailable");
    check();
  }).catch(() => {
    if (!control.signal.aborted) unavailable();
  });
  return () => {
    clearTimeout(timer);
    control.abort();
    if (finished) return;
    url.searchParams.set("action", "cancel");
    fetch(url, { method: "POST", credentials: "omit", keepalive: true }).catch(() => {
    });
  };
}
const robotPaired = () => Boolean(pairedRoom);
function speakOnRobot(page, handlers = {}, extra = {}) {
  if (!pairedRoom) return;
  return playOnRobot(pairedRoom, page, { update() {
  }, end() {
  }, unavailable() {
  }, ...handlers }, extra);
}
export {
  pairReady,
  robotPaired,
  speakOnRobot
};
