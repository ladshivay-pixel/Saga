import React, { useRef, useEffect, useState } from 'react';
import { lofiAudio } from '../utils/audio.ts';

interface PlantSimulationProps {
  todayStudyMinutes: number;
  isTimerActive: boolean;
  onWater?: () => void;
}

export default function PlantSimulation({ todayStudyMinutes, isTimerActive }: PlantSimulationProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [iframeLoaded, setIframeLoaded] = useState(false);

  // 1 hour = 60 mins. 10 hours = 600 mins = full grown.
  const progress = Math.min(100, Math.round((todayStudyMinutes / 600) * 100));

  useEffect(() => {
    if (iframeRef.current && iframeRef.current.contentWindow && iframeLoaded) {
      try {
        iframeRef.current.contentWindow.postMessage({ type: 'SET_PROGRESS', progress }, '*');
      } catch {
        // ignore
      }
    }
  }, [progress, iframeLoaded]);

  return (
    <div
      className="pwx-glass-card rounded-2xl border border-[#172c4e] overflow-hidden relative w-full h-[320px] lg:h-full min-h-[300px] flex items-center justify-center bg-[#070e1c] shadow-xl transition-all duration-300 group"
      title="Focus sessions directly impact your botanical growth"
    >
      <iframe
        ref={iframeRef}
        src={`/plant.html?embed=true&progress=${progress}`}
        title="SagaBWX Botanical Study Plant"
        className="w-full h-full border-0 pointer-events-none select-none"
        onLoad={() => setIframeLoaded(true)}
      />

      {isTimerActive && (
        <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-emerald-950/90 border border-emerald-500/50 backdrop-blur-md flex items-center gap-1.5 pointer-events-none shadow-lg shadow-emerald-950/60 z-10">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider">Syncing Growth 🌿</span>
        </div>
      )}
    </div>
  );
}
