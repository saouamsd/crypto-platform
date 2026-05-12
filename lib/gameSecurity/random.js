import crypto from "crypto";

function randUint32() {
  const buf = crypto.randomBytes(4);
  return buf.readUInt32BE(0);
}

function uniform0to1() {
  // Map uint32 -> [0,1)
  const u = randUint32();
  return u / 2 ** 32;
}

export function sampleWeighted(options) {
  // options: [{ value: any, weight: number }...]
  // Uses crypto CSPRNG, not Math.random.
  const cleaned = options
    .map((o) => ({ value: o.value, weight: Number(o.weight) }))
    .filter((o) => Number.isFinite(o.weight) && o.weight > 0);

  if (cleaned.length === 0) throw new Error("No weighted options");

  const total = cleaned.reduce((acc, o) => acc + o.weight, 0);
  if (!(total > 0)) throw new Error("Invalid total weight");

  const r = uniform0to1() * total;
  let acc = 0;
  for (const o of cleaned) {
    acc += o.weight;
    if (r < acc) return o.value;
  }
  // Fallback for any floating rounding issues
  return cleaned[cleaned.length - 1].value;
}

export function generateCrashPoint({ min = 1, max = 25 } = {}) {
  // Production-grade: server-only CSPRNG.
  // Note: A real crash game often uses a specific curve (e.g., provably fair / bustabit-like).
  // Here we implement a secure random with a conservative distribution similar to the original bands.

  // Generate a raw selector in [0,1)
  const u = uniform0to1();

  // Match the original rough bands, but with CSPRNG (not predictable).
  // 50%: 1x - 3x
  // 30%: 2x - 7x
  // 20%: 5x - 25x
  let lo, hi;
  if (u < 0.5) {
    lo = 1;
    hi = 3;
  } else if (u < 0.8) {
    lo = 2;
    hi = 7;
  } else {
    lo = 5;
    hi = 25;
  }

  const x = lo + uniform0to1() * (hi - lo);
  // Keep 2 decimals for storage/display
  return Math.round(x * 100) / 100;
}

