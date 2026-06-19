/* ============================================================
   game.js — Máy trạng thái + chấm điểm (Layer 2)
   Tư thế mẫu chung; người chơi giữ đúng → +điểm, sang tư thế kế.
   ============================================================ */

import { state } from "./state.js";
import { computeAngles, matchScore } from "./pose.js";
import { pickRandom } from "./poses.js";
import { activePlayers, resetScores } from "./players.js";

const SESSION = 90;    // độ dài ván (giây)
const HOLD_MS = 1300;  // giữ đúng bao lâu để ghi điểm
const THRESH = 80;     // % khớp tối thiểu
const MIN_ANGLES = 4;  // cần ≥ 4 góc khả dụng mới tính

export const GAME = { SESSION, HOLD_MS, THRESH };

export function startGame() {
  resetScores();
  const g = state.game;
  g.phase = "playing";
  g.timeLeft = SESSION;
  g.lastTargetId = null;
  nextTarget();
}

export function endGame() { state.game.phase = "over"; }

export function backToIdle() {
  state.game.phase = "idle";
  state.game.target = null;
}

function nextTarget() {
  const t = pickRandom(state.game.lastTargetId);
  state.game.target = t;
  state.game.lastTargetId = t ? t.id : null;
  for (const p of state.players) { p.holdMs = 0; p.holdProgress = 0; }
}

/** GV bấm "Đổi tư thế" thủ công. */
export function skipTarget() {
  if (state.game.phase === "playing") nextTarget();
}

export function tickGame(dtMs) {
  const g = state.game;
  if (g.phase !== "playing") return;

  g.timeLeft -= dtMs / 1000;
  if (g.timeLeft <= 0) { g.timeLeft = 0; endGame(); return; }

  const target = g.target;
  if (!target) return;

  for (const p of activePlayers()) {
    if (p.flash > 0) p.flash = Math.max(0, p.flash - dtMs);

    if (!p.present || !p.lm) {
      p.matchPct = 0;
      p.holdMs = Math.max(0, p.holdMs - dtMs);
      p.holdProgress = p.holdMs / HOLD_MS;
      continue;
    }

    const res = matchScore(computeAngles(p.lm), target.angles);
    p.matchPct = res.count >= MIN_ANGLES ? res.pct : 0;

    if (p.matchPct >= THRESH) {
      p.holdMs += dtMs;
      if (p.holdMs >= HOLD_MS) {
        p.score++;
        p.flash = 700;
        nextTarget();
        return; // đổi mục tiêu — xử lý người còn lại ở frame sau
      }
    } else {
      p.holdMs = Math.max(0, p.holdMs - dtMs * 0.6);
    }
    p.holdProgress = Math.min(1, p.holdMs / HOLD_MS);
  }
}
