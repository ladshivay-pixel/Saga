export type Mission52Subject = 'Physics' | 'Maths' | 'Chemistry';

export interface Mission52ChapterEntry {
  subject: Mission52Subject;
  chapter: string;
}

export interface Mission52DaySchedule {
  day: number;
  entries: Mission52ChapterEntry[];
  Physics: string[];
  Maths: string[];
  Chemistry: string[];
}

export const MISSION52_SUBJECTS: Mission52Subject[] = ['Physics', 'Maths', 'Chemistry'];

export const MISSION52_TASK_DEFS = [
  { id: 'lec', label: 'Lecture', desc: 'Watch the one-shot / lecture' },
  { id: 'notes', label: 'Notes', desc: 'Review notes & fill gaps' },
  { id: 'ex', label: 'Exercise', desc: 'Solve the chapter exercise' },
  { id: 'dpp', label: 'DPP', desc: 'Solve the assigned DPP' },
  { id: 'pyq', label: 'PYQ', desc: 'Attempt Manzil PYQ sheet (Optional for Deadly days)' },
] as const;

export const MISSION52_TASKS = ['lec', 'notes', 'ex', 'dpp', 'pyq'] as const;
export type Mission52TaskId = (typeof MISSION52_TASKS)[number];
export type Mission52Task = Mission52TaskId;

export const MISSION52_START_DATE = new Date(2026, 10, 13); // 13 Nov 2026
export const MISSION52_TOTAL_DAYS = 52;
export const MISSION52_STORAGE_KEY = '52days_progress';
export const MISSION52_CUSTOM_SCHEDULE_KEY = 'sagabwx_mission52_custom_schedule';

const RAW_HTML_SCHEDULE: Array<Array<[Mission52Subject, string]>> = [
  [['Physics', 'Laws of Motion']],
  [['Physics', 'Motion in a Straight Line'], ['Physics', 'Basic Maths, Units and Measurements']],
  [['Maths', 'Relations & Functions']],
  [['Maths', 'Quadratic Equations'], ['Maths', 'Matrices']],
  [['Chemistry', 'GOC']],
  [['Chemistry', 'Periodic Classification of Elements'], ['Chemistry', 'Some Basic Concepts of Chemistry']],
  [['Physics', 'Work, Energy & Power']],
  [['Physics', 'Electric Charges and Fields'], ['Physics', 'Thermal properties of Matter']],
  [['Maths', 'Trigonometric Functions and Equations']],
  [['Maths', 'Sequence & Series'], ['Maths', 'Determinants']],
  [['Chemistry', 'Chemical Bonding']],
  [['Chemistry', 'Isomerism'], ['Chemistry', 'Biomolecules']],
  [['Physics', 'Centre Of Mass']],
  [['Physics', 'Electric Potential, Dipole & Conductor'], ['Physics', 'Electromagnetic Waves']],
  [['Maths', 'Limits, Continuity, and Differentiability']],
  [['Maths', 'Method of Differentiation'], ['Maths', 'Inverse Trigonometric Functions']],
  [['Chemistry', 'Chemical Equilibrium']],
  [['Chemistry', 'Hydrocarbon'], ['Chemistry', 'Coordination Compounds']],
  [['Physics', 'Rotational Motion']],
  [['Physics', 'Motion in a Plane'], ['Physics', 'Semiconductor']],
  [['Maths', 'Indefinite Integration']],
  [['Maths', 'Area Under Curve'], ['Maths', 'Statistics']],
  [['Chemistry', 'Ionic Equilibrium']],
  [['Chemistry', 'Solutions'], ['Chemistry', 'Chemical Kinetics']],
  [['Physics', 'Mechanical Properties of Solids and Fluids']],
  [['Physics', 'Oscillations'], ['Physics', 'Modern Physics']],
  [['Maths', 'Definite Integration']],
  [['Maths', 'Differential Equations'], ['Maths', 'Sets']],
  [['Chemistry', 'Thermodynamics']],
  [['Chemistry', 'Structure of Atom'], ['Chemistry', 'D & F Block']],
  [['Physics', 'KTG & Thermodynamics']],
  [['Physics', 'Waves'], ['Physics', 'Capacitor']],
  [['Maths', 'Application of Derivatives']],
  [['Maths', 'Straight Lines'], ['Maths', 'Vectors']],
  [['Chemistry', 'P-Block']],
  [['Chemistry', 'Haloalkanes & Haloarenes'], ['Chemistry', 'Amines']],
  [['Physics', 'Optics']],
  [['Physics', 'Magnetism'], ['Physics', 'Circular Motion']],
  [['Maths', 'Complex Number']],
  [['Maths', 'Circles'], ['Maths', 'Three-Dimensional Geometry']],
  [['Chemistry', 'Aldehydes, Ketones and Carboxylic Acids']],
  [['Chemistry', 'Electrochemistry'], ['Chemistry', 'Redox Reaction']],
  [['Physics', 'Current Electricity']],
  [['Physics', 'Alternating Current'], ['Physics', 'Gravitation']],
  [['Maths', 'Permutations & Combinations']],
  [['Maths', 'Ellipse'], ['Maths', 'Binomial Theorem']],
  [['Chemistry', 'Salt Analysis']],
  [['Chemistry', 'Alcohols, Phenols and Ethers'], ['Chemistry', 'IUPAC Nomenclature']],
  [['Physics', 'Electromagnetic Induction']],
  [['Maths', 'Hyperbola'], ['Physics', 'Wave Optics']],
  [['Maths', 'Probability']],
  [['Maths', 'Parabola'], ['Maths', 'Basic Maths']],
];

function buildDayFromEntries(day: number, entries: Mission52ChapterEntry[]): Mission52DaySchedule {
  const Physics: string[] = [];
  const Maths: string[] = [];
  const Chemistry: string[] = [];
  for (const item of entries) {
    if (item.subject === 'Physics') Physics.push(item.chapter);
    else if (item.subject === 'Maths') Maths.push(item.chapter);
    else if (item.subject === 'Chemistry') Chemistry.push(item.chapter);
  }
  return { day, entries, Physics, Maths, Chemistry };
}

export const DEFAULT_MISSION52_SCHEDULE: Mission52DaySchedule[] = RAW_HTML_SCHEDULE.map(
  (pairs, index) =>
    buildDayFromEntries(
      index + 1,
      pairs.map(([subject, chapter]) => ({ subject, chapter }))
    )
);

export function normalizeMission52DaySchedule(item: any, idx: number): Mission52DaySchedule {
  const dayNum = typeof item?.day === 'number' ? item.day : idx + 1;
  if (Array.isArray(item)) {
    const entries: Mission52ChapterEntry[] = item
      .filter((pair: any) => Array.isArray(pair) && pair.length >= 2)
      .map((pair: any) => ({
        subject: normalizeSubjectLabel(String(pair[0])),
        chapter: String(pair[1]),
      }));
    return buildDayFromEntries(dayNum, entries);
  }

  if (Array.isArray(item?.entries)) {
    const entries: Mission52ChapterEntry[] = item.entries
      .filter((e: any) => e && typeof e.chapter === 'string')
      .map((e: any) => ({
        subject: normalizeSubjectLabel(String(e.subject || 'Physics')),
        chapter: String(e.chapter),
      }));
    return buildDayFromEntries(dayNum, entries);
  }

  const entries: Mission52ChapterEntry[] = [];
  for (const sub of MISSION52_SUBJECTS) {
    const chaps = Array.isArray(item?.[sub]) ? item[sub] : [];
    for (const c of chaps) {
      entries.push({ subject: sub, chapter: String(c) });
    }
  }
  return buildDayFromEntries(dayNum, entries);
}

function normalizeSubjectLabel(raw: string): Mission52Subject {
  const low = raw.trim().toLowerCase();
  if (low.startsWith('math')) return 'Maths';
  if (low.startsWith('chem')) return 'Chemistry';
  return 'Physics';
}

export function getDayEntries(dayItem: Mission52DaySchedule): Mission52ChapterEntry[] {
  if (Array.isArray(dayItem.entries) && dayItem.entries.length > 0) {
    return dayItem.entries;
  }
  const out: Mission52ChapterEntry[] = [];
  for (const sub of MISSION52_SUBJECTS) {
    for (const chap of dayItem[sub] || []) {
      out.push({ subject: sub, chapter: chap });
    }
  }
  return out;
}

export function makeMission52TaskKey(
  day: number,
  subject: Mission52Subject,
  chapter: string,
  task: Mission52TaskId
): string {
  const zeroIndex = Math.max(0, day - 1);
  return `${zeroIndex}|${subject}|${chapter}|${task}`;
}

export function getMission52DateForDay(day: number): Date {
  const date = new Date(MISSION52_START_DATE.getTime());
  date.setDate(MISSION52_START_DATE.getDate() + (day - 1));
  return date;
}

export function formatMission52Date(day: number): string {
  const date = getMission52DateForDay(day);
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getTodayMission52Day(now: Date = new Date()): number {
  const startMidnight = new Date(
    MISSION52_START_DATE.getFullYear(),
    MISSION52_START_DATE.getMonth(),
    MISSION52_START_DATE.getDate()
  );
  const nowMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays =
    Math.floor((nowMidnight.getTime() - startMidnight.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, Math.min(MISSION52_TOTAL_DAYS, diffDays));
}

export function isTaskOptionalForChapterCount(
  dayTotalChaptersCount: number,
  task: Mission52TaskId
): boolean {
  return dayTotalChaptersCount === 1 && task === 'pyq';
}

export function computeMission52Stats(
  schedule: Mission52DaySchedule[],
  progress: Record<string, boolean>
): { totalTasks: number; completedTasks: number; percent: number } {
  let totalTasks = 0;
  let completedTasks = 0;

  for (const dayItem of schedule) {
    const entries = getDayEntries(dayItem);
    for (const entry of entries) {
      for (const taskDef of MISSION52_TASK_DEFS) {
        totalTasks++;
        const key = makeMission52TaskKey(dayItem.day, entry.subject, entry.chapter, taskDef.id);
        const legacyKey = `${dayItem.day}|${entry.subject}|${entry.chapter}|${taskDef.label}`;
        if (progress[key] || progress[legacyKey]) {
          completedTasks++;
        }
      }
    }
  }

  const percent = totalTasks > 0 ? Number(((completedTasks / totalTasks) * 100).toFixed(1)) : 0;
  return { totalTasks, completedTasks, percent };
}

export function parseCustomMission52Schedule(rawInput: string): Mission52DaySchedule[] | null {
  try {
    const trimmed = rawInput.trim();
    if (!trimmed) return null;
    const jsonCandidate = trimmed
      .replace(/^(const|let|var)\s+SCHEDULE\s*=\s*/i, '')
      .replace(/;+\s*$/, '');
    const parsed = JSON.parse(jsonCandidate);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    return parsed.map((item, idx) => normalizeMission52DaySchedule(item, idx));
  } catch {
    return null;
  }
}
