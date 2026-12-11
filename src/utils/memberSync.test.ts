import test from 'node:test';
import assert from 'node:assert/strict';
import { GroupMember } from '../types/index.ts';
import {
  CurrentUserMemberSnapshot,
  getSharedMembersForServerSave,
  isCurrentUserMember,
  mergeServerMembersWithLocalUser,
  syncCurrentUserIntoMembers,
} from './memberSync.ts';

function makeMember(overrides: Partial<GroupMember> & Pick<GroupMember, 'id' | 'name'>): GroupMember {
  return {
    avatar: '',
    todayMinutes: 0,
    yesterdayMinutes: 0,
    thisWeekMinutes: 0,
    totalFocusMinutes: 0,
    sessionsCount: 0,
    streakDays: 0,
    coins: 0,
    isOnline: false,
    dailyStudyMap: {},
    studyDistribution: { lectures: 0, selfStudy: 0, solving: 0 },
    syllabusState: { fullConfIds: [], needsRevIds: [] },
    ...overrides,
  };
}

function makeSnapshot(overrides: Partial<CurrentUserMemberSnapshot> = {}): CurrentUserMemberSnapshot {
  return {
    id: 'user-me',
    name: 'Aarav Test',
    avatarUrl: 'https://example.com/aarav.png',
    coins: 15,
    todayMinutes: 50,
    yesterdayMinutes: 0,
    thisWeekMinutes: 120,
    totalFocusMinutes: 300,
    sessionsCount: 4,
    streakDays: 2,
    dailyStudyMap: { '2026-11-14': 50 },
    studyDistribution: { lectures: 20, selfStudy: 30, solving: 0 },
    syllabusState: { fullConfIds: ['ch-1'], needsRevIds: [] },
    studyingActivity: 'Physics • 12m',
    ...overrides,
  };
}

test('syncCurrentUserIntoMembers updates user-me name and stats without mutating peers', () => {
  const members: GroupMember[] = [
    makeMember({ id: 'user-me', name: 'Shiv Sagá 🎵', isCurrentUser: true }),
    makeMember({ id: 'm-saksham', name: 'Saksham Jindal', isTopper: true, todayMinutes: 75 }),
    makeMember({ id: 'm-gourav', name: 'Gourav Saini', todayMinutes: 30 }),
  ];

  const snapshot = makeSnapshot({ name: 'Aarav Test' });
  const { members: updated, changed } = syncCurrentUserIntoMembers(members, snapshot);

  assert.equal(changed, true);
  assert.equal(updated.length, 3);
  assert.equal(updated[0].id, 'user-me');
  assert.equal(updated[0].name, 'Aarav Test');
  assert.equal(updated[0].todayMinutes, 50);
  assert.equal(updated[1].name, 'Saksham Jindal');
  assert.equal(updated[2].name, 'Gourav Saini');

  // Re-running with same snapshot is a no-op
  const second = syncCurrentUserIntoMembers(updated, snapshot);
  assert.equal(second.changed, false);
  assert.strictEqual(second.members, updated);
});

test('syncCurrentUserIntoMembers never hijacks a peer that happens to share the entered name', () => {
  const members: GroupMember[] = [
    makeMember({ id: 'user-me', name: 'Old Name', isCurrentUser: true }),
    makeMember({ id: 'm-gourav', name: 'Gourav Saini', todayMinutes: 90 }),
  ];

  const { members: updated } = syncCurrentUserIntoMembers(
    members,
    makeSnapshot({ name: 'Gourav Saini', todayMinutes: 10 })
  );

  assert.equal(updated.length, 2);
  assert.equal(updated[0].id, 'user-me');
  assert.equal(updated[0].name, 'Gourav Saini');
  assert.equal(updated[0].todayMinutes, 10);
  assert.equal(updated[1].id, 'm-gourav');
  assert.equal(updated[1].todayMinutes, 90);
});

test('mergeServerMembersWithLocalUser ignores stale server user-me name and preserves local login name', () => {
  const staleServerMembers: GroupMember[] = [
    makeMember({ id: 'user-me', name: 'Shiv Sagá 🎵', isCurrentUser: true, todayMinutes: 999 }),
    makeMember({ id: 'm-saksham', name: 'Saksham Jindal', isTopper: true, todayMinutes: 75 }),
  ];

  const localSnapshot = makeSnapshot({ name: 'Rohan Ranker', todayMinutes: 25 });
  const merged = mergeServerMembersWithLocalUser(
    staleServerMembers,
    (nonSelf) => [
      makeMember({ id: 'user-me', name: 'Default', isCurrentUser: true }),
      ...nonSelf,
    ],
    localSnapshot
  );

  const selfRow = merged.find((m) => isCurrentUserMember(m));
  assert.ok(selfRow);
  assert.equal(selfRow.name, 'Rohan Ranker');
  assert.equal(selfRow.todayMinutes, 25);

  const saksham = merged.find((m) => m.id === 'm-saksham');
  assert.ok(saksham);
  assert.equal(saksham.todayMinutes, 75);
});

test('getSharedMembersForServerSave strips local user-me so friends do not overwrite each other', () => {
  const members: GroupMember[] = [
    makeMember({ id: 'user-me', name: 'Friend One', isCurrentUser: true }),
    makeMember({ id: 'm-saksham', name: 'Saksham Jindal', isTopper: true }),
    makeMember({ id: 'm-kabeer', name: 'Kabeer Chhillar', isTopper: true }),
  ];

  const shared = getSharedMembersForServerSave(members);
  assert.equal(shared.length, 2);
  assert.equal(shared.some((m) => isCurrentUserMember(m)), false);
});
