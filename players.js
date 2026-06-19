/* ============================================================
   players.js — Gán & theo dõi tối đa 2 người chơi (Layer 2)
   Sắp theo vị trí ngang (trái = P1, phải = P2) cho ổn định.
   ============================================================ */

import { state } from "./state.js";
import { makeLandmarkFilters, smoothLandmarks } from "./oneEuro.js";
import { NUM_LANDMARKS, LM } from "./pose.js";

export function initPlayers() {
  state.players = [0, 1].map((i) => ({
    filters: makeLandmarkFilters(NUM_LANDMARKS, state.config.smooth),
    lm: null,
    present: false,
    matchPct: 0,
    holdMs: 0,
    holdProgress: 0,
    score: 0,
    flash: 0,
    slot: i,
  }));
}

function torsoX(lm) {
  return (lm[LM.L_SH].x + lm[LM.R_SH].x + lm[LM.L_HIP].x + lm[LM.R_HIP].x) / 4;
}

/** Gán landmark vào slot + smoothing. Chạy mỗi detection mới. */
export function assignPlayers(result, dt) {
  const poses = (result && result.landmarks) ? result.landmarks.slice() : [];
  poses.sort((a, b) => torsoX(a) - torsoX(b));
  const n = Math.min(state.config.players, 2);
  for (let i = 0; i < 2; i++) {
    const slot = state.players[i];
    if (i < n && i < poses.length) {
      slot.lm = smoothLandmarks(slot.filters, poses[i], dt);
      slot.present = true;
    } else {
      slot.present = false;
    }
  }
}

export function activePlayers() {
  return state.players.slice(0, Math.min(state.config.players, 2));
}

export function presentCount() {
  return activePlayers().filter((p) => p.present).length;
}

export function resetScores() {
  for (const p of state.players) {
    p.score = 0; p.holdMs = 0; p.holdProgress = 0; p.matchPct = 0; p.flash = 0;
  }
}
