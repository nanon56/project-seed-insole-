// Movement Score: a wellness guide built from insole data. Not a medical assessment.
// Weights are product assumptions until validated with real sensor studies.
export const WEIGHTS = { activity: 0.35, steadiness: 0.25, balance: 0.2, posture: 0.2 };

const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));

export function scoreParts(day, goals) {
  const steps = Math.min(day.steps / goals.steps, 1);
  const active = Math.min(day.activeMin / goals.activeMin, 1);
  return {
    activity: clamp(((steps + active) / 2) * 100),
    steadiness: clamp(day.evenness),
    // 50/50 is ideal; each point of difference costs 8
    balance: day.leftShare == null ? null : clamp(100 - Math.abs(day.leftShare - 50) * 8),
    posture: clamp(day.posture),
  };
}

export function movementScore(day, goals) {
  const parts = scoreParts(day, goals);
  // A missing part (e.g. one insole offline) is left out and the rest re-weighted
  let sum = 0, w = 0;
  for (const k in WEIGHTS) if (parts[k] != null) { sum += parts[k] * WEIGHTS[k]; w += WEIGHTS[k]; }
  return { total: clamp(sum / w), parts };
}

export const zoneOf = (score) => (score >= 70 ? 'green' : score >= 50 ? 'building' : 'boost');

export function lowestPart(parts) {
  return Object.entries(parts).filter(([, v]) => v != null).sort((a, b) => a[1] - b[1])[0][0];
}
