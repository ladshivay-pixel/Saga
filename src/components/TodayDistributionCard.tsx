import React from 'react';
import { Clock } from 'lucide-react';
import { formatDurationHoursMinutes } from '../utils/rules.ts';

interface TodayDistributionCardProps {
  todayDistribution: {
    lectures: number;
    selfStudy: number;
    solving: number;
  };
  totalTodayMins: number;
  onAddManualTimeType?: (type: 'Lectures' | 'Self Study' | 'Solving', mins: number) => void;
}

export default function TodayDistributionCard({
  todayDistribution,
  totalTodayMins,
  onAddManualTimeType,
}: TodayDistributionCardProps) {
  return (
    <div className="pwx-glass-card rounded-2xl p-5 border border-[#172c4e] space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-cyan-400" />
          Today&apos;s Distribution
        </span>
        <span className="text-xs font-mono-timer font-semibold px-2.5 py-0.5 rounded-full bg-[#0a1527] text-cyan-400 border border-[#1b3456]">
          {formatDurationHoursMinutes(totalTodayMins)} Total
        </span>
      </div>

      {/* Combined Segmented Progress Bar */}
      <div className="h-3 w-full bg-[#081222] rounded-full overflow-hidden flex border border-[#162a4a]">
        {totalTodayMins === 0 ? (
          <div className="w-full bg-[#122038] h-full flex items-center justify-center">
            <span className="text-[9px] text-slate-400 font-semibold">No study time logged today yet. Click below to add time!</span>
          </div>
        ) : (
          <>
            <div
              style={{ width: `${Math.round((todayDistribution.lectures / Math.max(1, totalTodayMins)) * 100)}%` }}
              className="bg-blue-500 h-full transition-all"
              title="Lectures"
            />
            <div
              style={{ width: `${Math.round((todayDistribution.selfStudy / Math.max(1, totalTodayMins)) * 100)}%` }}
              className="bg-emerald-500 h-full transition-all"
              title="Self Study"
            />
            <div
              style={{ width: `${Math.round((todayDistribution.solving / Math.max(1, totalTodayMins)) * 100)}%` }}
              className="bg-purple-500 h-full transition-all"
              title="Solving"
            />
          </>
        )}
      </div>

      {/* 3 Categories list */}
      <div className="space-y-2 text-xs font-medium pt-1">
        <button
          onClick={() => onAddManualTimeType?.('Lectures', 30)}
          className="w-full flex items-center justify-between p-1.5 rounded-xl hover:bg-[#0f1d32] transition-colors cursor-pointer group"
          title="Click to add +30m Lectures"
        >
          <span className="flex items-center gap-2 text-slate-300 group-hover:text-cyan-400 transition-colors">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
            Lectures <span className="text-[10px] text-slate-500 font-normal">(+30m)</span>
          </span>
          <span className="font-mono-timer text-slate-200">
            {formatDurationHoursMinutes(todayDistribution.lectures)}
          </span>
        </button>

        <button
          onClick={() => onAddManualTimeType?.('Self Study', 30)}
          className="w-full flex items-center justify-between p-1.5 rounded-xl hover:bg-[#0f1d32] transition-colors cursor-pointer group"
          title="Click to add +30m Self Study"
        >
          <span className="flex items-center gap-2 text-slate-300 group-hover:text-cyan-400 transition-colors">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            Self Study <span className="text-[10px] text-slate-500 font-normal">(+30m)</span>
          </span>
          <span className="font-mono-timer text-slate-200">
            {formatDurationHoursMinutes(todayDistribution.selfStudy)}
          </span>
        </button>

        <button
          onClick={() => onAddManualTimeType?.('Solving', 30)}
          className="w-full flex items-center justify-between p-1.5 rounded-xl hover:bg-[#0f1d32] transition-colors cursor-pointer group"
          title="Click to add +30m Solving"
        >
          <span className="flex items-center gap-2 text-slate-300 group-hover:text-cyan-400 transition-colors">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
            Solving <span className="text-[10px] text-slate-500 font-normal">(+30m)</span>
          </span>
          <span className="font-mono-timer text-slate-200">
            {formatDurationHoursMinutes(todayDistribution.solving)}
          </span>
        </button>
      </div>
    </div>
  );
}
