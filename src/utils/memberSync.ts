import { GroupMember } from '../types/index.ts';

export interface CurrentUserMemberSnapshot {
  id: string;
  name: string;
  avatarUrl: string;
  coins: number;
  todayMinutes: number;
  yesterdayMinutes: number;
  thisWeekMinutes: number;
  totalFocusMinutes: number;
  sessionsCount: number;
  streakDays: number;
  dailyStudyMap: Record<string, number>;
  studyDistribution: {
    lectures: number;
    selfStudy: number;
    solving: number;
  };
  syllabusState: {
    fullConfIds: string[];
    needsRevIds: string[];
  };
  studyingActivity?: string;
}

export function isCurrentUserMember(
  member: Pick<GroupMember, 'id' | 'isCurrentUser'>,
  userId: string = 'user-me'
): boolean {
  return Boolean(member.isCurrentUser || member.id === 'user-me' || member.id === userId);
}

function createSelfMemberFromSnapshot(
  snapshot: CurrentUserMemberSnapshot,
  existing?: GroupMember
): GroupMember {
  return {
    todayMinutes: snapshot.todayMinutes,
    yesterdayMinutes: snapshot.yesterdayMinutes,
    thisWeekMinutes: snapshot.thisWeekMinutes,
    totalFocusMinutes: snapshot.totalFocusMinutes,
    sessionsCount: snapshot.sessionsCount,
    streakDays: snapshot.streakDays,
    coins: snapshot.coins,
    isOnline: true,
    manualTimeAdded: existing?.manualTimeAdded ?? 0,
    dailyStudyMap: snapshot.dailyStudyMap,
    studyDistribution: snapshot.studyDistribution,
    syllabusState: snapshot.syllabusState,
    subjectBreakdown: existing?.subjectBreakdown ?? {
      physicsMinutes: 0,
      mathsMinutes: 0,
      chemistryMinutes: 0,
    },
    joinedDate: existing?.joinedDate ?? 'Nov 2026',
    description: existing?.description ?? 'JEE 2027 Aspirant',
    dailyTargetHours: existing?.dailyTargetHours ?? 10,
    role: existing?.role,
    id: existing?.id || snapshot.id || 'user-me',
    name: snapshot.name,
    avatar: snapshot.avatarUrl,
    isCurrentUser: true,
    studyingActivity: snapshot.studyingActivity,
  };
}

export function hasCurrentUserMemberChanged(
  existing: GroupMember,
  snapshot: CurrentUserMemberSnapshot
): boolean {
  const sameSyllabus =
    (existing.syllabusState?.fullConfIds.length || 0) === snapshot.syllabusState.fullConfIds.length &&
    (existing.syllabusState?.needsRevIds.length || 0) === snapshot.syllabusState.needsRevIds.length;
  const sameDist =
    existing.studyDistribution?.lectures === snapshot.studyDistribution.lectures &&
    existing.studyDistribution?.selfStudy === snapshot.studyDistribution.selfStudy &&
    existing.studyDistribution?.solving === snapshot.studyDistribution.solving;

  return !(
    existing.isCurrentUser &&
    existing.name === snapshot.name &&
    existing.avatar === snapshot.avatarUrl &&
    existing.coins === snapshot.coins &&
    existing.isOnline === true &&
    existing.todayMinutes === snapshot.todayMinutes &&
    existing.yesterdayMinutes === snapshot.yesterdayMinutes &&
    existing.thisWeekMinutes === snapshot.thisWeekMinutes &&
    (existing.totalFocusMinutes || 0) === snapshot.totalFocusMinutes &&
    (existing.sessionsCount || 0) === snapshot.sessionsCount &&
    (existing.streakDays || 0) === snapshot.streakDays &&
    existing.studyingActivity === snapshot.studyingActivity &&
    sameSyllabus &&
    sameDist
  );
}

/**
 * Ensures the members list contains exactly one canonical current-user record
 * matching the local browser user's name, avatar, and live study stats.
 */
export function syncCurrentUserIntoMembers(
  members: GroupMember[],
  snapshot: CurrentUserMemberSnapshot
): { members: GroupMember[]; changed: boolean } {
  let foundIndex = -1;
  let hasDuplicates = false;

  for (let i = 0; i < members.length; i++) {
    if (isCurrentUserMember(members[i], snapshot.id)) {
      if (foundIndex === -1) {
        foundIndex = i;
      } else {
        hasDuplicates = true;
      }
    }
  }

  if (foundIndex === -1) {
    return {
      members: [createSelfMemberFromSnapshot(snapshot), ...members],
      changed: true,
    };
  }

  const existing = members[foundIndex];
  const needsUpdate = hasDuplicates || hasCurrentUserMemberChanged(existing, snapshot);
  if (!needsUpdate) {
    return { members, changed: false };
  }

  const next: GroupMember[] = [];
  for (let i = 0; i < members.length; i++) {
    const m = members[i];
    if (isCurrentUserMember(m, snapshot.id)) {
      if (i === foundIndex) {
        next.push(createSelfMemberFromSnapshot(snapshot, existing));
      }
      // Drop any accidental duplicate self rows
    } else {
      next.push(m);
    }
  }

  return { members: next, changed: true };
}

/**
 * Strips the local current-user entry before syncing shared group peers/toppers
 * to the server JSON store so two users never overwrite each other's name/stats.
 */
export function getSharedMembersForServerSave(
  members: GroupMember[],
  userId: string = 'user-me'
): GroupMember[] {
  return members.filter((m) => !isCurrentUserMember(m, userId));
}

/**
 * Merges shared peer/topper members loaded from `/api/members-db` while strictly
 * preserving the current browser user's entered name, avatar, and personal stats.
 */
export function mergeServerMembersWithLocalUser(
  serverMembers: GroupMember[],
  mergeBaseMembers: (nonSelfServerMembers: GroupMember[]) => GroupMember[],
  snapshot: CurrentUserMemberSnapshot
): GroupMember[] {
  const nonSelfServerMembers = serverMembers.filter(
    (m) => !isCurrentUserMember(m, snapshot.id)
  );
  const merged = mergeBaseMembers(nonSelfServerMembers);
  return syncCurrentUserIntoMembers(merged, snapshot).members;
}
