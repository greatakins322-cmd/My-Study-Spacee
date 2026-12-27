import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { ADMIN_EMAIL, auth, googleProvider, testConnection } from '../lib/firebase';
import {
  fetchBookings,
  fetchCalendarEvents,
  fetchCreditTransactions,
  fetchFocusSessions,
  fetchNotifications,
  fetchPayments,
  fetchPricingConfig,
  fetchQuickHelpRequests,
  fetchQuizAttempts,
  fetchSkillSwapOffers,
  fetchStudentProfile,
  fetchStudyGroups,
  fetchTopicProgress,
  fetchTutors,
  fetchUserDoc,
} from '../lib/db';
import { CURRICULUM_TOPICS, DEFAULT_PRICING, DEMO_GROUPS, DEMO_SKILLSWAP_OFFERS, DEMO_TUTORS } from '../shared/catalog';
import type {
  BookingDoc,
  CalendarEventDoc,
  CreditTransactionDoc,
  FocusSessionDoc,
  NavTab,
  NotificationDoc,
  PaymentDoc,
  PlatformPricing,
  QuickHelpDoc,
  QuizAttemptDoc,
  SkillSwapOfferDoc,
  StudentProfileDoc,
  StudyGroupDoc,
  SubView,
  TopicProgressDoc,
  TutorProfileDoc,
  UserDoc,
} from '../shared/types';

export interface ToastMsg {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface StudyContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  isAdmin: boolean;
  userDoc: UserDoc | null;
  studentProfile: StudentProfileDoc | null;
  loadingData: boolean;
  pricing: PlatformPricing;
  tutors: TutorProfileDoc[];
  groups: StudyGroupDoc[];
  skillSwapOffers: SkillSwapOfferDoc[];
  topicProgress: TopicProgressDoc[];
  quizAttempts: QuizAttemptDoc[];
  focusSessions: FocusSessionDoc[];
  calendarEvents: CalendarEventDoc[];
  quickHelp: QuickHelpDoc[];
  bookings: BookingDoc[];
  payments: PaymentDoc[];
  creditTransactions: CreditTransactionDoc[];
  notifications: NotificationDoc[];
  isOnline: boolean;

  // Derived real metrics (zero invented stats)
  completedTopicsCount: number;
  totalCurriculumCount: number;
  overallMasteryPct: number;
  quizAveragePct: number | null;
  totalFocusMinutes: number;
  unreadNotificationsCount: number;
  freeQuickHelpUsedThisMonth: boolean;
  studentContextPayload: Record<string, unknown>;

  // Navigation
  activeTab: NavTab;
  subView: SubView;
  selectedTutorId: string | null;
  selectedGroupId: string | null;
  selectedTopicId: string | null;
  navigate: (tab: NavTab, sub?: SubView, params?: { tutorId?: string; groupId?: string; topicId?: string }) => void;
  goBack: () => void;

  // Actions
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshAllData: () => Promise<void>;
  showToast: (text: string, tone?: 'success' | 'error' | 'info') => void;
  toast: ToastMsg | null;
  dismissToast: () => void;
}

const StudyContext = createContext<StudyContextValue | null>(null);

export function StudyProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userDoc, setUserDoc] = useState<UserDoc | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfileDoc | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [pricing, setPricing] = useState<PlatformPricing>(DEFAULT_PRICING);

  const [tutors, setTutors] = useState<TutorProfileDoc[]>([]);
  const [groups, setGroups] = useState<StudyGroupDoc[]>([]);
  const [skillSwapOffers, setSkillSwapOffers] = useState<SkillSwapOfferDoc[]>([]);
  const [topicProgress, setTopicProgress] = useState<TopicProgressDoc[]>([]);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttemptDoc[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSessionDoc[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEventDoc[]>([]);
  const [quickHelp, setQuickHelp] = useState<QuickHelpDoc[]>([]);
  const [bookings, setBookings] = useState<BookingDoc[]>([]);
  const [payments, setPayments] = useState<PaymentDoc[]>([]);
  const [creditTransactions, setCreditTransactions] = useState<CreditTransactionDoc[]>([]);
  const [notifications, setNotifications] = useState<NotificationDoc[]>([]);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [subView, setSubView] = useState<SubView>('main');
  const [selectedTutorId, setSelectedTutorId] = useState<string | null>(null);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMsg | null>(null);

  const showToast = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'info') => {
    const id = String(Date.now());
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3800);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    testConnection();
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    const unsub = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
      setAuthReady(true);
    });
    return () => {
      unsub();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const isAdmin = Boolean(firebaseUser && firebaseUser.emailVerified && firebaseUser.email === ADMIN_EMAIL);

  const refreshAllData = useCallback(async () => {
    if (!firebaseUser) {
      setUserDoc(null);
      setStudentProfile(null);
      setTopicProgress([]);
      setQuizAttempts([]);
      setFocusSessions([]);
      setCalendarEvents([]);
      setQuickHelp([]);
      setBookings([]);
      setPayments([]);
      setCreditTransactions([]);
      setNotifications([]);
      return;
    }

    setLoadingData(true);
    try {
      const uid = firebaseUser.uid;
      const [
        uDoc,
        sDoc,
        cfg,
        tutorList,
        groupList,
        swapList,
        tpList,
        qaList,
        fsList,
        calList,
        qhList,
        bList,
        payList,
        txList,
        nList,
      ] = await Promise.all([
        fetchUserDoc(uid),
        fetchStudentProfile(uid),
        fetchPricingConfig(),
        fetchTutors(isAdmin),
        fetchStudyGroups(),
        fetchSkillSwapOffers(),
        fetchTopicProgress(uid),
        fetchQuizAttempts(uid),
        fetchFocusSessions(uid),
        fetchCalendarEvents(uid),
        fetchQuickHelpRequests(uid),
        fetchBookings(uid),
        fetchPayments(uid),
        fetchCreditTransactions(uid),
        fetchNotifications(uid),
      ]);

      setUserDoc(uDoc);
      setStudentProfile(sDoc);
      setPricing(cfg);

      // Show clearly-labelled demo catalog preview when Firestore catalog hasn't been seeded yet
      setTutors(
        tutorList.length > 0
          ? tutorList
          : DEMO_TUTORS.map((t, i) => ({ id: `preview-tutor-${i + 1}`, ...t })),
      );
      setGroups(
        groupList.length > 0
          ? groupList
          : DEMO_GROUPS.map((g, i) => ({ id: `preview-group-${i + 1}`, ...g })),
      );
      setSkillSwapOffers(
        swapList.length > 0
          ? swapList
          : DEMO_SKILLSWAP_OFFERS.map((o, i) => ({ id: `preview-swap-${i + 1}`, ...o })),
      );

      setTopicProgress(tpList);
      setQuizAttempts(qaList);
      setFocusSessions(fsList);
      setCalendarEvents(calList);
      setQuickHelp(qhList);
      setBookings(bList);
      setPayments(payList);
      setCreditTransactions(txList);
      setNotifications(nList);
    } catch (err) {
      console.error('Error loading study space data:', err);
      showToast('Some records could not be loaded. Please try refreshing.', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [firebaseUser, isAdmin, showToast]);

  useEffect(() => {
    if (authReady) {
      void refreshAllData();
    }
  }, [authReady, firebaseUser?.uid, refreshAllData]);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in successfully.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('Could not complete Google sign-in. Please try again.', 'error');
      }
    }
  }, [showToast]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setActiveTab('home');
    setSubView('main');
    showToast('Signed out.', 'info');
  }, [showToast]);

  const navigate = useCallback(
    (tab: NavTab, sub: SubView = 'main', params?: { tutorId?: string; groupId?: string; topicId?: string }) => {
      setActiveTab(tab);
      setSubView(sub);
      if (params?.tutorId !== undefined) setSelectedTutorId(params.tutorId);
      if (params?.groupId !== undefined) setSelectedGroupId(params.groupId);
      if (params?.topicId !== undefined) setSelectedTopicId(params.topicId);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [],
  );

  const goBack = useCallback(() => {
    if (subView === 'book_session') {
      setSubView('tutor_profile');
      return;
    }
    if (subView === 'tutor_profile') {
      setSubView('tutors');
      return;
    }
    setSubView('main');
  }, [subView]);

  // Derived real metrics calculated purely from stored Firestore documents
  const completedTopicsCount = useMemo(
    () => topicProgress.filter((t) => t.status === 'completed').length,
    [topicProgress],
  );
  const totalCurriculumCount = CURRICULUM_TOPICS.length;
  const overallMasteryPct = useMemo(() => {
    if (totalCurriculumCount === 0) return 0;
    const inProgressCredit = topicProgress.filter((t) => t.status === 'in_progress').length * 0.4;
    return Math.min(100, Math.round(((completedTopicsCount + inProgressCredit) / totalCurriculumCount) * 100));
  }, [completedTopicsCount, topicProgress, totalCurriculumCount]);

  const quizAveragePct = useMemo(() => {
    if (quizAttempts.length === 0) return null;
    const sum = quizAttempts.reduce((acc, q) => acc + q.percentage, 0);
    return Math.round(sum / quizAttempts.length);
  }, [quizAttempts]);

  const totalFocusMinutes = useMemo(
    () => focusSessions.reduce((acc, f) => acc + f.durationMinutes, 0),
    [focusSessions],
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const freeQuickHelpUsedThisMonth = useMemo(() => {
    const now = new Date();
    return quickHelp.some((item) => {
      if (!item.usedFreeMonthly) return false;
      if (!item.createdAt?.seconds) return false;
      const d = new Date(item.createdAt.seconds * 1000);
      return d.getUTCFullYear() === now.getUTCFullYear() && d.getUTCMonth() === now.getUTCMonth();
    });
  }, [quickHelp]);

  const studentContextPayload = useMemo(
    () => ({
      name: userDoc?.displayName || firebaseUser?.displayName || 'Student',
      institution: studentProfile?.institution || '',
      department: studentProfile?.department || '',
      course: studentProfile?.course || '',
      level: studentProfile?.level || '',
      semester: studentProfile?.semester || '',
      subjects: studentProfile?.subjects || [],
      goals: studentProfile?.goals || [],
      challenges: studentProfile?.challenges || [],
      studyDays: studentProfile?.studyDays || [],
      studyWindow: studentProfile?.studyWindow || '',
      upcomingAssessment: studentProfile?.upcomingAssessment || '',
      upcomingAssessmentDate: studentProfile?.upcomingAssessmentDate || '',
      topics: topicProgress.map((t) => ({
        topicTitle: t.topicTitle,
        subject: t.subject,
        status: t.status,
        confidence: t.confidence,
        bestQuizScore: t.bestQuizScore ?? 0,
      })),
      calendarEvents: calendarEvents.map((e) => ({
        title: e.title,
        type: e.type,
        date: e.date,
        startTime: e.startTime,
        endTime: e.endTime,
        subject: e.subject || '',
      })),
      totalFocusMinutes,
      quizAverage: quizAveragePct,
      completedTopicsCount,
      totalTopicsCount: totalCurriculumCount,
      streakDays: studentProfile?.streakDays || 0,
    }),
    [
      calendarEvents,
      completedTopicsCount,
      firebaseUser?.displayName,
      quizAveragePct,
      studentProfile,
      topicProgress,
      totalCurriculumCount,
      totalFocusMinutes,
      userDoc?.displayName,
    ],
  );

  const value: StudyContextValue = {
    authReady,
    firebaseUser,
    isAdmin,
    userDoc,
    studentProfile,
    loadingData,
    pricing,
    tutors,
    groups,
    skillSwapOffers,
    topicProgress,
    quizAttempts,
    focusSessions,
    calendarEvents,
    quickHelp,
    bookings,
    payments,
    creditTransactions,
    notifications,
    isOnline,
    completedTopicsCount,
    totalCurriculumCount,
    overallMasteryPct,
    quizAveragePct,
    totalFocusMinutes,
    unreadNotificationsCount,
    freeQuickHelpUsedThisMonth,
    studentContextPayload,
    activeTab,
    subView,
    selectedTutorId,
    selectedGroupId,
    selectedTopicId,
    navigate,
    goBack,
    signInWithGoogle,
    logout,
    refreshAllData,
    showToast,
    toast,
    dismissToast,
  };

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
}

export function useStudy() {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy must be used inside StudyProvider');
  return ctx;
}
