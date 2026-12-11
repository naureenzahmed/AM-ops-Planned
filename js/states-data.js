// SAMPLE DATA for the States section on Activity mapping: made-up, dated
// activities per US state covering the last two years, so any period
// (last 30 days … YTD, or picked dates) has numbers. Dates are counted back
// from today, so "last 30 days" always has activity in it. The same state
// always gets the same activities. Replace with real activity rows.

export const US_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware',
  'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky',
  'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi',
  'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico',
  'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania',
  'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont',
  'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming',
];

// The states shown by default, with how busy each one is (activities a year).
export const BASE_STATES = [
  ['California', 330], ['Texas', 270], ['Florida', 230], ['New York', 250],
  ['Illinois', 150], ['Georgia', 130], ['Washington', 110], ['Colorado', 95],
];
const ADDED_STATE_VOLUME = 40;

const INDUSTRIES = ['Technology', 'Healthcare', 'Pharmaceuticals', 'Financial services', 'Manufacturing', 'Retail & e-commerce', 'Energy & utilities', 'Education'];
const CASE_TYPES = ['Car accidents', 'Truck accidents', 'Motorcycle accidents', 'Pedestrian and bicycle', 'Slip and fall', 'Medical malpractice', 'Product liability', 'Workplace injuries', 'Wrongful death', 'Dog bites', 'Nursing home abuse', 'Rideshare accidents'];
const CASE_W = [30, 9, 7, 8, 18, 6, 6, 9, 4, 6, 3, 5];
const ACTIVITY_TYPES = ['Email', 'Call', 'Meeting', 'Demo', 'Follow-up'];
const ACTIVITY_W = [40, 26, 14, 8, 22];
const REPS = ['Avery Cole', 'Jamie Ortiz', 'Morgan Lee', 'Riley Shah', 'Taylor Brooks', 'Quinn Murphy'];
const PIPE_BASE = { Meeting: 18000, Demo: 26000, Call: 7000, Email: 3000, 'Follow-up': 5000 };

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
const pick = (rand, items, weights) => {
  let r = rand() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
};

export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

const cache = new Map();

// Activities for one state: { date, account, industry, caseType, activityType, rep, pipeline }.
export function activitiesFor(state) {
  if (cache.has(state)) return cache.get(state);
  const base = BASE_STATES.find(([s]) => s === state);
  const perYear = base ? base[1] : ADDED_STATE_VOLUME;
  const rand = rng(hash(state));
  const today = startOfDay(new Date());
  const accounts = Math.max(6, Math.round(perYear / 7));
  const industryW = INDUSTRIES.map(() => 1 + rand() * 4);
  const out = [];
  const days = 730;
  for (let i = 0; i < perYear * 2; i++) {
    // Busier recently: growth over the two years.
    const back = Math.floor(days * (1 - Math.sqrt(rand())));
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
    const activityType = pick(rand, ACTIVITY_TYPES, ACTIVITY_W);
    const caseType = pick(rand, CASE_TYPES, CASE_W);
    const boost = { 'Truck accidents': 2.4, 'Medical malpractice': 2.1, 'Wrongful death': 2.6, 'Product liability': 1.8, 'Nursing home abuse': 1.6 }[caseType] || 1;
    out.push({
      date,
      account: Math.floor(Math.pow(rand(), 1.6) * accounts),
      industry: pick(rand, INDUSTRIES, industryW),
      caseType,
      activityType,
      rep: REPS[Math.floor(rand() * REPS.length)],
      pipeline: Math.round((PIPE_BASE[activityType] * boost * (0.5 + rand())) / 100) * 100,
    });
  }
  cache.set(state, out);
  return out;
}
