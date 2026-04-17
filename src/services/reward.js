export const calculateReward = (distanceKm, mode) => {
  let rate = 0;

  if (mode === 'walking') rate = 5;
  if (mode === 'cycling') rate = 3;

  const raw = distanceKm * rate;
  return Math.min(raw, 50);
};

export const calculateCO2Saved = (distanceKm) => {
  return distanceKm * 0.21;
};