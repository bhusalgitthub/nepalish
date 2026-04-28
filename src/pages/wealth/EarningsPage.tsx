import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import noteImage from '../../assets/images/currency/npr-1000-back.png';
import { navigateToPage } from '../../lib/site';

const NOTE_WIDTH = 280;
const NOTE_ASPECT = 160 / 70;

interface EarningItem {
  category: string;
  hourly: number;
}

interface SpeedSetting {
  label: string;
  multiplier: number;
  description: string;
}

const SPEEDS: SpeedSetting[] = [
  { label: 'Real Time', multiplier: 1, description: '1 Second = 1 Second' },
  { label: 'Fast', multiplier: 3600, description: '1 Second = 1 Hour' },
  { label: 'Sonic', multiplier: 86400, description: '1 Second = 1 Day' },
];

const EARNINGS_DATA: EarningItem[] = [
  { category: 'Average Citizen (Min Wage)', hourly: 101.00 },
  { category: 'Average Nurse', hourly: 232.49 },
  { category: 'Secondary School Teacher', hourly: 285.88 },
  { category: 'Section Officer (Govt)', hourly: 305.43 },
  { category: 'Member of Parliament (MP)', hourly: 340.97 },
  { category: 'Cabinet Minister', hourly: 409.32 },
  { category: 'Prime Minister', hourly: 487.07 },
  { category: 'Average Freelancer', hourly: 594.12 },
  { category: 'Average Doctor', hourly: 904.11 },
  { category: 'Top YouTuber (Midpoint)', hourly: 4391.30 },
  { category: 'Top Bank CEO', hourly: 36680.31 },
  { category: 'National Revenue (All Nepal)', hourly: 150114155.25 },
];

const EarningRow: React.FC<{ data: EarningItem; time: number; speedMultiplier: number }> = ({ data, time, speedMultiplier }) => {
  const nprPerSec = data.hourly / 3600;
  const acceleratedNprPerSec = nprPerSec * speedMultiplier;
  const rowCount = data.hourly > 100000 ? 5 : data.hourly > 10000 ? 3 : 1;
  const rowHeight = rowCount > 1 ? 140 : 220;
  const noteVisualWidth = rowHeight * NOTE_ASPECT;
  const pixelsPerNpr = noteVisualWidth / 1000;
  const velocity = acceleratedNprPerSec * pixelsPerNpr;
  const offsetX = (velocity * time) % noteVisualWidth;

  return (
    <div className="w-full py-16 transition-colors border-b border-slate-50 last:border-0 overflow-hidden">
      <div className="space-y-8">
        <div className="text-center px-6">
          <h3 className="text-2xl font-bold font-sans tracking-tight text-slate-800">
            {data.category} ( NPR {data.hourly.toLocaleString()} / hr )
          </h3>
        </div>

        <div className="flex flex-col gap-1 w-full relative">
          {Array.from({ length: rowCount }).map((_, i) => (
            <div key={i} className="relative overflow-hidden bg-[#fdfdfb] w-full" style={{ height: `${rowHeight}px` }}>
              <div
                className="flex h-full absolute inset-0"
                style={{
                  transform: `translateX(${offsetX - noteVisualWidth}px)`,
                  width: `calc(100% + ${noteVisualWidth * 2}px)`,
                  willChange: 'transform',
                }}
              >
                <div
                  className="h-full w-full"
                  style={{
                    backgroundImage: `url(${noteImage})`,
                    backgroundSize: `${noteVisualWidth}px ${rowHeight}px`,
                    backgroundPosition: 'left center',
                    backgroundRepeat: 'repeat-x',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const EarningsPage = () => {
  const [time, setTime] = useState(0);
  const [speedIndex, setSpeedIndex] = useState(1);
  const requestRef = useRef<number>();
  const startTimeRef = useRef<number>();

  const speed = SPEEDS[speedIndex];

  const animate = (t: number) => {
    if (!startTimeRef.current) startTimeRef.current = t;
    const elapsed = (t - startTimeRef.current) / 1000;
    setTime(elapsed);
    requestRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current!);
  }, []);

  const sortedData = useMemo(() => [...EARNINGS_DATA].sort((a, b) => a.hourly - b.hourly), []);

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-slate-900 selection:text-white">
      <nav className="fixed top-0 left-0 right-0 z-[100] bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 font-black font-display tracking-tighter text-2xl lowercase">
              accountable.np <span className="text-slate-300">/</span> wealth
            </div>

            <div className="hidden md:flex items-center bg-slate-50 p-1 rounded-xl border border-slate-100">
              {SPEEDS.map((s, i) => (
                <button
                  key={s.label}
                  onClick={() => setSpeedIndex(i)}
                  className={cn(
                    'px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all',
                    speedIndex === i
                      ? 'bg-slate-950 text-white shadow-lg shadow-slate-950/20'
                      : 'text-slate-400 hover:text-slate-600',
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="text-right hidden sm:block">
              <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Time dilation</div>
              <div className="text-xs font-bold text-slate-800">{speed.description}</div>
            </div>
            <button
              onClick={() => navigateToPage('home')}
              className="flex items-center gap-2 font-black uppercase tracking-widest text-[10px] text-slate-400 hover:text-slate-900 transition-colors group"
            >
              <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" /> Back
            </button>
          </div>
        </div>
      </nav>

      <main className="pt-32 pb-40">
        <header className="max-w-6xl mx-auto px-6 mb-20 text-center">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-6xl md:text-8xl font-black font-display tracking-tight text-slate-900"
          >
            Who earns how much?
          </motion.h2>
          <p className="mt-8 text-slate-400 font-bold uppercase tracking-[0.3em] text-[10px]">
            {speed.description} &bull; Linear Truth Mode
          </p>
        </header>

        <section>
          {sortedData.map((item: EarningItem) => (
            <EarningRow key={item.category} data={item} time={time} speedMultiplier={speed.multiplier} />
          ))}
        </section>
      </main>
    </div>
  );
};
