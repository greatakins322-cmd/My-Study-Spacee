import React, { useState } from 'react';
import { CalendarPlus, CheckCircle2, Clock, Send, Sparkles } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { Avatar, ProgressBar, SubPageHeader } from '../components/ui';
import { addCalendarEvent } from '../lib/db';
import { formatShortDate, todayLagosIso } from '../lib/utils';

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
}

interface ProposedSession {
  title: string;
  subject: string;
  date: string;
  startTime: string;
  endTime: string;
  reason: string;
  added?: boolean;
}

interface ProposedPlan {
  title: string;
  rationale: string;
  sessions: ProposedSession[];
}

const QUICK_PROMPTS = [
  'Explain a tough concept',
  'Schedule my study week',
  'Check test readiness',
  'Break down a difficult topic',
  'Review my progress',
];

export function AssistantScreen() {
  const {
    goBack,
    userDoc,
    firebaseUser,
    studentProfile,
    topicProgress,
    overallMasteryPct,
    quizAveragePct,
    completedTopicsCount,
    totalCurriculumCount,
    studentContextPayload,
    refreshAllData,
    showToast,
  } = useStudy();

  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [loadingReply, setLoadingReply] = useState(false);
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [proposedPlan, setProposedPlan] = useState<ProposedPlan | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const displayName = userDoc?.displayName || firebaseUser?.displayName || 'Student';
  const weakTopics = topicProgress.filter(
    (t) => t.confidence === 'still_confused' || t.confidence === 'need_practice' || (t.bestQuizScore !== undefined && t.bestQuizScore > 0 && t.bestQuizScore < 70),
  );

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loadingReply) return;
    setErrorMsg('');
    const nextHistory = [...messages, { role: 'user' as const, text: trimmed }];
    setMessages(nextHistory);
    setInput('');
    setLoadingReply(true);
    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: messages.slice(-8),
          context: studentContextPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not reach the Study Assistant.');
        return;
      }
      setMessages([...nextHistory, { role: 'assistant', text: data.reply }]);
    } catch {
      setErrorMsg('Network issue while contacting the Study Assistant. Please try again.');
    } finally {
      setLoadingReply(false);
    }
  };

  const generateStudyPlan = async () => {
    if (loadingPlan) return;
    setErrorMsg('');
    setLoadingPlan(true);
    try {
      const res = await fetch('/api/ai/study-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          context: studentContextPayload,
          startDate: todayLagosIso(),
          focusGoal: studentProfile?.upcomingAssessment
            ? `Prepare for ${studentProfile.upcomingAssessment}`
            : 'Build momentum on weak topics',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not generate a study schedule right now.');
        return;
      }
      setProposedPlan(data.plan as ProposedPlan);
      showToast('Review your proposed study blocks before saving to your calendar.', 'info');
    } catch {
      setErrorMsg('Network issue while creating your study plan.');
    } finally {
      setLoadingPlan(false);
    }
  };

  const approveSessionToCalendar = async (session: ProposedSession, idx: number) => {
    if (!firebaseUser || session.added) return;
    try {
      await addCalendarEvent(firebaseUser.uid, {
        title: session.title.slice(0, 120),
        type: 'study',
        subject: session.subject.slice(0, 80),
        date: session.date.slice(0, 20),
        startTime: session.startTime.slice(0, 10),
        endTime: session.endTime.slice(0, 10),
        notes: `AI-recommended (student-approved): ${session.reason}`.slice(0, 400),
        source: 'ai_approved',
        status: 'scheduled',
      });
      setProposedPlan((prev) =>
        prev
          ? {
              ...prev,
              sessions: prev.sessions.map((s, i) => (i === idx ? { ...s, added: true } : s)),
            }
          : prev,
      );
      await refreshAllData();
      showToast('Study session saved to your calendar.', 'success');
    } catch {
      showToast('Could not save that session. Please try again.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDFC] flex flex-col">
      <SubPageHeader
        title="Study Assistant"
        onBack={goBack}
        rightAction={<Avatar name={displayName} src={userDoc?.photoURL || firebaseUser?.photoURL || undefined} size="sm" />}
      />

      <div className="max-w-4xl w-full mx-auto px-4 lg:px-8 py-5 space-y-6 flex-1">
        {/* Intro (PDF Page 7) */}
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B0B78] mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Personalised for {displayName.split(' ')[0]} · {studentProfile?.level || 'Student'}
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2D0648] tracking-tight text-balance">
            Your study plan &amp; test readiness.
          </h2>
          <p className="text-sm text-[#77717D] mt-1">
            Uses only your stored subjects, quizzes, focus logs, and calendar so recommendations stay honest and realistic.
          </p>
        </div>

        {/* Measured Progress Card */}
        <div className="bg-white border border-[#E8E5EA] rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs text-[#77717D] font-medium">
                {studentProfile?.upcomingAssessment ? 'Upcoming Assessment' : 'Measured Learning Progress'}
              </div>
              <div className="text-lg font-extrabold text-[#2D0648] mt-0.5">
                {studentProfile?.upcomingAssessment || `${completedTopicsCount} of ${totalCurriculumCount} core topics completed`}
              </div>
              {studentProfile?.upcomingAssessmentDate && (
                <div className="text-xs text-[#77717D] mt-0.5">{formatShortDate(studentProfile.upcomingAssessmentDate)}</div>
              )}
            </div>
            <span className="text-xs font-bold text-[#31966A] whitespace-nowrap tabular-nums">
              {overallMasteryPct}% Path
            </span>
          </div>
          <ProgressBar value={overallMasteryPct} />
          <p className="text-xs text-[#77717D] tabular-nums">
            Measured quiz average: <strong className="text-[#242126]">{quizAveragePct !== null ? `${quizAveragePct}%` : 'No quizzes taken yet'}</strong>
            {' · '}Weak topics flagged: <strong className="text-[#242126]">{weakTopics.length}</strong>
          </p>
          {weakTopics.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#E8E5EA]">
              {weakTopics.slice(0, 4).map((wt) => (
                <div key={wt.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-medium text-[#242126] truncate">{wt.topicTitle}</span>
                  <span className="text-xs font-semibold text-[#4B0B78] shrink-0">
                    {wt.bestQuizScore ? `${wt.bestQuizScore}% · Focus` : 'Needs practice'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* AI Conflict-Free Study Plan Generator */}
        <div className="rounded-2xl bg-[#F1EAF6]/70 border border-[#E8E5EA] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#2D0648]">Suggested Study Schedule</h3>
              <p className="text-xs text-[#77717D]">
                Avoids your recorded lectures &amp; bookings. Nothing saves until you approve.
              </p>
            </div>
            <button
              type="button"
              disabled={loadingPlan}
              onClick={generateStudyPlan}
              className="px-4 py-2.5 rounded-xl bg-[#4B0B78] hover:bg-[#2D0648] text-white text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              {loadingPlan ? 'Planning...' : 'Generate Plan'}
            </button>
          </div>

          {proposedPlan && (
            <div className="space-y-3 pt-2 border-t border-[#E8E5EA]">
              <div>
                <div className="text-sm font-bold text-[#242126]">{proposedPlan.title}</div>
                <p className="text-xs text-[#77717D] mt-0.5">{proposedPlan.rationale}</p>
              </div>
              <div className="space-y-2.5">
                {proposedPlan.sessions.map((s, idx) => (
                  <div
                    key={`${s.title}-${idx}`}
                    className="bg-white border border-[#E8E5EA] rounded-xl p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#F1EAF6] text-[#4B0B78] flex items-center justify-center shrink-0 mt-0.5">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#242126]">{s.title}</div>
                        <div className="text-xs text-[#77717D] tabular-nums">
                          {formatShortDate(s.date)} · {s.startTime} – {s.endTime} · {s.subject}
                        </div>
                        <div className="text-xs text-[#4B0B78] mt-1">{s.reason}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(s.added)}
                      onClick={() => approveSessionToCalendar(s, idx)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 inline-flex items-center gap-1 transition-colors ${
                        s.added
                          ? 'bg-[#EAF6EF] text-[#31966A]'
                          : 'bg-[#4B0B78] text-white hover:bg-[#2D0648]'
                      }`}
                    >
                      {s.added ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Added
                        </>
                      ) : (
                        <>
                          <CalendarPlus className="w-3.5 h-3.5" /> Add
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Conversational Assistant */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-[#242126]">Ask Your Study Assistant</h3>
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loadingReply}
                onClick={() => sendMessage(q)}
                className="px-3.5 py-2 rounded-xl border border-[#E8E5EA] bg-white hover:bg-[#F1EAF6] hover:text-[#4B0B78] text-xs font-semibold text-[#242126] transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-[#DC2626]/30 bg-[#FDF2F2] px-4 py-3 text-xs text-[#7F1D1D]">
              {errorMsg}
            </div>
          )}

          <div className="space-y-3 pt-1">
            {messages.length === 0 ? (
              <div className="rounded-2xl border border-[#E8E5EA] bg-white p-5 text-sm text-[#77717D]">
                Ask about a difficult concept, paste a topic you want broken down step-by-step, or ask what to revise next based on your real records.
              </div>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-[#4B0B78] text-white'
                        : 'bg-white border border-[#E8E5EA] text-[#242126]'
                    }`}
                  >
                    {m.role === 'assistant' && (
                      <div className="text-[11px] font-bold text-[#4B0B78] mb-1 inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> Study Assistant (AI Recommendation)
                      </div>
                    )}
                    <div>{m.text}</div>
                  </div>
                </div>
              ))
            )}
            {loadingReply && (
              <div className="flex justify-start">
                <div className="bg-white border border-[#E8E5EA] rounded-2xl px-4 py-3 text-sm text-[#77717D]">
                  Thinking through your question...
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2 pt-2 sticky bottom-16 lg:bottom-4 bg-[#FFFDFC]/95 backdrop-blur py-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a concept, schedule a class, or quiz..."
              className="flex-1 min-h-[46px] px-4 rounded-xl border border-[#E8E5EA] bg-white text-sm focus:border-[#4B0B78]"
            />
            <button
              type="submit"
              disabled={!input.trim() || loadingReply}
              aria-label="Send message"
              className="w-12 h-12 rounded-xl bg-[#4B0B78] hover:bg-[#2D0648] text-white flex items-center justify-center disabled:opacity-50 shrink-0 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
