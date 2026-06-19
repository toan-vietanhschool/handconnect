/* ============================================================
   theme.js — Nguồn màu DUY NHẤT (Layer 0)
   Mỗi theme có css{} (biến UI) + canvas{} (cấu hình vẽ skeleton).
   Ưu tiên: ?theme= > localStorage > mặc định.
   ============================================================ */

const STORAGE_KEY = "handconnect.theme";
const DEFAULT = "cyber";

export const THEMES = {
  cyber: {
    label: "Cyber",
    css: { "--accent": "#22d3ee", "--accent-2": "#f472b6", "--accent-3": "#a855f7", "--glow-rgb": "34, 211, 238" },
    canvas: { hueBase: 0, huePerHand: 150, huePerSeg: 14, hueSpeed: 2, sat: 100, light: 60, jointLight: 66, coreAlpha: 0.85, ghostHueShift: 40, particleSat: 100 },
  },
  synthwave: {
    label: "Synthwave",
    css: { "--accent": "#ff4d9d", "--accent-2": "#7a5cff", "--accent-3": "#ff8a3d", "--glow-rgb": "255, 77, 157" },
    canvas: { hueBase: 300, huePerHand: 60, huePerSeg: 7, hueSpeed: 1.4, sat: 100, light: 62, jointLight: 68, coreAlpha: 0.85, ghostHueShift: 28, particleSat: 100 },
  },
  matrix: {
    label: "Matrix",
    css: { "--accent": "#39ff14", "--accent-2": "#7CFC00", "--accent-3": "#00ff7f", "--glow-rgb": "57, 255, 20" },
    canvas: { hueBase: 120, huePerHand: 8, huePerSeg: 2, hueSpeed: 0, sat: 100, light: 55, jointLight: 60, coreAlpha: 0.9, ghostHueShift: 6, particleSat: 100 },
  },
  plasma: {
    label: "Plasma",
    css: { "--accent": "#7dd3fc", "--accent-2": "#a78bfa", "--accent-3": "#f0abfc", "--glow-rgb": "125, 211, 252" },
    canvas: { hueBase: 190, huePerHand: 120, huePerSeg: 10, hueSpeed: 2.4, sat: 95, light: 66, jointLight: 72, coreAlpha: 0.8, ghostHueShift: 50, particleSat: 90 },
  },
};

let current = DEFAULT;
let cachedCanvas = THEMES[DEFAULT].canvas;

function safeGet() {
  try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
}
function safeSet(v) {
  try { localStorage.setItem(STORAGE_KEY, v); } catch { /* Safari private / file:// */ }
}

export function resolveInitialTheme() {
  let name = null;
  try {
    const p = new URLSearchParams(location.search).get("theme");
    if (p) name = p;
  } catch { /* ignore */ }
  if (!name || !THEMES[name]) name = safeGet();
  if (!name || !THEMES[name]) name = DEFAULT;
  return name;
}

export function applyTheme(name) {
  if (!THEMES[name]) name = DEFAULT;
  current = name;
  cachedCanvas = THEMES[name].canvas;
  const root = document.documentElement;
  for (const [k, v] of Object.entries(THEMES[name].css)) {
    root.style.setProperty(k, v);
  }
  root.dataset.theme = name;
  safeSet(name);
  return name;
}

export function getThemeName() { return current; }

/** Hot-path: trả về tham chiếu cached, KHÔNG copy (tránh alloc mỗi segment). */
export function getCanvasTheme() { return cachedCanvas; }

export function isReducedMotion() {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
  catch { return false; }
}

/** 0 khi reduced-motion → đóng băng frameHue. */
export function effectiveHueSpeed() {
  return isReducedMotion() ? 0 : cachedCanvas.hueSpeed;
}
