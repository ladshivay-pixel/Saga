import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCoinsEarned,
  isSessionEligibleForSave,
  formatTimerDisplay,
  formatDurationHoursMinutes,
  calculateModePercentages,
  evaluateWagerResult,
  calculatePlantStatus,
} from './rules.ts';

test('calculateCoinsEarned awards 1 coin per 5 minutes of study', () => {
  assert.equal(calculateCoinsEarned(0), 0);
  assert.equal(calculateCoinsEarned(4), 0);
  assert.equal(calculateCoinsEarned(5), 1);
  assert.equal(calculateCoinsEarned(25), 5);
  assert.equal(calculateCoinsEarned(50), 10);
  assert.equal(calculateCoinsEarned(120), 24);
});

test('isSessionEligibleForSave discards sessions under 60 seconds', () => {
  assert.equal(isSessionEligibleForSave(0), false);
  assert.equal(isSessionEligibleForSave(59), false);
  assert.equal(isSessionEligibleForSave(60), true);
  assert.equal(isSessionEligibleForSave(300), true);
});

test('formatTimerDisplay formats mm and ss with zero padding and includes hours when >= 3600s', () => {
  assert.deepEqual(formatTimerDisplay(3000), { minutes: '50', seconds: '00' });
  assert.deepEqual(formatTimerDisplay(2999), { minutes: '49', seconds: '59' });
  assert.deepEqual(formatTimerDisplay(8), { minutes: '00', seconds: '08' });
  assert.deepEqual(formatTimerDisplay(26820), { hours: '07', minutes: '27', seconds: '00' });
});

test('formatDurationHoursMinutes formats nicely', () => {
  assert.equal(formatDurationHoursMinutes(396), '6h 36m');
  assert.equal(formatDurationHoursMinutes(60), '1h');
  assert.equal(formatDurationHoursMinutes(45), '45m');
});

test('calculateModePercentages handles distribution', () => {
  const pcts = calculateModePercentages({ lectures: 68, selfStudy: 19, solving: 13 });
  assert.equal(pcts.lecturesPct, 68);
  assert.equal(pcts.selfStudyPct, 19);
  assert.equal(pcts.solvingPct, 13);
});

test('evaluateWagerResult tests win, loss, and close match protection', () => {
  // Win
  const win = evaluateWagerResult(120, 90, 50);
  assert.equal(win.winner, 'user');
  assert.equal(win.coinsAwarded, 100);
  assert.equal(win.protectionApplied, false);

  // Close loss (< 15 mins)
  const closeLoss = evaluateWagerResult(90, 100, 50);
  assert.equal(closeLoss.winner, 'opponent');
  assert.equal(closeLoss.marginMinutes, 10);
  assert.equal(closeLoss.protectionApplied, true);
  assert.equal(closeLoss.refundedCoins, 16); // 33% of 50

  // Big loss (> 15 mins)
  const bigLoss = evaluateWagerResult(60, 120, 50);
  assert.equal(bigLoss.winner, 'opponent');
  assert.equal(bigLoss.marginMinutes, 60);
  assert.equal(bigLoss.protectionApplied, false);
  assert.equal(bigLoss.refundedCoins, 0);
});

test('calculatePlantStatus calculates stage from progress', () => {
  const status = calculatePlantStatus(300, 600); // 50%
  assert.equal(status.level, 3);
  assert.equal(status.stageName, 'Blooming');
  assert.equal(status.progressPct, 50);
  assert.equal(status.isHappy, true);
});

test('leaderboard sorting orders members by active timeframe', () => {
  const testMembers = [
    { id: '1', name: 'Alpha', todayMinutes: 120, yesterdayMinutes: 300, thisWeekMinutes: 800 },
    { id: '2', name: 'Beta', todayMinutes: 240, yesterdayMinutes: 100, thisWeekMinutes: 600 },
    { id: '3', name: 'Gamma', todayMinutes: 60, yesterdayMinutes: 400, thisWeekMinutes: 1200 },
  ];

  const sortedToday = [...testMembers].sort((a, b) => b.todayMinutes - a.todayMinutes);
  assert.equal(sortedToday[0].name, 'Beta');
  assert.equal(sortedToday[1].name, 'Alpha');
  assert.equal(sortedToday[2].name, 'Gamma');

  const sortedYesterday = [...testMembers].sort((a, b) => b.yesterdayMinutes - a.yesterdayMinutes);
  assert.equal(sortedYesterday[0].name, 'Gamma');
  assert.equal(sortedYesterday[1].name, 'Alpha');
  assert.equal(sortedYesterday[2].name, 'Beta');

  const sortedWeek = [...testMembers].sort((a, b) => b.thisWeekMinutes - a.thisWeekMinutes);
  assert.equal(sortedWeek[0].name, 'Gamma');
  assert.equal(sortedWeek[1].name, 'Alpha');
  assert.equal(sortedWeek[2].name, 'Beta');
});

