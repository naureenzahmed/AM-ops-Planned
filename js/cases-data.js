// SAMPLE DATA: made-up personal injury cases for the pivot table and the
// cases spreadsheet on Activity mapping. Each case carries the ways PI firms
// sort their files: practice group and case type, value / severity tier,
// liability clarity, insurance coverage, stage, who handles it, department,
// theory of liability, defendant type, procedural structure, claim type and
// court, plus case manager, marketing source, medical specials, settlement,
// fee, marketing cost, timings and client communication. Cases are opened over the last two years, counted back from today,
// and come out the same on every load that day. Replace with real cases.

const rnd = (seed) => () => {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (rand, items, weights) => {
  let r = rand() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
};

// ---------- Categories ----------

const TIERS = ['Tier 1 · Soft tissue', 'Tier 2 · Objective injury', 'Tier 3 · Surgical', 'Tier 4 · Catastrophic / death'];
const CLARITY = ['Clear liability', 'Disputed liability'];
const COVERAGE = ['Policy limits case', 'Adequate coverage', 'Coverage issues', 'UM/UIM'];
const STAGES = ['Intake / sign-up', 'Investigation', 'Property damage', 'Treating', 'Records & bills', 'Demand', 'Negotiation', 'Settlement', 'Liens & disbursement', 'Closed', 'Transferred to litigation'];
// How long files tend to sit in each stage (Treating is the longest).
const STAGE_TIME = [2, 4, 2, 18, 8, 6, 10, 5, 6, 39];
const ROLES = ['Intake specialist', 'Case manager', 'Records specialist', 'Demand writer', 'Negotiator', 'Lien resolution specialist', 'Supervising attorney'];
const ROLE_BY_STAGE = {
  'Intake / sign-up': 'Intake specialist', Investigation: 'Case manager', 'Property damage': 'Case manager', Treating: 'Case manager',
  'Records & bills': 'Records specialist', Demand: 'Demand writer', Negotiation: 'Negotiator', Settlement: 'Supervising attorney',
  'Liens & disbursement': 'Lien resolution specialist', Closed: 'Case manager', 'Transferred to litigation': 'Supervising attorney',
};
const DEPARTMENTS = ['Pre-litigation', 'Specialized team', 'Litigation'];
const THEORIES = ['Negligence', 'Gross negligence / recklessness', 'Strict liability', 'Intentional tort'];
const DEFENDANTS = ['Individual', 'Business / insurer', 'Professional', 'Manufacturer', 'Government entity'];
const PROCEDURES = ['Single event', 'Mass tort', 'Class action'];
const CLAIMS = ['Personal injury', 'Wrongful death', 'Survival action'];
const COURTS = ['State court', 'Federal court', "Workers' comp board"];
const STATES = ['California', 'Texas', 'Florida', 'New York', 'Illinois', 'Georgia', 'Washington', 'Colorado'];
const STATE_W = [30, 24, 18, 17, 12, 10, 8, 7];
const NO_FAULT_STATES = ['Florida', 'New York'];
const CASE_MANAGERS = ['Dana Whitfield', 'Marcus Reyes', 'Priya Natarajan', 'Leah Goldberg', 'Andre Thompson', 'Sofia Alvarez', 'Ben Carter', 'Hannah Kim'];
const CM_W = [16, 15, 14, 13, 12, 11, 10, 9];
const SOURCES = ['Google Ads', 'TV', 'Attorney referral', 'Former client referral', 'SEO / organic', 'Social media', 'Billboards'];
const SOURCE_W = [24, 18, 16, 12, 12, 10, 8];
// Marketing cost per signed case, by source.
const SOURCE_COST = { 'Google Ads': 1500, TV: 2400, 'Attorney referral': 300, 'Former client referral': 150, 'SEO / organic': 600, 'Social media': 900, Billboards: 1900 };
const FEE_SHARE = 1 / 3; // contingency fee
export const SETTLED_STAGES = ['Settlement', 'Liens & disbursement', 'Closed'];

// [practice group, share of cases, case types, case type weights, tier weights,
//  liability theory weights, defendant weights, clear-liability chance, specialized team?]
const GROUPS = [
  ['Motor vehicle', 30, ['Auto accident', 'Motorcycle accident', 'Pedestrian accident', 'Bicycle accident', 'Rideshare accident'], [62, 10, 10, 8, 10], [55, 25, 15, 5], [85, 15, 0, 0], [80, 15, 0, 0, 5], 0.7, false],
  ['Uninsured / underinsured motorist (UM/UIM)', 8, ['UM claim', 'UIM claim'], [45, 55], [40, 30, 22, 8], [90, 10, 0, 0], [0, 100, 0, 0, 0], 0.65, false],
  ['PIP / no-fault', 6, ['PIP claim', 'No-fault benefits'], [60, 40], [80, 15, 5, 0], [0, 0, 100, 0], [0, 100, 0, 0, 0], 1, false],
  ['Trucking / commercial vehicle', 6, ['Small commercial vehicle', 'Delivery van', 'Tractor-trailer'], [45, 35, 20], [15, 30, 35, 20], [60, 40, 0, 0], [0, 92, 0, 0, 8], 0.55, false],
  ['Premises liability', 13, ['Slip and fall', 'Trip and fall', 'Dog bite', 'Negligent security', 'Pool accident'], [40, 22, 22, 10, 6], [45, 30, 20, 5], [85, 10, 0, 5], [30, 65, 0, 0, 5], 0.35, false],
  ['Medical malpractice', 5, ['Birth injury', 'Surgical error', 'Misdiagnosis'], [25, 35, 40], [0, 20, 45, 35], [92, 8, 0, 0], [0, 0, 95, 0, 5], 0.15, true],
  ['Nursing home abuse & neglect', 3, ['Bedsores and neglect', 'Falls in care', 'Abuse by staff'], [40, 40, 20], [10, 40, 30, 20], [70, 20, 0, 10], [0, 10, 90, 0, 0], 0.4, false],
  ['Product liability', 4, ['Defective product', 'Auto defect', 'Medical device'], [45, 30, 25], [5, 30, 40, 25], [10, 10, 80, 0], [0, 5, 0, 95, 0], 0.3, true],
  ['Mass torts', 7, ['Pharmaceutical', 'Toxic exposure', 'Current MDL'], [40, 25, 35], [20, 40, 30, 10], [30, 20, 50, 0], [0, 0, 0, 100, 0], 0.4, true],
  ["Workers' compensation", 6, ['Workplace injury', 'Occupational illness'], [80, 20], [50, 30, 17, 3], [0, 0, 100, 0], [0, 100, 0, 0, 0], 1, false],
  ['Catastrophic injury / wrongful death', 5, ['Brain injury', 'Spinal cord injury', 'Death case'], [35, 25, 40], [0, 0, 10, 90], [75, 25, 0, 0], [40, 45, 5, 5, 5], 0.5, true],
  ['Sexual abuse / institutional liability', 2, ['Institutional abuse', 'School or youth program abuse'], [55, 45], [10, 40, 25, 25], [20, 0, 0, 80], [10, 50, 10, 0, 30], 0.3, true],
  ['Specialty niches', 2, ['Aviation', 'Maritime', 'Premises security', 'Civil rights'], [25, 30, 25, 20], [5, 30, 35, 30], [70, 15, 10, 5], [10, 55, 0, 10, 25], 0.35, true],
];
// Exceptions by case type.
const THEORY_BY_TYPE = { 'Dog bite': [5, 5, 90, 0], 'Abuse by staff': [10, 10, 0, 80], 'Civil rights': [30, 10, 0, 60] };
const DEFENDANT_BY_TYPE = { 'Rideshare accident': [10, 90, 0, 0, 0], 'Civil rights': [0, 0, 0, 0, 100], 'Auto defect': [0, 0, 0, 100, 0] };
// Medical specials (bills) range per tier, and the multiple of specials a case is worth.
const MEDICALS = { [TIERS[0]]: [3000, 12000], [TIERS[1]]: [12000, 45000], [TIERS[2]]: [45000, 180000], [TIERS[3]]: [180000, 900000] };
const MULTIPLE = { [TIERS[0]]: [1.8, 3.2], [TIERS[1]]: [2.4, 4], [TIERS[2]]: [3, 5], [TIERS[3]]: [3.5, 8] };
// Days from intake to demand (mostly treatment), and from demand to settlement, per tier.
const TO_DEMAND = { [TIERS[0]]: [75, 150], [TIERS[1]]: [140, 260], [TIERS[2]]: [220, 420], [TIERS[3]]: [120, 300] };
const TO_SETTLE = { [TIERS[0]]: [20, 75], [TIERS[1]]: [35, 120], [TIERS[2]]: [60, 180], [TIERS[3]]: [90, 240] };
// Insurance coverage weights per tier (policy limits, adequate, issues, UM/UIM).
const COVERAGE_BY_TIER = { [TIERS[0]]: [5, 85, 10, 0], [TIERS[1]]: [15, 68, 12, 5], [TIERS[2]]: [40, 38, 15, 7], [TIERS[3]]: [58, 20, 15, 7] };

const today0 = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const monthLabel = (d) => d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
// Month labels for the last 24 months, oldest first ("Jan 2026").
const MONTHS = (() => {
  const t = today0();
  return Array.from({ length: 24 }, (_, i) => monthLabel(new Date(t.getFullYear(), t.getMonth() - 23 + i, 1)));
})();

// ---------- Fields (shared by the pivot table and the spreadsheet) ----------

export const DIMENSIONS = {
  practiceGroup: { label: 'Practice group', order: GROUPS.map((g) => g[0]) },
  caseType: { label: 'Case type', order: GROUPS.flatMap((g) => g[2]) },
  valueTier: { label: 'Value / severity tier', order: TIERS },
  clarity: { label: 'Liability clarity', order: CLARITY },
  coverage: { label: 'Insurance coverage', order: COVERAGE },
  stage: { label: 'Stage', order: STAGES },
  role: { label: 'Handled by', order: ROLES },
  department: { label: 'Department', order: DEPARTMENTS },
  theory: { label: 'Theory of liability', order: THEORIES },
  defendant: { label: 'Defendant type', order: DEFENDANTS },
  procedure: { label: 'Procedural structure', order: PROCEDURES },
  claim: { label: 'Claim type', order: CLAIMS },
  court: { label: 'Court', order: COURTS },
  state: { label: 'State', order: STATES },
  caseManager: { label: 'Case manager', order: CASE_MANAGERS },
  source: { label: 'Marketing source', order: SOURCES },
  month: { label: 'Month opened', order: MONTHS },
};

export const MEASURES = {
  cases: { label: 'Cases', format: 'count', aggs: ['count'] },
  value: { label: 'Expected value', format: 'money', aggs: ['sum', 'average', 'min', 'max', 'count'] },
  medicals: { label: 'Medical specials', format: 'money', aggs: ['sum', 'average', 'min', 'max'] },
  settlement: { label: 'Settlement', format: 'money', aggs: ['sum', 'average', 'min', 'max', 'count'] },
  fee: { label: 'Fee', format: 'money', aggs: ['sum', 'average', 'min', 'max'] },
  marketingCost: { label: 'Marketing cost', format: 'money', aggs: ['sum', 'average', 'min', 'max'] },
  daysOpen: { label: 'Days open', format: 'number', aggs: ['average', 'min', 'max', 'sum'] },
  daysToDemand: { label: 'Days intake → demand', format: 'number', aggs: ['average', 'min', 'max'] },
  daysToSettle: { label: 'Days demand → settlement', format: 'number', aggs: ['average', 'min', 'max'] },
  touchpoints: { label: 'Client touchpoints', format: 'number', aggs: ['sum', 'average', 'min', 'max'] },
  responseHours: { label: 'Response time (hours)', format: 'number', aggs: ['average', 'min', 'max'] },
};

// Which practice group each case type belongs to.
export const GROUP_OF_TYPE = Object.fromEntries(GROUPS.flatMap((g) => g[2].map((t) => [t, g[0]])));

// ---------- Cases ----------

function stageFor(rand, back) {
  // Older files are further along the workflow.
  const progress = Math.max(0, Math.min(0.999, back / 400 + (rand() - 0.5) * 0.3));
  const total = STAGE_TIME.reduce((a, b) => a + b, 0);
  let acc = 0;
  for (let i = 0; i < STAGE_TIME.length; i++) {
    acc += STAGE_TIME[i] / total;
    if (progress < acc) return i;
  }
  return STAGE_TIME.length - 1;
}

function build() {
  const rand = rnd(20261211);
  const t = today0();
  const out = [];
  for (let i = 0; i < 1500; i++) {
    const g = pick(rand, GROUPS, GROUPS.map((x) => x[1]));
    const [practiceGroup, , types, typeW, tierW, theoryW, defW, clearChance, specialized] = g;
    const caseType = pick(rand, types, typeW);
    let valueTier = pick(rand, TIERS, tierW);
    if (caseType === 'Death case') valueTier = TIERS[3];
    const theory = pick(rand, THEORIES, THEORY_BY_TYPE[caseType] || theoryW);
    const defendant = pick(rand, DEFENDANTS, DEFENDANT_BY_TYPE[caseType] || defW);
    const clear = rand() < (theory === 'Strict liability' ? Math.max(clearChance, 0.8) : clearChance);
    const coverage = practiceGroup.startsWith('Uninsured') ? pick(rand, COVERAGE, [0, 0, 20, 80])
      : practiceGroup === 'PIP / no-fault' || practiceGroup === "Workers' compensation" ? pick(rand, COVERAGE, [0, 88, 12, 0])
      : pick(rand, COVERAGE, COVERAGE_BY_TIER[valueTier]);

    let claim = 'Personal injury';
    if (caseType === 'Death case') claim = pick(rand, CLAIMS, [0, 70, 30]);
    else if (practiceGroup === 'Nursing home abuse & neglect') claim = pick(rand, CLAIMS, [80, 15, 5]);
    else if (practiceGroup === 'Medical malpractice' || practiceGroup.startsWith('Trucking')) claim = pick(rand, CLAIMS, [90, 7, 3]);

    const procedure = practiceGroup === 'Mass torts' ? pick(rand, PROCEDURES, [0, 92, 8])
      : practiceGroup === 'Product liability' ? pick(rand, PROCEDURES, [90, 5, 5])
      : 'Single event';

    const between = ([a, b]) => a + rand() * (b - a);
    const logBetween = ([a, b]) => Math.exp(Math.log(a) + rand() * (Math.log(b) - Math.log(a)));
    const medicals = Math.round(logBetween(MEDICALS[valueTier]) / 100) * 100;
    const value = Math.round((medicals * between(MULTIPLE[valueTier])) / 500) * 500;

    // Opened in the last two years, more of them recently.
    const back = Math.floor(729 * (1 - Math.sqrt(rand())));
    const opened = new Date(t.getFullYear(), t.getMonth(), t.getDate() - back);

    // Stage. Complex, disputed and catastrophic files move to litigation more often.
    let stage = STAGES[stageFor(rand, back)];
    const lateStage = STAGES.indexOf(stage) >= STAGES.indexOf('Demand');
    const pastIntake = STAGES.indexOf(stage) >= STAGES.indexOf('Investigation');
    const toLit = specialized ? 0.35
      : lateStage ? 0.04 + (clear ? 0 : 0.08) + (valueTier === TIERS[3] ? 0.3 : 0)
      : valueTier === TIERS[3] ? 0.15 : 0;
    if (pastIntake && rand() < toLit) stage = 'Transferred to litigation';
    if (stage === 'Property damage' && !['Motor vehicle', 'Trucking / commercial vehicle', 'Uninsured / underinsured motorist (UM/UIM)'].includes(practiceGroup)) stage = 'Investigation';
    if (stage === 'Treating' && practiceGroup === 'Mass torts') stage = 'Records & bills';

    const department = stage === 'Transferred to litigation' ? 'Litigation' : specialized ? 'Specialized team' : 'Pre-litigation';

    let court = 'State court';
    if (practiceGroup === "Workers' compensation") court = "Workers' comp board";
    else if (value > 75000) {
      const fed = procedure !== 'Single event' ? 0.85 : defendant === 'Government entity' ? 0.5 : practiceGroup.startsWith('Trucking') ? 0.35 : 0.1;
      if (rand() < fed) court = 'Federal court';
    }

    // PIP / no-fault claims only come from no-fault states.
    const state = practiceGroup === 'PIP / no-fault' ? pick(rand, NO_FAULT_STATES, [55, 45]) : pick(rand, STATES, STATE_W);

    // Timings, settlement and fee follow from how far the file has got.
    const at = STAGES.indexOf(stage);
    const reachedDemand = stage !== 'Transferred to litigation' ? at >= STAGES.indexOf('Demand') : rand() < 0.5 && back > 200;
    const settled = SETTLED_STAGES.includes(stage);
    const daysToDemand = reachedDemand ? Math.max(20, Math.min(back - (settled ? 25 : 5), Math.round(between(TO_DEMAND[valueTier])))) : null;
    const daysToSettle = settled ? Math.max(10, Math.min(back - daysToDemand, Math.round(between(TO_SETTLE[valueTier])))) : null;
    const settlement = settled ? Math.round((value * between([0.75, 1.15])) / 500) * 500 : null;
    const source = pick(rand, SOURCES, SOURCE_W);
    const touchpoints = Math.round(2 + (back / 14) * between([0.6, 1.4]));
    const responseHours = Math.round(Math.exp(Math.log(2) + rand() * Math.log(14)) * 10) / 10;

    out.push({
      opened, practiceGroup, caseType, valueTier,
      clarity: clear ? CLARITY[0] : CLARITY[1],
      coverage, stage, role: ROLE_BY_STAGE[stage], department,
      theory, defendant, procedure, claim, court, state,
      caseManager: pick(rand, CASE_MANAGERS, CM_W),
      source,
      month: monthLabel(opened), value, daysOpen: back, cases: 1,
      medicals, settlement,
      fee: settled ? Math.round(settlement * FEE_SHARE) : null,
      marketingCost: Math.round(SOURCE_COST[source] * between([0.7, 1.3])),
      daysToDemand, daysToSettle, touchpoints, responseHours,
    });
  }
  out.sort((a, b) => a.opened - b.opened);
  const seq = {};
  for (const c of out) {
    const y = c.opened.getFullYear();
    seq[y] = (seq[y] || 0) + 1;
    c.id = `PI-${y}-${String(seq[y]).padStart(4, '0')}`;
  }
  return out.reverse(); // newest first
}

export const RECORDS = build();
