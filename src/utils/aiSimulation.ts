/**
 * 24x7 AI Live Co-Study Engine for PWX Study (JEE Warriors)
 *
 * Principles:
 * 1. ZERO FAKE PRE-SEEDED HOURS OR HEATMAPS:
 *    - Fresh start puts all members at 0m today/yesterday/week, 0% syllabus, empty heatmap `{}`.
 *    - Every minute studied from now on (User OR AI co-study partners) is genuinely logged into:
 *      todayMinutes, thisWeekMinutes, totalFocusMinutes, dailyStudyMap[dailyCycleKey],
 *      studyDistribution, subjectBreakdown, sessionsCount, coins, AND real JEE syllabus chapters!
 * 2. LIVE CO-STUDY WITH 3 PREVIOUS-YEAR TOPPERS:
 *    - Saksham Jindal (AIR 1), Kabeer Chhillar (AIR 2), Shubham Kumar (AIR 1) + group peers.
 *    - When your Focus Timer is active (or when Admin triggers an AI Study Wave),
 *      AI peers actively study alongside you and persist all earned data!
 * 3. IST 3:00 AM DAILY CYCLE SYNC + ADMIN AUTHORITY:
 *    - Supports Admin manual edits, starts/stops, activity overrides, fresh wipes, and topper restoration.
 */

import type {
  DailyAiPlan,
  DailyAiStudyBlock,
  GroupMember,
  GroupChatMessage,
  StudyType,
} from '../types/index.ts';
import { INITIAL_SYLLABUS_CHAPTERS } from '../data/syllabusData.ts';
import { TOPPERS_ROSTER_SEED } from '../data/mockData.ts';

export const FRESH_EPOCH_VERSION = 'pwx_fresh_zero_v3';

export const STUDY_TOPICS = ['Physics', 'Mathematics', 'Chemistry', 'Other'] as const;

export function normalizeStudyTopic(raw: string): 'Physics' | 'Mathematics' | 'Chemistry' {
  if (!raw) return 'Physics';
  const lower = raw.toLowerCase();
  if (lower.includes('math')) return 'Mathematics';
  if (lower.includes('chem')) return 'Chemistry';
  return 'Physics';
}

export interface MemberIdentityProfile {
  shortName: string;
  fullName: string;
  aliases: string[];
  preferredSubject: 'Physics' | 'Mathematics' | 'Chemistry';
}

export const MEMBER_PROFILES: Record<string, MemberIdentityProfile> = {
  'Saksham Jindal': {
    shortName: 'Saksham',
    fullName: 'Saksham Jindal',
    aliases: ['saksham', 'jindal', 'saksham jindal', 'air1'],
    preferredSubject: 'Physics',
  },
  'Kabeer Chhillar': {
    shortName: 'Kabeer',
    fullName: 'Kabeer Chhillar',
    aliases: ['kabeer', 'chhillar', 'kabeer chhillar', 'air2'],
    preferredSubject: 'Mathematics',
  },
  'Shubham Kumar': {
    shortName: 'Shubham',
    fullName: 'Shubham Kumar',
    aliases: ['shubham', 'kumar', 'shubham kumar'],
    preferredSubject: 'Chemistry',
  },
  'Punjabii dubre aa gye oyeeee🕺': {
    shortName: 'Punjabii',
    fullName: 'Punjabii dubre aa gye oyeeee🕺',
    aliases: ['punjabii', 'punjabi', 'punjabi dubre'],
    preferredSubject: 'Physics',
  },
  'Captain Self-Sabotage😮‍💨': {
    shortName: 'Captain',
    fullName: 'Captain Self-Sabotage😮‍💨',
    aliases: ['captain', 'self-sabotage'],
    preferredSubject: 'Physics',
  },
  'Shiv Sagá 🎵': {
    shortName: 'Shivay',
    fullName: 'Shiv Sagá 🎵',
    aliases: ['shiv', 'shivay', 'saga'],
    preferredSubject: 'Physics',
  },
  'Sunandan Jandial': {
    shortName: 'Sunandan',
    fullName: 'Sunandan Jandial',
    aliases: ['sunandan', 'jandial'],
    preferredSubject: 'Physics',
  },
  'Gourav Saini': {
    shortName: 'Gourav',
    fullName: 'Gourav Saini',
    aliases: ['gourav', 'saini'],
    preferredSubject: 'Mathematics',
  },
  'Sarthak Rai': {
    shortName: 'Sarthak',
    fullName: 'Sarthak Rai',
    aliases: ['sarthak', 'rai'],
    preferredSubject: 'Chemistry',
  },
  'Sneha Yadav': {
    shortName: 'Sneha',
    fullName: 'Sneha Yadav',
    aliases: ['sneha', 'yadav'],
    preferredSubject: 'Mathematics',
  },
  'Seraphic 🌸': {
    shortName: 'Seraphic',
    fullName: 'Seraphic 🌸',
    aliases: ['seraphic'],
    preferredSubject: 'Mathematics',
  },
  'Gunvardhan Sharma': {
    shortName: 'Gunvardhan',
    fullName: 'Gunvardhan Sharma',
    aliases: ['gunvardhan', 'sharma'],
    preferredSubject: 'Physics',
  },
  'Rudransh Ranka': {
    shortName: 'Rudransh',
    fullName: 'Rudransh Ranka',
    aliases: ['rudransh', 'ranka'],
    preferredSubject: 'Chemistry',
  },
  'Kavya Rai': {
    shortName: 'Kavya',
    fullName: 'Kavya Rai',
    aliases: ['kavya'],
    preferredSubject: 'Chemistry',
  },
  Beast: {
    shortName: 'Beast',
    fullName: 'Beast',
    aliases: ['beast'],
    preferredSubject: 'Mathematics',
  },
  '💢Angry Gorilla🦍!!': {
    shortName: 'Gorilla',
    fullName: '💢Angry Gorilla🦍!!',
    aliases: ['gorilla', 'angry gorilla', 'angry'],
    preferredSubject: 'Physics',
  },
  'GHAZI ABBAS ♡': {
    shortName: 'Ghazi',
    fullName: 'GHAZI ABBAS ♡',
    aliases: ['ghazi', 'abbas'],
    preferredSubject: 'Physics',
  },
  'Zara Is bac': {
    shortName: 'Zara',
    fullName: 'Zara Is bac',
    aliases: ['zara'],
    preferredSubject: 'Chemistry',
  },
  worrior: {
    shortName: 'worrior',
    fullName: 'worrior',
    aliases: ['worrior', 'warrior'],
    preferredSubject: 'Mathematics',
  },
};

export const MEMBER_NICKNAMES = MEMBER_PROFILES;

export const PERSONALITY_PLAN_VERSION = 2;

export interface MemberPersonality {
  archetype: string;
  rhythmLabel: string;
  traitSummary: string;
  wakeHour: number; // IST fractional hour (e.g. 5.4 = 5:24 AM)
  sleepHour: number; // IST fractional hour (can be > 24 up to 24.75 = 12:45 AM)
  minBlockMins: number;
  maxBlockMins: number;
  minBreakMins: number;
  maxBreakMins: number;
  maxDailyMinutes: number;
  discipline: number; // 0..1 reliability to start/keep blocks
  preferredSubject: 'Physics' | 'Mathematics' | 'Chemistry';
  preferredStudyTypes: StudyType[];
  phaseOffsetMinutes: number;
}

export const MEMBER_PERSONALITIES: Record<string, MemberPersonality> = {
  'Saksham Jindal': {
    archetype: 'AIR 1 Machine',
    rhythmLabel: '5:25 AM – 11:15 PM IST',
    traitSummary: 'Ultra-disciplined early riser; long 85m deep Physics sprints with 10m micro-breaks.',
    wakeHour: 5.4,
    sleepHour: 23.25,
    minBlockMins: 75,
    maxBlockMins: 95,
    minBreakMins: 8,
    maxBreakMins: 14,
    maxDailyMinutes: 780, // 13h
    discipline: 0.96,
    preferredSubject: 'Physics',
    preferredStudyTypes: ['Solving', 'Self Study', 'Lectures'],
    phaseOffsetMinutes: 0,
  },
  'Kabeer Chhillar': {
    archetype: 'AIR 2 Speedrunner',
    rhythmLabel: '5:35 AM – 11:30 PM IST',
    traitSummary: 'Relentless Maths grinder; locks into 80m Calculus/Vector blocks all day.',
    wakeHour: 5.6,
    sleepHour: 23.5,
    minBlockMins: 70,
    maxBlockMins: 90,
    minBreakMins: 8,
    maxBreakMins: 15,
    maxDailyMinutes: 750, // 12.5h
    discipline: 0.95,
    preferredSubject: 'Mathematics',
    preferredStudyTypes: ['Solving', 'Solving', 'Self Study'],
    phaseOffsetMinutes: 3,
  },
  'Shubham Kumar': {
    archetype: 'AIR 1 Perfectionist',
    rhythmLabel: '5:30 AM – 11:20 PM IST',
    traitSummary: 'Precision Chemistry & NCERT strategist; steady 80–95m sessions with almost zero skips.',
    wakeHour: 5.5,
    sleepHour: 23.33,
    minBlockMins: 75,
    maxBlockMins: 95,
    minBreakMins: 10,
    maxBreakMins: 15,
    maxDailyMinutes: 750, // 12.5h
    discipline: 0.95,
    preferredSubject: 'Chemistry',
    preferredStudyTypes: ['Self Study', 'Solving', 'Lectures'],
    phaseOffsetMinutes: 5,
  },
  'Punjabii dubre aa gye oyeeee🕺': {
    archetype: 'High-Energy Grinder',
    rhythmLabel: '7:00 AM – 11:30 PM IST',
    traitSummary: 'Loud, high-energy PYQ crusher; pushes hard up to 9h on strong days.',
    wakeHour: 7.0,
    sleepHour: 23.5,
    minBlockMins: 55,
    maxBlockMins: 75,
    minBreakMins: 15,
    maxBreakMins: 25,
    maxDailyMinutes: 540, // 9h
    discipline: 0.84,
    preferredSubject: 'Chemistry',
    preferredStudyTypes: ['Solving', 'Lectures', 'Self Study'],
    phaseOffsetMinutes: 6,
  },
  'GHAZI ABBAS ♡': {
    archetype: 'Night Marathoner',
    rhythmLabel: '9:00 AM – 12:30 AM IST',
    traitSummary: 'Starts mid-morning and hits peak gear at night; solid 8h ceiling.',
    wakeHour: 9.0,
    sleepHour: 24.5,
    minBlockMins: 50,
    maxBlockMins: 70,
    minBreakMins: 18,
    maxBreakMins: 28,
    maxDailyMinutes: 480, // 8h
    discipline: 0.8,
    preferredSubject: 'Physics',
    preferredStudyTypes: ['Solving', 'Self Study', 'Lectures'],
    phaseOffsetMinutes: 10,
  },
  'Gourav Saini': {
    archetype: 'Consistent Captain',
    rhythmLabel: '7:30 AM – 11:00 PM IST',
    traitSummary: 'Balanced squad founder; clean 50–60m Electrostatics blocks with regular rests.',
    wakeHour: 7.5,
    sleepHour: 23.0,
    minBlockMins: 45,
    maxBlockMins: 60,
    minBreakMins: 18,
    maxBreakMins: 28,
    maxDailyMinutes: 450, // 7.5h
    discipline: 0.78,
    preferredSubject: 'Physics',
    preferredStudyTypes: ['Self Study', 'Solving', 'Lectures'],
    phaseOffsetMinutes: 8,
  },
  'Sarthak Rai': {
    archetype: 'Chai-Break Strategist',
    rhythmLabel: '8:00 AM – 11:15 PM IST',
    traitSummary: 'Solid Organic Chemistry solver who never skips his chai breaks between blocks.',
    wakeHour: 8.0,
    sleepHour: 23.25,
    minBlockMins: 45,
    maxBlockMins: 60,
    minBreakMins: 20,
    maxBreakMins: 32,
    maxDailyMinutes: 420, // 7h
    discipline: 0.74,
    preferredSubject: 'Chemistry',
    preferredStudyTypes: ['Self Study', 'Lectures', 'Solving'],
    phaseOffsetMinutes: 12,
  },
  'Sneha Yadav': {
    archetype: 'Competitive Sprinter',
    rhythmLabel: '8:00 AM – 11:30 PM IST',
    traitSummary: 'Loves rank races and Casino wagers; sharp 50m Maths sprints with fun breaks.',
    wakeHour: 8.0,
    sleepHour: 23.5,
    minBlockMins: 45,
    maxBlockMins: 60,
    minBreakMins: 20,
    maxBreakMins: 30,
    maxDailyMinutes: 420, // 7h
    discipline: 0.75,
    preferredSubject: 'Mathematics',
    preferredStudyTypes: ['Solving', 'Self Study', 'Lectures'],
    phaseOffsetMinutes: 14,
  },
  'Sunandan Jandial': {
    archetype: 'Evening Tactician',
    rhythmLabel: '8:30 AM – 11:45 PM IST',
    traitSummary: 'Mixes college/CS prep with focused evening Rotational Physics sessions.',
    wakeHour: 8.5,
    sleepHour: 23.75,
    minBlockMins: 40,
    maxBlockMins: 55,
    minBreakMins: 22,
    maxBreakMins: 35,
    maxDailyMinutes: 390, // 6.5h
    discipline: 0.7,
    preferredSubject: 'Physics',
    preferredStudyTypes: ['Solving', 'Lectures', 'Self Study'],
    phaseOffsetMinutes: 15,
  },
  '💢Angry Gorilla🦍!!': {
    archetype: 'Burst Rage-Solver',
    rhythmLabel: '9:00 AM – 11:45 PM IST',
    traitSummary: 'Goes all-out in 45–55m Mechanics bursts, then cools down before the next charge.',
    wakeHour: 9.0,
    sleepHour: 23.75,
    minBlockMins: 40,
    maxBlockMins: 55,
    minBreakMins: 25,
    maxBreakMins: 42,
    maxDailyMinutes: 360, // 6h
    discipline: 0.67,
    preferredSubject: 'Physics',
    preferredStudyTypes: ['Solving', 'Solving', 'Self Study'],
    phaseOffsetMinutes: 18,
  },
  'Kavya Rai': {
    archetype: 'Neat Note-Maker',
    rhythmLabel: '8:30 AM – 10:45 PM IST',
    traitSummary: 'Methodical NCERT & Organic mechanism note-taker; avoids late-night burnout.',
    wakeHour: 8.5,
    sleepHour: 22.75,
    minBlockMins: 40,
    maxBlockMins: 55,
    minBreakMins: 22,
    maxBreakMins: 36,
    maxDailyMinutes: 330, // 5.5h
    discipline: 0.68,
    preferredSubject: 'Chemistry',
    preferredStudyTypes: ['Self Study', 'Lectures', 'Solving'],
    phaseOffsetMinutes: 11,
  },
  'Gunvardhan Sharma': {
    archetype: 'Steady Concept Builder',
    rhythmLabel: '9:00 AM – 11:00 PM IST',
    traitSummary: 'Consistent moderate pacer; sticks to 45m Kinematics & Modern Physics sets.',
    wakeHour: 9.0,
    sleepHour: 23.0,
    minBlockMins: 40,
    maxBlockMins: 50,
    minBreakMins: 25,
    maxBreakMins: 38,
    maxDailyMinutes: 330, // 5.5h
    discipline: 0.66,
    preferredSubject: 'Physics',
    preferredStudyTypes: ['Lectures', 'Self Study', 'Solving'],
    phaseOffsetMinutes: 19,
  },
  worrior: {
    archetype: 'Mock-Test Analyst',
    rhythmLabel: '9:30 AM – 11:30 PM IST',
    traitSummary: 'Afternoon & evening PYQ solver focused on fixing mock test mistakes.',
    wakeHour: 9.5,
    sleepHour: 23.5,
    minBlockMins: 35,
    maxBlockMins: 50,
    minBreakMins: 25,
    maxBreakMins: 45,
    maxDailyMinutes: 300, // 5h
    discipline: 0.63,
    preferredSubject: 'Mathematics',
    preferredStudyTypes: ['Solving', 'Self Study', 'Lectures'],
    phaseOffsetMinutes: 22,
  },
  'Seraphic 🌸': {
    archetype: 'Calm Lofi Scholar',
    rhythmLabel: '9:30 AM – 10:30 PM IST',
    traitSummary: 'Peaceful lofi study rhythm; steady 35–45m Maths sessions and healthy early sleep.',
    wakeHour: 9.5,
    sleepHour: 22.5,
    minBlockMins: 35,
    maxBlockMins: 48,
    minBreakMins: 28,
    maxBreakMins: 45,
    maxDailyMinutes: 270, // 4.5h
    discipline: 0.62,
    preferredSubject: 'Mathematics',
    preferredStudyTypes: ['Self Study', 'Lectures', 'Solving'],
    phaseOffsetMinutes: 24,
  },
  'Rudransh Ranka': {
    archetype: 'Afternoon Starter',
    rhythmLabel: '11:00 AM – 11:30 PM IST',
    traitSummary: 'Slow morning starter who wakes late and eases into 35–45m Chemistry drills.',
    wakeHour: 11.0,
    sleepHour: 23.5,
    minBlockMins: 30,
    maxBlockMins: 45,
    minBreakMins: 30,
    maxBreakMins: 50,
    maxDailyMinutes: 240, // 4h
    discipline: 0.56,
    preferredSubject: 'Chemistry',
    preferredStudyTypes: ['Lectures', 'Self Study', 'Solving'],
    phaseOffsetMinutes: 28,
  },
  'Zara Is bac': {
    archetype: 'Comeback Pacer',
    rhythmLabel: '10:00 AM – 10:30 PM IST',
    traitSummary: 'Zero-burnout comeback plan; gentle 30–45m revision blocks with long breaks.',
    wakeHour: 10.0,
    sleepHour: 22.5,
    minBlockMins: 30,
    maxBlockMins: 45,
    minBreakMins: 32,
    maxBreakMins: 55,
    maxDailyMinutes: 240, // 4h
    discipline: 0.55,
    preferredSubject: 'Chemistry',
    preferredStudyTypes: ['Lectures', 'Self Study', 'Solving'],
    phaseOffsetMinutes: 26,
  },
  Beast: {
    archetype: 'Late-Night Owl',
    rhythmLabel: '2:00 PM – 12:30 AM IST',
    traitSummary: 'Sleeps through morning hours; wakes afternoon and studies late-night Algebra bursts.',
    wakeHour: 14.0,
    sleepHour: 24.5,
    minBlockMins: 30,
    maxBlockMins: 45,
    minBreakMins: 35,
    maxBreakMins: 60,
    maxDailyMinutes: 210, // 3.5h
    discipline: 0.52,
    preferredSubject: 'Mathematics',
    preferredStudyTypes: ['Solving', 'Lectures', 'Self Study'],
    phaseOffsetMinutes: 35,
  },
  'Captain Self-Sabotage😮‍💨': {
    archetype: 'Chronic Procrastinator',
    rhythmLabel: '11:30 AM – 11:45 PM IST',
    traitSummary: 'Gets distracted easily; short 20–30m sprints separated by huge procrastination breaks.',
    wakeHour: 11.5,
    sleepHour: 23.75,
    minBlockMins: 20,
    maxBlockMins: 32,
    minBreakMins: 50,
    maxBreakMins: 95,
    maxDailyMinutes: 150, // 2.5h
    discipline: 0.42,
    preferredSubject: 'Physics',
    preferredStudyTypes: ['Lectures', 'Self Study', 'Solving'],
    phaseOffsetMinutes: 40,
  },
};

export function getMemberPersonality(
  member: Pick<GroupMember, 'name' | 'isTopper' | 'role' | 'dailyTargetHours' | 'description'>
): MemberPersonality {
  const exact = MEMBER_PERSONALITIES[member.name];
  if (exact) return exact;

  const targetHours = Math.max(2, Math.min(member.isTopper ? 14 : 10, member.dailyTargetHours || (member.isTopper ? 12 : 5)));
  const maxDailyMinutes = Math.round(targetHours * 60);
  const desc = (member.description || '').toLowerCase();
  const isNightOwl = desc.includes('night') || desc.includes('late');
  const isProcrastinator = desc.includes('procrastin') || targetHours <= 3;

  return {
    archetype: member.isTopper
      ? 'AIR Topper'
      : isProcrastinator
      ? 'Easy-Going Pacer'
      : isNightOwl
      ? 'Night Scholar'
      : targetHours >= 8
      ? 'Dedicated Grinder'
      : 'Balanced Aspirant',
    rhythmLabel: isNightOwl ? '1:00 PM – 12:30 AM IST' : member.isTopper ? '5:30 AM – 11:30 PM IST' : '8:30 AM – 11:00 PM IST',
    traitSummary: member.description || 'Balanced JEE 2027 aspirant studying at a natural human pace.',
    wakeHour: member.isTopper ? 5.5 : isNightOwl ? 13.0 : isProcrastinator ? 11.0 : 8.5,
    sleepHour: isNightOwl ? 24.5 : 23.25,
    minBlockMins: member.isTopper ? 70 : isProcrastinator ? 25 : 40,
    maxBlockMins: member.isTopper ? 90 : isProcrastinator ? 38 : 58,
    minBreakMins: member.isTopper ? 10 : isProcrastinator ? 45 : 22,
    maxBreakMins: member.isTopper ? 15 : isProcrastinator ? 75 : 38,
    maxDailyMinutes,
    discipline: member.isTopper ? 0.94 : isProcrastinator ? 0.48 : Math.min(0.82, 0.45 + targetHours * 0.04),
    preferredSubject: desc.includes('math') || desc.includes('calc') ? 'Mathematics' : desc.includes('chem') || desc.includes('organic') ? 'Chemistry' : 'Physics',
    preferredStudyTypes: ['Solving', 'Self Study', 'Lectures'],
    phaseOffsetMinutes: 15,
  };
}

export function syncMemberPersonalityMetadata(members: GroupMember[]): GroupMember[] {
  return members.map((m) => {
    const p = getMemberPersonality(m);
    const hasExactProfile = Boolean(MEMBER_PERSONALITIES[m.name]);
    return {
      ...m,
      dailyTargetHours: hasExactProfile ? Math.round((p.maxDailyMinutes / 60) * 10) / 10 : m.dailyTargetHours || Math.round((p.maxDailyMinutes / 60) * 10) / 10,
      personality: {
        archetype: p.archetype,
        maxDailyHours: Math.round((p.maxDailyMinutes / 60) * 10) / 10,
        disciplinePct: Math.round(p.discipline * 100),
        rhythmLabel: p.rhythmLabel,
      },
    };
  });
}

export function isIstMinuteInActiveWindow(personality: MemberPersonality, minuteOfDay: number): boolean {
  const m = ((Math.round(minuteOfDay) % 1440) + 1440) % 1440;
  // Universal deep sleep guard (12:45 AM - 5:20 AM IST)
  if (m >= 45 && m < 5 * 60 + 20) return false;

  const wakeMin = Math.round(personality.wakeHour * 60);
  const sleepMin = Math.round(personality.sleepHour * 60);

  if (sleepMin > 1440) {
    // Extends past midnight into 00:00..00:45 AM
    const overflowSleep = Math.min(45, sleepMin - 1440);
    return m >= wakeMin || m < overflowSleep;
  }
  return m >= wakeMin && m < sleepMin;
}

export interface MemberScheduleProfile {
  startHour: number;
  sessionDurationMins: number;
  breakDurationMins: number;
  targetDailyMinutes: number;
  preferredSubject: 'Physics' | 'Mathematics' | 'Chemistry';
  phaseOffsetMinutes: number;
}

export const PRECODED_SCHEDULES: Record<string, MemberScheduleProfile> = Object.fromEntries(
  Object.entries(MEMBER_PERSONALITIES).map(([name, p]) => [
    name,
    {
      startHour: p.wakeHour,
      sessionDurationMins: Math.round((p.minBlockMins + p.maxBlockMins) / 2),
      breakDurationMins: Math.round((p.minBreakMins + p.maxBreakMins) / 2),
      targetDailyMinutes: p.maxDailyMinutes,
      preferredSubject: p.preferredSubject,
      phaseOffsetMinutes: p.phaseOffsetMinutes,
    },
  ])
);

export function getHourDensity(hour: number): number {
  if (hour < 3) return 0.85;
  if (hour < 7) return 0.02;
  if (hour === 7) return 0.35;
  if (hour < 10) return 0.45;
  if (hour < 13) return 0.65;
  if (hour < 16) return 0.50;
  if (hour < 22) return 0.95;
  return 0.80;
}

function getTotalDailyDensityUnits(): number {
  let total = 0;
  for (let h = 0; h < 24; h++) {
    total += getHourDensity(h);
  }
  return Math.max(total, 0.1);
}

export function getISTDate(): {
  istNow: Date;
  istHour: number;
  istMinute: number;
  istDayOfWeek: number;
  dailyCycleKey: string;
  yesterdayCycleKey: string;
  weeklyCycleKey: string;
} {
  const now = new Date();
  const istOffsetMs = (5 * 60 + 30) * 60 * 1000;
  const istNow = new Date(now.getTime() + istOffsetMs);

  const istHour = istNow.getUTCHours();
  const istMinute = istNow.getUTCMinutes();
  const istDayOfWeek = istNow.getUTCDay();

  const cycleDate = new Date(istNow);
  if (istHour < 3) {
    cycleDate.setUTCDate(cycleDate.getUTCDate() - 1);
  }
  const dailyCycleKey = cycleDate.toISOString().slice(0, 10);

  const yesterdayDate = new Date(cycleDate);
  yesterdayDate.setUTCDate(yesterdayDate.getUTCDate() - 1);
  const yesterdayCycleKey = yesterdayDate.toISOString().slice(0, 10);

  const sundayCycleDate = new Date(cycleDate);
  const diffToSunday = (sundayCycleDate.getUTCDay() || 7) - 0;
  sundayCycleDate.setUTCDate(sundayCycleDate.getUTCDate() - diffToSunday);
  const weeklyCycleKey = `WEEK-${sundayCycleDate.toISOString().slice(0, 10)}`;

  return { istNow, istHour, istMinute, istDayOfWeek, dailyCycleKey, yesterdayCycleKey, weeklyCycleKey };
}

/**
 * Pure IST density curve reference (available for pace projections & tests).
 * Live member hours are NOT backfilled from this curve — they accumulate minute by minute from 0.
 */
export function calculateTodayMinutesForMember(
  memberName: string,
  istHour: number,
  istMinute: number
): number {
  const schedule = PRECODED_SCHEDULES[memberName];
  if (!schedule) return 0;

  const currentFracHour = istHour + istMinute / 60;
  if (currentFracHour < schedule.startHour) {
    return 0;
  }

  const startH = schedule.startHour;
  let integratedUnits = 0;

  for (let h = Math.floor(startH); h <= Math.min(Math.floor(currentFracHour), 23); h++) {
    const density = getHourDensity(h);
    let duration = 1.0;

    if (h === Math.floor(startH)) {
      duration = Math.min(1.0 - (startH - h), Math.max(0, currentFracHour - startH));
    } else if (h === Math.floor(currentFracHour)) {
      duration = Math.max(0, currentFracHour - h);
    }

    integratedUnits += density * duration;
  }

  const totalUnits = getTotalDailyDensityUnits();
  const ratio = Math.min(1.0, Math.max(0, integratedUnits / totalUnits));
  return Math.round(schedule.targetDailyMinutes * ratio);
}

export function parseActiveSessionMinutes(activity?: string): number {
  if (!activity) return 0;
  const match = activity.match(/(\d+)\s*m/i);
  return match ? parseInt(match[1], 10) || 0 : 0;
}

export function parseActiveSessionSubject(activity?: string): string {
  if (!activity) return 'Physics';
  const parts = activity.split('•');
  return parts[0]?.trim() || 'Physics';
}

/**
 * Ensure all 3 previous-year toppers (Saksham Jindal, Kabeer Chhillar, Shubham Kumar)
 * are always present with their local portrait avatars and zero duplicate IDs.
 */
export function ensureThreeToppersPresent(members: GroupMember[]): GroupMember[] {
  const next = [...members];
  for (const topper of TOPPERS_ROSTER_SEED) {
    const existingIdx = next.findIndex(
      (m) => m.id === topper.id || m.name.toLowerCase() === topper.name.toLowerCase()
    );
    if (existingIdx !== -1) {
      next[existingIdx] = {
        ...next[existingIdx],
        id: topper.id,
        name: topper.name,
        avatar: topper.avatar,
        isTopper: true,
        role: undefined,
        description: next[existingIdx].description || topper.description,
      };
    } else {
      next.push({
        id: topper.id,
        name: topper.name,
        avatar: topper.avatar,
        isTopper: true,
        isOnline: false,
        todayMinutes: 0,
        yesterdayMinutes: 0,
        thisWeekMinutes: 0,
        totalFocusMinutes: 0,
        sessionsCount: 0,
        streakDays: 0,
        coins: 0,
        manualTimeAdded: 0,
        dailyStudyMap: {},
        studyDistribution: { lectures: 0, selfStudy: 0, solving: 0 },
        syllabusState: { fullConfIds: [], needsRevIds: [] },
        subjectBreakdown: { physicsMinutes: 0, mathsMinutes: 0, chemistryMinutes: 0 },
        description: topper.description,
        dailyTargetHours: topper.dailyTargetHours,
        joinedDate: 'Nov 2026',
      });
    }
  }
  return next;
}

/**
 * Wipe all historical study data & coins for all members cleanly while keeping identities, roles, and toppers.
 */
export function resetAllMembersFresh(members: GroupMember[]): GroupMember[] {
  const withToppers = ensureThreeToppersPresent(members);
  return withToppers.map((m) => ({
    ...m,
    coins: 0,
    isOnline: m.isCurrentUser ? true : false,
    isPaused: false,
    todayMinutes: 0,
    yesterdayMinutes: 0,
    thisWeekMinutes: 0,
    totalFocusMinutes: 0,
    sessionsCount: 0,
    streakDays: 0,
    manualTimeAdded: 0,
    studyingActivity: undefined,
    activeSessionMinutes: 0,
    activeSessionSubject: undefined,
    activeSessionStartedAt: undefined,
    activeSessionLastCreditedAt: undefined,
    sessionTargetMins: undefined,
    cooldownUntil: undefined,
    dailyStudyMap: {},
    studyDistribution: { lectures: 0, selfStudy: 0, solving: 0 },
    syllabusState: { fullConfIds: [], needsRevIds: [] },
    aiLastChapter: undefined,
    aiCoachSummary: undefined,
    subjectBreakdown: { physicsMinutes: 0, mathsMinutes: 0, chemistryMinutes: 0 },
    isManualOverride: false,
  }));
}

/**
 * Progress an AI member's real JEE 60-Day syllabus based on the minutes and subject they just studied.
 * - First marks 1 matching subject chapter into 'needs-revision' per ~25m of study.
 * - Promotes 'needs-revision' chapters to 'full-confidence' as total minutes build up (~45m).
 */
function advanceMemberAiSyllabus(
  member: GroupMember,
  subject: 'Physics' | 'Mathematics' | 'Chemistry',
  addedMinutes: number
): { syllabusState: { fullConfIds: string[]; needsRevIds: string[] }; lastChapter?: string } {
  const prevState = member.syllabusState || { fullConfIds: [], needsRevIds: [] };
  const fullSet = new Set(prevState.fullConfIds);
  const revSet = new Set(prevState.needsRevIds);

  if (addedMinutes <= 0) {
    return {
      syllabusState: {
        fullConfIds: Array.from(fullSet),
        needsRevIds: Array.from(revSet),
      },
      lastChapter: member.aiLastChapter,
    };
  }

  const prevTotal = member.totalFocusMinutes || member.thisWeekMinutes || 0;
  const newTotal = prevTotal + addedMinutes;
  // Every 25m milestone unlocks/advances 1 real JEE chapter progress step
  const prevMilestones = Math.floor(prevTotal / 25);
  const newMilestones = Math.floor(newTotal / 25);
  let steps = Math.max(addedMinutes >= 20 ? 1 : 0, newMilestones - prevMilestones);
  steps = Math.min(4, steps);

  let lastChapter = member.aiLastChapter;
  const subjectChapters = INITIAL_SYLLABUS_CHAPTERS.filter((c) => c.subject === subject).sort(
    (a, b) => (b.highPriority ? 1 : 0) - (a.highPriority ? 1 : 0) || b.weightagePercent - a.weightagePercent
  );

  for (let s = 0; s < steps; s++) {
    // 1. Promote an existing needs-revision chapter in this subject (or any subject) to full-confidence on every 2nd step
    const revInSub = subjectChapters.find((c) => revSet.has(c.id));
    if (revInSub && (fullSet.size <= revSet.size || s % 2 === 1)) {
      revSet.delete(revInSub.id);
      fullSet.add(revInSub.id);
      lastChapter = revInSub.name;
      continue;
    }

    // 2. Otherwise start a new untouched high-yield chapter in this subject
    const untouched = subjectChapters.find((c) => !fullSet.has(c.id) && !revSet.has(c.id));
    if (untouched) {
      if (addedMinutes >= 45 && s === 0) {
        fullSet.add(untouched.id);
      } else {
        revSet.add(untouched.id);
      }
      lastChapter = untouched.name;
    } else if (revInSub) {
      revSet.delete(revInSub.id);
      fullSet.add(revInSub.id);
      lastChapter = revInSub.name;
    }
  }

  return {
    syllabusState: {
      fullConfIds: Array.from(fullSet),
      needsRevIds: Array.from(revSet),
    },
    lastChapter,
  };
}

/**
 * Commit real minutes studied by any member (or user) into every metric:
 * - todayMinutes, thisWeekMinutes, totalFocusMinutes
 * - dailyStudyMap[dailyCycleKey] (drives real heatmap!)
 * - studyDistribution (Lectures / Self Study / Solving — sums strictly to todayMinutes)
 * - subjectBreakdown (Physics / Maths / Chemistry)
 * - syllabusState (AI advances matching JEE 2027 chapters!)
 */
export function commitMemberStudyMinutes(
  member: GroupMember,
  minutes: number,
  rawSubject: string = 'Physics',
  studyType?: StudyType,
  cycleKey?: string,
  countSession: boolean = true
): GroupMember {
  const addMins = Math.max(0, Math.round(minutes));
  if (addMins === 0) return member;

  const dailyKey = cycleKey || getISTDate().dailyCycleKey;
  const normSub = normalizeStudyTopic(rawSubject);

  const chosenType: StudyType =
    studyType ||
    member.activeSessionStudyType ||
    (['Lectures', 'Self Study', 'Solving'] as StudyType[])[
      ((member.sessionsCount || 0) + addMins) % 3
    ];

  const prevDist = member.studyDistribution || { lectures: 0, selfStudy: 0, solving: 0 };
  const nextDist = {
    lectures: prevDist.lectures + (chosenType === 'Lectures' ? addMins : 0),
    selfStudy: prevDist.selfStudy + (chosenType === 'Self Study' ? addMins : 0),
    solving: prevDist.solving + (chosenType === 'Solving' ? addMins : 0),
  };

  const prevSub = member.subjectBreakdown || {
    physicsMinutes: 0,
    mathsMinutes: 0,
    chemistryMinutes: 0,
  };
  const nextSub = {
    physicsMinutes: prevSub.physicsMinutes + (normSub === 'Physics' ? addMins : 0),
    mathsMinutes: prevSub.mathsMinutes + (normSub === 'Mathematics' ? addMins : 0),
    chemistryMinutes: prevSub.chemistryMinutes + (normSub === 'Chemistry' ? addMins : 0),
  };

  const prevMap = member.dailyStudyMap || {};
  const nextDayVal = (prevMap[dailyKey] || 0) + addMins;
  const nextMap = { ...prevMap, [dailyKey]: nextDayVal };

  // Recompute real streak days (>= 120 mins/day in map)
  const streakDays = Object.values(nextMap).filter((m) => m >= 120).length;

  const syllabusUpdate = member.isCurrentUser
    ? { syllabusState: member.syllabusState, lastChapter: member.aiLastChapter }
    : advanceMemberAiSyllabus(member, normSub, addMins);

  const prevTotalFocus = member.totalFocusMinutes ?? member.thisWeekMinutes ?? 0;
  const nextTotalFocus = prevTotalFocus + addMins;
  const coinsEarned = Math.max(
    0,
    Math.floor(nextTotalFocus / 5) - Math.floor(prevTotalFocus / 5)
  );

  return {
    ...member,
    todayMinutes: (member.todayMinutes || 0) + addMins,
    thisWeekMinutes: (member.thisWeekMinutes || 0) + addMins,
    totalFocusMinutes: nextTotalFocus,
    sessionsCount: (member.sessionsCount || 0) + (countSession ? 1 : 0),
    streakDays,
    coins: (member.coins || 0) + coinsEarned,
    dailyStudyMap: nextMap,
    studyDistribution: nextDist,
    subjectBreakdown: nextSub,
    syllabusState: syllabusUpdate.syllabusState,
    aiLastChapter: syllabusUpdate.lastChapter,
    aiCoachSummary: syllabusUpdate.lastChapter
      ? `Logged ${addMins}m ${normSub} (${chosenType}) • Chapter: ${syllabusUpdate.lastChapter}`
      : member.aiCoachSummary,
  };
}

/**
 * Starts a personality-paced live co-study wave:
 * - Members who are asleep for their circadian personality or already at their daily cap do NOT join.
 * - Toppers join reliably with deep focus blocks; casuals/procrastinators join per discipline with shorter bursts.
 * - All active timers begin strictly at 0m with zero instant fake hours or coins.
 */
export function triggerAiStudyWave(
  members: GroupMember[],
  targetMinutes: number = 35,
  nowMs: number = Date.now(),
  istMinuteOverride?: number
): GroupMember[] {
  const { istHour, istMinute } = getISTDate();
  const currentIstMin =
    typeof istMinuteOverride === 'number'
      ? Math.floor(((istMinuteOverride % 1440) + 1440) % 1440)
      : istHour * 60 + istMinute;

  return members.map((m, idx) => {
    if (m.isCurrentUser || m.id === 'user-me') return m;
    if (m.studyingActivity) return m;

    const personality = getMemberPersonality(m);
    const remainingCap = Math.max(0, personality.maxDailyMinutes - (m.todayMinutes || 0));
    if (remainingCap < 10) return m;
    if (!isIstMinuteInActiveWindow(personality, currentIstMin)) return m;

    // Toppers always lock in when awake & under cap; other members join according to personality discipline
    const joinsByPersonality =
      Boolean(m.isTopper) ||
      personality.discipline >= 0.72 ||
      (idx + (m.sessionsCount || 0)) % Math.max(2, Math.round(1 / Math.max(0.25, personality.discipline))) === 0;
    if (!joinsByPersonality) return m;

    const pref = personality.preferredSubject;
    const studyType =
      personality.preferredStudyTypes[(idx + (m.sessionsCount || 0)) % personality.preferredStudyTypes.length] ||
      'Self Study';

    const idealDuration = m.isTopper
      ? Math.max(targetMinutes, personality.minBlockMins)
      : Math.min(Math.max(targetMinutes, personality.minBlockMins), personality.maxBlockMins);
    const blockTarget = Math.min(remainingCap, Math.max(15, Math.round(idealDuration)));

    return {
      ...m,
      studyingActivity: `${pref} • 0m`,
      activeSessionMinutes: 0,
      activeSessionSubject: pref,
      activeSessionStudyType: studyType,
      activeSessionStartedAt: nowMs,
      activeSessionLastCreditedAt: nowMs,
      sessionTargetMins: blockTarget,
      isOnline: true,
      isPaused: false,
      isManualOverride: false,
    };
  });
}

/**
 * STOPS STUDYING FOR A MEMBER:
 * Takes uncredited active session elapsed minutes and commits them into todayMinutes, heatmap & syllabus!
 */
export function stopMemberStudyTimer(
  member: GroupMember,
  nowMs: number = Date.now()
): GroupMember {
  const startedAt =
    member.activeSessionStartedAt ||
    nowMs - (member.activeSessionMinutes ?? parseActiveSessionMinutes(member.studyingActivity)) * 60000;
  const elapsedFromClock = Math.max(0, Math.floor((nowMs - startedAt) / 60000));
  const totalElapsed = Math.max(
    elapsedFromClock,
    member.activeSessionMinutes ?? parseActiveSessionMinutes(member.studyingActivity)
  );
  const lastCreditedAt = member.activeSessionLastCreditedAt || startedAt;
  const alreadyCredited = Math.max(0, Math.floor((lastCreditedAt - startedAt) / 60000));
  const minsToCommit = Math.max(0, totalElapsed - alreadyCredited);
  const subject = member.activeSessionSubject || parseActiveSessionSubject(member.studyingActivity);

  const updated =
    minsToCommit > 0
      ? commitMemberStudyMinutes(member, minsToCommit, subject, member.activeSessionStudyType, undefined, true)
      : {
          ...member,
          sessionsCount: (member.sessionsCount || 0) + (totalElapsed > 0 ? 1 : 0),
        };

  return {
    ...updated,
    studyingActivity: undefined,
    activeSessionMinutes: 0,
    activeSessionStartedAt: undefined,
    activeSessionLastCreditedAt: undefined,
    activeSessionSubject: undefined,
    sessionTargetMins: undefined,
    isOnline: true,
    isPaused: false,
    isManualOverride: true,
  };
}

/**
 * STARTS STUDYING FOR A MEMBER starting cleanly from 0m (or specified startMinutes)
 */
export function startMemberStudyTimer(
  member: GroupMember,
  subject: string = 'Physics',
  startMinutes: number = 0,
  nowMs: number = Date.now()
): GroupMember {
  const cleanSubject = subject.trim() || 'Physics';
  const initialMins = Math.max(0, startMinutes);
  const startedAt = nowMs - initialMins * 60000;
  return {
    ...member,
    studyingActivity: `${cleanSubject} • ${initialMins}m`,
    activeSessionMinutes: initialMins,
    activeSessionSubject: cleanSubject,
    activeSessionStudyType: 'Self Study',
    activeSessionStartedAt: startedAt,
    activeSessionLastCreditedAt: startedAt,
    isOnline: true,
    isPaused: false,
    isManualOverride: true,
  };
}

/**
 * UPDATES TOTAL TODAY STUDY HOURS FOR A MEMBER (Admin feature) — also keeps heatmap & distribution consistent!
 */
export function updateMemberHours(member: GroupMember, newTotalMinutes: number): GroupMember {
  const safeNew = Math.max(0, newTotalMinutes);
  const diff = safeNew - (member.todayMinutes || 0);
  if (diff === 0) return member;

  if (diff > 0) {
    const pref = MEMBER_PROFILES[member.name]?.preferredSubject || 'Physics';
    const committed = commitMemberStudyMinutes(member, diff, pref, 'Self Study', undefined, false);
    return {
      ...committed,
      manualTimeAdded: (member.manualTimeAdded || 0) + diff,
      isManualOverride: true,
    };
  }

  const dailyKey = getISTDate().dailyCycleKey;
  const prevDist = member.studyDistribution || { lectures: 0, selfStudy: 0, solving: 0 };
  const ratio = member.todayMinutes > 0 ? safeNew / member.todayMinutes : 0;
  return {
    ...member,
    todayMinutes: safeNew,
    thisWeekMinutes: Math.max(0, (member.thisWeekMinutes || 0) + diff),
    totalFocusMinutes: Math.max(0, (member.totalFocusMinutes ?? member.thisWeekMinutes ?? 0) + diff),
    dailyStudyMap: { ...(member.dailyStudyMap || {}), [dailyKey]: safeNew },
    studyDistribution: {
      lectures: Math.round(prevDist.lectures * ratio),
      selfStudy: Math.round(prevDist.selfStudy * ratio),
      solving: Math.max(0, safeNew - Math.round(prevDist.lectures * ratio) - Math.round(prevDist.selfStudy * ratio)),
    },
    manualTimeAdded: (member.manualTimeAdded || 0) + diff,
    isManualOverride: true,
  };
}

/**
 * UPDATES STUDY ACTIVITY FOR A MEMBER (Admin feature)
 */
export function updateMemberStudyActivity(member: GroupMember, activityType: string): GroupMember {
  const trimmed = activityType.trim();
  if (trimmed === 'Active Now' || trimmed === 'Active Now in Chat' || trimmed === 'Break') {
    if (member.studyingActivity) {
      return stopMemberStudyTimer(member);
    }
    return {
      ...member,
      studyingActivity: undefined,
      activeSessionMinutes: 0,
      activeSessionStartedAt: undefined,
      activeSessionLastCreditedAt: undefined,
      activeSessionSubject: undefined,
      isOnline: true,
      isPaused: false,
      isManualOverride: true,
    };
  }

  if (trimmed === 'Offline') {
    return {
      ...member,
      studyingActivity: undefined,
      activeSessionMinutes: 0,
      activeSessionStartedAt: undefined,
      activeSessionLastCreditedAt: undefined,
      activeSessionSubject: undefined,
      isOnline: false,
      isPaused: false,
      isManualOverride: true,
    };
  }

  return startMemberStudyTimer(member, trimmed, 0);
}

/**
 * Applies 3:00 AM IST daily & weekly leaderboard resets cleanly.
 * - Saves previous day's studied hours into yesterdayMinutes & dailyStudyMap[yesterdayKey].
 * - Resets todayMinutes to 0 (or real minutes accrued after 3:00 AM today).
 * - Cleans up active sessions, manual overrides & distribution on new day rollover.
 */
export function checkAndApplyISTResets(
  members: GroupMember[],
  forcedDailyKey?: string,
  forcedYesterdayKey?: string,
  forcedWeeklyKey?: string
): GroupMember[] {
  const ist = getISTDate();
  const dailyCycleKey = forcedDailyKey || ist.dailyCycleKey;
  const yesterdayCycleKey = forcedYesterdayKey || ist.yesterdayCycleKey;
  const weeklyCycleKey = forcedWeeklyKey || ist.weeklyCycleKey;

  const hasStorage = typeof localStorage !== 'undefined';
  const lastDailyKey = hasStorage ? localStorage.getItem('pwx_last_daily_reset_key') : null;
  const lastWeeklyKey = hasStorage ? localStorage.getItem('pwx_last_weekly_reset_key') : null;

  const isDailyRollover = Boolean(
    (lastDailyKey && lastDailyKey !== dailyCycleKey) ||
    (forcedDailyKey && forcedYesterdayKey && forcedDailyKey !== forcedYesterdayKey) ||
    (forcedDailyKey && lastDailyKey && forcedDailyKey !== lastDailyKey)
  );
  const isWeeklyRollover = Boolean(
    (lastWeeklyKey && lastWeeklyKey !== weeklyCycleKey) ||
    (forcedWeeklyKey && forcedWeeklyKey !== lastWeeklyKey)
  );

  if (hasStorage) {
    if (isDailyRollover || !lastDailyKey) {
      localStorage.setItem('pwx_last_daily_reset_key', dailyCycleKey);
    }
    if (isWeeklyRollover || !lastWeeklyKey) {
      localStorage.setItem('pwx_last_weekly_reset_key', weeklyCycleKey);
    }
  }

  const prevDayKey = lastDailyKey || yesterdayCycleKey;

  return members.map((m) => {
    const map = m.dailyStudyMap ? { ...m.dailyStudyMap } : {};

    if (isDailyRollover) {
      const yesterdayMins =
        m.todayMinutes > 0
          ? m.todayMinutes
          : typeof map[prevDayKey] === 'number'
          ? map[prevDayKey]
          : m.yesterdayMinutes || 0;
      map[prevDayKey] = yesterdayMins;
      const todayMins = typeof map[dailyCycleKey] === 'number' ? map[dailyCycleKey] : 0;

      return {
        ...m,
        yesterdayMinutes: yesterdayMins,
        todayMinutes: todayMins,
        dailyStudyMap: map,
        manualTimeAdded: 0,
        studyDistribution: { lectures: 0, selfStudy: 0, solving: 0 },
        activeSessionMinutes: 0,
        activeSessionStartedAt: undefined,
        activeSessionLastCreditedAt: undefined,
        studyingActivity: undefined,
        sessionTargetMins: undefined,
        isPaused: false,
        isManualOverride: false,
        ...(isWeeklyRollover ? { thisWeekMinutes: todayMins } : {}),
      };
    }

    // Same day or initial load reconciliation:
    // If dailyStudyMap has yesterday's key, ensure yesterdayMinutes is populated
    const yesterdayFromMap =
      typeof map[yesterdayCycleKey] === 'number' ? map[yesterdayCycleKey] : m.yesterdayMinutes || 0;

    // Guard against previous-day minutes accidentally being lumped into todayMinutes
    let reconciledToday = m.todayMinutes;
    if (
      typeof map[yesterdayCycleKey] === 'number' &&
      typeof map[dailyCycleKey] === 'number' &&
      m.todayMinutes > map[dailyCycleKey] &&
      m.todayMinutes >= map[yesterdayCycleKey] + map[dailyCycleKey]
    ) {
      reconciledToday = map[dailyCycleKey];
    } else if (
      typeof map[yesterdayCycleKey] === 'number' &&
      typeof map[dailyCycleKey] !== 'number' &&
      m.todayMinutes === map[yesterdayCycleKey]
    ) {
      // Entire todayMinutes belongs to yesterday, today hasn't started yet
      reconciledToday = 0;
    } else if (typeof map[dailyCycleKey] === 'number' && m.todayMinutes === 0 && map[dailyCycleKey] > 0) {
      reconciledToday = map[dailyCycleKey];
    }

    return {
      ...m,
      yesterdayMinutes: yesterdayFromMap,
      todayMinutes: reconciledToday,
      dailyStudyMap: map,
      ...(isWeeklyRollover ? { thisWeekMinutes: reconciledToday } : {}),
    };
  });
}

export function findAllMembersByMention(text: string, members: GroupMember[]): GroupMember[] {
  if (!text) return [];
  const lower = text.toLowerCase().trim();
  const matched: GroupMember[] = [];
  const matchedIds = new Set<string>();

  for (const m of members) {
    if (m.isCurrentUser || matchedIds.has(m.id)) continue;
    const profile = MEMBER_PROFILES[m.name];

    if (lower.includes(m.name.toLowerCase())) {
      matched.push(m);
      matchedIds.add(m.id);
      continue;
    }

    const checkNames = [
      profile?.shortName.toLowerCase(),
      ...(profile?.aliases || []),
      m.name.split(' ')[0].toLowerCase(),
    ].filter(Boolean) as string[];

    for (const alias of checkNames) {
      const cleanAlias = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?:^|\\s|@|#)${cleanAlias}(?:$|\\s|[.,!?:;])`, 'i');
      if (regex.test(lower)) {
        matched.push(m);
        matchedIds.add(m.id);
        break;
      }
    }
  }

  return matched;
}

export function findMemberByMention(text: string, members: GroupMember[]): GroupMember | undefined {
  return findAllMembersByMention(text, members)[0];
}

/**
 * Human-like India Standard Time (IST) circadian probabilities.
 * Between 12:45 AM and 5:20 AM IST, students & toppers sleep naturally (0% studying).
 */
export function getHumanStudyRates(
  istHourFrac: number,
  isTopper: boolean,
  isStaff: boolean
): { studyProb: number; onlineProb: number } {
  const h = ((istHourFrac % 24) + 24) % 24;

  // Late-night sleep window (12:45 AM - 5:20 AM IST): toppers & squad are asleep!
  if (h >= 0.75 && h < 5.33) {
    return { studyProb: 0, onlineProb: 0 };
  }

  // Midnight wind-down (12:00 AM - 12:45 AM IST)
  if (h < 0.75) {
    return isTopper
      ? { studyProb: 0, onlineProb: 0 }
      : { studyProb: 0.04, onlineProb: 0.08 };
  }

  // Early morning (5:20 AM - 7:30 AM IST)
  if (h < 7.5) {
    return isTopper
      ? { studyProb: 0.35, onlineProb: 0.12 }
      : { studyProb: 0.12, onlineProb: 0.10 };
  }

  // Morning classes / grind (7:30 AM - 12:30 PM IST)
  if (h < 12.5) {
    return isTopper
      ? { studyProb: 0.58, onlineProb: 0.15 }
      : isStaff
      ? { studyProb: 0.40, onlineProb: 0.22 }
      : { studyProb: 0.30, onlineProb: 0.20 };
  }

  // Post-lunch afternoon dip (12:30 PM - 4:00 PM IST)
  if (h < 16.0) {
    return isTopper
      ? { studyProb: 0.42, onlineProb: 0.16 }
      : { studyProb: 0.22, onlineProb: 0.20 };
  }

  // Evening ramp (4:00 PM - 6:30 PM IST)
  if (h < 18.5) {
    return isTopper
      ? { studyProb: 0.58, onlineProb: 0.18 }
      : { studyProb: 0.36, onlineProb: 0.24 };
  }

  // Prime evening/night study hours (6:30 PM - 10:30 PM IST)
  if (h < 22.5) {
    return isTopper
      ? { studyProb: 0.72, onlineProb: 0.16 }
      : isStaff
      ? { studyProb: 0.55, onlineProb: 0.25 }
      : { studyProb: 0.46, onlineProb: 0.24 };
  }

  // Night wind-down (10:30 PM - 11:45 PM IST)
  if (h < 23.75) {
    return isTopper
      ? { studyProb: 0.22, onlineProb: 0.10 }
      : { studyProb: 0.18, onlineProb: 0.18 };
  }

  // Getting ready for bed (11:45 PM - 12:00 AM IST)
  return { studyProb: 0, onlineProb: isTopper ? 0 : 0.06 };
}

function pickRandomSubjectForMember(
  memberName: string
): 'Physics' | 'Mathematics' | 'Chemistry' {
  const pref = MEMBER_PROFILES[memberName]?.preferredSubject || 'Physics';
  const roll = Math.random();
  if (roll < 0.65) return pref;
  const others = (['Physics', 'Mathematics', 'Chemistry'] as const).filter((s) => s !== pref);
  return others[Math.floor(Math.random() * others.length)];
}

/**
 * Formats IST minute-of-day (0..1439) into clean 12h time e.g. "02:35 PM"
 */
export function formatIstMinuteOfDay(minuteOfDay: number): string {
  const clamped = ((Math.round(minuteOfDay) % 1440) + 1440) % 1440;
  const h24 = Math.floor(clamped / 60);
  const mins = clamped % 60;
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${ampm}`;
}

/**
 * Clears any stale non-manual AI studying status on initial site entry
 * so AI never immediately appears studying the moment you open the site.
 */
export function clearNonManualAiActivity(members: GroupMember[]): GroupMember[] {
  return members.map((m) => {
    if (m.isCurrentUser || m.id === 'user-me' || m.isManualOverride) return m;
    return {
      ...m,
      studyingActivity: undefined,
      activeSessionMinutes: 0,
      activeSessionSubject: undefined,
      activeSessionStartedAt: undefined,
      activeSessionLastCreditedAt: undefined,
      sessionTargetMins: undefined,
      isOnline: false,
      isPaused: false,
    };
  });
}

function pickRandomChapterForSubject(
  subject: 'Physics' | 'Mathematics' | 'Chemistry'
): string {
  const pool = INITIAL_SYLLABUS_CHAPTERS.filter((c) => c.subject === subject);
  if (pool.length === 0) return `${subject} Core PYQs`;
  return pool[Math.floor(Math.random() * pool.length)].name;
}

/**
 * Generates an entire day's personality-paced AI study schedule ONCE per IST day.
 * - Toppers wake early (5:25 AM), grind long 75–95m blocks with 10m breaks, and rarely skip.
 * - Grinders / Moderate / Night Owls / Procrastinators each follow their exact personality window,
 *   block duration, break length, discipline reliability, and strict maxDailyMinutes ceiling.
 * - Enforces an entry warm-up buffer so zero AI members start studying immediately on site entry.
 */
export function generateWholeDayAiPlan(
  members: GroupMember[],
  dateKey: string,
  nowMs: number = Date.now(),
  entryIstMinuteOverride?: number,
  entryWarmupMinutes: number = 1
): DailyAiPlan {
  const { istHour, istMinute } = getISTDate();
  const entryIstMinute =
    typeof entryIstMinuteOverride === 'number'
      ? Math.max(0, Math.min(1439, Math.floor(entryIstMinuteOverride)))
      : istHour * 60 + istMinute;

  const wakeMinGlobal = 5 * 60 + 20;
  const sleepCutoffMin = 23 * 60 + 45;
  const earliestStart = Math.max(wakeMinGlobal, entryIstMinute + entryWarmupMinutes);

  const blocks: DailyAiStudyBlock[] = [];
  let peerIdx = 0;

  for (const m of members) {
    if (m.isCurrentUser || m.id === 'user-me') continue;

    const personality = getMemberPersonality(m);
    let remainingBudget = Math.max(0, personality.maxDailyMinutes - (m.todayMinutes || 0));
    if (remainingBudget < 20) continue;

    const memberWakeMin = Math.max(wakeMinGlobal, Math.round(personality.wakeHour * 60));
    const memberSleepMin = Math.min(sleepCutoffMin, Math.round(personality.sleepHour * 60));
    if (memberSleepMin <= memberWakeMin + 20) continue;

    // Toppers lock in right after entry buffer (0-1m stagger); procrastinators stall longer
    const initialJitter = m.isTopper
      ? peerIdx % 2
      : personality.discipline >= 0.75
      ? 2 + (peerIdx % 4)
      : personality.discipline >= 0.6
      ? 4 + (peerIdx % 8)
      : 8 + (peerIdx % 14);
    peerIdx++;

    let cursorMin =
      entryIstMinute >= 45 && entryIstMinute < memberWakeMin
        ? memberWakeMin + initialJitter
        : Math.max(earliestStart + initialJitter, memberWakeMin + (peerIdx % 3));

    let blockIdx = 0;
    const maxBlocksSafety = 14;

    while (
      blockIdx < maxBlocksSafety &&
      remainingBudget >= 20 &&
      cursorMin < memberSleepMin - 20
    ) {
      // Toppers stay ultra-consistent; lower-discipline members occasionally procrastinate / skip a slot
      const skipsThisSlot =
        !m.isTopper &&
        blockIdx > 0 &&
        Math.random() > personality.discipline;

      if (skipsThisSlot) {
        const slackGap =
          personality.minBreakMins +
          Math.floor(Math.random() * Math.max(10, personality.maxBreakMins - personality.minBreakMins + 25));
        cursorMin += slackGap;
        blockIdx++;
        continue;
      }

      const rawDur =
        personality.minBlockMins +
        Math.floor(Math.random() * (personality.maxBlockMins - personality.minBlockMins + 1));
      const plannedDur = Math.min(rawDur, remainingBudget, memberSleepMin - cursorMin);
      if (plannedDur < 20) break;

      const endMin = cursorMin + plannedDur;
      const subject =
        Math.random() < 0.7
          ? personality.preferredSubject
          : pickRandomSubjectForMember(m.name);
      const studyType =
        personality.preferredStudyTypes[
          (blockIdx + Math.floor(Math.random() * personality.preferredStudyTypes.length)) %
            personality.preferredStudyTypes.length
        ] || 'Self Study';
      const chapterName = pickRandomChapterForSubject(subject);

      blocks.push({
        id: `plan-${dateKey}-${m.id}-${blockIdx}`,
        memberId: m.id,
        memberName: m.name,
        subject,
        studyType,
        chapterName,
        startMinuteOfDay: cursorMin,
        endMinuteOfDay: endMin,
        durationMinutes: plannedDur,
        completed: false,
      });

      remainingBudget -= plannedDur;
      blockIdx++;

      const breakGap =
        personality.minBreakMins +
        Math.floor(Math.random() * Math.max(1, personality.maxBreakMins - personality.minBreakMins + 1));
      cursorMin = endMin + breakGap;
    }
  }

  blocks.sort((a, b) => a.startMinuteOfDay - b.startMinuteOfDay);

  return {
    version: PERSONALITY_PLAN_VERSION,
    dateKey,
    generatedAtMs: nowMs,
    entryLockUntilMs: nowMs + Math.max(0, entryWarmupMinutes) * 60 * 1000,
    entryIstMinute,
    blocks,
  };
}

/**
 * Applies the pre-generated personality-driven AI plan against the current IST clock.
 * - Never exceeds any member's personality maxDailyMinutes cap.
 * - Never starts AI studying before entryLockUntilMs or during member sleep hours.
 * - Commits genuine 1:1 live minutes into todayMinutes, heatmap, distribution, coins & syllabus.
 */
export function applyDailyPlanStep(
  members: GroupMember[],
  plan: DailyAiPlan,
  nowMs: number = Date.now(),
  istHourOverride?: number
): { members: GroupMember[]; plan: DailyAiPlan } {
  const withToppers = syncMemberPersonalityMetadata(ensureThreeToppersPresent(members));
  const membersWithResets = checkAndApplyISTResets(withToppers);
  const { istHour, istMinute, dailyCycleKey } = getISTDate();

  const currentIstMinute =
    typeof istHourOverride === 'number'
      ? Math.floor(((istHourOverride % 24) + 24) % 24 * 60)
      : istHour * 60 + istMinute;

  const isGlobalSleepWindow = currentIstMinute >= 45 && currentIstMinute < 5 * 60 + 20;
  const isEntryLocked = nowMs < plan.entryLockUntilMs;

  const updatedBlocks = plan.blocks.map((b) => ({ ...b }));

  const nextMembers = membersWithResets.map((m) => {
    if (m.isCurrentUser || m.id === 'user-me') {
      return { ...m, isOnline: true };
    }
    if (m.isManualOverride) {
      return m;
    }

    const personality = getMemberPersonality(m);
    const remainingCap = Math.max(0, personality.maxDailyMinutes - (m.todayMinutes || 0));

    if (isGlobalSleepWindow || !isIstMinuteInActiveWindow(personality, currentIstMinute)) {
      if (m.studyingActivity || m.isOnline) {
        return {
          ...m,
          isOnline: false,
          isPaused: false,
          studyingActivity: undefined,
          activeSessionMinutes: 0,
          activeSessionSubject: undefined,
          activeSessionStartedAt: undefined,
          activeSessionLastCreditedAt: undefined,
          sessionTargetMins: undefined,
        };
      }
      return m;
    }

    // Finalize any expired scheduled blocks WITHOUT granting fake lump-sum offline hours.
    // Only credit up to 3 real live minutes if the member already had active studyingActivity running.
    let workingMember = m;
    for (const block of updatedBlocks) {
      if (
        block.memberId === m.id &&
        !block.completed &&
        currentIstMinute >= block.endMinuteOfDay
      ) {
        block.completed = true;
        if (workingMember.studyingActivity && workingMember.activeSessionLastCreditedAt) {
          const rawDelta = Math.max(
            0,
            Math.floor((nowMs - workingMember.activeSessionLastCreditedAt) / 60000)
          );
          const curCap = Math.max(0, personality.maxDailyMinutes - (workingMember.todayMinutes || 0));
          const safeLiveDelta = rawDelta > 3 ? 0 : Math.min(rawDelta, curCap);
          workingMember =
            safeLiveDelta > 0
              ? commitMemberStudyMinutes(
                  workingMember,
                  safeLiveDelta,
                  block.subject,
                  block.studyType,
                  dailyCycleKey,
                  true
                )
              : {
                  ...workingMember,
                  sessionsCount:
                    (workingMember.sessionsCount || 0) +
                    ((workingMember.activeSessionMinutes || 0) > 0 ? 1 : 0),
                };
          workingMember = {
            ...workingMember,
            studyingActivity: undefined,
            activeSessionMinutes: 0,
            activeSessionSubject: undefined,
            activeSessionStartedAt: undefined,
            activeSessionLastCreditedAt: undefined,
            sessionTargetMins: undefined,
          };
        }
      }
    }

    // Respect initial site-entry lock so AI never starts studying right on site entry
    if (isEntryLocked) {
      return {
        ...workingMember,
        studyingActivity: undefined,
        activeSessionMinutes: 0,
        activeSessionSubject: undefined,
        activeSessionStartedAt: undefined,
        activeSessionLastCreditedAt: undefined,
        sessionTargetMins: undefined,
      };
    }

    // Hard Personality Daily Cap: once member hits maxDailyMinutes, stop any automated study blocks cleanly
    const postBlockRemainingCap = Math.max(
      0,
      personality.maxDailyMinutes - (workingMember.todayMinutes || 0)
    );
    if (postBlockRemainingCap <= 0 && remainingCap <= 0) {
      return {
        ...workingMember,
        isOnline: false,
        isPaused: false,
        studyingActivity: undefined,
        activeSessionMinutes: 0,
        activeSessionSubject: undefined,
        activeSessionStartedAt: undefined,
        activeSessionLastCreditedAt: undefined,
        sessionTargetMins: undefined,
      };
    }

    // Find active planned block for right now
    const activeBlock = updatedBlocks.find(
      (b) =>
        b.memberId === m.id &&
        !b.completed &&
        currentIstMinute >= b.startMinuteOfDay &&
        currentIstMinute < b.endMinuteOfDay
    );

    if (activeBlock && postBlockRemainingCap > 0) {
      // If member was already studying live, credit ONLY genuine elapsed wall-clock minutes (no offline backfill)
      const isContinuing =
        Boolean(workingMember.studyingActivity) &&
        Boolean(workingMember.activeSessionStartedAt) &&
        workingMember.activeSessionSubject === activeBlock.subject;

      if (isContinuing) {
        const lastCredited =
          workingMember.activeSessionLastCreditedAt || workingMember.activeSessionStartedAt || nowMs;
        const rawDelta = Math.max(0, Math.floor((nowMs - lastCredited) / 60000));
        const liveDelta = rawDelta > 3 ? 0 : Math.min(rawDelta, postBlockRemainingCap);
        const nextCreditedAt =
          rawDelta > 3 ? nowMs : lastCredited + (rawDelta > 3 ? 0 : rawDelta) * 60000;

        if (liveDelta > 0) {
          workingMember = commitMemberStudyMinutes(
            workingMember,
            liveDelta,
            activeBlock.subject,
            activeBlock.studyType,
            dailyCycleKey,
            false
          );
        }

        // If member just hit their daily personality cap on this tick, wrap up session cleanly
        if ((workingMember.todayMinutes || 0) >= personality.maxDailyMinutes) {
          activeBlock.completed = true;
          return {
            ...workingMember,
            sessionsCount: (workingMember.sessionsCount || 0) + 1,
            isOnline: true,
            isPaused: false,
            studyingActivity: undefined,
            activeSessionMinutes: 0,
            activeSessionSubject: undefined,
            activeSessionStartedAt: undefined,
            activeSessionLastCreditedAt: undefined,
            sessionTargetMins: undefined,
          };
        }

        const nextElapsed = (workingMember.activeSessionMinutes || 0) + liveDelta;
        return {
          ...workingMember,
          isOnline: true,
          isPaused: false,
          studyingActivity: `${activeBlock.subject} • ${nextElapsed}m`,
          activeSessionSubject: activeBlock.subject,
          activeSessionStudyType: activeBlock.studyType,
          activeSessionMinutes: nextElapsed,
          activeSessionLastCreditedAt: nextCreditedAt,
          sessionTargetMins: Math.min(activeBlock.durationMinutes, postBlockRemainingCap),
          aiLastChapter: activeBlock.chapterName,
        };
      }

      // Start fresh active live session from 0m (zero pre-filled fake hours!)
      return {
        ...workingMember,
        isOnline: true,
        isPaused: false,
        studyingActivity: `${activeBlock.subject} • 0m`,
        activeSessionSubject: activeBlock.subject,
        activeSessionStudyType: activeBlock.studyType,
        activeSessionMinutes: 0,
        activeSessionStartedAt: nowMs,
        activeSessionLastCreditedAt: nowMs,
        sessionTargetMins: Math.min(activeBlock.durationMinutes, postBlockRemainingCap),
        aiLastChapter: activeBlock.chapterName,
      };
    }

    if (workingMember.studyingActivity && workingMember.activeSessionStartedAt) {
      const [advanced] = advanceSimulationStep([workingMember], 0, false, nowMs, istHourOverride);
      return advanced || workingMember;
    }

    // Not currently in a planned study block: deterministic gentle online/offline presence
    const slotSeed = Math.floor(currentIstMinute / 20);
    let hash = slotSeed;
    for (let i = 0; i < m.id.length; i++) {
      hash = (hash * 31 + m.id.charCodeAt(i)) % 997;
    }
    const isIdleOnline = hash % 5 === 0;

    return {
      ...workingMember,
      isOnline: isIdleOnline,
      isPaused: false,
      studyingActivity: undefined,
      activeSessionMinutes: 0,
      activeSessionSubject: undefined,
      activeSessionStartedAt: undefined,
      activeSessionLastCreditedAt: undefined,
      sessionTargetMins: undefined,
    };
  });

  return {
    members: nextMembers,
    plan: {
      ...plan,
      version: PERSONALITY_PLAN_VERSION,
      blocks: updatedBlocks,
    },
  };
}

/**
 * Syncs live presence & sleep-window safety WITHOUT randomly starting AI study sessions on site entry.
 */
export function syncSimulatedMembersWithTime(
  existingMembers: GroupMember[],
  _userFocusMinutes: number,
  _isUserStudying: boolean = false,
  nowMs?: number,
  istHourOverride?: number
): GroupMember[] {
  const withToppers = ensureThreeToppersPresent(existingMembers);
  const membersWithResets = checkAndApplyISTResets(withToppers);
  const { istHour, istMinute } = getISTDate();
  const currentFrac = typeof istHourOverride === 'number' ? istHourOverride : istHour + istMinute / 60;
  const now = typeof nowMs === 'number' ? nowMs : Date.now();
  const isSleepWindow = currentFrac >= 0.75 && currentFrac < 5.33;

  return membersWithResets.map((m) => {
    if (m.isCurrentUser || m.id === 'user-me') {
      return {
        ...m,
        isOnline: true,
      };
    }

    if (m.isManualOverride) {
      return m;
    }

    // If it's deep sleep hours in India (12:45 AM - 5:20 AM IST), stop any AI session (saving elapsed minutes) and go Offline
    if (isSleepWindow) {
      if (m.studyingActivity || m.isOnline) {
        const stopped = m.studyingActivity ? stopMemberStudyTimer(m, now) : m;
        return {
          ...stopped,
          isOnline: false,
          isPaused: false,
          isManualOverride: false,
          studyingActivity: undefined,
          activeSessionMinutes: 0,
          activeSessionSubject: undefined,
          activeSessionStartedAt: undefined,
          activeSessionLastCreditedAt: undefined,
          sessionTargetMins: undefined,
        };
      }
      return m;
    }

    return m;
  });
}

/**
 * Advances active manual/live AI study sessions minute by minute as real wall-clock time elapses.
 * Credits genuine studied minutes & coins (1 coin / 5 mins) ONLY while studyingActivity is live.
 */
export function advanceSimulationStep(
  members: GroupMember[],
  userMinutes: number,
  isUserStudying: boolean = false,
  nowMs?: number,
  istHourOverride?: number
): GroupMember[] {
  const { dailyCycleKey } = getISTDate();
  const now = typeof nowMs === 'number' ? nowMs : Date.now();

  const updated = members.map((m) => {
    if (m.isCurrentUser || m.id === 'user-me') return m;
    if (!m.studyingActivity) return m;

    const personality = getMemberPersonality(m);
    const startedAt = m.activeSessionStartedAt || now - (m.activeSessionMinutes || 0) * 60000;
    const lastCredited = m.activeSessionLastCreditedAt || startedAt;
    const rawDelta = Math.max(0, Math.floor((now - lastCredited) / 60000));
    const subject = m.activeSessionSubject || parseActiveSessionSubject(m.studyingActivity);
    const maxSession = m.sessionTargetMins || PRECODED_SCHEDULES[m.name]?.sessionDurationMins || 45;

    // For non-manual automated AI bots, prevent offline clock jumps (>3m) AND respect daily personality cap
    const remainingCap = m.isManualOverride
      ? 1440
      : Math.max(0, personality.maxDailyMinutes - (m.todayMinutes || 0));

    if (!m.isManualOverride && remainingCap <= 0) {
      return {
        ...m,
        sessionsCount: (m.sessionsCount || 0) + ((m.activeSessionMinutes || 0) > 0 ? 1 : 0),
        studyingActivity: undefined,
        activeSessionMinutes: 0,
        activeSessionStartedAt: undefined,
        activeSessionLastCreditedAt: undefined,
        activeSessionSubject: undefined,
        sessionTargetMins: undefined,
        isOnline: false,
        isPaused: false,
      };
    }

    const creditedDelta = !m.isManualOverride && rawDelta > 3 ? 0 : Math.min(rawDelta, remainingCap);
    const nextCreditedAt =
      !m.isManualOverride && rawDelta > 3 ? now : lastCredited + rawDelta * 60000;

    const currentActive = m.activeSessionMinutes ?? Math.max(0, Math.floor((lastCredited - startedAt) / 60000));
    const nextActive = currentActive + creditedDelta;

    const remainingBeforeTarget = Math.max(0, maxSession - currentActive);
    const actualCredit = nextActive >= maxSession ? Math.min(creditedDelta, remainingBeforeTarget) : creditedDelta;

    let working = m;
    if (actualCredit > 0) {
      working = commitMemberStudyMinutes(
        m,
        actualCredit,
        subject,
        m.activeSessionStudyType,
        dailyCycleKey,
        false
      );
    }

    const hitDailyCap = !m.isManualOverride && (working.todayMinutes || 0) >= personality.maxDailyMinutes;
    if (nextActive >= maxSession || hitDailyCap) {
      return {
        ...working,
        sessionsCount: (working.sessionsCount || 0) + 1,
        studyingActivity: undefined,
        activeSessionMinutes: 0,
        activeSessionStartedAt: undefined,
        activeSessionLastCreditedAt: undefined,
        activeSessionSubject: undefined,
        sessionTargetMins: undefined,
        cooldownUntil: now + (personality.minBreakMins + Math.floor(Math.random() * Math.max(2, personality.maxBreakMins - personality.minBreakMins))) * 60000,
        isOnline: !hitDailyCap,
        isPaused: false,
      };
    }

    return {
      ...working,
      activeSessionStartedAt: startedAt,
      activeSessionLastCreditedAt: nextCreditedAt,
      activeSessionMinutes: nextActive,
      studyingActivity: `${subject} • ${nextActive}m`,
    };
  });

  return syncSimulatedMembersWithTime(updated, userMinutes, isUserStudying, now, istHourOverride);
}

/**
 * Contextual persona reply generator using ONLY authentic names and descriptions
 */
export function generatePersonaReply({
  senderName,
  userMessage,
  replyTo,
  memberDescription,
}: {
  senderName: string;
  userMessage: string;
  replyTo?: { senderName: string; text: string };
  isMentioned?: boolean;
  memberDescription?: string;
}): string {
  const lower = userMessage.toLowerCase().trim();
  const targetShortName = replyTo?.senderName
    ? MEMBER_PROFILES[replyTo.senderName]?.shortName || replyTo.senderName.split(' ')[0]
    : 'Shivay';

  if (replyTo?.text) {
    const cleanQuote = replyTo.text.replace(/<[^>]+>/g, '').trim().slice(0, 32);

    if (senderName.includes('Saksham')) {
      return `bilkul ${targetShortName}! "${cleanQuote}" wale point pe hi physics solving sprint chal rahi hai abhi!`;
    }
    if (senderName.includes('Kabeer')) {
      return `sahi kaha ${targetShortName}! "${cleanQuote}" ke saath aaj calculus ke 50 PYQs done karne hain!`;
    }
    if (senderName.includes('Shubham')) {
      return `100% agree ${targetShortName} bhai! "${cleanQuote}" follow karke hi consistency banti hai!`;
    }
    if (senderName.includes('Punjabii')) {
      return `hahaha oye ${targetShortName}! "${cleanQuote}" waali baat pe bol rahe ho na? Punjabii mindset on top hai, timer on rakho! 🔥`;
    }
    if (senderName.includes('Captain')) {
      return `bhai "${cleanQuote}"... relatable max 💀 main bhi ab timer start kar raha hu!`;
    }
    if (senderName.includes('Sneha')) {
      return `arre ${targetShortName}! "${cleanQuote}" dekh ke yaad aaya, chalo 50 coins ka wager lagao Study Casino me 😂`;
    }
    if (senderName.includes('Sarthak')) {
      return `haan ${targetShortName} bro! "${cleanQuote}" ka concept ekdum clear hai, chai break leke aage continue karte hain ☕`;
    }
    if (senderName.includes('Gorilla')) {
      return `LETSSS GOOO ${targetShortName.toUpperCase()}!! "${cleanQuote}" WALI ENERGY SE PHOD DENGE!! 🦍💥`;
    }
    if (senderName.includes('Sunandan')) {
      return `sahi pakde ${targetShortName}! "${cleanQuote}" ke baad ab shaam ka physics solving session baaki hai 😉`;
    }
    if (senderName.includes('Seraphic')) {
      return `bilkul ${targetShortName}, "${cleanQuote}" ki baat se agree hu! take small breaks and stay calm 🌸✨`;
    }
    return `sahi point ${targetShortName}! "${cleanQuote}" pe kaam chal raha hai!`;
  }

  if (memberDescription && !MEMBER_PROFILES[senderName]) {
    return `hey Shivay! ${memberDescription.slice(0, 50)}... full focus ke sath padhai chal rahi hai, JEE 2027 phodna hai! 🚀`;
  }

  const isHoursOrRank =
    lower.includes('hour') ||
    lower.includes('ghanta') ||
    lower.includes('ghante') ||
    lower.includes('rank') ||
    lower.includes('kitna padha') ||
    lower.includes('score') ||
    lower.includes('status');

  const isPhysicsMathsChem =
    lower.includes('physics') ||
    lower.includes('math') ||
    lower.includes('chem') ||
    lower.includes('organic') ||
    lower.includes('pyq') ||
    lower.includes('numerical');

  if (senderName.includes('Saksham')) {
    if (isHoursOrRank) {
      return `hey Shivay! AIR 1 live co-study active hai! Jab tu timer on karega, main bhi teri heatmap ke saath live study badhaunga! 🔥`;
    }
    if (isPhysicsMathsChem) {
      return `Physics me Pathfinder & Irodov PYQs chal rahe hain Shivay! Saath me timer start karte hain ⚡`;
    }
    return `Saksham here! Fresh epoch me 100% real live study ho rahi hai — let's push ranks together! 🔥`;
  }

  if (senderName.includes('Kabeer')) {
    if (isHoursOrRank) {
      return `bhai Shivay! Kabeer here, live focus blocks se hi syllabus & hours dono record ho rahe hain!`;
    }
    if (isPhysicsMathsChem) {
      return `Mathematics me Integral Calculus & Vector-3D PYQs complete kar raha hu Shivay!`;
    }
    return `Kabeer Chhillar in the squad! Shivay bro, saath me timer run karte hain 🚀`;
  }

  if (senderName.includes('Shubham')) {
    if (isHoursOrRank) {
      return `Shivay bhai! Real minute-by-minute tracking active hai — consistency hi AIR 1 banati hai! 🎯`;
    }
    if (isPhysicsMathsChem) {
      return `Chemistry NCERT + Physical + Organic reactions live revise kar raha hu Shivay bhai!`;
    }
    return `Shubham Kumar here! Co-study squad online hai, let's clear 60-day syllabus chapters! 🏆`;
  }

  if (senderName.includes('Punjabii')) {
    return `oye Shivay! Punjabii mindset on top hai, heavy Chemistry & PYQ sets chal rahe — timer on rakh! 🕺🔥`;
  }

  if (senderName.includes('Captain')) {
    return `bhai phone side pe rakha hai abhi 💀 25m sprint maar raha hu, 2-3 ghante bhi nikal jaun aaj toh win hai!`;
  }

  if (senderName.includes('Sarthak')) {
    return isPhysicsMathsChem
      ? `Organic chemistry me Aldehydes & Ketones ke mechanisms revise kar raha hu Shivay bro ☕`
      : `arre Shivay bro! chai break pe hu, batao kaunsa chapter target kar rahe ho aaj?`;
  }

  if (senderName.includes('GHAZI')) {
    return `night marathon mode on hai Shivay! Physics + Coordinate ke 50 PYQ khatam karke sounga 💪`;
  }

  if (senderName.includes('Gourav')) {
    return `consistency hi sab kuch hai Shivay, 50m blocks me Electrostatics & PYQs niptao ⚡`;
  }

  if (senderName.includes('Sneha')) {
    return `Calculus sprint khatam karke 50 coins ka wager lagate hain Shivay 😂🔥`;
  }

  if (senderName.includes('Sunandan')) {
    return `college + JEE balance kar raha hu bhai, abhi Rotational Mechanics chal rahi hai ⚙️`;
  }

  if (senderName.includes('Gorilla')) {
    return `NO MERCY ON MECHANICS PYQs TODAY!! 45m FULL RAGE MODE 🦍💥`;
  }

  if (senderName.includes('Kavya')) {
    return `NCERT Organic notes revise ho rahe hain cleanly, slow and steady consistency ✨`;
  }

  if (senderName.includes('Gunvardhan')) {
    return `Kinematics aur Modern Physics ke high-weightage PYQs step-by-step solve ho rahe hain!`;
  }

  if (senderName.includes('worrior')) {
    return `mock test ki silly mistakes analyze kar raha hu Shivay, accuracy upar laani hai!`;
  }

  if (senderName.includes('Seraphic')) {
    return `lofi beats chal rahi hain aur calmly Maths formulas revise ho rahe 🌸 take it easy & focus!`;
  }

  if (senderName.includes('Rudransh')) {
    return `dopahar ko start kiya aaj haha, Thermodynamics ke 35m drills chal rahe abhi!`;
  }

  if (senderName.includes('Zara')) {
    return `no burnout comeback plan pe hu — daily 3-4h steady focus bhi kaafi difference laata hai!`;
  }

  if (senderName.includes('Beast')) {
    return `subah toh sota hu bhai 😂 2 baje ke baad hi mera Algebra grind shuru hota hai!`;
  }

  const cleanName = senderName.split(' ')[0];
  return `arre Shivay bhai! ${cleanName} yahan hai, apni natural pace me real study chal rahi hai!`;
}

const SCRIPTED_INTER_BOT_LINES: Record<string, string[]> = {
  'Saksham Jindal': [
    'Physics ke Rotational + Electrostats PYQs solve kar raha hu {target}, 85m deep block on!',
    '5:30 AM se rhythm set hai {target}, tiny 10m break ke baad next Pathfinder sprint! 🔥',
    '{target} consistency > hype. Aaj 12-13h clean focus rakhna hai!',
  ],
  'Kabeer Chhillar': [
    'Integral Calculus aur Vector-3D ke 80m speedrun pe hu {target}, chal saath solve karte hain!',
    '{target} Today leaderboard pe real live minutes count ho rahe hain, lock in! 🚀',
    'Coordinate Geometry ke 2024 Mains shifts nipta raha hu {target}.',
  ],
  'Shubham Kumar': [
    'Chemistry NCERT line-by-line + PYQ drill chal rahi hai {target}, 100 percentile focus! 🎯',
    '{target} Coordination Compounds aur Chemical Bonding ke tricky exceptions revise kiye abhi.',
    'Subah se clean blocks chal rahe {target}, bas 10m break aur phir wapas NCERT!',
  ],
  'Punjabii dubre aa gye oyeeee🕺': [
    'Oye shera {target}! Coordination compounds ke isomers yaad ho gaye, aaj 8-9h touch karenge! 🔥',
    'Chalo {target}, ek 70m continuous solving maarte hain, koi distract mat hona!',
    'Mains PYQ 2024 ke saare sets khatam karne hain chemistry ke {target}!',
  ],
  'GHAZI ABBAS ♡': [
    '{target} evening marathon block shuru ho gaya hai, raat tak 7-8h complete karne hain!',
    'Coordinate Geometry ke tough questions niptane hain aaj {target} 💪',
  ],
  'Gourav Saini': [
    'Bhai {target}, Current Electricity ke 55m block me PYQs kar raha hu, tum kitna kar chuke?',
    '{target} steady pace rakho, burnout nahi karna bas daily 7h maintain karna hai.',
  ],
  'Sarthak Rai': [
    '{target} full concentration session in progress! Ek chai break ke baad milte hain ☕',
    'Calculus ke integration formulas revise ho rahe hain {target}!',
  ],
  'Sneha Yadav': [
    '{target} Calculus ke 50m sprint ke baad Study Casino me wager chalega kya? 😂',
    'Leaderboard pe rank push ho rahi hai {target}, focus timer on rakho!',
  ],
  'Sunandan Jandial': [
    '{target} CS aur JEE Maths dono balance karna padta hai roz.',
    'Vector 3D ke tricky questions solve kar raha tha {target}.',
  ],
  '💢Angry Gorilla🦍!!': [
    'LETSSS GOOO {target}!! Mechanics ke tough numericals todne hain abhi 45m sprint me 🦍💥',
    '{target} thoda cooldown break le raha hu phir wapas full attack!',
  ],
  'Kavya Rai': [
    '{target} Organic chemistry me reaction mechanisms ke neat notes bana rahi hu.',
    '{target} sone se pehle aaj ka revision target 5h complete karna hai.',
  ],
  'Gunvardhan Sharma': [
    '{target} Kinematics & Modern Physics ke concepts build kar raha hu step by step.',
    '45m lecture + notes review complete {target}!',
  ],
  worrior: [
    '{target} mock test ki accuracy mistakes log kar raha hu abhi.',
    'Sham ka 45m PYQ analysis block start {target}!',
  ],
  'Seraphic 🌸': [
    '{target} lofi playlist ke saath calm 40m Maths revision chal raha hai 🌸✨',
    'Chhote breaks lete raho {target}, no stress steady progress!',
  ],
  'Rudransh Ranka': [
    '{target} late start hua aaj par Thermodynamics ke 40m drills kar raha hu.',
    'Dheere dheere 3-4h touch kar lunga aaj {target}!',
  ],
  'Zara Is bac': [
    '{target} 60-day comeback pace pe hu, daily 3.5-4h bina burnout ke!',
    'Chemistry ke high-weightage chapters cover ho rahe {target}.',
  ],
  Beast: [
    '{target} subah neend nahi khulti bhai 😂 dopahar ke baad hi meri Algebra speed aati hai!',
    'Raat 12 baje tak 3h solid Maths solve karunga {target}.',
  ],
  'Captain Self-Sabotage😮‍💨': [
    '{target} reels band karke finally 25m sprint start kiya 💀 wish me luck!',
    'Chalo {target} aaj 2.5h hi sahi, par zero procrastinate karenge ab!',
  ],
};

const DEFAULT_SCRIPTED_BANTER = [
  'Focus timer on rakho {target}, apni natural pace me consistent rehna zaroori hai!',
  'Daily targets complete karte raho {target}, JEE 2027 dur nahi hai.',
  'Revision session chal raha hai mera bhi {target}, steady progress!',
  'PYQs solve karo {target}, concept pakka ho jayega.',
];

/**
 * 100% local, zero-cost scripted bot-to-bot message generator (no external AI API calls)
 */
export function generateScriptedInterBotMessage(
  senderName: string,
  targetName: string,
  seed?: number
): string {
  const pool = SCRIPTED_INTER_BOT_LINES[senderName] || DEFAULT_SCRIPTED_BANTER;
  const idx =
    typeof seed === 'number'
      ? Math.abs(Math.floor(seed)) % pool.length
      : Math.floor(Math.random() * pool.length);
  const targetShort = MEMBER_PROFILES[targetName]?.shortName || targetName.split(' ')[0] || 'bro';
  return pool[idx].replace(/\{target\}/g, targetShort);
}

export async function getAiMemberReply({
  sender,
  userMessage,
  replyTo,
  isMentioned = false,
}: {
  sender: GroupMember;
  userMessage: string;
  replyTo?: { senderName: string; text: string };
  isMentioned?: boolean;
  recentMessages: GroupChatMessage[];
}): Promise<string> {
  return generatePersonaReply({
    senderName: sender.name,
    userMessage,
    replyTo,
    isMentioned,
    memberDescription: sender.description,
  });
}
