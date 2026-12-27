import React, { useMemo, useState } from 'react';
import {
  Building2,
  CreditCard,
  Flag,
  Play,
  Search,
  Star,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { Avatar, DemoNote, SubPageHeader, VerifiedLabel } from '../components/ui';
import { createAtomicBooking, makeSlotKey, submitSafetyReport } from '../lib/db';
import { formatNaira, todayLagosIso } from '../lib/utils';
import type { TutorProfileDoc } from '../shared/types';

export function TutorsView() {
  const {
    tutors,
    subView,
    selectedTutorId,
    navigate,
    goBack,
    firebaseUser,
    userDoc,
    studentProfile,
    refreshAllData,
    showToast,
  } = useStudy();

  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('All subjects');
  const [expertCategory, setExpertCategory] = useState('All');

  // Booking form state
  const [duration, setDuration] = useState<30 | 60>(30);
  const [bookingDate, setBookingDate] = useState(todayLagosIso());
  const [bookingTime, setBookingTime] = useState('16:30');
  const [topicNotes, setTopicNotes] = useState('');
  const [applyCredits, setApplyCredits] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<'debit_card_sandbox' | 'bank_transfer_sandbox'>('debit_card_sandbox');
  const [bookingBusy, setBookingBusy] = useState(false);

  const selectedTutor: TutorProfileDoc | undefined = useMemo(
    () => tutors.find((t) => t.id === selectedTutorId) || tutors[0],
    [tutors, selectedTutorId],
  );

  // EXPERT SESSIONS (PDF Page 3)
  if (subView === 'experts') {
    const experts = tutors.filter((t) => t.tutorType === 'expert');
    const filtered = experts.filter((e) => expertCategory === 'All' || e.category === expertCategory);
    return (
      <div className="min-h-screen bg-[#FFFDFC]">
        <SubPageHeader title="Expert Sessions" onBack={() => navigate('help', 'tutors')} />
        <div className="max-w-4xl mx-auto px-4 lg:px-8 py-6 space-y-5">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2D0648] tracking-tight">
              Learn from experienced minds.
            </h2>
            <p className="text-sm text-[#77717D] mt-1">
              Focused 1-on-1 and small-group sessions with specialist lecturers and industry mentors.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {['All', 'Exam Prep', 'Coding', 'Career'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setExpertCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  expertCategory === cat ? 'bg-[#4B0B78] text-white' : 'bg-white border border-[#E8E5EA] text-[#242126]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {filtered.map((ex) => (
              <div key={ex.id} className="bg-white border border-[#E8E5EA] rounded-2xl p-5 flex flex-col gap-4">
                <div className="flex items-start gap-3.5">
                  <Avatar name={ex.name} size="lg" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-[#242126]">{ex.name}</h3>
                      {ex.isVerified && <VerifiedLabel compact />}
                    </div>
                    <p className="text-xs text-[#77717D] mt-0.5">{ex.title}</p>
                    {ex.isDemo && <DemoNote label="Demo specialist profile" />}
                  </div>
                </div>
                <p className="text-sm text-[#77717D] leading-relaxed flex-1">{ex.bio}</p>
                <div className="pt-3 border-t border-[#E8E5EA] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-base font-extrabold text-[#2D0648] tabular-nums">
                      {formatNaira(ex.pricePer30Min)} / 45 min
                    </div>
                    <div className="text-xs text-[#77717D]">{ex.availabilityLabel || 'Flexible schedule'}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('help', 'book_session', { tutorId: ex.id })}
                    className="px-5 py-2.5 rounded-xl bg-[#4B0B78] hover:bg-[#2D0648] text-white text-xs font-semibold transition-colors"
                  >
                    Book
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // TUTOR PROFILE (PDF Page 6)
  if (subView === 'tutor_profile' && selectedTutor) {
    return (
      <div className="min-h-screen bg-[#FFFDFC] pb-24">
        <SubPageHeader
          title="Tutor Profile"
          onBack={goBack}
          rightAction={
            <button
              type="button"
              aria-label="Report tutor profile"
              onClick={async () => {
                if (!firebaseUser) return;
                await submitSafetyReport(firebaseUser.uid, 'tutor', selectedTutor.id, 'Profile review request', 'Flagged from Tutor Profile screen.');
                showToast('Report submitted to moderators.', 'info');
              }}
              className="w-10 h-10 rounded-full bg-[#F5F4F6] flex items-center justify-center text-[#77717D] hover:text-[#DC2626]"
            >
              <Flag className="w-4 h-4" />
            </button>
          }
        />

        <div className="max-w-3xl mx-auto px-4 lg:px-8 py-6 space-y-6">
          <div className="flex items-start gap-4">
            <Avatar name={selectedTutor.name} size="xl" />
            <div className="min-w-0">
              <h2 className="text-2xl font-extrabold text-[#2D0648]">{selectedTutor.name}</h2>
              <p className="text-sm text-[#77717D] mt-0.5">{selectedTutor.title}</p>
              <p className="text-xs text-[#77717D]">{selectedTutor.institution}</p>
              <div className="flex flex-wrap items-center gap-3 mt-2">
                {selectedTutor.isVerified && <VerifiedLabel />}
                {selectedTutor.isDemo && <DemoNote label="Demonstration account" />}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white border border-[#E8E5EA] rounded-2xl p-3.5 text-center">
              <div className="text-lg font-extrabold text-[#2D0648] tabular-nums inline-flex items-center gap-1">
                <Star className="w-4 h-4 fill-[#4B0B78] text-[#4B0B78]" />
                {selectedTutor.rating.toFixed(1)}
              </div>
              <div className="text-xs text-[#77717D]">Rating</div>
            </div>
            <div className="bg-white border border-[#E8E5EA] rounded-2xl p-3.5 text-center">
              <div className="text-lg font-extrabold text-[#2D0648] tabular-nums">{selectedTutor.sessionsCount}</div>
              <div className="text-xs text-[#77717D]">Sessions</div>
            </div>
            <div className="bg-white border border-[#E8E5EA] rounded-2xl p-3.5 text-center">
              <div className="text-lg font-extrabold text-[#2D0648] tabular-nums">{formatNaira(selectedTutor.pricePer30Min)}</div>
              <div className="text-xs text-[#77717D]">30 mins</div>
            </div>
          </div>

          {selectedTutor.voiceIntroDuration && (
            <button
              type="button"
              onClick={() => showToast('Low-data voice intro preview played (audio clip uploaded on live profiles).', 'info')}
              className="w-full rounded-2xl bg-[#F1EAF6] p-4 flex items-center gap-3.5 text-left"
            >
              <span className="w-11 h-11 rounded-full bg-[#4B0B78] text-white flex items-center justify-center shrink-0">
                <Play className="w-4 h-4 ml-0.5" />
              </span>
              <div>
                <div className="text-sm font-bold text-[#2D0648]">Listen to {selectedTutor.name.split(' ')[0]}&apos;s intro</div>
                <div className="text-xs text-[#77717D] tabular-nums">
                  {selectedTutor.voiceIntroDuration} voice note · Low data ({selectedTutor.voiceIntroSizeKb || 160} KB)
                </div>
              </div>
            </button>
          )}

          <div>
            <h3 className="text-base font-bold text-[#242126] mb-2">About &amp; teaching style</h3>
            <p className="text-sm text-[#77717D] leading-relaxed">{selectedTutor.bio}</p>
            <p className="text-xs text-[#4B0B78] font-medium mt-3">
              {(selectedTutor.tags || selectedTutor.subjects).join(' · ')}
            </p>
          </div>

          <div>
            <h3 className="text-base font-bold text-[#242126] mb-2.5">Next available slots</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {selectedTutor.availableSlots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => navigate('help', 'book_session', { tutorId: selectedTutor.id })}
                  className="min-h-[44px] rounded-xl border border-[#E8E5EA] hover:border-[#4B0B78] bg-white text-xs font-semibold text-[#242126] transition-colors"
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('help', 'book_session', { tutorId: selectedTutor.id })}
            className="w-full min-h-[50px] rounded-xl bg-[#4B0B78] hover:bg-[#2D0648] text-white text-sm font-semibold transition-colors"
          >
            Book Session · {formatNaira(selectedTutor.pricePer30Min)} / 30 min
          </button>
        </div>
      </div>
    );
  }

  // BOOK SESSION (PDF Page 5)
  if (subView === 'book_session' && selectedTutor) {
    const fee = duration === 30 ? selectedTutor.pricePer30Min : selectedTutor.pricePer60Min;
    const availCredits = studentProfile?.creditsBalance ?? 0;
    const creditsToApply = applyCredits ? Math.min(availCredits, 20) : 0;
    const discountNgn = Math.min(fee, creditsToApply * 10);
    const totalNgn = Math.max(0, fee - discountNgn);

    const handleConfirmBooking = async () => {
      if (!firebaseUser) return;
      setBookingBusy(true);
      try {
        // 1. Server-side sandbox payment check (no raw card details handled)
        const payRes = await fetch('/api/payments/sandbox', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            purpose: selectedTutor.tutorType === 'expert' ? 'expert_session' : 'tutor_booking',
            subtotalNgn: fee,
            creditsToUse: creditsToApply,
            method: paymentMethod,
          }),
        });
        const payData = await payRes.json();
        if (!payRes.ok) {
          showToast(payData.error || 'Payment check failed.', 'error');
          return;
        }

        const slotKey = makeSlotKey(selectedTutor.id, bookingDate, bookingTime);
        await createAtomicBooking(
          firebaseUser.uid,
          {
            studentName: userDoc?.displayName || firebaseUser.displayName || 'Student',
            tutorId: selectedTutor.id,
            tutorOwnerId: selectedTutor.ownerId,
            tutorName: selectedTutor.name,
            tutorType: selectedTutor.tutorType,
            subject: selectedTutor.subjects[0] || 'General',
            topicNotes: topicNotes.trim().slice(0, 500),
            date: bookingDate,
            time: bookingTime,
            durationMinutes: duration,
            slotKey,
            sessionFeeNgn: fee,
            creditsUsed: payData.creditsUsed,
            creditDiscountNgn: payData.creditDiscountNgn,
            totalNgn: payData.totalNgn,
            paymentMethod,
          },
          payData.reference,
          availCredits,
        );
        await refreshAllData();
        showToast(`Booking confirmed (Sandbox Ref: ${payData.reference}).`, 'success');
        navigate('home', 'main');
      } catch (err) {
        if (err instanceof Error && err.message === 'SLOT_ALREADY_BOOKED') {
          showToast('That tutor slot is already booked. Please pick another time.', 'error');
        } else if (selectedTutor.id.startsWith('preview-')) {
          showToast('Demo tutors must be seeded by an admin before live bookings can lock slots.', 'info');
        } else {
          showToast('Could not complete booking. Please try again.', 'error');
        }
      } finally {
        setBookingBusy(false);
      }
    };

    return (
      <div className="min-h-screen bg-[#FFFDFC] pb-20">
        <SubPageHeader title="Book Session" onBack={goBack} />
        <div className="max-w-xl mx-auto px-4 py-6 space-y-5">
          <div className="bg-white border border-[#E8E5EA] rounded-2xl p-4 flex items-center gap-3.5">
            <Avatar name={selectedTutor.name} size="md" />
            <div>
              <div className="text-sm font-bold text-[#242126]">{selectedTutor.name}</div>
              <div className="text-xs text-[#77717D]">{selectedTutor.subjects.join(', ')}</div>
            </div>
          </div>

          <div>
            <span className="text-sm font-bold text-[#242126] mb-2 block">Select duration</span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDuration(30)}
                className={`min-h-[48px] rounded-xl border text-xs font-bold tabular-nums transition-colors ${
                  duration === 30 ? 'border-[#4B0B78] bg-[#F1EAF6]/60 text-[#4B0B78]' : 'border-[#E8E5EA] bg-white text-[#242126]'
                }`}
              >
                30 mins · {formatNaira(selectedTutor.pricePer30Min)}
              </button>
              <button
                type="button"
                onClick={() => setDuration(60)}
                className={`min-h-[48px] rounded-xl border text-xs font-bold tabular-nums transition-colors ${
                  duration === 60 ? 'border-[#4B0B78] bg-[#F1EAF6]/60 text-[#4B0B78]' : 'border-[#E8E5EA] bg-white text-[#242126]'
                }`}
              >
                60 mins · {formatNaira(selectedTutor.pricePer60Min)}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-bold text-[#242126] mb-1.5 block">Date</span>
              <input
                type="date"
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-[#E8E5EA] bg-white text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-[#242126] mb-1.5 block">Time (WAT)</span>
              <input
                type="time"
                value={bookingTime}
                onChange={(e) => setBookingTime(e.target.value)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-[#E8E5EA] bg-white text-sm"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-bold text-[#242126] mb-1.5 block">What would you like to cover?</span>
            <textarea
              rows={3}
              value={topicNotes}
              onChange={(e) => setTopicNotes(e.target.value)}
              placeholder="e.g. Simultaneous equations word problems from MTH 201..."
              className="w-full p-3.5 rounded-xl border border-[#E8E5EA] bg-white text-sm resize-none"
            />
          </label>

          {availCredits > 0 && (
            <button
              type="button"
              onClick={() => setApplyCredits((v) => !v)}
              className="w-full rounded-2xl bg-[#F1EAF6] p-4 flex items-center justify-between gap-3 text-left"
            >
              <div>
                <div className="text-sm font-bold text-[#2D0648]">Apply SkillSwap credits</div>
                <div className="text-xs text-[#77717D] tabular-nums">
                  Use {Math.min(availCredits, 20)} of {availCredits} credits (−{formatNaira(Math.min(availCredits, 20) * 10)})
                </div>
              </div>
              <div
                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  applyCredits ? 'border-[#4B0B78] bg-[#4B0B78]' : 'border-[#77717D]'
                }`}
              >
                {applyCredits && <span className="w-2 h-2 rounded-full bg-white" />}
              </div>
            </button>
          )}

          <div className="space-y-2.5">
            <span className="text-sm font-bold text-[#242126] block">Payment method (Simulated Sandbox)</span>
            <button
              type="button"
              onClick={() => setPaymentMethod('debit_card_sandbox')}
              className={`w-full min-h-[50px] px-4 rounded-xl border flex items-center gap-3 text-left text-sm font-medium ${
                paymentMethod === 'debit_card_sandbox' ? 'border-[#4B0B78] bg-[#F1EAF6]/40 text-[#2D0648]' : 'border-[#E8E5EA] bg-white'
              }`}
            >
              <CreditCard className="w-4 h-4 text-[#4B0B78]" />
              <span className="flex-1">Debit Card (Verve / Mastercard / Visa — Sandbox)</span>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('bank_transfer_sandbox')}
              className={`w-full min-h-[50px] px-4 rounded-xl border flex items-center gap-3 text-left text-sm font-medium ${
                paymentMethod === 'bank_transfer_sandbox' ? 'border-[#4B0B78] bg-[#F1EAF6]/40 text-[#2D0648]' : 'border-[#E8E5EA] bg-white'
              }`}
            >
              <Building2 className="w-4 h-4 text-[#4B0B78]" />
              <span className="flex-1">Bank Transfer / Pay with Transfer (Sandbox)</span>
            </button>
            <p className="text-[11px] text-[#77717D]">
              Sandbox mode: No real money is charged and no card details are collected or stored.
            </p>
          </div>

          <div className="bg-white border border-[#E8E5EA] rounded-2xl p-4 space-y-2 text-sm tabular-nums">
            <div className="flex justify-between">
              <span className="text-[#77717D]">Session fee</span>
              <span className="font-semibold text-[#242126]">{formatNaira(fee)}</span>
            </div>
            {discountNgn > 0 && (
              <div className="flex justify-between text-[#31966A]">
                <span>Learning credits discount</span>
                <span className="font-semibold">−{formatNaira(discountNgn)}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-[#E8E5EA] text-base font-extrabold text-[#2D0648]">
              <span>Total (Sandbox)</span>
              <span>{formatNaira(totalNgn)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={bookingBusy}
            onClick={handleConfirmBooking}
            className="w-full min-h-[50px] rounded-xl bg-[#4B0B78] hover:bg-[#2D0648] text-white text-sm font-semibold transition-colors disabled:opacity-60"
          >
            {bookingBusy ? 'Confirming slot...' : `Confirm Sandbox Booking · ${formatNaira(totalNgn)}`}
          </button>
        </div>
      </div>
    );
  }

  // FIND A TUTOR (PDF Page 10)
  const peerTutors = tutors.filter((t) => t.tutorType === 'peer_tutor');
  const filteredTutors = peerTutors.filter((t) => {
    const matchSubject = subjectFilter === 'All subjects' || t.subjects.includes(subjectFilter);
    const q = search.trim().toLowerCase();
    const matchQuery =
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.subjects.some((s) => s.toLowerCase().includes(q)) ||
      t.bio.toLowerCase().includes(q);
    return matchSubject && matchQuery;
  });

  return (
    <div className="min-h-screen bg-[#FFFDFC]">
      <SubPageHeader title="Find a Tutor" onBack={() => navigate('help', 'main')} />
      <div className="max-w-5xl mx-auto px-4 lg:px-8 py-6 space-y-5">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2D0648] tracking-tight">Find the right tutor.</h2>
          <p className="text-sm text-[#77717D] mt-1">
            Personalised support from verified peers and graduates who understand your subject.
          </p>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#77717D] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search subject, tutor name, or exam (JAMB, WAEC, MTH 201)"
            className="w-full min-h-[46px] pl-11 pr-4 rounded-xl border border-[#E8E5EA] bg-[#F5F4F6]/60 text-sm focus:bg-white focus:border-[#4B0B78]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {['All subjects', 'Mathematics', 'Chemistry', 'Computer Science', 'Physics'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSubjectFilter(s)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                subjectFilter === s ? 'bg-[#4B0B78] text-white' : 'bg-white border border-[#E8E5EA] text-[#242126]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {filteredTutors.map((t) => (
            <div key={t.id} className="bg-white border border-[#E8E5EA] rounded-2xl p-5 flex flex-col gap-3.5">
              <div className="flex items-start gap-3.5">
                <Avatar name={t.name} size="lg" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-[#242126] truncate">{t.name}</h3>
                    {t.isVerified && <VerifiedLabel compact />}
                  </div>
                  <p className="text-xs text-[#77717D] mt-0.5">{t.title}</p>
                  {t.isDemo && <DemoNote label="Demo tutor" />}
                </div>
              </div>
              <p className="text-sm text-[#77717D] leading-relaxed flex-1">{t.bio}</p>
              <div className="text-xs text-[#77717D] tabular-nums">
                <span className="font-bold text-[#242126]">★ {t.rating.toFixed(1)}</span> ({t.sessionsCount} sessions) · {t.availabilityLabel || 'Available'}
              </div>
              <div className="pt-3 border-t border-[#E8E5EA] flex items-center justify-between gap-3">
                <span className="text-base font-extrabold text-[#2D0648] tabular-nums">
                  {formatNaira(t.pricePer30Min)} / 30 min
                </span>
                <button
                  type="button"
                  onClick={() => navigate('help', 'tutor_profile', { tutorId: t.id })}
                  className="px-4 py-2 rounded-xl bg-[#4B0B78] hover:bg-[#2D0648] text-white text-xs font-semibold transition-colors"
                >
                  View Profile
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => navigate('help', 'experts')}
          className="w-full rounded-2xl bg-[#F1EAF6] hover:bg-[#E7DBF1] p-5 flex items-center justify-between gap-4 text-left transition-colors"
        >
          <div>
            <div className="text-xs font-semibold text-[#4B0B78]">Advanced Support</div>
            <div className="text-base font-extrabold text-[#2D0648] mt-0.5">Explore Expert Sessions</div>
            <div className="text-xs text-[#77717D]">Book 1-on-1 university lecturers &amp; exam specialists</div>
          </div>
          <span className="text-[#4B0B78] text-lg font-bold">→</span>
        </button>
      </div>
    </div>
  );
}
