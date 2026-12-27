import {
  CalendarDays,
  ChevronRight,
  Coins,
  HelpCircle,
  Route,
  Sparkles,
  Timer,
  UserSearch,
  Users,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { Avatar, ProgressBar, DemoNote } from '../components/ui';
import { CURRICULUM_TOPICS } from '../shared/catalog';
import { formatShortDate, getGreeting, todayLagosIso } from '../lib/utils';

export function HomeScreen() {
  const {
    userDoc,
    firebaseUser,
    studentProfile,
    completedTopicsCount,
    totalCurriculumCount,
    overallMasteryPct,
    bookings,
    quickHelp,
    groups,
    calendarEvents,
    topicProgress,
    quizAveragePct,
    navigate,
  } = useStudy();

  const fullName = userDoc?.displayName || firebaseUser?.displayName || 'Student';
  const greeting = getGreeting(fullName);
  const credits = studentProfile?.creditsBalance ?? 0;
  const streak = studentProfile?.streakDays ?? 0;
  const todayIso = todayLagosIso();

  const todayEvents = calendarEvents.filter((e) => e.date === todayIso);
  const activeTopicProgress = topicProgress.find((t) => t.status === 'in_progress');
  const continueCurriculum =
    CURRICULUM_TOPICS.find((c) => c.topicId === activeTopicProgress?.topicId) ||
    CURRICULUM_TOPICS.find((c) => studentProfile?.subjects?.includes(c.subject)) ||
    CURRICULUM_TOPICS[0];

  const upcomingBooking = bookings.find((b) => b.status === 'confirmed');
  const recommendedGroup =
    groups.find((g) => studentProfile?.subjects?.includes(g.subject)) || groups[0];
  const latestHelp = quickHelp[0];

  const readinessLabel = studentProfile?.upcomingAssessment
    ? `${overallMasteryPct}% progress toward ${studentProfile.upcomingAssessment}`
    : `${overallMasteryPct}% learning path progress · Plan & explain`;

  return (
    <div className="max-w-6xl mx-auto px-4 lg:px-8 py-5 lg:py-8 space-y-6">
      {/* Greeting & credits row (PDF Page 8) */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#77717D] truncate">
            {studentProfile?.institution || 'My Study Space'} · {studentProfile?.level || 'Student'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2D0648] mt-1 tracking-tight text-balance">
            {greeting}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate('community', 'skillswap')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F1EAF6] hover:bg-[#4B0B78] hover:text-white text-[#4B0B78] text-xs font-bold transition-colors whitespace-nowrap shrink-0 tabular-nums"
        >
          <Coins className="w-3.5 h-3.5" />
          {credits} credits
        </button>
      </div>

      {/* Main 2-column responsive layout */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Prompt Banner */}
          <div className="rounded-2xl bg-[#F1EAF6] p-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[#2D0648]">
                Ready to make progress today?
              </h2>
              <p className="text-xs sm:text-sm text-[#77717D] mt-0.5">
                {todayEvents.length > 0
                  ? `${todayEvents.length} item${todayEvents.length > 1 ? 's' : ''} on your schedule today.`
                  : 'Your next step is just a little effort away.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('help', 'main')}
              className="px-4 py-2.5 rounded-xl bg-[#4B0B78] hover:bg-[#2D0648] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              Ask now
            </button>
          </div>

          {/* 4 Main Action Cards */}
          <div>
            <h2 className="text-base font-bold text-[#242126] mb-3">What do you need help with?</h2>
            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  title: 'Quick Help',
                  desc: 'Ask a question.',
                  icon: <HelpCircle className="w-5 h-5 text-[#4B0B78]" />,
                  onClick: () => navigate('help', 'main'),
                },
                {
                  title: 'Find a Tutor',
                  desc: 'Get one-on-one support.',
                  icon: <UserSearch className="w-5 h-5 text-[#4B0B78]" />,
                  onClick: () => navigate('help', 'tutors'),
                },
                {
                  title: 'My Learning Path',
                  desc: 'Continue learning.',
                  icon: <Route className="w-5 h-5 text-[#4B0B78]" />,
                  onClick: () => navigate('learn', 'main'),
                },
                {
                  title: 'Study Groups',
                  desc: 'Learn together.',
                  icon: <Users className="w-5 h-5 text-[#4B0B78]" />,
                  onClick: () => navigate('community', 'main'),
                },
              ].map((card) => (
                <button
                  key={card.title}
                  type="button"
                  onClick={card.onClick}
                  className="bg-white border border-[#E8E5EA] hover:border-[#4B0B78]/40 rounded-2xl p-4 text-left transition-colors flex flex-col gap-3 min-h-[116px]"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#F1EAF6] flex items-center justify-center shrink-0">
                    {card.icon}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#242126]">{card.title}</div>
                    <div className="text-xs text-[#77717D] mt-0.5">{card.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Prominent AI Study Assistant Card */}
          <button
            type="button"
            onClick={() => navigate('home', 'assistant')}
            className="w-full rounded-2xl bg-[#F1EAF6] hover:bg-[#E7DBF1] border border-[#E8E5EA] p-4 flex items-center gap-4 text-left transition-colors"
          >
            <div className="w-11 h-11 rounded-full bg-[#4B0B78] text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold text-[#2D0648]">AI Study Assistant</div>
              <div className="text-xs text-[#77717D] truncate mt-0.5">{readinessLabel}</div>
            </div>
            <ChevronRight className="w-5 h-5 text-[#4B0B78] shrink-0" />
          </button>

          {/* Daily Study Brief */}
          <div className="bg-white border border-[#E8E5EA] rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-bold text-[#242126]">Today&apos;s study brief</h2>
              <button
                type="button"
                onClick={() => navigate('learn', 'calendar')}
                className="text-xs font-semibold text-[#4B0B78] hover:underline whitespace-nowrap"
              >
                Open calendar
              </button>
            </div>
            {todayEvents.length > 0 ? (
              <div className="space-y-2.5 mb-4">
                {todayEvents.slice(0, 3).map((ev) => (
                  <div key={ev.id} className="flex items-center justify-between gap-3 py-2 border-b border-[#E8E5EA] last:border-b-0">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#242126] truncate">{ev.title}</div>
                      <div className="text-xs text-[#77717D]">
                        {ev.type.charAt(0).toUpperCase() + ev.type.slice(1)} · {ev.startTime} – {ev.endTime}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#77717D] mb-4">
                No lectures or deadlines recorded for {formatShortDate(todayIso)} yet. Add your classes so the AI Assistant never schedules over them.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate('learn', 'main', { topicId: continueCurriculum.topicId })}
                className="px-4 py-2 rounded-xl bg-[#4B0B78] hover:bg-[#2D0648] text-white text-xs font-semibold transition-colors"
              >
                Start My Day
              </button>
              <button
                type="button"
                onClick={() => navigate('learn', 'focus')}
                className="px-4 py-2 rounded-xl bg-[#F5F4F6] hover:bg-[#F1EAF6] text-[#242126] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Timer className="w-3.5 h-3.5" />
                Focus Mode
              </button>
              <button
                type="button"
                onClick={() => navigate('learn', 'calendar')}
                className="px-4 py-2 rounded-xl bg-[#F5F4F6] hover:bg-[#F1EAF6] text-[#242126] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <CalendarDays className="w-3.5 h-3.5" />
                Add Lecture
              </button>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-5 space-y-6">
          {/* Your Learning Summary */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-[#242126]">Your learning summary</h2>
              <button
                type="button"
                onClick={() => navigate('progress', 'main')}
                className="text-xs font-semibold text-[#4B0B78] hover:underline"
              >
                View details
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-white border border-[#E8E5EA] rounded-2xl p-3.5">
                <div className="text-[11px] text-[#77717D] font-medium">Progress</div>
                <div className="text-xl font-extrabold text-[#2D0648] mt-1 tabular-nums">{overallMasteryPct}%</div>
                <div className="text-[11px] text-[#77717D] mt-0.5">Path</div>
              </div>
              <div className="bg-[#EAF6EF] border border-[#31966A]/20 rounded-2xl p-3.5">
                <div className="text-[11px] text-[#31966A] font-medium">Streak</div>
                <div className="text-xl font-extrabold text-[#31966A] mt-1 tabular-nums">
                  {streak} {streak === 1 ? 'day' : 'days'}
                </div>
                <div className="text-[11px] text-[#31966A] mt-0.5">Keep going</div>
              </div>
              <div className="bg-white border border-[#E8E5EA] rounded-2xl p-3.5">
                <div className="text-[11px] text-[#77717D] font-medium">Completed</div>
                <div className="text-xl font-extrabold text-[#2D0648] mt-1 tabular-nums">{completedTopicsCount}</div>
                <div className="text-[11px] text-[#77717D] mt-0.5">of {totalCurriculumCount}</div>
              </div>
            </div>
            {quizAveragePct !== null && (
              <p className="text-xs text-[#77717D] mt-2 tabular-nums">
                Measured quiz average across saved attempts: <span className="font-semibold text-[#242126]">{quizAveragePct}%</span>
              </p>
            )}
          </div>

          {/* Continue Learning Path */}
          <div className="bg-[#F1EAF6]/65 border border-[#E8E5EA] rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-xs font-semibold text-[#4B0B78]">
                {continueCurriculum.subject} · {continueCurriculum.moduleName}
              </span>
              <span className="text-xs font-semibold text-[#77717D] tabular-nums">
                {continueCurriculum.estimatedMinutes} mins
              </span>
            </div>
            <h3 className="text-lg font-extrabold text-[#2D0648] mb-3">{continueCurriculum.topicTitle}</h3>
            <ProgressBar value={overallMasteryPct} />
            <div className="flex items-center justify-between gap-3 mt-4">
              <span className="text-xs text-[#77717D]">Next: {continueCurriculum.resourceSummary}</span>
              <button
                type="button"
                onClick={() => navigate('learn', 'main', { topicId: continueCurriculum.topicId })}
                className="px-4 py-2 rounded-xl bg-[#4B0B78] hover:bg-[#2D0648] text-white text-xs font-semibold transition-colors shrink-0"
              >
                Continue
              </button>
            </div>
          </div>

          {/* Upcoming Session */}
          <div>
            <h2 className="text-base font-bold text-[#242126] mb-3">Upcoming session</h2>
            {upcomingBooking ? (
              <div className="bg-white border border-[#E8E5EA] rounded-2xl p-4 flex items-center gap-3.5">
                <Avatar name={upcomingBooking.tutorName} size="md" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-[#242126] truncate">
                    {upcomingBooking.tutorName} · {upcomingBooking.subject}
                  </div>
                  <div className="text-xs text-[#77717D] mt-0.5">
                    {upcomingBooking.date}, {upcomingBooking.time} ({upcomingBooking.durationMinutes} mins)
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#31966A] shrink-0">Confirmed</span>
              </div>
            ) : (
              <div className="bg-white border border-[#E8E5EA] rounded-2xl p-4 flex items-center justify-between gap-3">
                <div className="text-xs text-[#77717D]">No upcoming tutor sessions booked yet.</div>
                <button
                  type="button"
                  onClick={() => navigate('help', 'tutors')}
                  className="text-xs font-semibold text-[#4B0B78] hover:underline whitespace-nowrap"
                >
                  Find a tutor
                </button>
              </div>
            )}
          </div>

          {/* Recent Activity & Recommended Study Group */}
          <div className="space-y-2.5">
            <h2 className="text-base font-bold text-[#242126]">Recent & recommended</h2>
            {latestHelp && (
              <button
                type="button"
                onClick={() => navigate('help', 'help_history')}
                className="w-full bg-white border border-[#E8E5EA] hover:border-[#4B0B78]/40 rounded-2xl p-4 text-left transition-colors"
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-[#77717D] font-medium">Quick Help · {latestHelp.subject}</span>
                  <span className="font-semibold text-[#31966A] capitalize">{latestHelp.status}</span>
                </div>
                <div className="text-sm font-semibold text-[#242126] line-clamp-1">{latestHelp.question}</div>
              </button>
            )}
            {recommendedGroup && (
              <button
                type="button"
                onClick={() => navigate('community', 'group_detail', { groupId: recommendedGroup.id })}
                className="w-full bg-white border border-[#E8E5EA] hover:border-[#4B0B78]/40 rounded-2xl p-4 flex items-center justify-between gap-3 text-left transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs text-[#4B0B78] font-semibold">Recommended Study Group</div>
                  <div className="text-sm font-bold text-[#242126] truncate mt-0.5">{recommendedGroup.name}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-[#77717D] tabular-nums">{recommendedGroup.memberCount} students</span>
                    {recommendedGroup.isDemo && <DemoNote label="Demo circle" />}
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-[#77717D] shrink-0" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
