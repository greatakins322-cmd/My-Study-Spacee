import React, { useRef, useState } from 'react';
import {
  Bookmark,
  ChevronRight,
  History,
  ImagePlus,
  Mic,
  Star,
  Zap,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { Avatar, DemoNote, SubPageHeader } from '../components/ui';
import { createQuickHelpRequest, updateQuickHelpItem } from '../lib/db';
import { formatNaira } from '../lib/utils';
import { SUBJECT_LIST } from '../shared/catalog';
import type { SupportFormat } from '../shared/types';

const FORMAT_OPTIONS: Array<{ id: SupportFormat; label: string }> = [
  { id: 'step_by_step', label: 'Step-by-step' },
  { id: 'short_explanation', label: 'Short explanation' },
  { id: 'hint_only', label: 'Hint only' },
  { id: 'practice_question', label: 'Practice question' },
];

export function HelpScreen() {
  const {
    firebaseUser,
    studentProfile,
    pricing,
    tutors,
    quickHelp,
    freeQuickHelpUsedThisMonth,
    subView,
    navigate,
    goBack,
    refreshAllData,
    showToast,
  } = useStudy();

  const [subject, setSubject] = useState(studentProfile?.subjects?.[0] || SUBJECT_LIST[0]);
  const [topic, setTopic] = useState('Linear Equations');
  const [question, setQuestion] = useState('');
  const [supportType, setSupportType] = useState<SupportFormat>('step_by_step');
  const [attachmentLabel, setAttachmentLabel] = useState('');
  const [imageBase64, setImageBase64] = useState<string | undefined>();
  const [imageMimeType, setImageMimeType] = useState<'image/png' | 'image/jpeg' | 'image/webp' | undefined>();
  const [voiceDurationSec, setVoiceDurationSec] = useState(0);
  const [recording, setRecording] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastAnswer, setLastAnswer] = useState<{ id: string; text: string; source: string } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);

  const isFree = !freeQuickHelpUsedThisMonth;
  const priceNgn = isFree ? 0 : pricing.quickHelpBaseNgn;

  if (subView === 'help_history') {
    return (
      <div className="min-h-screen bg-[#FFFDFC]">
        <SubPageHeader title="Quick Help History" onBack={goBack} />
        <div className="max-w-3xl mx-auto px-4 lg:px-8 py-5 space-y-3">
          {quickHelp.length === 0 ? (
            <div className="bg-white border border-[#E8E5EA] rounded-2xl p-6 text-sm text-[#77717D] text-center">
              You haven&apos;t sent any Quick Help questions yet.
            </div>
          ) : (
            quickHelp.map((item) => (
              <div key={item.id} className="bg-white border border-[#E8E5EA] rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[#4B0B78]">
                      {item.subject} · {item.topic}
                    </div>
                    <div className="text-sm font-bold text-[#242126] mt-0.5">{item.question}</div>
                  </div>
                  <span className="text-xs font-semibold text-[#31966A] capitalize shrink-0">{item.status}</span>
                </div>
                {item.responseText && (
                  <div className="rounded-xl bg-[#F5F4F6] p-3.5 text-sm text-[#242126] whitespace-pre-wrap leading-relaxed">
                    <div className="text-[11px] font-bold text-[#4B0B78] mb-1">
                      {item.responseSource === 'human_tutor' ? 'Human Tutor Response' : 'AI-Assisted Guidance (not a human tutor)'}
                    </div>
                    {item.responseText}
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#77717D]">
                  <span className="tabular-nums">
                    {item.usedFreeMonthly ? 'Free monthly starter' : `${formatNaira(item.priceNgn)} (sandbox)`}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={async () => {
                        await updateQuickHelpItem(item.id, { saved: !item.saved });
                        await refreshAllData();
                        showToast(item.saved ? 'Removed from saved.' : 'Saved explanation offline.', 'info');
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-[#4B0B78]"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      {item.saved ? 'Saved' : 'Save'}
                    </button>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          aria-label={`Rate ${star} stars`}
                          onClick={async () => {
                            await updateQuickHelpItem(item.id, { rating: star });
                            await refreshAllData();
                            showToast(`Rated ${star}/5.`, 'success');
                          }}
                          className="p-0.5"
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              (item.rating || 0) >= star ? 'fill-[#4B0B78] text-[#4B0B78]' : 'text-[#E8E5EA]'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_000_000) {
      showToast('Please choose an image under 1 MB for low-data upload.', 'error');
      return;
    }
    const mime = file.type as 'image/png' | 'image/jpeg' | 'image/webp';
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(mime)) {
      showToast('Supported formats: PNG, JPG, or WebP.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.split(',')[1];
      setImageBase64(base64);
      setImageMimeType(mime);
      setAttachmentLabel(`${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`);
    };
    reader.readAsDataURL(file);
  };

  const toggleVoiceNote = () => {
    if (recording) {
      setRecording(false);
      if (timerRef.current) window.clearInterval(timerRef.current);
      showToast(`Voice note marker attached (${voiceDurationSec}s).`, 'info');
      return;
    }
    setVoiceDurationSec(0);
    setRecording(true);
    timerRef.current = window.setInterval(() => {
      setVoiceDurationSec((s) => (s >= 60 ? 60 : s + 1));
    }, 1000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    if (question.trim().length < 5) {
      showToast('Please describe where you got stuck (at least 5 characters).', 'error');
      return;
    }
    setSubmitting(true);
    setLastAnswer(null);
    try {
      const reqId = await createQuickHelpRequest(firebaseUser.uid, {
        subject,
        topic: topic.trim() || 'General',
        question: question.trim().slice(0, 1500),
        supportType,
        status: 'submitted',
        priceNgn,
        usedFreeMonthly: isFree,
        responseSource: 'none',
        saved: false,
        attachmentLabel,
        voiceNoteDurationSec: voiceDurationSec,
      });

      // Request AI-assisted learning guidance (clearly labeled separately from human tutors)
      const res = await fetch('/api/ai/quick-help', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          topic: topic.trim() || 'General',
          question: question.trim(),
          supportType,
          level: studentProfile?.level,
          imageBase64,
          imageMimeType,
        }),
      });
      const data = await res.json();
      if (res.ok && data.guidance) {
        await updateQuickHelpItem(reqId, {
          status: 'answered',
          responseText: String(data.guidance).slice(0, 4000),
          responseSource: 'ai_guidance',
          responderName: 'Study Assistant (AI Guidance)',
        });
        setLastAnswer({ id: reqId, text: data.guidance, source: 'Study Assistant (AI Guidance)' });
        showToast('Guidance ready and saved to your Quick Help history.', 'success');
      } else {
        await updateQuickHelpItem(reqId, { status: 'waiting' });
        showToast(data.error || 'Question saved as waiting for a helper.', 'info');
      }

      setQuestion('');
      setAttachmentLabel('');
      setImageBase64(undefined);
      setImageMimeType(undefined);
      setVoiceDurationSec(0);
      await refreshAllData();
    } catch {
      showToast('Could not submit your Quick Help request. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 lg:px-8 py-5 lg:py-8 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2D0648] tracking-tight">
            What do you need help with?
          </h1>
          <p className="text-sm text-[#77717D] mt-1">
            Ask your question and get guidance focused on understanding the steps.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('help', 'help_history')}
          className="px-3.5 py-2 rounded-xl border border-[#E8E5EA] bg-white hover:bg-[#F1EAF6] text-xs font-semibold text-[#242126] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <History className="w-4 h-4 text-[#4B0B78]" />
          History ({quickHelp.length})
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Quick Help Form (PDF Page 9) */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl bg-[#F1EAF6] px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#2D0648]">
              <Zap className="w-4 h-4 text-[#4B0B78]" />
              Quick Help
            </div>
            <span className="text-xs font-bold text-[#31966A] tabular-nums">
              {isFree ? 'Free monthly starter' : `From ${formatNaira(priceNgn)} / 15 min`}
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-bold text-[#242126] mb-1.5 block">Subject</span>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E8E5EA] bg-white text-sm"
              >
                {SUBJECT_LIST.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-bold text-[#242126] mb-1.5 block">Topic</span>
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Linear Equations"
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E8E5EA] bg-white text-sm"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-bold text-[#242126] mb-1.5 block">Your question</span>
            <textarea
              rows={4}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Explain where you got stuck, e.g. I can't simplify 3(2x − 4) = 5x + 2..."
              className="w-full p-4 rounded-xl border border-[#E8E5EA] bg-white text-sm resize-none focus:border-[#4B0B78]"
            />
          </label>

          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImagePick} className="hidden" />
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="min-h-[44px] rounded-xl border border-[#E8E5EA] bg-white hover:bg-[#F5F4F6] text-xs font-semibold text-[#242126] flex items-center justify-center gap-2"
            >
              <ImagePlus className="w-4 h-4 text-[#4B0B78]" />
              {attachmentLabel ? 'Change image' : 'Upload image'}
            </button>
            <button
              type="button"
              onClick={toggleVoiceNote}
              className={`min-h-[44px] rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                recording
                  ? 'border-[#4B0B78] bg-[#F1EAF6] text-[#4B0B78]'
                  : 'border-[#E8E5EA] bg-white hover:bg-[#F5F4F6] text-[#242126]'
              }`}
            >
              <Mic className="w-4 h-4 text-[#4B0B78]" />
              {recording ? `Stop (${voiceDurationSec}s)` : voiceDurationSec > 0 ? `Voice (${voiceDurationSec}s)` : 'Voice note'}
            </button>
          </div>
          {attachmentLabel && (
            <p className="text-xs text-[#31966A]">Attached: {attachmentLabel}</p>
          )}

          <div>
            <span className="text-xs font-bold text-[#242126] mb-2 block">What kind of support do you need?</span>
            <div className="grid grid-cols-2 gap-2">
              {FORMAT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSupportType(opt.id)}
                  className={`min-h-[42px] px-3 rounded-xl border text-xs font-semibold transition-colors ${
                    supportType === opt.id
                      ? 'bg-[#4B0B78] border-[#4B0B78] text-white'
                      : 'bg-white border-[#E8E5EA] text-[#242126] hover:border-[#4B0B78]/40'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E8E5EA] bg-[#F5F4F6]/60 px-4 py-3 text-xs text-[#77717D]">
            Quick Help is built to help you understand the steps behind your problem, not just copy answers. AI-assisted responses are clearly labelled separately from human tutor replies.
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] rounded-xl bg-[#4B0B78] hover:bg-[#2D0648] text-white text-sm font-semibold transition-colors disabled:opacity-60"
          >
            {submitting
              ? 'Preparing step-by-step guidance...'
              : isFree
                ? 'Send Free Question'
                : `Submit Question · ${formatNaira(priceNgn)} (Preview)`}
          </button>

          {lastAnswer && (
            <div className="bg-white border border-[#4B0B78]/40 rounded-2xl p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#4B0B78]">{lastAnswer.source}</span>
                <button
                  type="button"
                  onClick={async () => {
                    await updateQuickHelpItem(lastAnswer.id, { saved: true });
                    await refreshAllData();
                    showToast('Explanation saved to Quick Help history.', 'success');
                  }}
                  className="text-xs font-semibold text-[#31966A] hover:underline"
                >
                  Save explanation
                </button>
              </div>
              <div className="text-sm text-[#242126] whitespace-pre-wrap leading-relaxed">{lastAnswer.text}</div>
            </div>
          )}
        </form>

        {/* Right: Want a 1-on-1 Tutor? */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#242126]">Want a 1-on-1 tutor?</h2>
              <p className="text-xs text-[#77717D]">Compare tutors by subject and session price.</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('help', 'tutors')}
              className="text-xs font-semibold text-[#4B0B78] hover:underline whitespace-nowrap"
            >
              See all
            </button>
          </div>
          <div className="space-y-2.5">
            {tutors
              .filter((t) => t.tutorType === 'peer_tutor')
              .slice(0, 3)
              .map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => navigate('help', 'tutor_profile', { tutorId: t.id })}
                  className="w-full bg-white border border-[#E8E5EA] hover:border-[#4B0B78]/40 rounded-2xl p-4 flex items-center gap-3.5 text-left transition-colors"
                >
                  <Avatar name={t.name} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-[#242126] truncate">{t.name}</div>
                    <div className="text-xs text-[#77717D] truncate">
                      {t.subjects.join(' & ')} · ★ {t.rating.toFixed(1)}
                    </div>
                    {t.isDemo && <DemoNote label="Demo tutor" />}
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-sm font-extrabold text-[#2D0648]">{formatNaira(t.pricePer30Min)}</div>
                    <div className="text-[11px] text-[#77717D]">30 mins</div>
                  </div>
                </button>
              ))}
          </div>
          <button
            type="button"
            onClick={() => navigate('help', 'tutors')}
            className="w-full min-h-[46px] rounded-xl bg-[#F1EAF6] hover:bg-[#E7DBF1] text-[#4B0B78] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
          >
            Browse All Tutors by Subject
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate('help', 'experts')}
            className="w-full min-h-[46px] rounded-xl border border-[#E8E5EA] bg-white hover:bg-[#F5F4F6] text-[#242126] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            Explore Expert Sessions
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
