/* ============================================================
   render.js — Vẽ khung xương người chơi + hình tư thế mẫu (Layer 3)
   Overlay (selfie-mirror): khung xương neon, đổi sang xanh khi khớp,
   vòng tiến trình giữ tư thế. RefCanvas (không gương): hình que mẫu.
   ============================================================ */

import { state, dom } from "./state.js";
import { getCanvasTheme } from "./theme.js";
import { LM, POSE_CONNECTIONS } from "./pose.js";
import { GAME } from "./game.js";

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const JOINTS = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
const vis = (lm, i) => (lm[i]?.visibility ?? 1) >= 0.5;

export function drawScene() {
  const ctx = state.ctx;
  if (!ctx) return;
  const W = dom.overlay.width, H = dom.overlay.height;
  ctx.clearRect(0, 0, W, H);
  const theme = getCanvasTheme();

  ctx.save();
  ctx.translate(W, 0);
  ctx.scale(-1, 1); // gương selfie
  for (const p of state.players.slice(0, Math.min(state.config.players, 2))) {
    if (p.present && p.lm) drawBody(ctx, p, W, H, theme);
  }
  ctx.restore();
}

function drawBody(ctx, p, W, H, theme) {
  const lm = p.lm;
  const baseHue = (theme.hueBase + p.slot * theme.huePerHand) % 360;
  const hue = lerp(baseHue, 135, clamp(p.matchPct / 100, 0, 1)); // → xanh khi khớp cao
  const matched = p.matchPct >= GAME.THRESH;
  const blur = state.qualityTier === "low" ? 12 : 20;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Đoạn xương — quầng sáng + lõi trắng
  for (const [a, b] of POSE_CONNECTIONS) {
    if (!vis(lm, a) || !vis(lm, b)) continue;
    const x1 = lm[a].x * W, y1 = lm[a].y * H, x2 = lm[b].x * W, y2 = lm[b].y * H;
    ctx.strokeStyle = `hsl(${hue} ${theme.sat}% ${theme.light}%)`;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = blur;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2;
    ctx.strokeStyle = `rgba(255,255,255,${theme.coreAlpha})`;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  // Khớp
  ctx.shadowBlur = 0;
  for (const i of JOINTS) {
    if (!vis(lm, i)) continue;
    ctx.fillStyle = `hsl(${hue} ${theme.sat}% ${theme.jointLight}%)`;
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(lm[i].x * W, lm[i].y * H, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.shadowBlur = 0;

  // Đầu
  if (vis(lm, LM.NOSE) && vis(lm, LM.L_SH) && vis(lm, LM.R_SH)) {
    const r = Math.hypot((lm[LM.L_SH].x - lm[LM.R_SH].x) * W, (lm[LM.L_SH].y - lm[LM.R_SH].y) * H) * 0.35 + 8;
    ctx.strokeStyle = `hsl(${hue} ${theme.sat}% ${theme.light}%)`;
    ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = blur; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(lm[LM.NOSE].x * W, lm[LM.NOSE].y * H, r, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Vòng tiến trình giữ tư thế quanh thân
  if (vis(lm, 11) && vis(lm, 12) && vis(lm, 23) && vis(lm, 24)) {
    const cx = ((lm[11].x + lm[12].x + lm[23].x + lm[24].x) / 4) * W;
    const cy = ((lm[11].y + lm[12].y + lm[23].y + lm[24].y) / 4) * H;
    const ringR = Math.hypot((lm[11].x - lm[12].x) * W, (lm[11].y - lm[12].y) * H) * 0.9 + 22;
    ctx.lineWidth = 6;
    ctx.strokeStyle = "rgba(255,255,255,0.10)";
    ctx.beginPath(); ctx.arc(cx, cy, ringR, 0, Math.PI * 2); ctx.stroke();
    if (p.holdProgress > 0) {
      ctx.strokeStyle = matched ? "hsl(135 90% 55%)" : `hsl(${hue} ${theme.sat}% 60%)`;
      ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.holdProgress);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    // chớp sáng khi ghi điểm (vòng nở ra — đối xứng nên không bị gương)
    if (p.flash > 0) {
      const t = 1 - p.flash / 700;
      ctx.globalAlpha = clamp(p.flash / 700, 0, 1) * 0.8;
      ctx.strokeStyle = "hsl(135 90% 60%)";
      ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 24; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(cx, cy, ringR * (1 + t * 1.2), 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    }
  }
}

/** Vẽ hình que tư thế mẫu trên canvas riêng (không gương). */
export function drawReference() {
  const cv = dom.refCanvas;
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const w = cv.width, h = cv.height;
  ctx.clearRect(0, 0, w, h);
  const pose = state.game.target;
  if (!pose) return;
  const theme = getCanvasTheme();
  const lm = pose.lm;
  const hue = theme.hueBase;

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = `hsl(${hue} ${theme.sat}% ${theme.light}%)`;
  ctx.shadowColor = ctx.strokeStyle;
  ctx.shadowBlur = 10;
  ctx.lineWidth = 5;
  for (const [a, b] of POSE_CONNECTIONS) {
    if (!lm[a] || !lm[b]) continue;
    ctx.beginPath();
    ctx.moveTo(lm[a].x * w, lm[a].y * h);
    ctx.lineTo(lm[b].x * w, lm[b].y * h);
    ctx.stroke();
  }
  if (lm[LM.NOSE] && lm[11] && lm[12]) {
    const r = Math.hypot((lm[11].x - lm[12].x) * w, (lm[11].y - lm[12].y) * h) * 0.45 + 4;
    ctx.beginPath();
    ctx.arc(lm[LM.NOSE].x * w, lm[LM.NOSE].y * h, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
}
