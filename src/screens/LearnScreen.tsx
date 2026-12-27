import React, { useMemo, useState } from 'react';
import {
  BookmarkCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  Circle,
  Download,
  Play,
  Timer,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { ProgressBar } from '../components/ui';
import { CURRICULUM_TOPICS, type CurriculumTopic } from '../shared/catalog';
import { recordQuizAttempt, saveTopicProgress } from '../lib/db';
import {
  CONFIDENCE_LABELS,
  getOfflineNotesCache,
  removeOfflineNote,
  saveTopicNoteOffline,
} from '../lib/utils';
import type { ConfidenceLevel } from '../shared/types';

export function LearnScreen() {
  const {
    firebaseUser,
    studentProfile,
    topicProgress,
    selectedTopicId,
    navigate,
    refreshAllData,
    showToast,
  } = useStudy();

  const subjects = useMemo(() => {
    const base = Array.from(new Set(CURRICULUM_TOPICS.map((t) => t.subject)));
    return base;
  }, []);

  const [activeSubject, setActiveSubject] = useState<string>(subjects[0] || 'Mathematics');
  const [openTopic, setOpenTopic] = useState<CurriculumTopic | null>(() =>
    selectedTopicId ? CURRICULUM_TOPICS.find((t) => t.topicId === selectedTopicId) || null : null,
  );
  const [mode, setMode] = useState<'notes' | 'quiz'>('notes');
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submittedScore, setSubmittedScore] = useState<{ score: number; total: number; pct: number } | null>(null);
  const [confidence, setConfidence] = useState<ConfidenceLevel>('getting_better');
  const [offlineCache, setOfflineCache] = useState(() => getOfflineNotesCache());

  const subjectTopics = CURRICULUM_TOPICS.filter((t) => t.subject === activeSubject);
  const progressMap = useMemo(() => {
    const m = new Map<string, (typeof topicProgress)[number]>();
    topicProgress.forEach((p) => m.set(p.topicId, p));
    return m;
  }, [topicProgress]);

  const completedInSubject = subjectTopics.filter((t) => progressMap.get(t.topicId)?.status === 'completed').length;
  const pctInSubject = subjectTopics.length ? Math.round((completedInSubject / subjectTopics.length) * 100) : 0;

  const openTopicModal = (topic: CurriculumTopic, initialMode: 'notes' | 'quiz') => {
    setOpenTopic(topic);
    setMode(initialMode);
    setAnswers({});
    setSubmittedScore(null);
    setConfidence(progressMap.get(topic.topicId)?.confidence || 'getting_better');
  };

  const toggleOfflineSave = async (topic: CurriculumTopic) => {
    const isSaved = Boolean(offlineCache[topic.topicId]);
    if (isSaved) {
      removeOfflineNote(topic.topicId);
    } else {
      saveTopicNoteOffline(topic.topicId, {
        title: topic.topicTitle,
        subject: topic.subject,
        notes: topic.notesContent,
        savedAt: new Date().toISOString(),
      });
    }
    setOfflineCache(getOfflineNotesCache());
    if (firebaseUser) {
      const existing = progressMap.get(topic.topicId);
      await saveTopicProgress(firebaseUser.uid, {
        topicId: topic.topicId,
        subject: topic.subject,
        moduleName: topic.moduleName,
        topicTitle: topic.topicTitle,
        status: existing?.status || 'in_progress',
        confidence: existing?.confidence || 'unset',
        estimatedMinutes: topic.estimatedMinutes,
        bestQuizScore: existing?.bestQuizScore ?? 0,
        savedOffline: !isSaved,
      });
      await refreshAllData();
    }
    showToast(isSaved ? 'Removed from offline notes.' : `Saved for offline reading (${topic.offlineSizeKb} KB).`, 'info');
  };

  const handleSubmitQuiz = async () => {
    if (!openTopic || !firebaseUser) return;
    const total = openTopic.quiz.length;
    const score = openTopic.quiz.reduce((acc, q, i) => acc + (answers[i] === q.answerIndex ? 1 : 0), 0);
    const pct = Math.round((score / total) * 100);
    setSubmittedScore({ score, total, pct });

    try {
      await recordQuizAttempt(firebaseUser.uid, {
        topicId: openTopic.topicId,
        subject: openTopic.subject,
        score,
        totalQuestions: total,
        percentage: pct,
        confidenceAfter: confidence,
      });
      const existing = progressMap.get(openTopic.topicId);
      const nextBest = Math.max(existing?.bestQuizScore ?? 0, pct);
      await saveTopicProgress(firebaseUser.uid, {
        topicId: openTopic.topicId,
        subject: openTopic.subject,
        moduleName: openTopic.moduleName,
        topicTitle: openTopic.topicTitle,
        status: pct >= 70 ? 'completed' : 'in_progress',
        confidence,
        estimatedMinutes: openTopic.estimatedMinutes,
        bestQuizScore: nextBest,
        savedOffline: Boolean(offlineCache[openTopic.topicId]),
      });
      await refreshAllData();
      showToast(`Quiz recorded: ${score}/${total} (${pct}%).`, 'success');
    } catch {
      showToast('Could not save your quiz result. Please try again.', 'error');
    }
  };

  const markTopicStatus = async (topic: CurriculumTopic, status: 'in_progress' | 'completed', conf: ConfidenceLevel) => {
    if (!firebaseUser) return;
    const existing = progressMap.get(topic.topicId);
    await saveTopicProgress(firebaseUser.uid, {
      topicId: topic.topicId,
      subject: topic.subject,
      moduleName: topic.moduleName,
      topicTitle: topic.topicTitle,
      status,
      confidence: conf,
      estimatedMinutes: topic.estimatedMinutes,
      bestQuizScore: existing?.bestQuizScore ?? 0,
      savedOffline: Boolean(offlineCache[topic.topicId]),
    });
    await refreshAllData();
    showToast(status === 'completed' ? 'Marked topic complete.' : 'Progress updated.', 'success');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 lg:px-8 py-5 lg:py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2D0648] tracking-tight">My Learning Path</h1>
          <p className="text-sm text-[#77717D] mt-1">Your next steps towards understanding more.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('learn', 'calendar')}
            className="px-3.5 py-2 rounded-xl border border-[#E8E5EA] bg-white hover:bg-[#F1EAF6] text-xs font-semibold text-[#242126] inline-flex items-center gap-1.5 transition-colors"
          >
            <CalendarDays className="w-4 h-4 text-[#4B0B78]" />
            Calendar
          </button>
          <button
            type="button"
            onClick={() => navigate('learn', 'focus')}
            className="px-3.5 py-2 rounded-xl border border-[#E8E5EA] bg-white hover:bg-[#F1EAF6] text-xs font-semibold text-[#242126] inline-flex items-center gap-1.5 transition-colors"
          >
            <Timer className="w-4 h-4 text-[#4B0B78]" />
            Focus Mode
          </button>
        </div>
      </div>

      {/* Subject filter tabs (PDF Page 13) */}
      <div className="flex flex-wrap gap-2">
        {subjects.map((subj) => (
          <button
            key={subj}
            type="button"
            onClick={() => setActiveSubject(subj)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
              activeSubject === subj
                ? 'bg-[#4B0B78] text-white'
                : 'bg-white border border-[#E8E5EA] text-[#242126] hover:bg-[#F1EAF6]'
            }`}
          >
            {subj}
          </button>
        ))}
      </div>

      {/* Weekly Target Card */}
      <div className="rounded-2xl bg-[#F1EAF6] p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-[#77717D]">Subject target</div>
            <div className="text-lg font-extrabold text-[#2D0648] mt-0.5 tabular-nums">
              {activeSubject} ({completedInSubject} of {subjectTopics.length} topics)
            </div>
          </div>
          <span className="text-sm font-bold text-[#4B0B78] tabular-nums">{pctInSubject}%</span>
        </div>
        <ProgressBar value={pctInSubject} />
        {studentProfile?.upcomingAssessment && (
          <div className="text-xs text-[#2D0648] flex items-center gap-1.5 pt-1">
            <CalendarDays className="w-3.5 h-3.5 text-[#4B0B78]" />
            <span>Upcoming assessment: {studentProfile.upcomingAssessment}</span>
          </div>
        )}
      </div>

      {/* Topic Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#242126]">{activeSubject} Modules</h2>
          <span className="text-xs text-[#77717D] tabular-nums">{subjectTopics.length} steps</span>
        </div>

        {subjectTopics.map((topic) => {
          const prog = progressMap.get(topic.topicId);
          const status = prog?.status || 'not_started';
          const isSavedOffline = Boolean(offlineCache[topic.topicId]);

          return (
            <div
              key={topic.topicId}
              className={`rounded-2xl p-5 border transition-colors ${
                status === 'in_progress'
                  ? 'border-[#4B0B78] bg-white'
                  : 'border-[#E8E5EA] bg-white'
              }`}
            >
              <div className="flex items-start gap-4">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                    status === 'completed'
                      ? 'bg-[#EAF6EF] text-[#31966A]'
                      : status === 'in_progress'
                        ? 'bg-[#F1EAF6] text-[#4B0B78]'
                        : 'bg-[#F5F4F6] text-[#77717D]'
                  }`}
                >
                  {status === 'completed' ? (
                    <Check className="w-5 h-5" />
                  ) : status === 'in_progress' ? (
                    <Play className="w-4 h-4" />
                  ) : (
                    <Circle className="w-4 h-4" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-[#242126]">{topic.topicTitle}</h3>
                    <span
                      className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                        status === 'completed'
                          ? 'text-[#31966A]'
                          : status === 'in_progress'
                            ? 'text-[#4B0B78]'
                            : 'text-[#77717D]'
                      }`}
                    >
                      {status === 'completed' ? 'Completed' : status === 'in_progress' ? 'In progress' : 'Up next'}
                    </span>
                  </div>
                  <p className="text-xs text-[#77717D] mt-1">
                    {topic.description} · {topic.estimatedMinutes} mins
                    {prog?.bestQuizScore ? ` · Best quiz: ${prog.bestQuizScore}%` : ''}
                  </p>
                  <p className="text-xs text-[#77717D] mt-2">
                    {topic.resourceSummary} · {topic.offlineSizeKb} KB offline
                    {prog?.confidence && prog.confidence !== 'unset' ? ` · Confidence: ${CONFIDENCE_LABELS[prog.confidence]}` : ''}
                  </p>

                  <div className="flex flex-wrap gap-2 mt-4">
                    <button
                      type="button"
                      onClick={() => openTopicModal(topic, 'quiz')}
                      className="px-4 py-2 rounded-xl bg-[#4B0B78] hover:bg-[#2D0648] text-white text-xs font-semibold transition-colors"
                    >
                      Take Practice Quiz
                    </button>
                    <button
                      type="button"
                      onClick={() => openTopicModal(topic, 'notes')}
                      className="px-4 py-2 rounded-xl bg-[#F1EAF6] hover:bg-[#E7DBF1] text-[#4B0B78] text-xs font-semibold transition-colors"
                    >
                      Read Notes
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('help', 'main')}
                      className="px-3.5 py-2 rounded-xl border border-[#E8E5EA] text-[#242126] hover:bg-[#F5F4F6] text-xs font-semibold transition-colors"
                    >
                      Get Help
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleOfflineSave(topic)}
                      className="px-3 py-2 rounded-xl text-xs font-semibold text-[#77717D] hover:text-[#4B0B78] inline-flex items-center gap-1"
                    >
                      {isSavedOffline ? (
                        <>
                          <BookmarkCheck className="w-3.5 h-3.5 text-[#31966A]" /> Saved offline
                        </>
                      ) : (
                        <>
                          <Download className="w-3.5 h-3.5" /> Save offline
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Topic Reader / Practice Quiz Modal */}
      {openTopic && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-2xl max-h-[88vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-[#4B0B78]">
                  {openTopic.subject} · {openTopic.moduleName}
                </div>
                <h2 className="text-xl font-extrabold text-[#2D0648] mt-0.5">{openTopic.topicTitle}</h2>
              </div>
              <button
                type="button"
                onClick={() => setOpenTopic(null)}
                className="px-3 py-1.5 rounded-lg bg-[#F5F4F6] text-xs font-semibold text-[#242126]"
              >
                Close
              </button>
            </div>

            <div className="flex gap-2 p-1 rounded-xl bg-[#F5F4F6]">
              <button
                type="button"
                onClick={() => setMode('notes')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  mode === 'notes' ? 'bg-white text-[#4B0B78]' : 'text-[#77717D]'
                }`}
              >
                Study Notes ({openTopic.offlineSizeKb} KB)
              </button>
              <button
                type="button"
                onClick={() => setMode('quiz')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  mode === 'quiz' ? 'bg-white text-[#4B0B78]' : 'text-[#77717D]'
                }`}
              >
                Practice Quiz ({openTopic.quiz.length} Qs)
              </button>
            </div>

            {mode === 'notes' ? (
              <div className="space-y-4">
                <ul className="space-y-3">
                  {openTopic.notesContent.map((point, idx) => (
                    <li key={idx} className="text-sm text-[#242126] leading-relaxed flex gap-3">
                      <span className="font-mono text-xs text-[#4B0B78] font-semibold mt-0.5">{idx + 1}.</span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-4 border-t border-[#E8E5EA] space-y-2.5">
                  <div className="text-xs font-bold text-[#242126]">
                    Confidence check-in: How confident do you feel about {openTopic.topicTitle}?
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(['still_confused', 'need_practice', 'getting_better', 'confident', 'mastered'] as ConfidenceLevel[]).map(
                      (c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setConfidence(c)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            confidence === c
                              ? 'bg-[#4B0B78] text-white border-[#4B0B78]'
                              : 'bg-white border-[#E8E5EA] text-[#242126]'
                          }`}
                        >
                          {CONFIDENCE_LABELS[c]}
                        </button>
                      ),
                    )}
                  </div>
                  <p className="text-[11px] text-[#77717D]">
                    Confidence is tracked alongside quiz scores — it never replaces measured mastery.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => markTopicStatus(openTopic, 'completed', confidence)}
                    className="flex-1 min-h-[44px] rounded-xl bg-[#31966A] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Mark Complete
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('quiz')}
                    className="flex-1 min-h-[44px] rounded-xl bg-[#4B0B78] text-white text-xs font-semibold"
                  >
                    Start Practice Quiz
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {openTopic.quiz.map((qItem, qi) => (
                  <div key={qi} className="space-y-2.5 pb-4 border-b border-[#E8E5EA] last:border-b-0">
                    <div className="text-sm font-bold text-[#242126]">
                      {qi + 1}. {qItem.q}
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {qItem.options.map((opt, oi) => {
                        const selected = answers[qi] === oi;
                        const reveal = submittedScore !== null;
                        const isCorrect = qItem.answerIndex === oi;
                        return (
                          <button
                            key={oi}
                            type="button"
                            disabled={reveal}
                            onClick={() => setAnswers((prev) => ({ ...prev, [qi]: oi }))}
                            className={`text-left px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors ${
                              reveal && isCorrect
                                ? 'bg-[#EAF6EF] border-[#31966A] text-[#242126]'
                                : reveal && selected && !isCorrect
                                  ? 'bg-[#FDF2F2] border-[#DC2626] text-[#7F1D1D]'
                                  : selected
                                    ? 'bg-[#F1EAF6] border-[#4B0B78] text-[#2D0648] font-semibold'
                                    : 'bg-white border-[#E8E5EA] text-[#242126] hover:border-[#4B0B78]/40'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {submittedScore !== null && (
                      <p className="text-xs text-[#77717D] bg-[#F5F4F6] rounded-lg px-3 py-2">
                        {qItem.explanation}
                      </p>
                    )}
                  </div>
                ))}

                {submittedScore === null ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      {(['still_confused', 'need_practice', 'getting_better', 'confident'] as ConfidenceLevel[]).map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setConfidence(c)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                            confidence === c ? 'bg-[#F1EAF6] border-[#4B0B78] text-[#4B0B78]' : 'border-[#E8E5EA] text-[#77717D]'
                          }`}
                        >
                          {CONFIDENCE_LABELS[c]}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      disabled={Object.keys(answers).length < openTopic.quiz.length}
                      onClick={handleSubmitQuiz}
                      className="w-full min-h-[46px] rounded-xl bg-[#4B0B78] text-white text-sm font-semibold disabled:opacity-50"
                    >
                      Submit Quiz &amp; Save Score
                    </button>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-[#F1EAF6] p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-extrabold text-[#2D0648] tabular-nums">
                        Score: {submittedScore.score}/{submittedScore.total} ({submittedScore.pct}%)
                      </div>
                      <p className="text-xs text-[#77717D] mt-0.5">
                        {submittedScore.pct >= 70
                          ? 'Saved as completed in your progress tracker.'
                          : 'Saved as in progress — try reviewing notes or asking Quick Help.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOpenTopic(null)}
                      className="px-4 py-2 rounded-xl bg-[#4B0B78] text-white text-xs font-semibold shrink-0"
                    >
                      Done
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
