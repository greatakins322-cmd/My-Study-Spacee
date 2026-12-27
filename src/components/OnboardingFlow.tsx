import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  Check,
  GraduationCap,
  HelpCircle,
  TrendingUp,
  Users,
} from 'lucide-react';
import { BrandLogo, SubPageHeader } from './ui';
import { useStudy } from '../context/StudyContext';
import {
  ACADEMIC_LEVELS,
  LEARNING_GOALS,
  NIGERIAN_INSTITUTIONS,
  STUDY_DAYS,
  SUBJECT_LIST,
} from '../shared/catalog';
import { upsertUserOnboarding } from '../lib/db';
import type { UserRole } from '../shared/types';

export function WelcomeScreen() {
  const { signInWithGoogle } = useStudy();
  const [signingIn, setSigningIn] = useState(false);

  const handleAuth = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDFC] flex flex-col">
      <div className="max-w-5xl w-full mx-auto px-5 py-8 lg:py-16 flex-1 flex flex-col lg:grid lg:grid-cols-12 lg:gap-12 lg:items-center justify-between">
        {/* Left / Brand introduction column */}
        <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left">
          <div className="mb-6 lg:mb-8">
            <BrandLogo className="h-24 sm:h-28 lg:h-32 w-auto" />
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-[#2D0648] leading-[1.15] tracking-tight text-balance mb-4">
            Your space to learn, connect and grow.
          </h1>
          <p className="text-base text-[#77717D] max-w-md mb-8 leading-relaxed">
            Find the right explanation, the right person, and the right next step without paying for more support than you need.
          </p>

          <div className="w-full max-w-sm space-y-3 mb-6 lg:mb-0">
            <button
              type="button"
              onClick={handleAuth}
              disabled={signingIn}
              className="w-full min-h-[48px] rounded-xl bg-[#4B0B78] hover:bg-[#2D0648] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              {signingIn ? 'Opening sign-in...' : 'Continue with Google'}
              <ArrowRight className="w-4 h-4" />
            </button>
            <p className="text-xs text-[#77717D] text-center lg:text-left">
              Designed for Nigerian universities, polytechnics, and WAEC/JAMB preparation · Africa/Lagos timezone
            </p>
          </div>
        </div>

        {/* Right / Journey card matching PDF Page 14 */}
        <div className="lg:col-span-6 mt-8 lg:mt-0">
          <div className="rounded-3xl bg-[#F1EAF6]/70 border border-[#E8E5EA] p-6 sm:p-8 space-y-4">
            <p className="text-xs font-semibold text-[#4B0B78] tracking-wide">
              How My Study Space helps
            </p>
            <div className="space-y-3">
              {[
                {
                  icon: <HelpCircle className="w-5 h-5 text-[#4B0B78]" />,
                  bg: 'bg-[#F1EAF6]',
                  title: 'Get help when you need it',
                  desc: 'Quick Help, verified peer tutors, and an AI Study Assistant grounded in your real progress.',
                },
                {
                  icon: <Users className="w-5 h-5 text-[#4B0B78]" />,
                  bg: 'bg-[#F1EAF6]',
                  title: 'Learn with other students',
                  desc: 'Join moderated academic circles and trade skills for learning credits on SkillSwap.',
                },
                {
                  icon: <TrendingUp className="w-5 h-5 text-[#31966A]" />,
                  bg: 'bg-[#EAF6EF]',
                  title: 'Track your progress',
                  desc: 'Smart calendar planning around lectures, diagnostic quizzes, focus timer, and weekly reviews.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="bg-white border border-[#E8E5EA] rounded-2xl p-4 flex items-start gap-4"
                >
                  <div className={`w-10 h-10 rounded-full ${item.bg} flex items-center justify-center shrink-0`}>
                    {item.icon}
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-[#242126]">{item.title}</h2>
                    <p className="text-xs text-[#77717D] mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="pt-2 border-t border-[#E8E5EA] flex flex-wrap items-center justify-between gap-2 text-xs text-[#77717D]">
              <span>Free starter account · ₦0</span>
              <span>Quick Help from ₦500</span>
              <span>Peer tutors ₦1,500 / 30 min</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function OnboardingWizard({ onComplete }: { onComplete: () => void }) {
  const { firebaseUser, userDoc, studentProfile, refreshAllData, showToast } = useStudy();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  const [role, setRole] = useState<UserRole>(userDoc?.role || 'student');
  const [fullName, setFullName] = useState(userDoc?.displayName || firebaseUser?.displayName || '');
  const [phone, setPhone] = useState(userDoc?.phone || '');
  const [institution, setInstitution] = useState(studentProfile?.institution || NIGERIAN_INSTITUTIONS[0]);
  const [department, setDepartment] = useState(studentProfile?.department || '');
  const [course, setCourse] = useState(studentProfile?.course || '');
  const [level, setLevel] = useState(studentProfile?.level || '200 Level');
  const [semester, setSemester] = useState(studentProfile?.semester || 'First Semester');
  const [subjects, setSubjects] = useState<string[]>(
    studentProfile?.subjects?.length ? studentProfile.subjects : ['Mathematics', 'Chemistry', 'Physics'],
  );
  const [goals, setGoals] = useState<string[]>(
    studentProfile?.goals?.length ? studentProfile.goals : ['Improve academic performance', 'Understand difficult topics'],
  );
  const [challenges, setChallenges] = useState<string[]>(studentProfile?.challenges || []);
  const [challengeInput, setChallengeInput] = useState('');
  const [studyDays, setStudyDays] = useState<string[]>(
    studentProfile?.studyDays?.length ? studentProfile.studyDays : ['Mon', 'Tue', 'Thu', 'Sat'],
  );
  const [studyWindow, setStudyWindow] = useState(studentProfile?.studyWindow || 'Evenings (5:00 PM – 8:00 PM)');
  const [upcomingAssessment, setUpcomingAssessment] = useState(studentProfile?.upcomingAssessment || '');
  const [upcomingAssessmentDate, setUpcomingAssessmentDate] = useState(studentProfile?.upcomingAssessmentDate || '');

  const totalSteps = 5;

  const toggleItem = (list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>, value: string) => {
    setList(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const handleFinish = async () => {
    if (!firebaseUser) return;
    if (!fullName.trim()) {
      showToast('Please enter your name.', 'error');
      setStep(2);
      return;
    }
    setSaving(true);
    try {
      await upsertUserOnboarding(
        firebaseUser.uid,
        {
          uid: firebaseUser.uid,
          displayName: fullName.trim().slice(0, 100),
          email: firebaseUser.email || '',
          phone: phone.trim().slice(0, 30),
          photoURL: firebaseUser.photoURL || '',
          role,
          onboardingCompleted: true,
          lowDataMode: userDoc?.lowDataMode ?? false,
          notificationsEnabled: userDoc?.notificationsEnabled ?? true,
          timezone: 'Africa/Lagos',
        },
        {
          uid: firebaseUser.uid,
          institution: institution.trim(),
          department: department.trim(),
          course: course.trim(),
          level,
          semester,
          subjects: subjects.length ? subjects : ['Mathematics'],
          goals: goals.length ? goals : ['Improve academic performance'],
          challenges,
          studyDays,
          studyWindow,
          weeklyGoalHours: 6,
          creditsBalance: studentProfile?.creditsBalance ?? 20,
          streakDays: studentProfile?.streakDays ?? 1,
          upcomingAssessment: upcomingAssessment.trim(),
          upcomingAssessmentDate: upcomingAssessmentDate.trim(),
        },
        !userDoc,
      );
      await refreshAllData();
      showToast('Welcome to My Study Space! Your profile is saved.', 'success');
      onComplete();
    } catch {
      showToast('Could not save your onboarding details. Please try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDFC] flex flex-col">
      <SubPageHeader
        title={`Step ${step} of ${totalSteps}`}
        onBack={() => (step > 1 ? setStep(step - 1) : undefined)}
        rightAction={
          step < totalSteps ? (
            <button
              type="button"
              onClick={handleFinish}
              disabled={saving}
              className="text-xs font-semibold text-[#4B0B78] hover:underline whitespace-nowrap"
            >
              Skip
            </button>
          ) : null
        }
      />

      <div className="max-w-xl w-full mx-auto px-5 py-6 flex-1 flex flex-col">
        {/* Progress bar matching PDF page 15 */}
        <div className="w-full h-1.5 rounded-full bg-[#F1EAF6] overflow-hidden mb-7">
          <div
            className="h-full bg-[#4B0B78] transition-all duration-300"
            style={{ width: `${(step / totalSteps) * 100}%` }}
          />
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-extrabold text-[#2D0648] text-balance">
              How will you use My Study Space?
            </h2>
            <p className="text-sm text-[#77717D]">
              Choose your primary role. You can always offer peer help on SkillSwap later.
            </p>
            <div className="space-y-3 pt-2">
              {[
                {
                  value: 'student' as UserRole,
                  title: 'Student',
                  desc: 'Get Quick Help, tutors, and study groups',
                  icon: <GraduationCap className="w-5 h-5" />,
                },
                {
                  value: 'peer_tutor' as UserRole,
                  title: 'Peer Tutor',
                  desc: 'Help fellow students and apply for verification',
                  icon: <BookOpenCheck className="w-5 h-5" />,
                },
                {
                  value: 'expert' as UserRole,
                  title: 'Professional Tutor / Expert',
                  desc: 'Teach specialist topics and exam prep',
                  icon: <Award className="w-5 h-5" />,
                },
              ].map((item) => {
                const selected = role === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setRole(item.value)}
                    className={`w-full text-left rounded-2xl p-4 border flex items-center gap-4 transition-colors ${
                      selected
                        ? 'border-[#4B0B78] bg-[#F1EAF6]/50'
                        : 'border-[#E8E5EA] bg-white hover:border-[#4B0B78]/40'
                    }`}
                  >
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                        selected ? 'bg-[#4B0B78] text-white' : 'bg-[#F1EAF6] text-[#4B0B78]'
                      }`}
                    >
                      {item.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-[#242126] text-base">{item.title}</div>
                      <div className="text-xs text-[#77717D] mt-0.5">{item.desc}</div>
                    </div>
                    <div
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        selected ? 'border-[#4B0B78] bg-[#4B0B78] text-white' : 'border-[#E8E5EA]'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-extrabold text-[#2D0648]">Your details</h2>
            <p className="text-sm text-[#77717D]">
              This stays private to your account and helps personalise your Study Space.
            </p>
            <div className="space-y-4 pt-2">
              <label className="block">
                <span className="text-sm font-semibold text-[#242126] mb-1.5 block">Full name</span>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Amara Okafor"
                  className="w-full min-h-[46px] px-4 rounded-xl border border-[#E8E5EA] bg-white text-sm focus:border-[#4B0B78]"
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-[#242126] mb-1.5 block">Email</span>
                <input
                  value={firebaseUser?.email || ''}
                  disabled
                  className="w-full min-h-[46px] px-4 rounded-xl border border-[#E8E5EA] bg-[#F5F4F6] text-sm text-[#77717D]"
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-[#242126] mb-1.5 block">
                  Phone number <span className="text-[#77717D] font-normal">(optional)</span>
                </span>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234 800 000 0000"
                  className="w-full min-h-[46px] px-4 rounded-xl border border-[#E8E5EA] bg-white text-sm focus:border-[#4B0B78]"
                />
              </label>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-extrabold text-[#2D0648]">Academic profile</h2>
            <p className="text-sm text-[#77717D]">
              Used by your AI Study Assistant and study group recommendations. Institutions are not implied as partners.
            </p>
            <div className="space-y-3 pt-1">
              <label className="block">
                <span className="text-sm font-semibold text-[#242126] mb-1 block">Institution</span>
                <select
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  className="w-full min-h-[46px] px-3 rounded-xl border border-[#E8E5EA] bg-white text-sm"
                >
                  {NIGERIAN_INSTITUTIONS.map((inst) => (
                    <option key={inst} value={inst}>
                      {inst}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-sm font-semibold text-[#242126] mb-1 block">Level</span>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="w-full min-h-[46px] px-3 rounded-xl border border-[#E8E5EA] bg-white text-sm"
                  >
                    {ACADEMIC_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-sm font-semibold text-[#242126] mb-1 block">Semester</span>
                  <select
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full min-h-[46px] px-3 rounded-xl border border-[#E8E5EA] bg-white text-sm"
                  >
                    <option>First Semester</option>
                    <option>Second Semester</option>
                    <option>Exam Revision</option>
                  </select>
                </label>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-sm font-semibold text-[#242126] mb-1 block">Department (optional)</span>
                  <input
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g. Computer Science"
                    className="w-full min-h-[46px] px-4 rounded-xl border border-[#E8E5EA] bg-white text-sm"
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-semibold text-[#242126] mb-1 block">Course / Programme</span>
                  <input
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    placeholder="e.g. B.Sc. Computer Science"
                    className="w-full min-h-[46px] px-4 rounded-xl border border-[#E8E5EA] bg-white text-sm"
                  />
                </label>
              </div>
              <div className="pt-1">
                <span className="text-sm font-semibold text-[#242126] mb-2 block">Select your subjects</span>
                <div className="flex flex-wrap gap-2">
                  {SUBJECT_LIST.map((subj) => {
                    const active = subjects.includes(subj);
                    return (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => toggleItem(subjects, setSubjects, subj)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                          active
                            ? 'bg-[#4B0B78] text-white border-[#4B0B78]'
                            : 'bg-white text-[#242126] border-[#E8E5EA] hover:border-[#4B0B78]/40'
                        }`}
                      >
                        {subj}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-extrabold text-[#2D0648]">Goals & tough topics</h2>
            <p className="text-sm text-[#77717D]">Select what matters most this semester.</p>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {LEARNING_GOALS.map((g) => {
                const active = goals.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleItem(goals, setGoals, g)}
                    className={`p-3.5 rounded-xl border text-left text-sm font-medium flex items-center justify-between gap-2 transition-colors ${
                      active ? 'border-[#4B0B78] bg-[#F1EAF6]/60 text-[#2D0648]' : 'border-[#E8E5EA] bg-white text-[#242126]'
                    }`}
                  >
                    <span>{g}</span>
                    {active && <Check className="w-4 h-4 text-[#4B0B78] shrink-0" />}
                  </button>
                );
              })}
            </div>
            <div className="pt-2 space-y-2">
              <span className="text-sm font-semibold text-[#242126] block">
                Any topics you find difficult? <span className="text-[#77717D] font-normal">(optional)</span>
              </span>
              <div className="flex gap-2">
                <input
                  value={challengeInput}
                  onChange={(e) => setChallengeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && challengeInput.trim()) {
                      e.preventDefault();
                      setChallenges((prev) => [...prev, challengeInput.trim()].slice(0, 10));
                      setChallengeInput('');
                    }
                  }}
                  placeholder="e.g. Integration by Parts, Redox balancing"
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-[#E8E5EA] bg-white text-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (challengeInput.trim()) {
                      setChallenges((prev) => [...prev, challengeInput.trim()].slice(0, 10));
                      setChallengeInput('');
                    }
                  }}
                  className="px-4 rounded-xl bg-[#F1EAF6] text-[#4B0B78] font-semibold text-sm hover:bg-[#4B0B78] hover:text-white transition-colors"
                >
                  Add
                </button>
              </div>
              {challenges.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {challenges.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setChallenges((prev) => prev.filter((x) => x !== c))}
                      className="text-xs font-medium text-[#4B0B78] bg-[#F1EAF6] px-3 py-1.5 rounded-lg"
                    >
                      {c} ×
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-extrabold text-[#2D0648]">When do you usually study?</h2>
            <p className="text-sm text-[#77717D]">
              Optional — helps the AI Assistant plan study sessions around your lectures.
            </p>
            <div>
              <span className="text-sm font-semibold text-[#242126] mb-2 block">Available days</span>
              <div className="flex flex-wrap gap-2">
                {STUDY_DAYS.map((day) => {
                  const active = studyDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleItem(studyDays, setStudyDays, day)}
                      className={`min-w-[52px] min-h-[44px] rounded-xl text-sm font-semibold border transition-colors ${
                        active ? 'bg-[#4B0B78] text-white border-[#4B0B78]' : 'bg-white border-[#E8E5EA] text-[#242126]'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
            <label className="block">
              <span className="text-sm font-semibold text-[#242126] mb-1.5 block">Preferred study time</span>
              <select
                value={studyWindow}
                onChange={(e) => setStudyWindow(e.target.value)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-[#E8E5EA] bg-white text-sm"
              >
                <option>Mornings (6:00 AM – 9:00 AM)</option>
                <option>Afternoons (1:00 PM – 4:00 PM)</option>
                <option>Evenings (5:00 PM – 8:00 PM)</option>
                <option>Late nights (8:30 PM – 11:00 PM)</option>
                <option>Flexible / Weekends</option>
              </select>
            </label>
            <div className="grid sm:grid-cols-2 gap-3 pt-1">
              <label className="block">
                <span className="text-sm font-semibold text-[#242126] mb-1 block">Next exam / test (optional)</span>
                <input
                  value={upcomingAssessment}
                  onChange={(e) => setUpcomingAssessment(e.target.value)}
                  placeholder="e.g. MTH 201 Mid-Semester Test"
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E8E5EA] bg-white text-sm"
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-[#242126] mb-1 block">Assessment date</span>
                <input
                  type="date"
                  value={upcomingAssessmentDate}
                  onChange={(e) => setUpcomingAssessmentDate(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E8E5EA] bg-white text-sm"
                />
              </label>
            </div>
          </div>
        )}

        <div className="mt-auto pt-8">
          <button
            type="button"
            disabled={saving}
            onClick={() => (step < totalSteps ? setStep(step + 1) : void handleFinish())}
            className="w-full min-h-[48px] rounded-xl bg-[#4B0B78] hover:bg-[#2D0648] text-white font-semibold text-sm transition-colors disabled:opacity-60"
          >
            {saving ? 'Saving your profile...' : step < totalSteps ? 'Continue' : 'Enter My Study Space'}
          </button>
        </div>
      </div>
    </div>
  );
}
