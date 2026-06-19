/* ============================================================
   main.js — Composition root (Layer 5)
   Vòng RAF: nhận diện tư thế → gán người chơi → chấm điểm → vẽ.
   ============================================================ */

import { state, dom } from "./state.js";
import {
  cacheDom, bindControls, updateHud, updateFps,
  showLoader, hideLoader, showError, hideError,
} from "./ui.js";
import { resolveInitialTheme, applyTheme, effectiveHueSpeed } from "./theme.js";
import { openCamera, describeError, resizeCanvas } from "./camera.js";
import { initPlayers, assignPlayers } from "./players.js";
import { tickGame } from "./game.js";
import { drawScene, drawReference } from "./render.js";

boot();

function boot() {
  cacheDom();
  state.ctx = dom.overlay.getContext("2d");
  applyTheme(resolveInitialTheme());
  initPlayers();
  bindControls();
  dom.startBtn.addEventListener("click", handleStart);
  dom.retryBtn.addEventListener("click", handleStart);
  dom.video.addEventListener("loadedmetadata", resizeCanvas);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state.running) state.paused = true;
    else if (!document.hidden) state.paused = false;
  });
}

async function handleStart() {
  hideError();
  try {
    await openCamera(showLoader);
    hideLoader();
    requestAnimationFrame(loop);
  } catch (err) {
    hideLoader();
    showError(describeError(err));
  }
}

function loop() {
  if (!state.running) return;
  const now = performance.now();

  // detection-paced
  if (!state.paused && state.poseLandmarker && dom.video.readyState >= 2 &&
      dom.video.currentTime !== state.lastVideoTime) {
    state.lastVideoTime = dom.video.currentTime;
    state.latest = state.poseLandmarker.detectForVideo(dom.video, now);
    const detDt = Math.max(1e-3, (now - state.lastDetectTs) / 1000);
    state.lastDetectTs = now;
    assignPlayers(state.latest, detDt);
  }

  // render-paced
  const renderDt = Math.min(100, now - (state._lastRender || now));
  state._lastRender = now;
  if (!state.paused) tickGame(renderDt);
  drawScene();
  drawReference();
  updateFps(now);
  updateHud();
  state.frameHue = (state.frameHue + effectiveHueSpeed()) % 360;

  requestAnimationFrame(loop);
}
