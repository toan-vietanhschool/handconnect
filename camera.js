/* ============================================================
   camera.js — Webcam + vòng đời stream (Layer 1)
   Không import ui/main; nhận callback qua tham số.
   ============================================================ */

import { state, dom } from "./state.js";
import { ensurePoseModel } from "./pose.js";

export function resizeCanvas() {
  if (dom.video?.videoWidth) {
    dom.overlay.width = dom.video.videoWidth;
    dom.overlay.height = dom.video.videoHeight;
  }
}

/** Mở camera + đảm bảo model. Ném lỗi để caller hiển thị (describeError). */
export async function openCamera(onProgress) {
  await ensurePoseModel(onProgress);
  onProgress?.("Đang mở camera…");
  state.stream = await navigator.mediaDevices.getUserMedia({
    video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
    audio: false,
  });
  dom.video.srcObject = state.stream;
  await dom.video.play();

  dom.overlay.width = dom.video.videoWidth || 1280;
  dom.overlay.height = dom.video.videoHeight || 720;

  const now = performance.now();
  state.running = true;
  state.paused = false;
  state.lastTs = now;
  state.lastDetectTs = now;
  state._lastRender = now;
}

export function stopCamera() {
  state.running = false;
  if (state.stream) {
    state.stream.getTracks().forEach((t) => t.stop());
    state.stream = null;
  }
  if (state.ctx) state.ctx.clearRect(0, 0, dom.overlay.width, dom.overlay.height);
}

export function describeError(err) {
  const name = err?.name || "";
  if (name === "NotAllowedError" || name === "SecurityError")
    return "Bạn đã từ chối quyền camera. Hãy cấp quyền trong trình duyệt rồi thử lại.";
  if (name === "NotFoundError" || name === "OverconstrainedError")
    return "Không tìm thấy webcam phù hợp trên thiết bị.";
  if (name === "NotReadableError")
    return "Camera đang bị ứng dụng khác chiếm dụng.";
  if (location.protocol === "file:")
    return "Trang đang mở qua file://. Webcam + ES modules yêu cầu http(s) — hãy chạy bằng local server (xem README).";
  return (err?.message || "Lỗi không xác định") + " — thử mở qua http://localhost.";
}
