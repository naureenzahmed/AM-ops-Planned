// SAMPLE DATA for the Activity mapping pivot table: made-up activity
// records, generated the same way on every load so the numbers stay put.
// Replace RECORDS with real activity rows that have these same fields.

export const DIMENSIONS = {
  industry: { label: 'Industry', order: ['Technology', 'Healthcare', 'Pharmaceuticals', 'Financial services', 'Manufacturing', 'Retail & e-commerce', 'Energy & utilities', 'Education'] },
  state: { label: 'State', order: ['California', 'Texas', 'Florida', 'New York', 'Illinois', 'Georgia', 'Washington', 'Colorado'] },
  caseType: { label: 'Case type', order: ['Car accidents', 'Truck accidents', 'Motorcycle accidents', 'Pedestrian and bicycle', 'Slip and fall', 'Medical malpractice', 'Product liability', 'Workplace injuries', 'Wrongful death', 'Dog bites', 'Nursing home abuse', 'Rideshare accidents'] },
  activityType: { label: 'Activity type', order: ['Email', 'Call', 'Meeting', 'Demo', 'Follow-up'] },
  month: { label: 'Month', order: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] },
  rep: { label: 'Rep', order: ['Avery Cole', 'Jamie Ortiz', 'Morgan Lee', 'Riley Shah', 'Taylor Brooks', 'Quinn Murphy'] },
};

export const MEASURES = {
  activities: { label: 'Activities', format: 'count', aggs: ['count'] },
  pipeline: { label: 'Pipeline', format: 'money', aggs: ['sum', 'average', 'min', 'max', 'count'] },
  minutes: { label: 'Minutes spent', format: 'number', aggs: ['sum', 'average', 'min', 'max', 'count'] },
};

// Small seeded random generator (mulberry32), so the sample never changes.
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rand, items, weights) => {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rand() * total;
  for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
};

function build() {
  const rand = rng(20261211);
  const D = DIMENSIONS;
  const W = {
    industry: [32, 20, 12, 25, 14, 16, 9, 11],
    state: [30, 24, 18, 17, 12, 10, 8, 7],
    caseType: [30, 9, 7, 8, 18, 6, 6, 9, 4, 6, 3, 5],
    activityType: [40, 26, 14, 8, 22],
    month: [4, 5, 5, 6, 7, 8, 8, 9, 10, 11, 12, 6],
    rep: [18, 16, 15, 14, 12, 10],
  };
  const minutesFor = { Email: [5, 15], Call: [10, 40], Meeting: [30, 60], Demo: [45, 90], 'Follow-up': [5, 20] };
  const out = [];
  for (let i = 0; i < 960; i++) {
    const r = {};
    for (const k of Object.keys(D)) r[k] = pick(rand, D[k].order, W[k]);
    const [lo, hi] = minutesFor[r.activityType];
    r.minutes = Math.round(lo + rand() * (hi - lo));
    // Pipeline attached to the activity: bigger for meetings/demos and severe case types.
    const base = { Meeting: 18000, Demo: 26000, Call: 7000, Email: 3000, 'Follow-up': 5000 }[r.activityType];
    const caseBoost = { 'Truck accidents': 2.4, 'Medical malpractice': 2.1, 'Wrongful death': 2.6, 'Product liability': 1.8, 'Nursing home abuse': 1.6 }[r.caseType] || 1;
    r.pipeline = Math.round((base * caseBoost * (0.5 + rand())) / 100) * 100;
    r.activities = 1;
    out.push(r);
  }
  return out;
}

export const RECORDS = build();
