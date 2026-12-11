import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTodayMinutesForMember,
  getHourDensity,
  findAllMembersByMention,
  generatePersonaReply,
  ensureThreeToppersPresent,
  resetAllMembersFresh,
  commitMemberStudyMinutes,
  triggerAiStudyWave,
  getISTDate,
  getHumanStudyRates,
  syncSimulatedMembersWithTime,
  clearNonManualAiActivity,
  generateWholeDayAiPlan,
  applyDailyPlanStep,
  formatIstMinuteOfDay,
  generateScriptedInterBotMessage,
  MEMBER_PERSONALITIES,
  PERSONALITY_PLAN_VERSION,
  getMemberPersonality,
  isIstMinuteInActiveWindow,
  syncMemberPersonalityMetadata,
  checkAndApplyISTResets,
} from './aiSimulation.ts';
import { INITIAL_GROUP_MEMBERS, INITIAL_USER } from '../data/mockData.ts';
import type { GroupMember } from '../types/index.ts';

test('getHourDensity enforces morning less, evening high, very night less', () => {
  const nightDensity = getHourDensity(4);
  const morningDensity = getHourDensity(8);
  const midDayDensity = getHourDensity(11);
  const eveningPeakDensity = getHourDensity(19);
  const lateNightDensity = getHourDensity(23);

  assert.ok(nightDensity < morningDensity, 'Night density is lower than morning');
  assert.ok(morningDensity < midDayDensity, 'Morning density is lower than mid-day');
  assert.ok(midDayDensity < eveningPeakDensity, 'Mid-day density is lower than evening peak');
  assert.ok(eveningPeakDensity >= 0.85, 'Evening density is high (>= 0.85)');
  assert.ok(lateNightDensity < eveningPeakDensity, 'Late night density drops after evening peak');
});

test('calculateTodayMinutesForMember starts at 0 hours before 7am', () => {
  const punjabiiName = 'Punjabii dubre aa gye oyeeee🕺';
  assert.equal(calculateTodayMinutesForMember(punjabiiName, 5, 0), 0);
  assert.equal(calculateTodayMinutesForMember(punjabiiName, 6, 59), 0);
  assert.equal(calculateTodayMinutesForMember(punjabiiName, 7, 0), 0);
});

test('INITIAL_USER and INITIAL_GROUP_MEMBERS start fresh at 0m and 0 coins with all 3 toppers', () => {
  assert.equal(INITIAL_USER.coins, 0, 'User starts with 0 coins');
  assert.equal(INITIAL_USER.totalFocusMinutes, 0, 'User starts with 0m total focus');

  const names = INITIAL_GROUP_MEMBERS.map((m) => m.name);
  assert.ok(names.includes('Saksham Jindal'), 'Saksham Jindal topper restored');
  assert.ok(names.includes('Kabeer Chhillar'), 'Kabeer Chhillar topper restored');
  assert.ok(names.includes('Shubham Kumar'), 'Shubham Kumar topper restored');

  for (const m of INITIAL_GROUP_MEMBERS) {
    assert.equal(m.coins, 0, `${m.name} starts fresh with 0 coins`);
    assert.equal(m.todayMinutes, 0, `${m.name} starts fresh with 0m today`);
    assert.equal(m.yesterdayMinutes, 0, `${m.name} starts fresh with 0m yesterday`);
    assert.equal(m.thisWeekMinutes, 0, `${m.name} starts fresh with 0m this week`);
  }
});

test('Human IST circadian rates sleep at 1 AM IST and study during evening peak', () => {
  const topperAt1AM = getHumanStudyRates(1.0, true, false);
  const peerAt1AM = getHumanStudyRates(1.5, false, false);
  assert.equal(topperAt1AM.studyProb, 0, 'Toppers do not study at 1 AM IST');
  assert.equal(topperAt1AM.onlineProb, 0, 'Toppers are offline sleeping at 1 AM IST');
  assert.equal(peerAt1AM.studyProb, 0, 'Peers sleep at 1:30 AM IST');

  const topperAt8PM = getHumanStudyRates(20.0, true, false);
  assert.ok(topperAt8PM.studyProb >= 0.65, 'Toppers study actively during 8 PM IST peak');

  // Even if user turns on timer at 1 AM IST, toppers remain offline sleeping
  const syncedAt1AM = syncSimulatedMembersWithTime(
    INITIAL_GROUP_MEMBERS,
    0,
    true,
    Date.now(),
    1.25
  );
  const toppers = syncedAt1AM.filter((m) => m.isTopper);
  for (const t of toppers) {
    assert.equal(t.isOnline, false, `${t.name} is asleep Offline at 1:15 AM IST`);
    assert.equal(t.studyingActivity, undefined, `${t.name} is not studying at 1:15 AM IST`);
  }
});

test('ensureThreeToppersPresent restores missing toppers cleanly at 0 coins', () => {
  const withoutToppers = INITIAL_GROUP_MEMBERS.filter((m) => !m.isTopper);
  const restored = ensureThreeToppersPresent(withoutToppers);
  assert.ok(restored.some((m) => m.name === 'Saksham Jindal' && m.avatar.includes('USER1_dc2cf97c') && m.coins === 0));
  assert.ok(restored.some((m) => m.name === 'Kabeer Chhillar' && m.avatar.includes('USER2_58277245') && m.coins === 0));
  assert.ok(restored.some((m) => m.name === 'Shubham Kumar' && m.avatar.includes('USER3_f57b704d') && m.coins === 0));
});

test('commitMemberStudyMinutes updates hours, heatmap, distribution, and syllabus chapters together', () => {
  const saksham = INITIAL_GROUP_MEMBERS.find((m) => m.name === 'Saksham Jindal')!;
  const { dailyCycleKey } = getISTDate();
  const updated = commitMemberStudyMinutes(saksham, 50, 'Physics', 'Solving', dailyCycleKey, true);

  assert.equal(updated.todayMinutes, 50);
  assert.equal(updated.thisWeekMinutes, 50);
  assert.equal(updated.dailyStudyMap?.[dailyCycleKey], 50);
  assert.equal(updated.studyDistribution?.solving, 50);
  assert.equal(updated.studyDistribution?.lectures, 0);
  assert.equal(updated.subjectBreakdown?.physicsMinutes, 50);
  assert.ok(updated.coins > 0, 'Coins increase legitimately when study minutes are logged');
  const totalChaptersTouched =
    (updated.syllabusState?.fullConfIds.length || 0) +
    (updated.syllabusState?.needsRevIds.length || 0);
  assert.ok(totalChaptersTouched >= 1, 'Study minutes automatically progress JEE syllabus');
});

test('triggerAiStudyWave starts live studyingActivity from 0m without instant fake hours, and resets cleanly', () => {
  const t0 = Date.now();
  // 14:00 IST (daytime study window)
  const afterWave = triggerAiStudyWave(INITIAL_GROUP_MEMBERS, 35, t0, 14 * 60);
  const kabeer = afterWave.find((m) => m.name === 'Kabeer Chhillar')!;
  assert.ok(Boolean(kabeer.studyingActivity), 'Topper starts live studyingActivity');
  assert.equal(kabeer.todayMinutes, 0, 'Zero fake instant minutes granted at start of study wave');
  assert.equal(kabeer.coins, 0, 'Zero fake instant coins granted before studying');

  const wiped = resetAllMembersFresh(afterWave);
  const wipedKabeer = wiped.find((m) => m.name === 'Kabeer Chhillar')!;
  assert.equal(wipedKabeer.todayMinutes, 0);
  assert.equal(wipedKabeer.coins, 0);
  assert.equal(wipedKabeer.isOnline, false);
  assert.deepEqual(wipedKabeer.dailyStudyMap, {});
  assert.deepEqual(wipedKabeer.syllabusState, { fullConfIds: [], needsRevIds: [] });
});

test('Active study session earns minutes & 1 coin per 5 mins live while studyingActivity runs', async () => {
  const { startMemberStudyTimer, stopMemberStudyTimer, advanceSimulationStep } = await import('./aiSimulation.ts');
  const saksham = INITIAL_GROUP_MEMBERS.find((m) => m.name === 'Saksham Jindal')!;
  const t0 = Date.now();

  // Start a fresh 0m manual Physics timer with 40m target
  const started = {
    ...startMemberStudyTimer(saksham, 'Physics', 0, t0),
    sessionTargetMins: 40,
  };
  assert.equal(started.todayMinutes, 0, 'todayMinutes starts at 0m');
  assert.equal(started.coins, 0, 'coins starts at 0');
  assert.equal(started.studyingActivity, 'Physics • 0m');

  // Advance 18 minutes during evening IST peak (20.0 = 8 PM IST)
  const midList = advanceSimulationStep([started], 0, false, t0 + 18 * 60000, 20.0);
  const midSaksham = midList.find((m) => m.id === saksham.id)!;
  assert.equal(midSaksham.studyingActivity, 'Physics • 18m', 'Live activity ticks to 18m');
  assert.equal(midSaksham.todayMinutes, 18, 'todayMinutes accrues 18 real studied mins');
  assert.equal(midSaksham.coins, 3, 'Earns 1 coin per 5 studied mins (floor(18/5) = 3)');

  // Stop timer manually at 18m -> does not double-count already credited minutes
  const stopped = stopMemberStudyTimer(midSaksham, t0 + 18 * 60000);
  assert.equal(stopped.studyingActivity, undefined, 'Studying activity clears when stopped');
  assert.equal(stopped.todayMinutes, 18, 'Studied 18m stays exact with zero double-counting');

  // Auto-completion at target 40m commits full 40m and 8 coins cleanly
  const completedList = advanceSimulationStep([started], 0, false, t0 + 40 * 60000, 20.0);
  const completedSaksham = completedList.find((m) => m.id === saksham.id)!;
  assert.equal(completedSaksham.todayMinutes, 40, 'Full 40m reached cleanly');
  assert.equal(completedSaksham.coins, 8, 'Full 40m awards 8 coins (1 per 5 mins)');
});

test('findAllMembersByMention detects @Name and toppers intelligently', () => {
  const matchedPunjabii = findAllMembersByMention('@Punjabii kya scene hai?', INITIAL_GROUP_MEMBERS);
  assert.equal(matchedPunjabii.length, 1);

  const matchedSaksham = findAllMembersByMention('@Saksham physics trick batao', INITIAL_GROUP_MEMBERS);
  assert.equal(matchedSaksham.length, 1);
  assert.equal(matchedSaksham[0].name, 'Saksham Jindal');

  const matchedBoth = findAllMembersByMention('@Punjabii @Captain dono aao jaldi!', INITIAL_GROUP_MEMBERS);
  assert.equal(matchedBoth.length, 2);
});

test('generatePersonaReply responds to direct replies and distinct topics', () => {
  const reply1 = generatePersonaReply({
    senderName: 'Punjabii dubre aa gye oyeeee🕺',
    userMessage: 'bilkul sahi',
    replyTo: { senderName: 'Punjabii dubre aa gye oyeeee🕺', text: 'Punjabii mindset on top!' },
  });
  assert.ok(reply1.includes('Punjabii'));

  const reply2 = generatePersonaReply({
    senderName: 'Sarthak Rai',
    userMessage: 'bhai organic chemistry pyq solve kar raha hu',
  });
  assert.ok(reply2.includes('Aldehydes') || reply2.includes('Organic') || reply2.includes('chai'));
});

test('generateWholeDayAiPlan plans full day once with warm-up buffer and zero AI studying on site entry', () => {
  const tEntry = Date.now();
  const { dailyCycleKey } = getISTDate();
  // Simulate entering at 10:00 AM IST (minute 600) with 1-minute warm-up buffer
  const plan = generateWholeDayAiPlan(INITIAL_GROUP_MEMBERS, dailyCycleKey, tEntry, 600, 1);

  assert.equal(plan.dateKey, dailyCycleKey);
  assert.ok(plan.blocks.length >= 10, 'Generates multi-member study blocks for the whole day');
  assert.equal(plan.entryLockUntilMs, tEntry + 1 * 60 * 1000);

  for (const b of plan.blocks) {
    assert.ok(
      b.startMinuteOfDay >= 601,
      `Block ${b.id} respects 1m entry warm-up (${b.startMinuteOfDay} >= 601)`
    );
    assert.ok(b.endMinuteOfDay <= 23 * 60 + 45, 'Block ends before midnight sleep cutoff');
    assert.ok(b.durationMinutes >= 20, 'Each block has realistic duration >= 20m');
  }

  // Right on site entry (tEntry + 10s, IST 10:00 AM = 10.0), 0 AI members are studying
  const onEntry = applyDailyPlanStep(INITIAL_GROUP_MEMBERS, plan, tEntry + 10000, 10.0);
  const studyingOnEntry = onEntry.members.filter((m) => !m.isCurrentUser && Boolean(m.studyingActivity));
  assert.equal(studyingOnEntry.length, 0, 'Zero AI members start studying immediately on site entry');

  // After entry lock + 3 minutes (10:03 AM IST = 10.05), multiple AI peers enter scheduled study blocks
  const afterWarmup = applyDailyPlanStep(INITIAL_GROUP_MEMBERS, plan, tEntry + 3 * 60 * 1000, 10.05);
  const studyingAfterWarmup = afterWarmup.members.filter((m) => !m.isCurrentUser && Boolean(m.studyingActivity));
  assert.ok(studyingAfterWarmup.length >= 3, 'AI toppers & peers begin studying after entry warm-up');

  // Even if someone had stale non-manual activity, clearNonManualAiActivity removes it on entry
  const withStale = INITIAL_GROUP_MEMBERS.map((m) =>
    m.name === 'Saksham Jindal' ? { ...m, studyingActivity: 'Physics • 12m', isOnline: true } : m
  );
  const cleaned = clearNonManualAiActivity(withStale);
  const cleanedSaksham = cleaned.find((m) => m.name === 'Saksham Jindal')!;
  assert.equal(cleanedSaksham.studyingActivity, undefined);
  assert.equal(cleanedSaksham.isOnline, false);
});

test('applyDailyPlanStep starts active block at 0m, accrues only real live minutes, and never dumps fake offline hours', () => {
  const saksham = INITIAL_GROUP_MEMBERS.find((m) => m.name === 'Saksham Jindal')!;
  const tEntry = Date.now();
  const { dailyCycleKey } = getISTDate();

  const plan = {
    dateKey: dailyCycleKey,
    generatedAtMs: tEntry,
    entryLockUntilMs: tEntry + 6 * 60 * 1000,
    entryIstMinute: 600, // 10:00 AM IST
    blocks: [
      {
        id: 'test-block-1',
        memberId: saksham.id,
        memberName: saksham.name,
        subject: 'Physics' as const,
        studyType: 'Solving' as const,
        chapterName: 'Electrostatics',
        startMinuteOfDay: 630, // 10:30 AM IST
        endMinuteOfDay: 675, // 11:15 AM IST (45m)
        durationMinutes: 45,
        completed: false,
      },
    ],
  };

  // First check during active window: starts cleanly from 0m with zero pre-filled fake hours
  const tStart = tEntry + 10 * 60 * 1000;
  const started = applyDailyPlanStep([saksham], plan, tStart, 10.75);
  assert.equal(started.members[0].studyingActivity, 'Physics • 0m');
  assert.equal(started.members[0].aiLastChapter, 'Electrostatics');
  assert.equal(started.members[0].todayMinutes, 0, 'Zero fake hours on start');

  // Tick minute-by-minute (5 real live minutes) -> accrues 5m and 1 coin!
  let curMembers = started.members;
  let curPlan = started.plan;
  for (let m = 1; m <= 5; m++) {
    const step = applyDailyPlanStep(curMembers, curPlan, tStart + m * 60 * 1000, 10.75 + m / 60);
    curMembers = step.members;
    curPlan = step.plan;
  }
  assert.equal(curMembers[0].studyingActivity, 'Physics • 5m');
  assert.equal(curMembers[0].todayMinutes, 5);
  assert.equal(curMembers[0].coins, 1);

  // If user goes offline and returns after block ended (e.g. +90m later), ZERO fake backfill hours are added!
  const afterOfflineJump = applyDailyPlanStep(
    [saksham],
    plan,
    tStart + 90 * 60 * 1000,
    11 + 20 / 60
  );
  assert.equal(afterOfflineJump.plan.blocks[0].completed, true);
  assert.equal(afterOfflineJump.members[0].todayMinutes, 0, 'Expired offline block grants zero fake hours');
  assert.equal(afterOfflineJump.members[0].coins, 0, 'Expired offline block grants zero fake coins');
  assert.equal(formatIstMinuteOfDay(630), '10:30 AM');
});

test('generateScriptedInterBotMessage and peer replies run 100% locally without APIs', () => {
  const line = generateScriptedInterBotMessage('Saksham Jindal', 'Kabeer Chhillar', 0);
  assert.ok(line.includes('Kabeer'), 'Addresses target topper by short name');
  assert.ok(!line.includes('{target}'), 'Replaces placeholder cleanly');

  const peerReply = generatePersonaReply({
    senderName: 'Kabeer Chhillar',
    userMessage: line,
    replyTo: { senderName: 'Saksham Jindal', text: line },
  });
  assert.ok(peerReply.includes('Saksham'), 'Peer reply addresses Saksham instead of hardcoding Shivay');
});

test('Every AI member has a distinct personality tier where toppers outcap all non-toppers', () => {
  const aiMembers = INITIAL_GROUP_MEMBERS.filter((m) => !m.isCurrentUser);
  const archetypes = new Set<string>();

  for (const m of aiMembers) {
    const p = getMemberPersonality(m);
    assert.ok(MEMBER_PERSONALITIES[m.name], `${m.name} has explicit entry in MEMBER_PERSONALITIES`);
    assert.ok(p.archetype.length > 3, `${m.name} has non-empty archetype`);
    archetypes.add(p.archetype);

    if (m.isTopper) {
      assert.ok(p.maxDailyMinutes >= 750, `Topper ${m.name} cap >= 12.5h (${p.maxDailyMinutes}m)`);
      assert.ok(p.discipline >= 0.94, `Topper ${m.name} discipline >= 94%`);
    } else {
      assert.ok(
        p.maxDailyMinutes <= 540,
        `Non-topper ${m.name} cap <= 9h (${p.maxDailyMinutes}m)`
      );
    }
  }

  assert.equal(archetypes.size, aiMembers.length, 'Every AI squad member has a unique archetype');

  const synced = syncMemberPersonalityMetadata(INITIAL_GROUP_MEMBERS);
  const captain = synced.find((m) => m.name === 'Captain Self-Sabotage😮‍💨')!;
  assert.equal(captain.personality?.archetype, 'Chronic Procrastinator');
  assert.equal(captain.personality?.maxDailyHours, 2.5);
});

test('Whole-day personality schedule respects wake/sleep IST windows and daily hour ceilings', () => {
  const tMorning = Date.now();
  const { dailyCycleKey } = getISTDate();
  // Generate plan from 5:30 AM IST (330m)
  const plan = generateWholeDayAiPlan(INITIAL_GROUP_MEMBERS, dailyCycleKey, tMorning, 330, 1);
  assert.equal(plan.version, PERSONALITY_PLAN_VERSION);

  const byMember = new Map<string, number>();
  for (const b of plan.blocks) {
    byMember.set(b.memberId, (byMember.get(b.memberId) || 0) + b.durationMinutes);
    if (b.memberName === 'Beast') {
      assert.ok(
        b.startMinuteOfDay >= 14 * 60,
        `Night-owl Beast never scheduled before 2:00 PM IST (got ${b.startMinuteOfDay})`
      );
    }
  }

  const saksham = INITIAL_GROUP_MEMBERS.find((m) => m.name === 'Saksham Jindal')!;
  const captain = INITIAL_GROUP_MEMBERS.find((m) => m.name === 'Captain Self-Sabotage😮‍💨')!;
  const beast = INITIAL_GROUP_MEMBERS.find((m) => m.name === 'Beast')!;
  const seraphic = INITIAL_GROUP_MEMBERS.find((m) => m.name === 'Seraphic 🌸')!;

  const sakshamTotal = byMember.get(saksham.id) || 0;
  const captainTotal = byMember.get(captain.id) || 0;
  const beastTotal = byMember.get(beast.id) || 0;
  const seraphicTotal = byMember.get(seraphic.id) || 0;

  assert.ok(sakshamTotal >= 600, `Topper Saksham schedules >= 10h across whole day (got ${sakshamTotal}m)`);
  assert.ok(captainTotal <= 150, `Captain Self-Sabotage capped <= 2.5h (got ${captainTotal}m)`);
  assert.ok(beastTotal <= 210, `Beast capped <= 3.5h (got ${beastTotal}m)`);
  assert.ok(seraphicTotal <= 270, `Seraphic capped <= 4.5h (got ${seraphicTotal}m)`);
  assert.ok(sakshamTotal > beastTotal && sakshamTotal > captainTotal && sakshamTotal > seraphicTotal);

  // Beast is asleep at 9:00 AM IST (540m) and awake at 10:00 PM IST (1320m)
  const beastP = getMemberPersonality(beast);
  assert.equal(isIstMinuteInActiveWindow(beastP, 9 * 60), false);
  assert.equal(isIstMinuteInActiveWindow(beastP, 22 * 60), true);
});

test('applyDailyPlanStep and triggerAiStudyWave strictly enforce personality cap (no 8h casuals)', () => {
  const t0 = Date.now();
  const { dailyCycleKey } = getISTDate();
  const captainBase = INITIAL_GROUP_MEMBERS.find((m) => m.name === 'Captain Self-Sabotage😮‍💨')!;

  // Put Captain at 149m (1 minute shy of 2.5h = 150m cap) with an active block
  const nearCapCaptain = {
    ...captainBase,
    todayMinutes: 149,
    thisWeekMinutes: 149,
    totalFocusMinutes: 149,
    isOnline: true,
    studyingActivity: 'Physics • 19m',
    activeSessionSubject: 'Physics' as const,
    activeSessionStudyType: 'Self Study' as const,
    activeSessionMinutes: 19,
    activeSessionStartedAt: t0 - 19 * 60000,
    activeSessionLastCreditedAt: t0 - 2 * 60000, // 2 mins elapsed -> only 1m allowed before cap!
    sessionTargetMins: 25,
  };

  const plan = {
    version: PERSONALITY_PLAN_VERSION,
    dateKey: dailyCycleKey,
    generatedAtMs: t0 - 25 * 60000,
    entryLockUntilMs: t0 - 20 * 60000,
    entryIstMinute: 900,
    blocks: [
      {
        id: 'cap-test-block',
        memberId: captainBase.id,
        memberName: captainBase.name,
        subject: 'Physics' as const,
        studyType: 'Self Study' as const,
        chapterName: 'Laws of Motion',
        startMinuteOfDay: 15 * 60,
        endMinuteOfDay: 15 * 60 + 30,
        durationMinutes: 30,
        completed: false,
      },
    ],
  };

  const stepped = applyDailyPlanStep([nearCapCaptain], plan, t0, 15.25);
  const afterCap = stepped.members[0];
  assert.equal(afterCap.todayMinutes, 150, 'Captain stops strictly at 150m (2.5h) daily cap');
  assert.equal(afterCap.studyingActivity, undefined, 'Session wraps up cleanly once cap is hit');

  // Admin wave at 3:00 PM IST cannot push capped Captain back into studying
  const afterWaveAtCap = triggerAiStudyWave([afterCap], 35, t0 + 5000, 15 * 60);
  assert.equal(afterWaveAtCap[0].studyingActivity, undefined, 'Wave respects already-reached 2.5h cap');

  // Admin wave at 9:00 AM IST cannot wake sleeping Beast (2 PM wakeHour)
  const beastBase = INITIAL_GROUP_MEMBERS.find((m) => m.name === 'Beast')!;
  const morningWave = triggerAiStudyWave([beastBase], 35, t0, 9 * 60);
  assert.equal(morningWave[0].studyingActivity, undefined, 'Beast stays asleep during 9:00 AM wave');
});

test('3:00 AM IST daily rollover cleanly saves yesterday study into yesterdayMinutes and resets today to 0 for all members', () => {
  const saksham = INITIAL_GROUP_MEMBERS.find((m) => m.name === 'Saksham Jindal')!;
  const userMe = INITIAL_GROUP_MEMBERS.find((m) => m.id === 'user-me' || m.isCurrentUser) || {
    ...INITIAL_GROUP_MEMBERS[0],
    id: 'user-me',
    name: 'Shivay Lad',
    isCurrentUser: true,
  };

  // Day 1: 2026-11-14 (User studies 46m, Saksham studies 91m)
  const day1Key = '2026-11-14';
  const day2Key = '2026-11-15';

  const day1Members: GroupMember[] = [
    {
      ...userMe,
      todayMinutes: 46,
      yesterdayMinutes: 0,
      thisWeekMinutes: 46,
      totalFocusMinutes: 46,
      dailyStudyMap: { [day1Key]: 46 },
      studyDistribution: { lectures: 0, selfStudy: 6, solving: 40 },
    },
    {
      ...saksham,
      todayMinutes: 91,
      yesterdayMinutes: 0,
      thisWeekMinutes: 91,
      totalFocusMinutes: 91,
      dailyStudyMap: { [day1Key]: 91 },
      studyDistribution: { lectures: 51, selfStudy: 0, solving: 40 },
      studyingActivity: 'Physics • 15m',
      activeSessionMinutes: 15,
    },
  ];

  // At 3:00 AM IST, Day 2 begins (day2Key = 2026-11-15)
  // Simulate rollover using forced keys
  const rolledOver = checkAndApplyISTResets(
    day1Members,
    day2Key,
    day1Key,
    'WEEK-2026-11-15'
  );

  const rolledUser = rolledOver.find((m) => m.id === 'user-me' || m.isCurrentUser)!;
  const rolledSaksham = rolledOver.find((m) => m.name === 'Saksham Jindal')!;

  // User: today is 0, yesterday is 46, totalFocusMinutes preserved at 46, dailyStudyMap has Nov 14 = 46
  assert.equal(rolledUser.todayMinutes, 0, 'User today study resets to 0m at 3 AM');
  assert.equal(rolledUser.yesterdayMinutes, 46, "User yesterday study saves 46m from yesterday's work");
  assert.equal(rolledUser.dailyStudyMap?.[day1Key], 46, 'Nov 14 is preserved in daily heatmap map');
  assert.deepEqual(rolledUser.studyDistribution, { lectures: 0, selfStudy: 0, solving: 0 }, 'Distribution resets to 0');

  // Saksham: today is 0, yesterday is 91, active session cleared
  assert.equal(rolledSaksham.todayMinutes, 0, 'AI peer today study resets to 0m');
  assert.equal(rolledSaksham.yesterdayMinutes, 91, "AI peer yesterday study saves 91m from yesterday's work");
  assert.equal(rolledSaksham.dailyStudyMap?.[day1Key], 91);
  assert.equal(rolledSaksham.studyingActivity, undefined, 'Active study session clears on day rollover');

  // Next, if Saksham studies 12m today on Nov 15:
  const day2Studied = commitMemberStudyMinutes(rolledSaksham, 12, 'Physics', 'Solving', day2Key);
  assert.equal(day2Studied.todayMinutes, 12, 'Only today study is in todayMinutes');
  assert.equal(day2Studied.yesterdayMinutes, 91, 'Yesterday study stays at 91m');
  assert.equal(day2Studied.dailyStudyMap?.[day1Key], 91);
  assert.equal(day2Studied.dailyStudyMap?.[day2Key], 12);
});

