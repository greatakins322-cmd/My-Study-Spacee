import { useMemo, useState } from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { Sparkles } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { ProgressBar } from '../components/ui';
import { CURRICULUM_TOPICS } from '../shared/catalog';

interface ReviewResult {
  headline: string;
  celebration: string;
  focusAreas: string[];
  nextWeekTip: string;
}

export function ProgressScreen() {
  const {
    studentProfile,
    topicProgress,
    quizAttempts,
    focusSessions,
    completedTopicsCount,
    totalCurriculumCount,
    overallMasteryPct,
    quizAveragePct,
    totalFocusMinutes,
    studentContextPayload,
    navigate,
    showToast,
  } = useStudy();

  const [review, setReview] = useState<ReviewResult | null>(null);
  const [generatingReview, setGeneratingReview] = useState(false);

  const subjectStats = useMemo(() => {
    const subjects = ['Mathematics', 'Chemistry', 'Physics', 'Computer Science'];
    return subjects.map((subj) => {
      const total = CURRICULUM_TOPICS.filter((c) => c.subject === subj).length;
      const done = topicProgress.filter((t) => t.subject === subj && t.status === 'completed').length;
      const pct = total ? Math.round((done / total) * 100) : 0;
      return { subject: subj, done, total, pct };
    });
  }, [topicProgress]);

  const weeklyChartData = useMemo(() => {
    const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const totals = [0, 0, 0, 0, 0, 0, 0];
    focusSessions.forEach((s) => {
      const d = s.createdAt?.seconds ? new Date(s.createdAt.seconds * 1000) : new Date();
      const idx = (d.getDay() + 6) % 7;
      totals[idx] += s.durationMinutes;
    });
    return days.map((label, i) => ({
      day: label,
      minutes: totals[i],
    }));
  }, [focusSessions]);

  const nextWeakSubject = [...subjectStats].sort((a, b) => a.pct - b.pct)[0];
  const recommendedTopic =
    CURRICULUM_TOPICS.find((t) => t.subject === nextWeakSubject?.subject) || CURRICULUM_TOPICS[0];

  const handleGenerateReview = async () => {
    setGeneratingReview(true);
    try {
      const res = await fetch('/api/ai/weekly-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          context: studentContextPayload,
          weekLabel: 'This Week',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not generate weekly review.', 'error');
        return;
      }
      setReview(data.review as ReviewResult);
    } catch {
      showToast('Network error generating review.', 'error');
    } finally {
      setGeneratingReview(false);
    }
  };

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - overallMasteryPct / 100);

  return (
    <div className="max-w-5xl mx-auto px-4 lg:px-8 py-5 lg:py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2D0648] tracking-tight">Look how far you&apos;ve come.</h1>
        <p className="text-sm text-[#77717D] mt-1">
          Calculated directly from your completed topics, saved quiz attempts, and focus timer sessions.
        </p>
      </div>

      {/* Mastery Card (PDF Page 11) */}
      <div className="grid md:grid-cols-12 gap-5">
        <div className="md:col-span-6 rounded-2xl bg-[#F1EAF6] p-6 flex items-center gap-6">
          <div className="relative w-28 h-28 shrink-0">
            <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r={radius} fill="none" stroke="#FFFFFF" strokeWidth="9" />
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="#4B0B78"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center text-xl font-extrabold text-[#2D0648] tabular-nums">
              {overallMasteryPct}%
            </div>
          </div>
          <div>
            <div className="text-lg font-extrabold text-[#2D0648]">Overall mastery</div>
            <div className="text-xs text-[#77717D] mt-1 tabular-nums">
              {completedTopicsCount} of {totalCurriculumCount} topics completed
            </div>
            <div className="text-xs font-bold text-[#31966A] mt-2 tabular-nums">
              {studentProfile?.streakDays ?? 0}-day streak
            </div>
          </div>
        </div>

        <div className="md:col-span-6 grid grid-cols-2 gap-3">
          <div className="bg-white border border-[#E8E5EA] rounded-2xl p-5 flex flex-col justify-center">
            <div className="text-xs text-[#77717D] font-medium">Quiz average</div>
            <div className="text-2xl font-extrabold text-[#2D0648] mt-1 tabular-nums">
              {quizAveragePct !== null ? `${quizAveragePct}%` : '—'}
            </div>
            <div className="text-xs text-[#77717D] mt-1 tabular-nums">
              {quizAttempts.length} {quizAttempts.length === 1 ? 'quiz' : 'quizzes'} saved
            </div>
          </div>
          <div className="bg-white border border-[#E8E5EA] rounded-2xl p-5 flex flex-col justify-center">
            <div className="text-xs text-[#77717D] font-medium">SkillSwap credits</div>
            <div className="text-2xl font-extrabold text-[#2D0648] mt-1 tabular-nums">
              {studentProfile?.creditsBalance ?? 0}
            </div>
            <div className="text-xs text-[#77717D] mt-1 tabular-nums">{totalFocusMinutes} min focused</div>
          </div>
        </div>
      </div>

      {/* Weekly Study Activity Bar Chart */}
      <div className="bg-white border border-[#E8E5EA] rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#242126]">Weekly study activity</h2>
          <span className="text-xs text-[#77717D] tabular-nums">
            {(totalFocusMinutes / 60).toFixed(1)} hrs recorded
          </span>
        </div>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyChartData}>
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#77717D', fontSize: 12 }} />
              <Tooltip
                cursor={{ fill: '#F1EAF6' }}
                formatter={(val) => [`${val} min`, 'Study time']}
                contentStyle={{ borderRadius: 12, borderColor: '#E8E5EA', fontSize: 12 }}
              />
              <Bar dataKey="minutes" radius={[8, 8, 4, 4]}>
                {weeklyChartData.map((entry, idx) => (
                  <Cell key={idx} fill={entry.minutes >= 25 ? '#4B0B78' : entry.minutes > 0 ? '#31966A' : '#F1EAF6'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        {totalFocusMinutes === 0 && (
          <p className="text-xs text-[#77717D]">
            Use Focus Mode to log study minutes — your real bars will grow here.
          </p>
        )}
      </div>

      {/* Subject Progress */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-[#242126]">Subject progress</h2>
        {subjectStats.map((s) => (
          <div key={s.subject} className="bg-white border border-[#E8E5EA] rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-bold text-[#242126]">{s.subject}</span>
              <span className="text-xs font-semibold text-[#4B0B78] tabular-nums">
                {s.pct}% · {s.done}/{s.total} topics
              </span>
            </div>
            <ProgressBar value={s.pct} color={s.pct >= 70 ? 'green' : 'purple'} />
          </div>
        ))}
      </div>

      {/* Recommended Next Step */}
      <div className="bg-white border border-[#E8E5EA] rounded-2xl p-5 flex items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#4B0B78]">Study Next</div>
          <div className="text-base font-bold text-[#242126] mt-0.5">
            {recommendedTopic.subject}: {recommendedTopic.topicTitle}
          </div>
          <div className="text-xs text-[#77717D]">
            {recommendedTopic.estimatedMinutes}-min review to strengthen your progress
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('learn', 'main', { topicId: recommendedTopic.topicId })}
          className="px-4 py-2.5 rounded-xl bg-[#4B0B78] hover:bg-[#2D0648] text-white text-xs font-semibold shrink-0"
        >
          Start
        </button>
      </div>

      {/* Weekly Learning Review */}
      <div className="rounded-2xl bg-[#F1EAF6]/70 border border-[#E8E5EA] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#2D0648] inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#4B0B78]" /> Weekly Learning Review
            </h2>
            <p className="text-xs text-[#77717D]">Positive summary based strictly on your real recorded activity.</p>
          </div>
          <button
            type="button"
            disabled={generatingReview}
            onClick={handleGenerateReview}
            className="px-4 py-2 rounded-xl bg-[#4B0B78] hover:bg-[#2D0648] text-white text-xs font-semibold disabled:opacity-60"
          >
            {generatingReview ? 'Generating...' : 'Generate Review'}
          </button>
        </div>
        {review && (
          <div className="bg-white border border-[#E8E5EA] rounded-xl p-4 space-y-2.5 text-sm">
            <div className="font-bold text-[#2D0648]">{review.headline}</div>
            <p className="text-[#242126] leading-relaxed">{review.celebration}</p>
            <div className="text-xs text-[#77717D]">
              <strong className="text-[#242126]">Focus next week:</strong> {review.focusAreas.join(' · ')}
            </div>
            <div className="text-xs text-[#4B0B78] font-medium">{review.nextWeekTip}</div>
            <button
              type="button"
              onClick={() => navigate('home', 'assistant')}
              className="text-xs font-bold text-[#4B0B78] hover:underline"
            >
              Build next week&apos;s plan with Study Assistant →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
