/**
 * Pure calculation & game rules logic for SagaBWX
 */

export interface StudyDistribution {
  lectures: number; // in minutes
  selfStudy: number;
  solving: number;
}

/**
 * Calculates coins earned based on study duration in minutes
 * Rule: 1 SagaBWX coin per 5 minutes of study
 */
export function calculateCoinsEarned(durationMinutes: number): number {
  if (durationMinutes <= 0) return 0;
  return Math.floor(durationMinutes / 5);
}

/**
 * Validates whether a study session qualifies to be saved
 * Sessions under 1 minute are discarded to maintain accuracy
 */
export function isSessionEligibleForSave(durationSeconds: number): boolean {
  return durationSeconds >= 60;
}

/**
 * Formats seconds into HH:MM:SS or MM:SS
 */
export function formatTimerDisplay(totalSeconds: number): { hours?: string; minutes: string; seconds: string } {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return {
      hours: String(hrs).padStart(2, '0'),
      minutes: String(mins).padStart(2, '0'),
      seconds: String(secs).padStart(2, '0'),
    };
  }
  return {
    minutes: String(mins).padStart(2, '0'),
    seconds: String(secs).padStart(2, '0'),
  };
}

/**
 * Formats minutes into human-readable hours and minutes (e.g. "6h 36m")
 */
export function formatDurationHoursMinutes(minutes: number): string {
  if (minutes < 0) return '0m';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

/**
 * Calculates study mode percentages
 */
export function calculateModePercentages(dist: StudyDistribution): {
  lecturesPct: number;
  selfStudyPct: number;
  solvingPct: number;
} {
  const total = dist.lectures + dist.selfStudy + dist.solving;
  if (total <= 0) {
    return { lecturesPct: 0, selfStudyPct: 0, solvingPct: 0 };
  }
  return {
    lecturesPct: Math.round((dist.lectures / total) * 100),
    selfStudyPct: Math.round((dist.selfStudy / total) * 100),
    solvingPct: Math.round((dist.solving / total) * 100),
  };
}

/**
 * Evaluates Study Casino 1v1 wager results
 * Close match protection: If lost by less than 15 minutes margin, loser receives 33% coins back.
 */
export function evaluateWagerResult(
  userMinutes: number,
  opponentMinutes: number,
  stakedPerPlayer: number
): {
  winner: 'user' | 'opponent' | 'tie';
  coinsAwarded: number;
  refundedCoins: number;
  marginMinutes: number;
  protectionApplied: boolean;
} {
  const totalPot = stakedPerPlayer * 2;
  const margin = Math.abs(userMinutes - opponentMinutes);

  if (userMinutes === opponentMinutes) {
    return {
      winner: 'tie',
      coinsAwarded: stakedPerPlayer,
      refundedCoins: stakedPerPlayer,
      marginMinutes: 0,
      protectionApplied: false,
    };
  }

  if (userMinutes > opponentMinutes) {
    // User won
    return {
      winner: 'user',
      coinsAwarded: totalPot,
      refundedCoins: 0,
      marginMinutes: margin,
      protectionApplied: false,
    };
  }

  // User lost
  const protectionApplied = margin <= 15;
  const refund = protectionApplied ? Math.floor(stakedPerPlayer * 0.33) : 0;
  return {
    winner: 'opponent',
    coinsAwarded: 0,
    refundedCoins: refund,
    marginMinutes: margin,
    protectionApplied,
  };
}

/**
 * Calculates plant growth level and health percentage from total minutes studied
 */
export function calculatePlantStatus(totalMinutesToday: number, dailyGoalMinutes: number = 600): {
  level: number;
  stageName: string;
  progressPct: number;
  isHappy: boolean;
} {
  const pct = Math.min(100, Math.round((totalMinutesToday / Math.max(1, dailyGoalMinutes)) * 100));
  let level = 1;
  let stageName = 'Seedling';

  if (pct >= 80) {
    level = 4;
    stageName = 'Sun-Blossom';
  } else if (pct >= 50) {
    level = 3;
    stageName = 'Blooming';
  } else if (pct >= 20) {
    level = 2;
    stageName = 'Growing Sprout';
  }

  return {
    level,
    stageName,
    progressPct: pct,
    isHappy: totalMinutesToday > 0,
  };
}
