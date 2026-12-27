import React, { useState } from 'react';
import {
  Bell,
  Bookmark,
  ChevronRight,
  Coins,
  LogOut,
  Receipt,
  Shield,
  Wifi,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { Avatar, SubPageHeader } from '../components/ui';
import {
  applyAsTutor,
  requestPaymentRefund,
  updateUserPreferences,
} from '../lib/db';
import { formatNaira } from '../lib/utils';
import { SUBJECT_LIST } from '../shared/catalog';

export function ProfileScreen() {
  const {
    goBack,
    navigate,
    userDoc,
    firebaseUser,
    isAdmin,
    studentProfile,
    payments,
    quickHelp,
    logout,
    refreshAllData,
    showToast,
  } = useStudy();

  const [showPayments, setShowPayments] = useState(false);
  const [showTutorApply, setShowTutorApply] = useState(false);
  const [tutorTitle, setTutorTitle] = useState('');
  const [tutorBio, setTutorBio] = useState('');
  const [tutorPrice, setTutorPrice] = useState(1500);
  const [tutorSubjects, setTutorSubjects] = useState<string[]>(['Mathematics']);
  const [applying, setApplying] = useState(false);

  const displayName = userDoc?.displayName || firebaseUser?.displayName || 'Student';
  const savedQuestions = quickHelp.filter((q) => q.saved);

  const togglePref = async (field: 'lowDataMode' | 'notificationsEnabled') => {
    if (!firebaseUser || !userDoc) return;
    await updateUserPreferences(firebaseUser.uid, { [field]: !userDoc[field] });
    await refreshAllData();
    showToast(
      field === 'lowDataMode'
        ? !userDoc.lowDataMode
          ? 'Low-data mode enabled.'
          : 'Standard data mode enabled.'
        : !userDoc.notificationsEnabled
          ? 'Notifications enabled.'
          : 'Notifications paused.',
      'info',
    );
  };

  const handleTutorApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !tutorTitle.trim() || !tutorBio.trim()) return;
    setApplying(true);
    try {
      await applyAsTutor(firebaseUser.uid, {
        name: displayName,
        tutorType: 'peer_tutor',
        title: tutorTitle.trim().slice(0, 140),
        institution: studentProfile?.institution || 'Nigeria',
        bio: tutorBio.trim().slice(0, 600),
        subjects: tutorSubjects,
        pricePer30Min: tutorPrice,
        pricePer60Min: Math.round(tutorPrice * 1.85),
        availabilityLabel: 'Flexible schedule',
        availableSlots: ['Sat, 2:00 PM', 'Sun, 4:00 PM'],
      });
      setShowTutorApply(false);
      setTutorTitle('');
      setTutorBio('');
      showToast('Application submitted. Verification requires administrator approval.', 'success');
    } catch {
      showToast('Could not submit tutor application.', 'error');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDFC] pb-16">
      <SubPageHeader title="Profile & Settings" onBack={goBack} />

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Profile Header (PDF Page 4) */}
        <div className="flex items-center gap-4">
          <Avatar name={displayName} src={userDoc?.photoURL || firebaseUser?.photoURL || undefined} size="xl" />
          <div className="min-w-0">
            <h2 className="text-xl font-extrabold text-[#2D0648] truncate">{displayName}</h2>
            <p className="text-xs text-[#77717D] mt-0.5 truncate">
              {studentProfile?.institution || 'My Study Space'} · {studentProfile?.level || 'Student'}
            </p>
            <p className="text-xs text-[#77717D] truncate">{studentProfile?.course || userDoc?.role}</p>
          </div>
        </div>

        {/* Selected subjects */}
        {studentProfile?.subjects && studentProfile.subjects.length > 0 && (
          <div>
            <div className="text-xs font-bold text-[#242126] mb-2">Selected subjects</div>
            <p className="text-sm text-[#4B0B78] font-medium">{studentProfile.subjects.join(' · ')}</p>
          </div>
        )}

        {/* Account & learning */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-[#77717D] px-1">Account &amp; learning</div>
          <div className="bg-white border border-[#E8E5EA] rounded-2xl divide-y divide-[#E8E5EA] overflow-hidden">
            <button
              type="button"
              onClick={() => navigate('community', 'skillswap')}
              className="w-full px-4 py-3.5 flex items-center justify-between text-sm hover:bg-[#F5F4F6] transition-colors"
            >
              <span className="inline-flex items-center gap-3 font-medium text-[#242126]">
                <Coins className="w-4 h-4 text-[#4B0B78]" /> Learning Credits
              </span>
              <span className="text-xs font-bold text-[#4B0B78] tabular-nums">
                {studentProfile?.creditsBalance ?? 0} credits
              </span>
            </button>
            <button
              type="button"
              onClick={() => navigate('help', 'help_history')}
              className="w-full px-4 py-3.5 flex items-center justify-between text-sm hover:bg-[#F5F4F6] transition-colors"
            >
              <span className="inline-flex items-center gap-3 font-medium text-[#242126]">
                <Bookmark className="w-4 h-4 text-[#4B0B78]" /> Saved Questions
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-[#77717D] tabular-nums">
                {savedQuestions.length} <ChevronRight className="w-4 h-4" />
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowPayments((v) => !v)}
              className="w-full px-4 py-3.5 flex items-center justify-between text-sm hover:bg-[#F5F4F6] transition-colors"
            >
              <span className="inline-flex items-center gap-3 font-medium text-[#242126]">
                <Receipt className="w-4 h-4 text-[#4B0B78]" /> Payment History (Sandbox)
              </span>
              <ChevronRight className="w-4 h-4 text-[#77717D]" />
            </button>
            <button
              type="button"
              onClick={() => setShowTutorApply((v) => !v)}
              className="w-full px-4 py-3.5 flex items-center justify-between text-sm hover:bg-[#F5F4F6] transition-colors"
            >
              <span className="inline-flex items-center gap-3 font-medium text-[#242126]">
                <Shield className="w-4 h-4 text-[#4B0B78]" /> Apply as Peer Tutor
              </span>
              <ChevronRight className="w-4 h-4 text-[#77717D]" />
            </button>
          </div>
        </div>

        {showPayments && (
          <div className="bg-white border border-[#E8E5EA] rounded-2xl p-4 space-y-2.5">
            <div className="text-xs font-bold text-[#2D0648]">Sandbox Receipts &amp; Refund Requests</div>
            {payments.length === 0 ? (
              <p className="text-xs text-[#77717D]">No simulated payment records yet.</p>
            ) : (
              payments.map((p) => (
                <div key={p.id} className="border-t border-[#E8E5EA] pt-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#242126] truncate">{p.description}</div>
                    <div className="text-[#77717D] font-mono">
                      {p.reference} · {p.isSimulated ? 'Simulated' : 'Live'} · {p.status}
                    </div>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <div className="font-bold text-[#2D0648] tabular-nums">{formatNaira(p.totalNgn)}</div>
                    {p.status === 'sandbox_paid' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await requestPaymentRefund(p.id);
                          await refreshAllData();
                          showToast('Refund request logged for review.', 'info');
                        }}
                        className="text-[11px] font-semibold text-[#4B0B78] hover:underline"
                      >
                        Request refund
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {showTutorApply && (
          <form onSubmit={handleTutorApply} className="bg-white border border-[#E8E5EA] rounded-2xl p-4 space-y-3">
            <div className="text-sm font-bold text-[#2D0648]">Peer Tutor Application</div>
            <p className="text-xs text-[#77717D]">
              Verified badges are only awarded after an administrator reviews your application.
            </p>
            <input
              required
              value={tutorTitle}
              onChange={(e) => setTutorTitle(e.target.value)}
              placeholder="Headline, e.g. 300L Electrical Engineering"
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#E8E5EA] text-sm"
            />
            <textarea
              required
              rows={3}
              value={tutorBio}
              onChange={(e) => setTutorBio(e.target.value)}
              placeholder="Briefly describe how you explain tough topics..."
              className="w-full p-3 rounded-xl border border-[#E8E5EA] text-sm resize-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={tutorSubjects[0]}
                onChange={(e) => setTutorSubjects([e.target.value])}
                className="min-h-[42px] px-3 rounded-xl border border-[#E8E5EA] text-sm bg-white"
              >
                {SUBJECT_LIST.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <input
                type="number"
                min={500}
                max={20000}
                step={100}
                value={tutorPrice}
                onChange={(e) => setTutorPrice(Number(e.target.value))}
                className="min-h-[42px] px-3 rounded-xl border border-[#E8E5EA] text-sm tabular-nums"
              />
            </div>
            <button type="submit" disabled={applying} className="w-full min-h-[42px] rounded-xl bg-[#4B0B78] text-white text-xs font-semibold">
              {applying ? 'Submitting...' : 'Submit for Review'}
            </button>
          </form>
        )}

        {/* Safety & preferences */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-[#77717D] px-1">Safety &amp; preferences</div>
          <div className="bg-white border border-[#E8E5EA] rounded-2xl divide-y divide-[#E8E5EA] overflow-hidden">
            <button
              type="button"
              onClick={() => togglePref('notificationsEnabled')}
              className="w-full px-4 py-3.5 flex items-center justify-between text-sm hover:bg-[#F5F4F6]"
            >
              <span className="inline-flex items-center gap-3 font-medium text-[#242126]">
                <Bell className="w-4 h-4 text-[#4B0B78]" /> Notifications
              </span>
              <span className={`text-xs font-bold ${userDoc?.notificationsEnabled ? 'text-[#31966A]' : 'text-[#77717D]'}`}>
                {userDoc?.notificationsEnabled ? 'On' : 'Off'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => togglePref('lowDataMode')}
              className="w-full px-4 py-3.5 flex items-center justify-between text-sm hover:bg-[#F5F4F6]"
            >
              <span className="inline-flex items-center gap-3 font-medium text-[#242126]">
                <Wifi className="w-4 h-4 text-[#4B0B78]" /> Low-Data Mode
              </span>
              <span className={`text-xs font-bold ${userDoc?.lowDataMode ? 'text-[#31966A]' : 'text-[#77717D]'}`}>
                {userDoc?.lowDataMode ? 'On' : 'Off'}
              </span>
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate('home', 'admin')}
                className="w-full px-4 py-3.5 flex items-center justify-between text-sm hover:bg-[#F5F4F6]"
              >
                <span className="inline-flex items-center gap-3 font-bold text-[#4B0B78]">
                  <Shield className="w-4 h-4" /> Administration Console
                </span>
                <ChevronRight className="w-4 h-4 text-[#4B0B78]" />
              </button>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="w-full min-h-[48px] rounded-2xl bg-[#FDF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
