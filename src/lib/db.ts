import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  deleteDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  DEMO_GROUPS,
  DEMO_SKILLSWAP_OFFERS,
  DEMO_TUTORS,
  DEFAULT_PRICING,
} from '../shared/catalog';
import type {
  BookingDoc,
  CalendarEventDoc,
  CreditTransactionDoc,
  FocusSessionDoc,
  GroupPostDoc,
  NotificationDoc,
  PaymentDoc,
  PlatformPricing,
  QuickHelpDoc,
  QuizAttemptDoc,
  SkillSwapOfferDoc,
  StudentProfileDoc,
  StudyGroupDoc,
  TopicProgressDoc,
  TutorProfileDoc,
  UserDoc,
} from '../shared/types';

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

export function makeSlotKey(tutorId: string, date: string, time: string): string {
  return sanitizeId(`${tutorId}_${date}_${time}`);
}

export async function fetchUserDoc(uid: string): Promise<UserDoc | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserDoc) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function upsertUserOnboarding(
  uid: string,
  userData: Omit<UserDoc, 'createdAt' | 'updatedAt'>,
  profileData: Omit<StudentProfileDoc, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const batch = writeBatch(db);
    const userRef = doc(db, 'users', uid);
    const studentRef = doc(db, 'studentProfiles', uid);
    if (isNew) {
      batch.set(userRef, {
        ...userData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(studentRef, {
        ...profileData,
        creditsBalance: Math.min(45, profileData.creditsBalance),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const txRef = doc(collection(db, 'creditTransactions'));
      batch.set(txRef, {
        ownerId: uid,
        type: 'earned',
        amount: 20,
        description: 'Welcome starter learning credits',
        refType: 'onboarding',
        createdAt: serverTimestamp(),
      });
      const notifRef = doc(collection(db, 'notifications'));
      batch.set(notifRef, {
        ownerId: uid,
        title: 'Welcome to My Study Space',
        body: 'Your profile is ready. Add a lecture to your calendar or ask the Study Assistant for a plan.',
        category: 'milestone',
        read: false,
        createdAt: serverTimestamp(),
      });
    } else {
      batch.update(userRef, {
        displayName: userData.displayName,
        phone: userData.phone || '',
        role: userData.role,
        onboardingCompleted: userData.onboardingCompleted,
        lowDataMode: userData.lowDataMode,
        notificationsEnabled: userData.notificationsEnabled,
        timezone: userData.timezone,
        updatedAt: serverTimestamp(),
      });
      batch.update(studentRef, {
        institution: profileData.institution,
        department: profileData.department || '',
        course: profileData.course || '',
        level: profileData.level,
        semester: profileData.semester || '',
        subjects: profileData.subjects.slice(0, 12),
        goals: profileData.goals.slice(0, 10),
        challenges: (profileData.challenges || []).slice(0, 12),
        studyDays: (profileData.studyDays || []).slice(0, 7),
        studyWindow: profileData.studyWindow || '',
        weeklyGoalHours: profileData.weeklyGoalHours ?? 6,
        upcomingAssessment: profileData.upcomingAssessment || '',
        upcomingAssessmentDate: profileData.upcomingAssessmentDate || '',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
  updates: Partial<Pick<UserDoc, 'displayName' | 'phone' | 'lowDataMode' | 'notificationsEnabled'>>,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchStudentProfile(uid: string): Promise<StudentProfileDoc | null> {
  const path = `studentProfiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'studentProfiles', uid));
    return snap.exists() ? (snap.data() as StudentProfileDoc) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fetchTopicProgress(uid: string): Promise<TopicProgressDoc[]> {
  const path = 'topicProgress';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TopicProgressDoc, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveTopicProgress(
  uid: string,
  data: Omit<TopicProgressDoc, 'id' | 'ownerId'>,
): Promise<TopicProgressDoc> {
  const id = sanitizeId(`${uid}_${data.topicId}`);
  const path = `topicProgress/${id}`;
  try {
    const ref = doc(db, 'topicProgress', id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        status: data.status,
        confidence: data.confidence,
        ...(data.bestQuizScore !== undefined ? { bestQuizScore: data.bestQuizScore } : {}),
        savedOffline: data.savedOffline,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        topicId: data.topicId,
        subject: data.subject,
        moduleName: data.moduleName || '',
        topicTitle: data.topicTitle,
        status: data.status,
        confidence: data.confidence,
        estimatedMinutes: data.estimatedMinutes || 25,
        bestQuizScore: data.bestQuizScore ?? 0,
        savedOffline: data.savedOffline,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { id, ownerId: uid, ...data };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function recordQuizAttempt(
  uid: string,
  attempt: Omit<QuizAttemptDoc, 'id' | 'ownerId' | 'createdAt'>,
): Promise<void> {
  const path = 'quizAttempts';
  try {
    const ref = doc(collection(db, path));
    await setDoc(ref, {
      ownerId: uid,
      ...attempt,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchQuizAttempts(uid: string): Promise<QuizAttemptDoc[]> {
  const path = 'quizAttempts';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<QuizAttemptDoc, 'id'>) }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function recordFocusSession(
  uid: string,
  session: Omit<FocusSessionDoc, 'id' | 'ownerId' | 'createdAt'>,
): Promise<void> {
  const path = 'focusSessions';
  try {
    await setDoc(doc(collection(db, path)), {
      ownerId: uid,
      ...session,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchFocusSessions(uid: string): Promise<FocusSessionDoc[]> {
  const path = 'focusSessions';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FocusSessionDoc, 'id'>) }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchCalendarEvents(uid: string): Promise<CalendarEventDoc[]> {
  const path = 'calendarEvents';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(80));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<CalendarEventDoc, 'id'>) }))
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addCalendarEvent(
  uid: string,
  event: Omit<CalendarEventDoc, 'id' | 'ownerId'>,
): Promise<CalendarEventDoc> {
  const path = 'calendarEvents';
  try {
    const ref = doc(collection(db, path));
    await setDoc(ref, {
      ownerId: uid,
      ...event,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: ref.id, ownerId: uid, ...event };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteCalendarEvent(eventId: string): Promise<void> {
  const path = `calendarEvents/${eventId}`;
  try {
    await deleteDoc(doc(db, 'calendarEvents', eventId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchQuickHelpRequests(uid: string): Promise<QuickHelpDoc[]> {
  const path = 'quickHelpRequests';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<QuickHelpDoc, 'id'>) }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createQuickHelpRequest(
  uid: string,
  req: Omit<QuickHelpDoc, 'id' | 'ownerId' | 'createdAt'>,
): Promise<string> {
  const path = 'quickHelpRequests';
  try {
    const ref = doc(collection(db, path));
    await setDoc(ref, {
      ownerId: uid,
      subject: req.subject,
      topic: req.topic,
      question: req.question,
      supportType: req.supportType,
      status: req.status,
      priceNgn: req.priceNgn,
      usedFreeMonthly: req.usedFreeMonthly,
      responseText: req.responseText || '',
      responseSource: req.responseSource,
      responderName: req.responderName || '',
      saved: req.saved,
      attachmentLabel: req.attachmentLabel || '',
      voiceNoteDurationSec: req.voiceNoteDurationSec || 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateQuickHelpItem(
  requestId: string,
  updates: Partial<Pick<QuickHelpDoc, 'saved' | 'rating' | 'status' | 'responseText' | 'responseSource' | 'responderName'>>,
): Promise<void> {
  const path = `quickHelpRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'quickHelpRequests', requestId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchTutors(includePendingForAdmin = false): Promise<TutorProfileDoc[]> {
  const path = 'tutorProfiles';
  try {
    const q = includePendingForAdmin
      ? query(collection(db, path), limit(50))
      : query(collection(db, path), where('verificationStatus', '==', 'approved'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TutorProfileDoc, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function applyAsTutor(
  uid: string,
  payload: Pick<TutorProfileDoc, 'name' | 'tutorType' | 'title' | 'institution' | 'bio' | 'subjects' | 'pricePer30Min' | 'pricePer60Min' | 'availabilityLabel' | 'availableSlots'>,
): Promise<string> {
  const path = 'tutorProfiles';
  try {
    const ref = doc(collection(db, path));
    await setDoc(ref, {
      ownerId: uid,
      ...payload,
      category: 'General',
      tags: payload.subjects.slice(0, 4),
      isVerified: false,
      verificationStatus: 'pending',
      isDemo: false,
      rating: 0,
      sessionsCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchBookings(uid: string): Promise<BookingDoc[]> {
  const path = 'bookings';
  try {
    const q = query(collection(db, path), where('studentId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BookingDoc, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createAtomicBooking(
  uid: string,
  booking: Omit<BookingDoc, 'id' | 'studentId' | 'status' | 'paymentStatus'>,
  paymentRef: string,
  currentCreditsBalance: number,
): Promise<{ bookingId: string }> {
  const path = `bookings`;
  try {
    const lockRef = doc(db, 'tutorSlotLocks', booking.slotKey);
    const existingLock = await getDoc(lockRef);
    if (existingLock.exists()) {
      throw new Error('SLOT_ALREADY_BOOKED');
    }
    const batch = writeBatch(db);
    const bookingRef = doc(collection(db, 'bookings'));
    batch.set(lockRef, {
      slotKey: booking.slotKey,
      tutorId: booking.tutorId,
      bookingId: bookingRef.id,
      studentId: uid,
      createdAt: serverTimestamp(),
    });
    batch.set(bookingRef, {
      studentId: uid,
      studentName: booking.studentName,
      tutorId: booking.tutorId,
      tutorOwnerId: booking.tutorOwnerId,
      tutorName: booking.tutorName,
      tutorType: booking.tutorType,
      subject: booking.subject,
      topicNotes: booking.topicNotes || '',
      date: booking.date,
      time: booking.time,
      durationMinutes: booking.durationMinutes,
      slotKey: booking.slotKey,
      sessionFeeNgn: booking.sessionFeeNgn,
      creditsUsed: booking.creditsUsed,
      creditDiscountNgn: booking.creditDiscountNgn,
      totalNgn: booking.totalNgn,
      paymentMethod: booking.paymentMethod,
      paymentStatus: 'sandbox_paid',
      status: 'confirmed',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const payRef = doc(collection(db, 'payments'));
    batch.set(payRef, {
      ownerId: uid,
      purpose: booking.tutorType === 'expert' ? 'expert_session' : 'tutor_booking',
      description: `${booking.tutorName} • ${booking.durationMinutes} min (${booking.date}, ${booking.time})`,
      subtotalNgn: booking.sessionFeeNgn,
      creditDiscountNgn: booking.creditDiscountNgn,
      totalNgn: booking.totalNgn,
      method: booking.paymentMethod,
      status: 'sandbox_paid',
      reference: paymentRef,
      isSimulated: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (booking.creditsUsed > 0) {
      const nextBalance = Math.max(0, currentCreditsBalance - booking.creditsUsed);
      batch.update(doc(db, 'studentProfiles', uid), {
        creditsBalance: nextBalance,
        updatedAt: serverTimestamp(),
      });
      const txRef = doc(collection(db, 'creditTransactions'));
      batch.set(txRef, {
        ownerId: uid,
        type: 'spent',
        amount: booking.creditsUsed,
        description: `Discount on session with ${booking.tutorName}`,
        refType: 'booking',
        refId: bookingRef.id,
        createdAt: serverTimestamp(),
      });
    }
    const calRef = doc(collection(db, 'calendarEvents'));
    batch.set(calRef, {
      ownerId: uid,
      title: `Tutor: ${booking.tutorName} (${booking.subject})`,
      type: 'tutoring',
      subject: booking.subject,
      date: booking.date,
      startTime: booking.time,
      endTime: `${booking.durationMinutes}m`,
      notes: booking.topicNotes || '',
      source: 'booking',
      status: 'scheduled',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const notifRef = doc(collection(db, 'notifications'));
    batch.set(notifRef, {
      ownerId: uid,
      title: 'Session Confirmed (Sandbox)',
      body: `Booked ${booking.tutorName} on ${booking.date} at ${booking.time}. Ref: ${paymentRef}`,
      category: 'booking',
      read: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return { bookingId: bookingRef.id };
  } catch (err) {
    if (err instanceof Error && err.message === 'SLOT_ALREADY_BOOKED') {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchStudyGroups(): Promise<StudyGroupDoc[]> {
  const path = 'studyGroups';
  try {
    const q = query(collection(db, path), where('memberCount', '>=', 0), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudyGroupDoc, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchGroupMembership(groupId: string, uid: string): Promise<boolean> {
  const path = `studyGroups/${groupId}/members/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'studyGroups', groupId, 'members', uid));
    return snap.exists();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function toggleGroupMembership(
  groupId: string,
  uid: string,
  displayName: string,
  level: string,
  currentCount: number,
  isJoining: boolean,
): Promise<void> {
  const path = `studyGroups/${groupId}/members/${uid}`;
  try {
    const batch = writeBatch(db);
    const memberRef = doc(db, 'studyGroups', groupId, 'members', uid);
    const groupRef = doc(db, 'studyGroups', groupId);
    if (isJoining) {
      batch.set(memberRef, { uid, displayName, level, joinedAt: serverTimestamp() });
      batch.update(groupRef, { memberCount: currentCount + 1 });
    } else {
      batch.delete(memberRef);
      batch.update(groupRef, { memberCount: Math.max(0, currentCount - 1) });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchGroupPosts(groupId: string): Promise<GroupPostDoc[]> {
  const path = `studyGroups/${groupId}/posts`;
  try {
    const q = query(collection(db, path), where('authorId', '!=', ''), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<GroupPostDoc, 'id'>) }))
      .sort((a, b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createGroupPost(
  groupId: string,
  post: Omit<GroupPostDoc, 'id' | 'helpfulCount' | 'createdAt'>,
): Promise<void> {
  const path = `studyGroups/${groupId}/posts`;
  try {
    await setDoc(doc(collection(db, path)), {
      ...post,
      helpfulCount: 0,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function rsvpGroupEvent(
  groupId: string,
  uid: string,
  displayName: string,
  currentRsvpCount: number,
): Promise<void> {
  const path = `studyGroups/${groupId}/rsvps/${uid}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'studyGroups', groupId, 'rsvps', uid), {
      uid,
      displayName,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'studyGroups', groupId), {
      upcomingRsvpCount: currentRsvpCount + 1,
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchSkillSwapOffers(): Promise<SkillSwapOfferDoc[]> {
  const path = 'skillSwapOffers';
  try {
    const q = query(collection(db, path), where('creditsCost', '>=', 5), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SkillSwapOfferDoc, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createSkillSwapOffer(
  uid: string,
  data: Pick<SkillSwapOfferDoc, 'ownerName' | 'level' | 'institution' | 'offers' | 'subjects' | 'creditsCost' | 'availability'>,
): Promise<void> {
  const path = 'skillSwapOffers';
  try {
    await setDoc(doc(collection(db, path)), {
      ownerId: uid,
      ...data,
      rating: 0,
      isVerified: false,
      isDemo: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchCreditTransactions(uid: string): Promise<CreditTransactionDoc[]> {
  const path = 'creditTransactions';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<CreditTransactionDoc, 'id'>) }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchPayments(uid: string): Promise<PaymentDoc[]> {
  const path = 'payments';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentDoc, 'id'>) }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function requestPaymentRefund(paymentId: string): Promise<void> {
  const path = `payments/${paymentId}`;
  try {
    await updateDoc(doc(db, 'payments', paymentId), {
      status: 'refund_requested',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchNotifications(uid: string): Promise<NotificationDoc[]> {
  const path = 'notifications';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationDoc, 'id'>) }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function markNotificationRead(notifId: string): Promise<void> {
  const path = `notifications/${notifId}`;
  try {
    await updateDoc(doc(db, 'notifications', notifId), { read: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function submitSafetyReport(
  reporterId: string,
  targetType: 'user' | 'tutor' | 'group' | 'post' | 'message',
  targetId: string,
  reason: string,
  details: string,
): Promise<void> {
  const path = 'safetyReports';
  try {
    await setDoc(doc(collection(db, path)), {
      reporterId,
      targetType,
      targetId: sanitizeId(targetId),
      reason: reason.slice(0, 120),
      details: details.slice(0, 600),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchPricingConfig(): Promise<PlatformPricing> {
  const path = 'platformConfig/pricing';
  try {
    const snap = await getDoc(doc(db, 'platformConfig', 'pricing'));
    if (!snap.exists()) return DEFAULT_PRICING;
    return { ...DEFAULT_PRICING, ...(snap.data() as Partial<PlatformPricing>) };
  } catch {
    return DEFAULT_PRICING;
  }
}

// Admin operations (protected by isAdmin() in firestore.rules)
export async function adminSeedDemoCatalog(adminId: string): Promise<void> {
  const batch = writeBatch(db);
  DEMO_TUTORS.forEach((tutor, idx) => {
    batch.set(doc(db, 'tutorProfiles', `demo-tutor-${idx + 1}`), {
      ...tutor,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
  DEMO_GROUPS.forEach((group, idx) => {
    batch.set(doc(db, 'studyGroups', `demo-group-${idx + 1}`), {
      ...group,
      createdAt: serverTimestamp(),
    });
  });
  DEMO_SKILLSWAP_OFFERS.forEach((offer, idx) => {
    batch.set(doc(db, 'skillSwapOffers', `demo-swap-${idx + 1}`), {
      ...offer,
      createdAt: serverTimestamp(),
    });
  });
  batch.set(doc(db, 'platformConfig', 'pricing'), {
    ...DEFAULT_PRICING,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(collection(db, 'adminAuditLogs')), {
    adminId,
    action: 'SEED_DEMO_CATALOG',
    targetType: 'platform',
    targetId: 'demo-catalog',
    details: 'Initialised demo tutors, study groups, SkillSwap offers, and pricing.',
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'demo-catalog');
  }
}

export async function adminVerifyTutor(
  adminId: string,
  tutorId: string,
  status: 'approved' | 'rejected',
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'tutorProfiles', tutorId), {
    isVerified: status === 'approved',
    verificationStatus: status,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(collection(db, 'adminAuditLogs')), {
    adminId,
    action: status === 'approved' ? 'APPROVE_TUTOR' : 'REJECT_TUTOR',
    targetType: 'tutor',
    targetId: tutorId,
    details: `Set verificationStatus to ${status}`,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `tutorProfiles/${tutorId}`);
  }
}

export async function adminSavePricing(adminId: string, pricing: PlatformPricing): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, 'platformConfig', 'pricing'), {
    ...pricing,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(collection(db, 'adminAuditLogs')), {
    adminId,
    action: 'UPDATE_PRICING',
    targetType: 'platformConfig',
    targetId: 'pricing',
    details: `Quick Help ₦${pricing.quickHelpBaseNgn}, Peer 30m ₦${pricing.peerTutor30MinNgn}`,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'platformConfig/pricing');
  }
}

export async function adminFetchReports(): Promise<Array<Record<string, unknown> & { id: string }>> {
  const path = 'safetyReports';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}
