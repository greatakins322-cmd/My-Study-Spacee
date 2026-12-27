import { useEffect, useState } from 'react';
import { CheckCircle2, Pause, Play, RotateCcw } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { SubPageHeader } from '../components/ui';
import { recordFocusSession } from '../lib/db';
import { SUBJECT_LIST } from '../shared/catalog';

const PRESETS = [
  { id: 'focus_25' as const, label: '25 min focus', minutes: 25 },
  { id: 'break_5' as const, label: '5 min break', minutes: 5 },
  { id: 'extended_50' as const, label: '50 min extended', minutes: 50 },
];

export function FocusScreen() {
  const { goBack, firebaseUser, focusSessions, totalFocusMinutes, refreshAllData, showToast } = useStudy();
  const [preset, setPreset] = useState<'focus_25' | 'break_5' | 'extended_50' | 'custom'>('focus_25');
  const [durationMin, setDurationMin] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [taskTitle, setTaskTitle] = useState('Revise Algebra problems');
  const [subject, setSubject] = useState(SUBJECT_LIST[0]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const selectPreset = (id: 'focus_25' | 'break_5' | 'extended_50', mins: number) => {
    setRunning(false);
    setPreset(id);
    setDurationMin(mins);
    setSecondsLeft(mins * 60);
  };

  const logSession = async () => {
    if (!firebaseUser) return;
    try {
      await recordFocusSession(firebaseUser.uid, {
        taskTitle: taskTitle.trim().slice(0, 120) || 'Focused study session',
        subject,
        durationMinutes: durationMin,
        mode: preset,
      });
      await refreshAllData();
      showToast(`Logged ${durationMin} minutes to your study history.`, 'success');
      setSecondsLeft(durationMin * 60);
    } catch {
      showToast('Could not save focus session.', 'error');
    }
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const progress = durationMin > 0 ? ((durationMin * 60 - secondsLeft) / (durationMin * 60)) * 100 : 0;

  return (
    <div className="min-h-screen bg-[#FFFDFC]">
      <SubPageHeader title="Focus Mode" onBack={goBack} />
      <div className="max-w-xl mx-auto px-4 py-6 space-y-6">
        <div className="flex flex-wrap justify-center gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => selectPreset(p.id, p.minutes)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                preset === p.id
                  ? 'bg-[#4B0B78] text-white'
                  : 'bg-white border border-[#E8E5EA] text-[#242126]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Clean distraction-free ring */}
        <div className="bg-white border border-[#E8E5EA] rounded-3xl p-8 text-center space-y-5">
          <div className="relative w-52 h-52 mx-auto flex items-center justify-center">
            <svg className="w-52 h-52 -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="52" fill="none" stroke="#F1EAF6" strokeWidth="8" />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="#4B0B78"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 52}
                strokeDashoffset={2 * Math.PI * 52 * (1 - progress / 100)}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-4xl font-extrabold text-[#2D0648] font-mono tabular-nums">
                {mins}:{secs}
              </div>
              <div className="text-xs text-[#77717D] mt-1">{running ? 'Focusing' : 'Paused'}</div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 text-left">
            <input
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="What are you working on?"
              className="min-h-[44px] px-3.5 rounded-xl border border-[#E8E5EA] text-sm"
            />
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="min-h-[44px] px-3 rounded-xl border border-[#E8E5EA] text-sm bg-white"
            >
              {SUBJECT_LIST.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setRunning((v) => !v)}
              className="px-6 min-h-[48px] rounded-xl bg-[#4B0B78] hover:bg-[#2D0648] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {running ? 'Pause' : 'Start Focus'}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(durationMin * 60);
              }}
              aria-label="Reset timer"
              className="w-12 h-12 rounded-xl bg-[#F5F4F6] hover:bg-[#F1EAF6] text-[#242126] flex items-center justify-center"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={logSession}
            className="text-xs font-semibold text-[#31966A] hover:underline inline-flex items-center gap-1"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Save completed {durationMin}-min session to progress
          </button>
        </div>

        <div className="bg-white border border-[#E8E5EA] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#242126]">Recorded focus history</h2>
            <span className="text-xs font-semibold text-[#4B0B78] tabular-nums">{totalFocusMinutes} min total</span>
          </div>
          {focusSessions.length === 0 ? (
            <p className="text-xs text-[#77717D]">Completed focus sessions will appear here automatically.</p>
          ) : (
            <div className="space-y-2">
              {focusSessions.slice(0, 6).map((s) => (
                <div key={s.id} className="flex items-center justify-between text-xs py-1.5 border-b border-[#E8E5EA] last:border-b-0">
                  <span className="font-medium text-[#242126] truncate">{s.taskTitle}</span>
                  <span className="text-[#77717D] tabular-nums shrink-0">{s.subject} · {s.durationMinutes}m</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
