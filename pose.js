/* ============================================================
   pose.js — MediaPipe Pose Landmarker + hình học tư thế (Layer 1)
   33 điểm toàn thân; chấm khớp bằng GÓC KHỚP (bất biến vị trí/tỉ lệ).
   ============================================================ */

import {
  FilesetResolver,
  PoseLandmarker,
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
import { state } from "./state.js";

const VISION_VERSION = "0.10.14";
const WASM_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VISION_VERSION}/wasm`;
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

export const NUM_LANDMARKS = 33;

// Chỉ số landmark dùng đến
export const LM = {
  NOSE: 0,
  L_SH: 11, R_SH: 12, L_EL: 13, R_EL: 14, L_WR: 15, R_WR: 16,
  L_HIP: 23, R_HIP: 24, L_KN: 25, R_KN: 26, L_AN: 27, R_AN: 28,
};

// Khung xương thân (bỏ chi tiết mặt; đầu vẽ riêng từ mũi)
export const POSE_CONNECTIONS = [
  [11, 12],          // vai
  [11, 13], [13, 15], // tay trái
  [12, 14], [14, 16], // tay phải
  [11, 23], [12, 24], // thân
  [23, 24],          // hông
  [23, 25], [25, 27], // chân trái
  [24, 26], [26, 28], // chân phải
];

// Các góc khớp dùng để so khớp tư thế  {key, a, b, c}  (góc tại b)
export const ANGLE_DEFS = [
  { key: "lElbow", a: 11, b: 13, c: 15 },
  { key: "rElbow", a: 12, b: 14, c: 16 },
  { key: "lShoulder", a: 13, b: 11, c: 23 },
  { key: "rShoulder", a: 14, b: 12, c: 24 },
  { key: "lHip", a: 11, b: 23, c: 25 },
  { key: "rHip", a: 12, b: 24, c: 26 },
  { key: "lKnee", a: 23, b: 25, c: 27 },
  { key: "rKnee", a: 24, b: 26, c: 28 },
];

const MIN_VIS = 0.5;
const TOL_DEG = 42; // sai số mỗi góc để còn được điểm

/** Góc ABC (độ, 0..180). */
function jointAngle(lm, a, b, c) {
  const ux = lm[a].x - lm[b].x, uy = lm[a].y - lm[b].y;
  const vx = lm[c].x - lm[b].x, vy = lm[c].y - lm[b].y;
  const dot = ux * vx + uy * vy;
  const cross = ux * vy - uy * vx;
  return Math.abs(Math.atan2(cross, dot)) * 180 / Math.PI;
}

function visible(lm, i) {
  return (lm[i]?.visibility ?? 1) >= MIN_VIS;
}

/** {key: angle|null}. null nếu thiếu điểm (không nhìn thấy). */
export function computeAngles(lm) {
  const out = {};
  for (const d of ANGLE_DEFS) {
    out[d.key] = visible(lm, d.a) && visible(lm, d.b) && visible(lm, d.c)
      ? jointAngle(lm, d.a, d.b, d.c)
      : null;
  }
  return out;
}

/**
 * So khớp 2 bộ góc → { pct (0..100), count (số góc so được) }.
 * Mỗi góc: điểm = max(0, 1 - |Δ|/TOL). Trung bình các góc khả dụng.
 */
export function matchScore(playerAngles, targetAngles) {
  let sum = 0, count = 0;
  for (const d of ANGLE_DEFS) {
    const t = targetAngles[d.key];
    const p = playerAngles[d.key];
    if (t == null || p == null) continue;
    sum += Math.max(0, 1 - Math.abs(p - t) / TOL_DEG);
    count++;
  }
  return { pct: count ? Math.round((sum / count) * 100) : 0, count };
}

export async function ensurePoseModel(onProgress) {
  if (state.poseLandmarker) return state.poseLandmarker;
  onProgress?.("Đang tải mô hình tư thế…");
  const vision = await FilesetResolver.forVisionTasks(WASM_URL);
  const opts = (delegate) => ({
    baseOptions: { modelAssetPath: MODEL_URL, delegate },
    runningMode: "VIDEO",
    numPoses: 2,
    minPoseDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });
  try {
    state.poseLandmarker = await PoseLandmarker.createFromOptions(vision, opts("GPU"));
  } catch (err) {
    console.warn("GPU delegate lỗi, dùng CPU:", err);
    state.poseLandmarker = await PoseLandmarker.createFromOptions(vision, opts("CPU"));
  }
  return state.poseLandmarker;
}
