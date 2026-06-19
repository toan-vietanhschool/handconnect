/* ============================================================
   ui.js — HUD, nút điều khiển, ghi tư thế, màn kết quả (Layer 4)
   ============================================================ */

import { state, dom } from "./state.js";
import { THEMES, applyTheme, getThemeName } from "./theme.js";
import { startGame, skipTarget, GAME } from "./game.js";
import { addCapturedPose } from "./poses.js";

const DOM_IDS = [
  "video", "overlay", "refCanvas",
  "liveBadge", "liveText",
  "targetCard", "targetName", "targetDesc", "timeLeft",
  "p1Panel", "p1Name", "p1Score", "p1Fill", "p1Status",
  "p2Panel", "p2Name", "p2Score", "p2Fill", "p2Status",
  "startScreen", "startBtn",
  "playScreen", "playBtn",
  "captureOverlay", "captureCount", "captureMsg",
  "resultScreen", "resultText", "replayBtn",
  "loader", "loaderText", "errorScreen", "errorMsg", "retryBtn",
  "playersBtn", "captureBtn", "skipBtn", "themeSelect", "toast",
];

let panels = [];
let capturing = false;
let toastTimer = null;

export function cacheDom() {
  for (const id of DOM_IDS) dom[id] = document.getElementById(id);
  panels = [
    { panel: dom.p1Panel, name: dom.p1Name, score: dom.p1Score, fill: dom.p1Fill, status: dom.p1Status },
    { panel: dom.p2Panel, name: dom.p2Name, score: dom.p2Score, fill: dom.p2Fill, status: dom.p2Status },
  ];
}

const show = (el, on) => el && el.classList.toggle("hidden", !on);

// ----- HUD mỗi frame -----
export function updateHud() {
  const g = state.game;
  show(dom.startScreen, !state.running);
  show(dom.playScreen, state.running && g.phase === "idle");
  show(dom.resultScreen, state.running && g.phase === "over");
  show(dom.targetCard, state.running && g.phase === "playing");
  setLive(state.running && g.phase === "playing" && !state.paused);

  if (g.phase === "playing" && g.target) {
    dom.targetName.textContent = g.target.vi;
    dom.targetDesc.textContent = g.target.desc;
    dom.timeLeft.textContent = Math.ceil(g.timeLeft);
  }

  const n = Math.min(state.config.players, 2);
  for (let i = 0; i < 2; i++) {
    const P = panels[i];
    const slot = state.players[i];
    const on = i < n;
    show(P.panel, on);
    if (!on) continue;
    P.name.textContent = n === 1 ? "Người chơi" : `Người chơi ${i + 1}`;
    P.score.textContent = slot.score;
    const pct = slot.present ? slot.matchPct : 0;
    P.fill.style.width = pct + "%";
    P.fill.classList.toggle("match", pct >= GAME.THRESH);
    P.status.textContent = !slot.present
      ? "Hãy đứng vào khung hình"
      : pct >= GAME.THRESH ? "Giữ nguyên!" : `Khớp ${pct}%`;
  }

  if (g.phase === "over") dom.resultText.innerHTML = buildResult();
}

function buildResult() {
  const n = Math.min(state.config.players, 2);
  if (n === 1) {
    return `Bạn đạt <b>${state.players[0].score}</b> tư thế đúng! 🎉`;
  }
  const s1 = state.players[0].score, s2 = state.players[1].score;
  const verdict = s1 === s2 ? "Hoà! 🤝" : s1 > s2 ? "Người chơi 1 thắng! 🏆" : "Người chơi 2 thắng! 🏆";
  return `P1: <b>${s1}</b> &nbsp;•&nbsp; P2: <b>${s2}</b><br>${verdict}`;
}

export function updateFps(now) {
  const dt = now - state.lastTs;
  state.lastTs = now;
  if (dt > 0) {
    const inst = 1000 / dt;
    state.smoothFps = state.smoothFps ? state.smoothFps * 0.9 + inst * 0.1 : inst;
  }
}

export function setLive(on) {
  if (!dom.liveBadge) return;
  dom.liveBadge.dataset.on = String(on);
  dom.liveText.textContent = on ? "LIVE" : "OFFLINE";
}

// ----- Loader / Error -----
export function showLoader(msg) { dom.loaderText.textContent = msg; show(dom.loader, true); }
export function hideLoader() { show(dom.loader, false); }
export function showError(msg) {
  dom.errorMsg.textContent = msg;
  show(dom.errorScreen, true);
  show(dom.startScreen, false);
  hideLoader();
}
export function hideError() { show(dom.errorScreen, false); }

function toast(msg) {
  if (!dom.toast) return;
  dom.toast.textContent = msg;
  dom.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => dom.toast.classList.remove("show"), 2200);
}

// ----- Điều khiển -----
function togglePlayers() {
  state.config.players = state.config.players === 1 ? 2 : 1;
  updatePlayersBtn();
}
function updatePlayersBtn() {
  dom.playersBtn.textContent = `👥 Người chơi: ${state.config.players}`;
}

function startCapture() {
  if (capturing) return;
  if (!state.running) { toast("Hãy bật camera trước"); return; }
  if (!state.players[0].present || !state.players[0].lm) { toast("Hãy đứng vào khung hình"); return; }
  capturing = true;
  show(dom.captureOverlay, true);
  dom.captureMsg.textContent = "Giữ nguyên tư thế muốn ghi…";
  let c = 3;
  dom.captureCount.textContent = c;
  const iv = setInterval(() => {
    c--;
    if (c > 0) { dom.captureCount.textContent = c; return; }
    clearInterval(iv);
    const lm = state.players[0].lm;
    show(dom.captureOverlay, false);
    capturing = false;
    if (!lm) { toast("Không thấy người chơi"); return; }
    const name = window.prompt("Tên tư thế mới:", "");
    if (name && name.trim()) {
      const pose = addCapturedPose(lm, name.trim());
      toast("Đã thêm tư thế: " + pose.vi);
    }
  }, 800);
}

function buildThemeSwitcher() {
  dom.themeSelect.innerHTML = "";
  for (const [name, t] of Object.entries(THEMES)) {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = t.label;
    dom.themeSelect.appendChild(opt);
  }
  dom.themeSelect.value = getThemeName();
}

/** Nối control (trừ startBtn/retryBtn — do main nối với camera). */
export function bindControls() {
  dom.playersBtn.addEventListener("click", togglePlayers);
  dom.captureBtn.addEventListener("click", startCapture);
  dom.skipBtn.addEventListener("click", () => skipTarget());
  dom.themeSelect.addEventListener("change", (e) => applyTheme(e.target.value));
  dom.playBtn.addEventListener("click", () => startGame());
  dom.replayBtn.addEventListener("click", () => startGame());
  buildThemeSwitcher();
  updatePlayersBtn();
}
