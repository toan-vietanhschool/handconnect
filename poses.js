/* ============================================================
   poses.js — Thư viện tư thế mẫu + GV tự ghi (Layer 1)
   Mỗi tư thế: landmark chuẩn hoá (hộp 0..1) để vẽ hình que +
   bộ góc khớp (tính sẵn) để chấm điểm.
   ============================================================ */

import { computeAngles } from "./pose.js";

const KEY_IDX = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
const pt = (x, y) => ({ x, y, visibility: 1 });

// Khung đứng trung tính (mặt nhìn camera)
const BASE = {
  0: pt(0.50, 0.15),
  11: pt(0.40, 0.30), 12: pt(0.60, 0.30),
  13: pt(0.36, 0.45), 14: pt(0.64, 0.45),
  15: pt(0.34, 0.60), 16: pt(0.66, 0.60),
  23: pt(0.44, 0.56), 24: pt(0.56, 0.56),
  25: pt(0.44, 0.76), 26: pt(0.56, 0.76),
  27: pt(0.44, 0.95), 28: pt(0.56, 0.95),
};

const merge = (ov) => ({ ...BASE, ...ov });

const BUILT_IN = [
  {
    id: "tpose", vi: "Chữ T", en: "T-Pose", desc: "Dang ngang hai tay thành chữ T",
    lm: merge({ 13: pt(0.26, 0.30), 15: pt(0.12, 0.30), 14: pt(0.74, 0.30), 16: pt(0.88, 0.30) }),
  },
  {
    id: "handsup", vi: "Giơ hai tay", en: "Hands Up", desc: "Giơ thẳng hai tay lên trời",
    lm: merge({ 13: pt(0.36, 0.16), 15: pt(0.32, 0.04), 14: pt(0.64, 0.16), 16: pt(0.68, 0.04) }),
  },
  {
    id: "star", vi: "Ngôi sao", en: "Star", desc: "Tay và chân dang rộng thành hình sao",
    lm: merge({
      13: pt(0.30, 0.20), 15: pt(0.16, 0.10), 14: pt(0.70, 0.20), 16: pt(0.84, 0.10),
      25: pt(0.38, 0.74), 27: pt(0.30, 0.95), 26: pt(0.62, 0.74), 28: pt(0.70, 0.95),
    }),
  },
  {
    id: "squat", vi: "Khom gối", en: "Squat", desc: "Khuỵu gối, hạ thấp người, tay đưa trước",
    lm: merge({
      23: pt(0.44, 0.60), 24: pt(0.56, 0.60),
      25: pt(0.40, 0.74), 27: pt(0.44, 0.88), 26: pt(0.60, 0.74), 28: pt(0.56, 0.88),
      13: pt(0.38, 0.48), 15: pt(0.40, 0.40), 14: pt(0.62, 0.48), 16: pt(0.60, 0.40),
    }),
  },
  {
    id: "hips", vi: "Chống hông", en: "Hands on Hips", desc: "Hai tay chống vào hông, khuỷu hướng ra",
    lm: merge({ 13: pt(0.30, 0.42), 15: pt(0.41, 0.54), 14: pt(0.70, 0.42), 16: pt(0.59, 0.54) }),
  },
  {
    id: "head", vi: "Tay lên đầu", en: "Hands on Head", desc: "Đưa hai tay lên chạm đỉnh đầu",
    lm: merge({ 13: pt(0.34, 0.24), 15: pt(0.46, 0.15), 14: pt(0.66, 0.24), 16: pt(0.54, 0.15) }),
  },
];

// Tính sẵn góc cho mỗi tư thế
for (const p of BUILT_IN) p.angles = computeAngles(p.lm);

let active = BUILT_IN.slice();
let capCount = 0;

export function getPoses() { return active; }

export function pickRandom(excludeId) {
  const pool = active.length > 1 ? active.filter((p) => p.id !== excludeId) : active;
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Chuẩn hoá landmark người chơi vào hộp 0..1 (giữ tỉ lệ) để vẽ hình que. */
function normalizeForDisplay(lm) {
  let minX = 1, minY = 1, maxX = 0, maxY = 0;
  for (const i of KEY_IDX) {
    const p = lm[i]; if (!p) continue;
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const rx = maxX - minX || 1, ry = maxY - minY || 1;
  const range = Math.max(rx, ry);
  const boxMin = 0.12, boxSize = 0.76;
  const offX = (range - rx) / 2, offY = (range - ry) / 2;
  const out = {};
  for (const i of KEY_IDX) {
    const p = lm[i]; if (!p) continue;
    out[i] = {
      x: boxMin + ((p.x - minX) + offX) / range * boxSize,
      y: boxMin + ((p.y - minY) + offY) / range * boxSize,
      visibility: p.visibility ?? 1,
    };
  }
  return out;
}

/** GV ghi tư thế từ landmark người chơi hiện tại. Trả về pose mới. */
export function addCapturedPose(lm, name) {
  capCount++;
  const display = normalizeForDisplay(lm);
  const pose = {
    id: `cap-${capCount}`,
    vi: name || `Tư thế ${capCount}`,
    en: name || `Pose ${capCount}`,
    desc: "Tư thế do giáo viên ghi",
    lm: display,
    angles: computeAngles(lm), // góc từ landmark gốc (bất biến tỉ lệ)
    captured: true,
  };
  active.push(pose);
  return pose;
}

export function resetPoses() {
  active = BUILT_IN.slice();
  capCount = 0;
}
