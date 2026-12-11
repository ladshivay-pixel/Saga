import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFullBackupPayload,
  formatBackupFilename,
  parseAndValidateBackupPayload,
} from './backupSync.ts';
import { INITIAL_USER, createFreshGroupMembers, createFreshSyllabusChapters } from '../data/mockData.ts';

test('buildFullBackupPayload and parseAndValidateBackupPayload round-trip ALL user, member, analytics, syllabus, and Mission 52 data', () => {
  const mockStorage: Record<string, string> = {
    '52days_progress': JSON.stringify({ '0|Physics|Laws of Motion|lec': true }),
    pwx_epoch_version: 'v6_test',
  };

  const members = createFreshGroupMembers().map((m, idx) =>
    idx === 0
      ? { ...m, todayMinutes: 145, coins: 29, dailyStudyMap: { '2026-11-14': 145 } }
      : m
  );
  members.push({
    id: 'm-custom-friend',
    name: 'Friend Scholar',
    avatar: '',
    description: 'Custom added friend',
    dailyTargetHours: 9,
    todayMinutes: 210,
    yesterdayMinutes: 90,
    thisWeekMinutes: 300,
    totalFocusMinutes: 500,
    sessionsCount: 6,
    streakDays: 3,
    coins: 42,
    isOnline: true,
    dailyStudyMap: { '2026-11-14': 210 },
  });

  const chapters = createFreshSyllabusChapters();
  chapters[0] = { ...chapters[0], status: 'full-confidence' };

  const backup = buildFullBackupPayload(
    {
      user: { ...INITIAL_USER, name: 'Arjun Test', coins: 77, totalFocusMinutes: 360, totalSessions: 4, streakDays: 2 },
      members,
      messages: [
        {
          id: 'msg-test-1',
          senderId: 'user-me',
          senderName: 'Arjun Test',
          senderAvatar: '',
          text: 'Locking in today!',
          timestamp: 'Just now',
          isMe: true,
        },
      ],
      dailyTargets: [{ id: 't-1', text: 'Solve 50 PYQs', completed: true }],
      chapters,
      sessions: [
        {
          id: 'sess-1',
          date: 'Today',
          dateKey: '2026-11-14',
          timestamp: '10:00 am',
          subject: 'Physics',
          studyType: 'Solving',
          durationMinutes: 60,
        },
      ],
      wagers: [],
      decks: [],
      todayDistribution: { lectures: 20, selfStudy: 10, solving: 30 },
      userDailyStudyMap: { '2026-11-14': 60 },
      dailyAiPlan: null,
      chatDisabled: false,
      leaderboardDisabled: false,
    },
    (k) => mockStorage[k] ?? null
  );

  const json = JSON.stringify(backup);
  const parsed = parseAndValidateBackupPayload(json);

  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.payload.user.name, 'Arjun Test');
    assert.equal(parsed.payload.user.coins, 77);
    assert.equal(parsed.payload.user.totalFocusMinutes, 360);
    assert.equal(parsed.payload.members.length, members.length);
    const customFriend = parsed.payload.members.find((m) => m.id === 'm-custom-friend');
    assert.ok(customFriend, 'Custom added member preserved in save file');
    assert.equal(customFriend.todayMinutes, 210);
    assert.equal(customFriend.coins, 42);
    assert.equal(parsed.payload.chapters[0].status, 'full-confidence');
    assert.equal(parsed.payload.sessions[0].durationMinutes, 60);
    assert.equal(parsed.payload.todayDistribution.solving, 30);
    assert.equal(parsed.payload.userDailyStudyMap['2026-11-14'], 60);
    assert.equal(parsed.payload.mission52Progress['0|Physics|Laws of Motion|lec'], true);
    assert.equal(parsed.payload.messages[0].text, 'Locking in today!');
  }
});

test('parseAndValidateBackupPayload rejects corrupted or unrelated JSON safely', () => {
  const invalidJson = parseAndValidateBackupPayload('{bad json');
  assert.equal(invalidJson.ok, false);

  const wrongApp = parseAndValidateBackupPayload(JSON.stringify({ appName: 'OtherApp', user: { name: 'X' }, members: [] }));
  assert.equal(wrongApp.ok, false);

  const missingMembers = parseAndValidateBackupPayload(JSON.stringify({ appName: 'SagaBWX', user: { name: 'X' } }));
  assert.equal(missingMembers.ok, false);

  assert.ok(formatBackupFilename(new Date(2026, 10, 14, 9, 5)).startsWith('sagabwx-full-save-2026-11-14'));
});
