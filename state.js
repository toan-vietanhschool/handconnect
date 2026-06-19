/* ============================================================
   state.js — Singleton trạng thái dùng chung (Layer 0)
   PoseMatch — game khớp tư thế toàn thân.
   KHÔNG import module app nào → không thể tạo vòng lặp.
   ============================================================ */

export const state = {
  // --- runtime ---
  poseLandmarker: null,
  stream: null,
  running: false,
  paused: false,
  ctx: null,       // ctx của canvas overlay (gán ở main)

  // --- timing ---
  lastVideoTime: -1,
  latest: null,
  lastDetectTs: 0,
  _lastRender: 0,
  lastTs: 0,
  smoothFps: 0,

  // --- hình ảnh ---
  frameHue: 0,
  qualityTier: "high",

  // --- cấu hình ---
  config: {
    players: 1, // 1 hoặc 2
    smooth: { minCutoff: 1.6, beta: 0.015, dCutoff: 1.0 },
  },

  // --- người chơi (luôn 2 slot; config.players quyết định số active) ---
  players: [], // [{ filters, lm, present, matchPct, holdMs, holdProgress, score, hue, flash }]

  // --- trạng thái game ---
  game: {
    phase: "idle", // 'idle' | 'playing' | 'over'
    timeLeft: 0,
    target: null,       // pose đang yêu cầu
    lastTargetId: null,
  },
};

// Cache DOM — điền bởi cacheDom() trong ui.js
export const dom = {};
