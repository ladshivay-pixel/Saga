import {
  AiStudyInsights,
  AiSyllabusPlan,
  Flashcard,
  SyllabusChapter,
} from '../types/index.ts';

/**
 * 100% local scripted flashcard generator (zero external AI API calls, $0 cost)
 */
export async function generateAiFlashcards(
  topic: string,
  count: number = 15
): Promise<Flashcard[]> {
  return generateCuratedFlashcards(topic, count);
}

/**
 * 100% local scripted mentor reply (zero external AI API calls, $0 cost)
 */
export async function askGyanGuru(userQuery: string): Promise<string> {
  const lower = userQuery.toLowerCase();
  if (lower.includes('pehle') || lower.includes('first') || lower.includes('strategy') || lower.includes('plan')) {
    return `🎯 **SagaBWX 60-Day Strategy:**\n\n1. **Pehle High-Weightage Chapters:** Physics me Modern Physics & Current Electricity, Maths me Matrices, Determinants & Vector-3D, Chemistry me Coordination Compounds & Chemical Bonding.\n2. **Daily 2-3 Hours Solving:** Minimum 30-40 PYQs per chapter solve karo!\n3. **Live Co-Study Sprint:** Saksham, Kabeer aur Shubham ke saath 50/10 timer lagao.`;
  }
  if (lower.includes('physics') || lower.includes('elec')) {
    return `⚡ **Physics Mastery Plan:**\n- Current Electricity & Electrostatics me Kirchhoff's Laws aur Gauss Law ke application questions practice karo.\n- HC Verma + JEE Mains PYQs compulsory hain.\n- Formula sheet daily revise karo!`;
  }
  if (lower.includes('chem') || lower.includes('bond') || lower.includes('organic')) {
    return `🧪 **Chemistry High-Yield:**\n- Chemical Bonding me VSEPR, Hybridization, aur MOT se har saal 2-3 questions aate hain.\n- NCERT line-by-line padho aur exceptions mark karo!`;
  }
  if (lower.includes('negative') || lower.includes('accuracy') || lower.includes('mistake')) {
    return `🛡️ **Zero Negative Marking Drill:**\n- Pehle 100% sure questions attempt karo (Round 1).\n- Calculation double-check aur SI unit verify karne ke baad hi mark karo.\n-Har test ke baad mistake notebook update karo!`;
  }
  return `💪 **Bhai consistent raho!** Daily targets complete karo aur timer on rakh kar focused padhai karo.`;
}

/**
 * 100% local scripted study telemetry & coaching insight (zero external AI API calls, $0 cost)
 */
export async function fetchAiStudyInsights(payload: {
  name: string;
  isTopper?: boolean;
  todayMinutes: number;
  totalFocusMinutes: number;
  sessionsCount: number;
  coveredChapters: number;
  fullConfidence: number;
  needsRevision: number;
  subjectBreakdown?: { physicsMinutes: number; mathsMinutes: number; chemistryMinutes: number };
  lastChapter?: string;
}): Promise<AiStudyInsights> {
  const hrs = (payload.totalFocusMinutes / 60).toFixed(1);
  if (payload.totalFocusMinutes === 0 && payload.coveredChapters === 0) {
    return {
      headline: `${payload.name}: Fresh Epoch Ready (0m Logged)`,
      strength: 'Clean slate — all future sessions will save live to your heatmap & syllabus.',
      nextAction: 'Start a 50m Focus Timer sprint with your co-study squad.',
      predictedPercentile: 'Starts After First 50m Sprint',
      coachNote: 'Saksham, Kabeer & Shubham run on pre-set co-study schedules alongside you.',
      source: 'adaptive-engine',
    };
  }

  return {
    headline: `${payload.name}: ${hrs}h Logged • ${payload.coveredChapters}/110 Chapters`,
    strength: `${payload.fullConfidence} chapters mastered at Full Confidence.`,
    nextAction:
      payload.needsRevision > 0
        ? `Revise ${payload.needsRevision} low-confidence chapters with 30 PYQs today.`
        : 'Lock in your next high-weightage chapter via Focus Timer.',
    predictedPercentile: `Est. ${Math.min(99.9, 70 + payload.fullConfidence * 0.28).toFixed(1)}%ile`,
    coachNote: 'Synced with real post-reset study logs.',
    source: 'adaptive-engine',
  };
}

/**
 * 100% local scripted 60-Day JEE Syllabus Prioritization Plan (zero external AI API calls, $0 cost)
 */
export async function fetchAiSyllabusPlan(
  chapters: SyllabusChapter[],
  _todayMinutes: number
): Promise<AiSyllabusPlan> {
  const topPending = chapters
    .filter((c) => c.status !== 'full-confidence')
    .sort((a, b) => (b.highPriority ? 1 : 0) - (a.highPriority ? 1 : 0) || b.weightagePercent - a.weightagePercent)
    .slice(0, 5);

  return {
    strategySummary: `Focus on ${topPending
      .slice(0, 3)
      .map((c) => c.name)
      .join(', ')} first for maximum JEE 2027 marks ROI.`,
    recommendedChapters: topPending.map((c) => ({
      id: c.id,
      name: c.name,
      subject: c.subject,
      reason:
        c.status === 'needs-revision'
          ? `Convert ~${c.weightagePercent}% weightage revision backlog into full confidence.`
          : `High-ROI ~${c.weightagePercent}% JEE weightage chapter.`,
      weightagePercent: c.weightagePercent,
    })),
    suggestedTargets: topPending
      .slice(0, 3)
      .map((c) => `${c.subject}: ${c.name} (30 Mains PYQs)`),
  };
}

/**
 * 100% local scripted daily target suggestions (zero external AI API calls, $0 cost)
 */
export async function fetchAiSuggestedTargets(
  chapters: SyllabusChapter[],
  existingTargets: string[]
): Promise<string[]> {
  const existingSet = new Set(existingTargets.map((t) => t.toLowerCase()));
  const pending = chapters
    .filter((c) => c.status !== 'full-confidence')
    .sort((a, b) => (b.highPriority ? 1 : 0) - (a.highPriority ? 1 : 0))
    .map((c) => `${c.subject}: ${c.name} (Notes + 30 PYQs)`)
    .filter((t) => !existingSet.has(t.toLowerCase()))
    .slice(0, 4);

  return pending;
}

function generateCuratedFlashcards(topic: string, count: number): Flashcard[] {
  const cards: Flashcard[] = [
    {
      id: 'c-1',
      front: `What is the core condition for resonance in ${topic}?`,
      back: `When external driving frequency equals natural frequency of the system, causing maximum amplitude oscillation.`,
      latex: `\\omega = \\omega_0 = \\frac{1}{\\sqrt{LC}}`,
      type: 'concept',
    },
    {
      id: 'c-2',
      front: `Key high-yield formula for ${topic}`,
      back: `Relates energy conservation and work done in conservative force field.`,
      latex: `W_{net} = \\Delta K = -\\Delta U`,
      type: 'formula',
    },
    {
      id: 'c-3',
      front: `Exam Trick: Common trap in JEE Mains problems for ${topic}`,
      back: `Always check sign convention and SI units (m, kg, Kelvin).`,
      latex: `T(K) = \\theta(^{\\circ}C) + 273.15`,
      type: 'trick',
    },
    {
      id: 'c-4',
      front: `Equilibrium condition and potential energy derivative`,
      back: `Stable equilibrium occurs when dU/dx = 0 and d²U/dx² > 0 (minimum U).`,
      latex: `\\frac{d^2U}{dx^2} > 0 \\implies \\text{Stable}`,
      type: 'formula',
    },
  ];

  const result: Flashcard[] = [];
  for (let i = 0; i < count; i++) {
    const base = cards[i % cards.length];
    result.push({
      ...base,
      id: `card-${i + 1}`,
      front: i < cards.length ? base.front : `${topic} High-Yield Concept #${i + 1}: ${base.front}`,
    });
  }
  return result;
}
