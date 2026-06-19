/* ============================================================
   oneEuro.js — Bộ lọc 1€ (One-Euro) khử rung landmark (Layer 0)
   Cutoff thích nghi theo tốc độ: đứng yên → mượt mạnh,
   chuyển động nhanh → ít trễ. Dùng chung cho mọi loại landmark.
   ============================================================ */

const TWO_PI = Math.PI * 2;

function alpha(cutoff, dt) {
  const tau = 1 / (TWO_PI * cutoff);
  return 1 / (1 + tau / dt);
}

class LowPassFilter {
  constructor() {
    this.hatPrev = 0;
    this.initialized = false;
  }
  filter(x, a) {
    if (!this.initialized) {
      this.hatPrev = x;
      this.initialized = true;
      return x;
    }
    const hat = a * x + (1 - a) * this.hatPrev;
    this.hatPrev = hat;
    return hat;
  }
  reset() {
    this.initialized = false;
    this.hatPrev = 0;
  }
}

export class OneEuroFilter {
  constructor({ minCutoff = 1.4, beta = 0.012, dCutoff = 1.0 } = {}) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
    this.xFilt = new LowPassFilter();
    this.dxFilt = new LowPassFilter();
    this.xPrev = 0;
    this.hasPrev = false;
  }
  filter(x, dt) {
    if (dt <= 0) dt = 1 / 30;
    const dx = this.hasPrev ? (x - this.xPrev) / dt : 0;
    const edx = this.dxFilt.filter(dx, alpha(this.dCutoff, dt));
    const cutoff = this.minCutoff + this.beta * Math.abs(edx);
    const hatX = this.xFilt.filter(x, alpha(cutoff, dt));
    this.xPrev = x;
    this.hasPrev = true;
    return hatX;
  }
  reset() {
    this.xFilt.reset();
    this.dxFilt.reset();
    this.hasPrev = false;
  }
}

/** n landmark × {x,y,z} bộ lọc. */
export function makeLandmarkFilters(n, cfg) {
  const lm = [];
  for (let i = 0; i < n; i++) {
    lm.push({ x: new OneEuroFilter(cfg), y: new OneEuroFilter(cfg), z: new OneEuroFilter(cfg) });
  }
  return {
    lm,
    reset() { for (const f of lm) { f.x.reset(); f.y.reset(); f.z.reset(); } },
  };
}

/** Trả mảng MỚI đã lọc (giữ visibility). */
export function smoothLandmarks(filters, rawLm, dt) {
  const n = filters.lm.length;
  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    const r = rawLm[i];
    const f = filters.lm[i];
    out[i] = {
      x: f.x.filter(r.x, dt),
      y: f.y.filter(r.y, dt),
      z: f.z.filter(r.z ?? 0, dt),
      visibility: r.visibility ?? 1,
    };
  }
  return out;
}
