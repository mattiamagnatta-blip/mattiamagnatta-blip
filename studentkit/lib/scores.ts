// Official ACT/SAT Concordance (College Board & ACT, 2018): ACT composite -> SAT total range + single-point estimate.
export const CONCORDANCE: { act: number; low: number; high: number; sat: number }[] = [
  { act: 36, low: 1570, high: 1600, sat: 1590 },
  { act: 35, low: 1530, high: 1560, sat: 1540 },
  { act: 34, low: 1490, high: 1520, sat: 1500 },
  { act: 33, low: 1450, high: 1480, sat: 1460 },
  { act: 32, low: 1420, high: 1440, sat: 1430 },
  { act: 31, low: 1390, high: 1410, sat: 1400 },
  { act: 30, low: 1360, high: 1380, sat: 1370 },
  { act: 29, low: 1330, high: 1350, sat: 1340 },
  { act: 28, low: 1300, high: 1320, sat: 1310 },
  { act: 27, low: 1260, high: 1290, sat: 1280 },
  { act: 26, low: 1230, high: 1250, sat: 1240 },
  { act: 25, low: 1200, high: 1220, sat: 1210 },
  { act: 24, low: 1160, high: 1190, sat: 1180 },
  { act: 23, low: 1130, high: 1150, sat: 1140 },
  { act: 22, low: 1100, high: 1120, sat: 1110 },
  { act: 21, low: 1060, high: 1090, sat: 1080 },
  { act: 20, low: 1030, high: 1050, sat: 1040 },
  { act: 19, low: 990, high: 1020, sat: 1010 },
  { act: 18, low: 960, high: 980, sat: 970 },
  { act: 17, low: 920, high: 950, sat: 930 },
  { act: 16, low: 880, high: 910, sat: 890 },
  { act: 15, low: 830, high: 870, sat: 850 },
  { act: 14, low: 780, high: 820, sat: 800 },
  { act: 13, low: 730, high: 770, sat: 760 },
  { act: 12, low: 690, high: 720, sat: 710 },
  { act: 11, low: 650, high: 680, sat: 670 },
  { act: 10, low: 620, high: 640, sat: 630 },
  { act: 9, low: 590, high: 610, sat: 590 },
];

// APPROXIMATE national percentiles (share of test takers scoring at or below), rounded.
// Based on recent published ACT and College Board reports — update yearly from the official reports.
const ACT_PCT: Record<number, number> = {
  36: 99, 35: 99, 34: 99, 33: 98, 32: 97, 31: 96, 30: 94, 29: 92, 28: 89, 27: 86, 26: 83, 25: 79,
  24: 74, 23: 69, 22: 63, 21: 58, 20: 51, 19: 44, 18: 38, 17: 31, 16: 24, 15: 17, 14: 10, 13: 4,
  12: 1, 11: 1, 10: 1, 9: 1, 8: 1, 7: 1, 6: 1, 5: 1, 4: 1, 3: 1, 2: 1, 1: 1,
};
const SAT_PCT: [number, number][] = [
  [1600, 99], [1550, 99], [1500, 98], [1450, 96], [1400, 94], [1350, 91], [1300, 87], [1250, 82],
  [1200, 75], [1150, 68], [1100, 59], [1050, 50], [1000, 41], [950, 32], [900, 23], [850, 16],
  [800, 10], [750, 5], [700, 2], [650, 1], [400, 1],
];

export const actPercentile = (act: number) => ACT_PCT[act] ?? 1;

export function satPercentile(sat: number) {
  for (let i = 0; i < SAT_PCT.length - 1; i++) {
    const [hi, phi] = SAT_PCT[i], [lo, plo] = SAT_PCT[i + 1];
    if (sat <= hi && sat >= lo) return Math.round(plo + ((sat - lo) / (hi - lo)) * (phi - plo));
  }
  return 1;
}

export function satToAct(sat: number) {
  const row = CONCORDANCE.find((r) => sat >= r.low && sat <= r.high);
  if (row) return row.act;
  if (sat > 1600) return 36;
  return sat < 590 ? null : 9;
}
