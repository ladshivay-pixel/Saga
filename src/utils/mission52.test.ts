import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MISSION52_SCHEDULE,
  MISSION52_TOTAL_DAYS,
  computeMission52Stats,
  formatMission52Date,
  getDayEntries,
  getTodayMission52Day,
  isTaskOptionalForChapterCount,
  makeMission52TaskKey,
  parseCustomMission52Schedule,
} from './mission52.ts';

test('DEFAULT_MISSION52_SCHEDULE matches exact 52-day HTML plan', () => {
  assert.equal(DEFAULT_MISSION52_SCHEDULE.length, MISSION52_TOTAL_DAYS);

  // Day 1: Physics - Laws of Motion (Deadly single-chapter day)
  const day1 = getDayEntries(DEFAULT_MISSION52_SCHEDULE[0]);
  assert.deepEqual(day1, [{ subject: 'Physics', chapter: 'Laws of Motion' }]);

  // Day 2: Physics - Motion in a Straight Line + Basic Maths, Units and Measurements
  const day2 = getDayEntries(DEFAULT_MISSION52_SCHEDULE[1]);
  assert.deepEqual(day2, [
    { subject: 'Physics', chapter: 'Motion in a Straight Line' },
    { subject: 'Physics', chapter: 'Basic Maths, Units and Measurements' },
  ]);

  // Day 50: Maths - Hyperbola + Physics - Wave Optics
  const day50 = getDayEntries(DEFAULT_MISSION52_SCHEDULE[49]);
  assert.deepEqual(day50, [
    { subject: 'Maths', chapter: 'Hyperbola' },
    { subject: 'Physics', chapter: 'Wave Optics' },
  ]);

  // Day 52: Maths - Parabola + Basic Maths
  const day52 = getDayEntries(DEFAULT_MISSION52_SCHEDULE[51]);
  assert.deepEqual(day52, [
    { subject: 'Maths', chapter: 'Parabola' },
    { subject: 'Maths', chapter: 'Basic Maths' },
  ]);
});

test('makeMission52TaskKey uses exact 0-based HTML progress key structure', () => {
  const key = makeMission52TaskKey(1, 'Physics', 'Laws of Motion', 'lec');
  assert.equal(key, '0|Physics|Laws of Motion|lec');

  const statsEmpty = computeMission52Stats(DEFAULT_MISSION52_SCHEDULE, {});
  assert.equal(statsEmpty.completedTasks, 0);
  assert.equal(statsEmpty.totalTasks, 390);
  assert.equal(statsEmpty.percent, 0);

  const statsOne = computeMission52Stats(DEFAULT_MISSION52_SCHEDULE, { [key]: true });
  assert.equal(statsOne.completedTasks, 1);
});

test('getTodayMission52Day clamps cleanly between Day 1 and Day 52 starting Nov 13, 2026', () => {
  assert.equal(getTodayMission52Day(new Date(2026, 10, 10)), 1);
  assert.equal(getTodayMission52Day(new Date(2026, 10, 13)), 1);
  assert.equal(getTodayMission52Day(new Date(2026, 10, 14)), 2);
  assert.equal(getTodayMission52Day(new Date(2027, 2, 1)), 52);
  assert.ok(formatMission52Date(1).includes('2026'));
});

test('isTaskOptionalForChapterCount marks pyq optional only on single-chapter Deadly days', () => {
  assert.equal(isTaskOptionalForChapterCount(1, 'pyq'), true);
  assert.equal(isTaskOptionalForChapterCount(1, 'lec'), false);
  assert.equal(isTaskOptionalForChapterCount(2, 'pyq'), false);
});

test('parseCustomMission52Schedule supports both HTML pair arrays and object arrays', () => {
  const htmlPairs = parseCustomMission52Schedule(
    'const SCHEDULE = [[["Physics", "Laws of Motion"]], [["Maths", "Circles"], ["Physics", "Optics"]]];'
  );
  assert.ok(htmlPairs && htmlPairs.length === 2);
  assert.deepEqual(htmlPairs?.[0].Physics, ['Laws of Motion']);
  assert.deepEqual(htmlPairs?.[1].Maths, ['Circles']);

  const objFormat = parseCustomMission52Schedule(
    '[{"day": 1, "Physics": ["Kinematics"], "Maths": ["Sets"], "Chemistry": ["Mole"]}]'
  );
  assert.ok(objFormat && objFormat.length === 1);
  assert.deepEqual(objFormat?.[0].Physics, ['Kinematics']);
});
