import { useState, useMemo } from 'react';
import {
  Calendar,
  Clock,
  Filter as FilterIcon,
  MonitorPlay,
  PenTool,
  BookOpen,
} from 'lucide-react';
import { StudySession, Subject } from '../types/index.ts';
import { formatDurationHoursMinutes } from '../utils/rules.ts';

interface HistoryViewProps {
  sessions: StudySession[];
}

interface HistoryItem {
  id: string;
  subject: string;
  studyType?: string;
  studyTypeClass?: 'lectures' | 'solving' | 'self-study';
  durationFormatted: string;
  durationMinutes: number;
  timestamp: string;
  dotColor: string;
  borderColor: string;
}

interface HistoryDateGroup {
  date: string;
  totalFormatted: string;
  totalMinutes: number;
  items: HistoryItem[];
}

// 29 Archived entries matching the authentic PWX history database
const ARCHIVED_HISTORY_GROUPS: HistoryDateGroup[] = [
  {
    date: '8 Nov 2026',
    totalFormatted: '6h 35m',
    totalMinutes: 395,
    items: [
      {
        id: 'arch-1',
        subject: 'Archived',
        durationFormatted: '6h 35m',
        durationMinutes: 395,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '7 Nov 2026',
    totalFormatted: '11h 26m',
    totalMinutes: 686,
    items: [
      {
        id: 'arch-2',
        subject: 'Archived',
        durationFormatted: '11h 26m',
        durationMinutes: 686,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '6 Nov 2026',
    totalFormatted: '9h 30m',
    totalMinutes: 570,
    items: [
      {
        id: 'arch-3',
        subject: 'Archived',
        durationFormatted: '9h 30m',
        durationMinutes: 570,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '5 Nov 2026',
    totalFormatted: '11h 58m',
    totalMinutes: 718,
    items: [
      {
        id: 'arch-4',
        subject: 'Archived',
        durationFormatted: '11h 58m',
        durationMinutes: 718,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '4 Nov 2026',
    totalFormatted: '12h 25m',
    totalMinutes: 745,
    items: [
      {
        id: 'arch-5',
        subject: 'Archived',
        durationFormatted: '12h 25m',
        durationMinutes: 745,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '3 Nov 2026',
    totalFormatted: '15h 37m',
    totalMinutes: 937,
    items: [
      {
        id: 'arch-6',
        subject: 'Archived',
        durationFormatted: '15h 37m',
        durationMinutes: 937,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '2 Nov 2026',
    totalFormatted: '12h 37m',
    totalMinutes: 757,
    items: [
      {
        id: 'arch-7',
        subject: 'Archived',
        durationFormatted: '12h 37m',
        durationMinutes: 757,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '1 Nov 2026',
    totalFormatted: '8h 31m',
    totalMinutes: 511,
    items: [
      {
        id: 'arch-8',
        subject: 'Archived',
        durationFormatted: '8h 31m',
        durationMinutes: 511,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '31 Oct 2026',
    totalFormatted: '9h 54m',
    totalMinutes: 594,
    items: [
      {
        id: 'arch-9',
        subject: 'Archived',
        durationFormatted: '9h 54m',
        durationMinutes: 594,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '30 Oct 2026',
    totalFormatted: '12h 45m',
    totalMinutes: 765,
    items: [
      {
        id: 'arch-10',
        subject: 'Archived',
        durationFormatted: '12h 45m',
        durationMinutes: 765,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '29 Oct 2026',
    totalFormatted: '13h 39m',
    totalMinutes: 819,
    items: [
      {
        id: 'arch-11',
        subject: 'Archived',
        durationFormatted: '13h 39m',
        durationMinutes: 819,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '28 Oct 2026',
    totalFormatted: '13h 24m',
    totalMinutes: 804,
    items: [
      {
        id: 'arch-12',
        subject: 'Archived',
        durationFormatted: '13h 24m',
        durationMinutes: 804,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '27 Oct 2026',
    totalFormatted: '15h 8m',
    totalMinutes: 908,
    items: [
      {
        id: 'arch-13',
        subject: 'Archived',
        durationFormatted: '15h 8m',
        durationMinutes: 908,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '26 Oct 2026',
    totalFormatted: '14h 44m',
    totalMinutes: 884,
    items: [
      {
        id: 'arch-14',
        subject: 'Archived',
        durationFormatted: '14h 44m',
        durationMinutes: 884,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '25 Oct 2026',
    totalFormatted: '12h 25m',
    totalMinutes: 745,
    items: [
      {
        id: 'arch-15',
        subject: 'Archived',
        durationFormatted: '12h 25m',
        durationMinutes: 745,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '24 Oct 2026',
    totalFormatted: '11h 38m',
    totalMinutes: 698,
    items: [
      {
        id: 'arch-16',
        subject: 'Archived',
        durationFormatted: '11h 38m',
        durationMinutes: 698,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '23 Oct 2026',
    totalFormatted: '13h 37m',
    totalMinutes: 817,
    items: [
      {
        id: 'arch-17',
        subject: 'Archived',
        durationFormatted: '13h 37m',
        durationMinutes: 817,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '22 Oct 2026',
    totalFormatted: '13h 38m',
    totalMinutes: 818,
    items: [
      {
        id: 'arch-18',
        subject: 'Archived',
        durationFormatted: '13h 38m',
        durationMinutes: 818,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '21 Oct 2026',
    totalFormatted: '14h 46m',
    totalMinutes: 886,
    items: [
      {
        id: 'arch-19',
        subject: 'Archived',
        durationFormatted: '14h 46m',
        durationMinutes: 886,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '20 Oct 2026',
    totalFormatted: '13h 33m',
    totalMinutes: 813,
    items: [
      {
        id: 'arch-20',
        subject: 'Archived',
        durationFormatted: '13h 33m',
        durationMinutes: 813,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '19 Oct 2026',
    totalFormatted: '12h 29m',
    totalMinutes: 749,
    items: [
      {
        id: 'arch-21',
        subject: 'Archived',
        durationFormatted: '12h 29m',
        durationMinutes: 749,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '18 Oct 2026',
    totalFormatted: '13h 22m',
    totalMinutes: 802,
    items: [
      {
        id: 'arch-22',
        subject: 'Archived',
        durationFormatted: '13h 22m',
        durationMinutes: 802,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '17 Oct 2026',
    totalFormatted: '14h 26m',
    totalMinutes: 866,
    items: [
      {
        id: 'arch-23',
        subject: 'Archived',
        durationFormatted: '14h 26m',
        durationMinutes: 866,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '16 Oct 2026',
    totalFormatted: '11h 54m',
    totalMinutes: 714,
    items: [
      {
        id: 'arch-24',
        subject: 'Archived',
        durationFormatted: '11h 54m',
        durationMinutes: 714,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '15 Oct 2026',
    totalFormatted: '13h 15m',
    totalMinutes: 795,
    items: [
      {
        id: 'arch-25',
        subject: 'Archived',
        durationFormatted: '13h 15m',
        durationMinutes: 795,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '14 Oct 2026',
    totalFormatted: '12h 47m',
    totalMinutes: 767,
    items: [
      {
        id: 'arch-26',
        subject: 'Archived',
        durationFormatted: '12h 47m',
        durationMinutes: 767,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '13 Oct 2026',
    totalFormatted: '12h 1m',
    totalMinutes: 721,
    items: [
      {
        id: 'arch-27',
        subject: 'Archived',
        durationFormatted: '12h 1m',
        durationMinutes: 721,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '12 Oct 2026',
    totalFormatted: '11h 21m',
    totalMinutes: 681,
    items: [
      {
        id: 'arch-28',
        subject: 'Archived',
        durationFormatted: '11h 21m',
        durationMinutes: 681,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
  {
    date: '11 Oct 2026',
    totalFormatted: '5h 42m',
    totalMinutes: 342,
    items: [
      {
        id: 'arch-29',
        subject: 'Archived',
        durationFormatted: '5h 42m',
        durationMinutes: 342,
        timestamp: 'Purged',
        dotColor: 'rgb(107, 114, 128)',
        borderColor: 'rgb(107, 114, 128)',
      },
    ],
  },
];

// Yesterday's baseline sessions from PWX
const YESTERDAY_GROUP: HistoryDateGroup = {
  date: 'Yesterday',
  totalFormatted: '2h 14m',
  totalMinutes: 134,
  items: [
    {
      id: 'yest-1',
      subject: 'Physics',
      studyType: 'Lectures',
      studyTypeClass: 'lectures',
      durationFormatted: '1h 26m',
      durationMinutes: 86,
      timestamp: '01:02 pm',
      dotColor: 'rgb(0, 212, 255)',
      borderColor: 'rgb(0, 212, 255)',
    },
    {
      id: 'yest-2',
      subject: 'Physics',
      studyType: 'Lectures',
      studyTypeClass: 'lectures',
      durationFormatted: '2m',
      durationMinutes: 2,
      timestamp: '01:00 pm',
      dotColor: 'rgb(0, 212, 255)',
      borderColor: 'rgb(0, 212, 255)',
    },
    {
      id: 'yest-3',
      subject: 'Physics',
      studyType: 'Solving',
      studyTypeClass: 'solving',
      durationFormatted: '0m',
      durationMinutes: 0,
      timestamp: '01:00 pm',
      dotColor: 'rgb(0, 212, 255)',
      borderColor: 'rgb(0, 212, 255)',
    },
    {
      id: 'yest-4',
      subject: 'Physics',
      studyType: 'Lectures',
      studyTypeClass: 'lectures',
      durationFormatted: '0m',
      durationMinutes: 0,
      timestamp: '12:59 pm',
      dotColor: 'rgb(0, 212, 255)',
      borderColor: 'rgb(0, 212, 255)',
    },
    {
      id: 'yest-5',
      subject: 'Physics',
      studyType: 'Lectures',
      studyTypeClass: 'lectures',
      durationFormatted: '45m',
      durationMinutes: 45,
      timestamp: '10:07 am',
      dotColor: 'rgb(0, 212, 255)',
      borderColor: 'rgb(0, 212, 255)',
    },
  ],
};

const FILTER_CHIPS = ['All', 'Physics', 'Mathematics', 'Chemistry', 'Archived'] as const;
type FilterType = (typeof FILTER_CHIPS)[number];

export default function HistoryView({ sessions }: HistoryViewProps) {
  const [activeFilter, setActiveFilter] = useState<FilterType>('All');

  const getSubjectColor = (subj: Subject | string) => {
    if (subj === 'Physics') return 'rgb(0, 212, 255)';
    if (subj === 'Mathematics') return 'rgb(168, 85, 247)';
    if (subj === 'Chemistry') return 'rgb(16, 185, 129)';
    if (subj === 'Archived') return 'rgb(107, 114, 128)';
    return 'rgb(0, 212, 255)';
  };

  // Compile all groups: dynamic live sessions today (if any) + yesterday + archived past history
  const allGroups = useMemo<HistoryDateGroup[]>(() => {
    const groups: HistoryDateGroup[] = [];

    // Filter today's real user sessions if any exist
    const todaySessions = sessions.filter((s) => s.date === 'Today');
    if (todaySessions.length > 0) {
      const todayTotalMins = todaySessions.reduce((acc, curr) => acc + curr.durationMinutes, 0);
      groups.push({
        date: 'Today',
        totalFormatted: formatDurationHoursMinutes(todayTotalMins),
        totalMinutes: todayTotalMins,
        items: todaySessions.map((s) => ({
          id: s.id,
          subject: s.subject,
          studyType: s.studyType,
          studyTypeClass:
            s.studyType === 'Lectures'
              ? 'lectures'
              : s.studyType === 'Solving'
              ? 'solving'
              : 'self-study',
          durationFormatted: formatDurationHoursMinutes(s.durationMinutes),
          durationMinutes: s.durationMinutes,
          timestamp: s.timestamp,
          dotColor: getSubjectColor(s.subject),
          borderColor: getSubjectColor(s.subject),
        })),
      });
    }

    // Include Yesterday group with user's real yesterday sessions (if any) + baseline
    const yesterdayUserSessions = sessions.filter((s) => s.date === 'Yesterday');
    const yesterdayUserItems: HistoryItem[] = yesterdayUserSessions.map((s) => ({
      id: s.id,
      subject: s.subject,
      studyType: s.studyType,
      studyTypeClass:
        s.studyType === 'Lectures'
          ? 'lectures'
          : s.studyType === 'Solving'
          ? 'solving'
          : 'self-study',
      durationFormatted: formatDurationHoursMinutes(s.durationMinutes),
      durationMinutes: s.durationMinutes,
      timestamp: s.timestamp,
      dotColor: getSubjectColor(s.subject),
      borderColor: getSubjectColor(s.subject),
    }));

    const combinedYesterdayItems = [...yesterdayUserItems, ...YESTERDAY_GROUP.items];
    const yesterdayTotalMins = combinedYesterdayItems.reduce((acc, curr) => acc + curr.durationMinutes, 0);

    groups.push({
      date: 'Yesterday',
      totalFormatted: formatDurationHoursMinutes(yesterdayTotalMins),
      totalMinutes: yesterdayTotalMins,
      items: combinedYesterdayItems,
    });

    // Include all 29 Archived past date groups
    groups.push(...ARCHIVED_HISTORY_GROUPS);

    return groups;
  }, [sessions]);

  // Apply active subject / archive filter
  const filteredGroups = useMemo(() => {
    if (activeFilter === 'All') return allGroups;

    return allGroups
      .map((group) => {
        const matchingItems = group.items.filter((item) => {
          if (activeFilter === 'Archived') {
            return item.subject === 'Archived';
          }
          return item.subject.toLowerCase() === activeFilter.toLowerCase();
        });

        if (matchingItems.length === 0) return null;

        const groupMins = matchingItems.reduce((acc, curr) => acc + curr.durationMinutes, 0);
        return {
          ...group,
          totalFormatted: formatDurationHoursMinutes(groupMins),
          totalMinutes: groupMins,
          items: matchingItems,
        };
      })
      .filter((g): g is HistoryDateGroup => g !== null);
  }, [allGroups, activeFilter]);

  // Compute total sessions and total focus time for the subtitle
  const { totalSessionsCount, totalDurationFormatted } = useMemo(() => {
    let count = 0;
    let totalMinutes = 0;

    for (const group of filteredGroups) {
      count += group.items.length;
      for (const item of group.items) {
        totalMinutes += item.durationMinutes;
      }
    }

    return {
      totalSessionsCount: count,
      totalDurationFormatted: formatDurationHoursMinutes(totalMinutes),
    };
  }, [filteredGroups]);

  return (
    <div className="history-page">
      {/* History Hero Title Section */}
      <div className="history-hero">
        <div>
          <h1 className="history-title">Study History</h1>
          <p className="history-subtitle">
            {totalSessionsCount} sessions · {totalDurationFormatted} total
          </p>
        </div>
      </div>

      {/* Filter Chips Bar */}
      <div className="history-filters">
        <FilterIcon
          size={14}
          style={{ color: 'var(--color-text-muted)' }}
          aria-hidden="true"
        />
        {FILTER_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            className={`filter-chip ${activeFilter === chip ? 'active' : ''}`}
            onClick={() => setActiveFilter(chip)}
          >
            {chip}
          </button>
        ))}
      </div>

      {/* History Date Groups */}
      <div className="history-groups">
        {filteredGroups.length === 0 ? (
          <div
            style={{
              padding: '2.5rem 1.5rem',
              textAlign: 'center',
              color: 'var(--color-text-muted)',
              background: 'var(--gradient-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              fontSize: '14px',
            }}
          >
            No study sessions recorded for {activeFilter}.
          </div>
        ) : (
          filteredGroups.map((group) => (
            <div className="history-group" key={group.date}>
              <div className="history-date-header">
                <Calendar size={14} aria-hidden="true" />
                <span>{group.date}</span>
                <span className="date-total">{group.totalFormatted}</span>
              </div>

              <div className="session-list">
                {group.items.map((session) => (
                  <div
                    key={session.id}
                    className="session-row"
                    style={{ borderLeftColor: session.borderColor }}
                  >
                    <div className="session-subject">
                      <div
                        className="subject-dot"
                        style={{
                          background: session.dotColor,
                          boxShadow: `${session.dotColor}88 0px 0px 6px`,
                        }}
                      />
                      <span className="session-subject-name">{session.subject}</span>
                      {session.studyType && (
                        <span className={`session-type-pill type-${session.studyTypeClass}`}>
                          {session.studyType === 'Lectures' && (
                            <MonitorPlay size={11} aria-hidden="true" />
                          )}
                          {session.studyType === 'Solving' && (
                            <PenTool size={11} aria-hidden="true" />
                          )}
                          {session.studyType === 'Self Study' && (
                            <BookOpen size={11} aria-hidden="true" />
                          )}
                          {session.studyType}
                        </span>
                      )}
                    </div>

                    <div className="session-duration">
                      <Clock size={13} aria-hidden="true" />
                      {session.durationFormatted}
                    </div>

                    <div className="session-time">{session.timestamp}</div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
