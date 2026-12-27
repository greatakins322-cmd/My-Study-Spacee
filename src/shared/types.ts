export type UserRole = 'student' | 'peer_tutor' | 'expert' | 'parent';

export type NavTab = 'home' | 'learn' | 'help' | 'community' | 'progress';

export type SubView =
  | 'main'
  | 'assistant'
  | 'calendar'
  | 'focus'
  | 'weekly_review'
  | 'tutors'
  | 'tutor_profile'
  | 'book_session'
  | 'experts'
  | 'group_detail'
  | 'skillswap'
  | 'messages'
  | 'notifications'
  | 'profile'
  | 'admin'
  | 'help_history';

export type ConfidenceLevel =
  | 'unset'
  | 'still_confused'
  | 'need_practice'
  | 'getting_better'
  | 'confident'
  | 'mastered';

export type SupportFormat = 'step_by_step' | 'short_explanation' | 'hint_only' | 'practice_question';

export interface UserDoc {
  uid: string;
  displayName: string;
  email?: string;
  phone?: string;
  photoURL?: string;
  role: UserRole;
  onboardingCompleted: boolean;
  lowDataMode: boolean;
  notificationsEnabled: boolean;
  timezone: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentProfileDoc {
  uid: string;
  institution: string;
  department?: string;
  course?: string;
  level: string;
  semester?: string;
  subjects: string[];
  goals: string[];
  challenges?: string[];
  studyDays?: string[];
  studyWindow?: string;
  weeklyGoalHours?: number;
  creditsBalance: number;
  streakDays: number;
  upcomingAssessment?: string;
  upcomingAssessmentDate?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TutorProfileDoc {
  id: string;
  ownerId: string;
  name: string;
  tutorType: 'peer_tutor' | 'expert';
  title: string;
  institution: string;
  bio: string;
  category?: string;
  subjects: string[];
  tags?: string[];
  pricePer30Min: number;
  pricePer60Min: number;
  availabilityLabel?: string;
  availableSlots: string[];
  isVerified: boolean;
  verificationStatus: 'pending' | 'approved' | 'rejected';
  isDemo: boolean;
  rating: number;
  sessionsCount: number;
  voiceIntroDuration?: string;
  voiceIntroSizeKb?: number;
}

export interface CalendarEventDoc {
  id: string;
  ownerId: string;
  title: string;
  type: 'lecture' | 'practical' | 'deadline' | 'exam' | 'study' | 'tutoring' | 'group' | 'reminder';
  subject?: string;
  date: string;
  startTime: string;
  endTime: string;
  location?: string;
  notes?: string;
  source: 'manual' | 'ai_approved' | 'booking';
  status: 'scheduled' | 'completed' | 'missed';
}

export interface TopicProgressDoc {
  id: string;
  ownerId: string;
  topicId: string;
  subject: string;
  moduleName?: string;
  topicTitle: string;
  status: 'not_started' | 'in_progress' | 'completed';
  confidence: ConfidenceLevel;
  estimatedMinutes?: number;
  bestQuizScore?: number;
  savedOffline: boolean;
}

export interface QuizAttemptDoc {
  id: string;
  ownerId: string;
  topicId: string;
  subject: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  confidenceAfter?: string;
  createdAt?: { seconds?: number };
}

export interface FocusSessionDoc {
  id: string;
  ownerId: string;
  taskTitle: string;
  subject: string;
  durationMinutes: number;
  mode: 'focus_25' | 'break_5' | 'extended_50' | 'custom';
  createdAt?: { seconds?: number };
}

export interface QuickHelpDoc {
  id: string;
  ownerId: string;
  subject: string;
  topic: string;
  question: string;
  supportType: SupportFormat;
  status: 'submitted' | 'waiting' | 'in_progress' | 'answered' | 'closed';
  priceNgn: number;
  usedFreeMonthly: boolean;
  responseText?: string;
  responseSource: 'none' | 'ai_guidance' | 'human_tutor';
  responderName?: string;
  saved: boolean;
  rating?: number;
  attachmentLabel?: string;
  voiceNoteDurationSec?: number;
  createdAt?: { seconds?: number };
}

export interface BookingDoc {
  id: string;
  studentId: string;
  studentName: string;
  tutorId: string;
  tutorOwnerId: string;
  tutorName: string;
  tutorType: 'peer_tutor' | 'expert';
  subject: string;
  topicNotes?: string;
  date: string;
  time: string;
  durationMinutes: number;
  slotKey: string;
  sessionFeeNgn: number;
  creditsUsed: number;
  creditDiscountNgn: number;
  totalNgn: number;
  paymentMethod: 'debit_card_sandbox' | 'bank_transfer_sandbox';
  paymentStatus: 'sandbox_paid' | 'refund_requested' | 'refunded';
  status: 'confirmed' | 'completed' | 'cancelled';
}

export interface StudyGroupDoc {
  id: string;
  name: string;
  subject: string;
  institution?: string;
  description: string;
  rules: string;
  activityStatus?: string;
  memberCount: number;
  moderationStatus: string;
  upcomingEventTitle?: string;
  upcomingEventTime?: string;
  upcomingRsvpCount?: number;
  isDemo: boolean;
}

export interface GroupPostDoc {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  body: string;
  type: 'discussion' | 'resource' | 'voice_note' | 'quiz_prompt';
  resourceLabel?: string;
  voiceDurationSec?: number;
  fileSizeKb?: number;
  helpfulCount: number;
  createdAt?: { seconds?: number };
}

export interface SkillSwapOfferDoc {
  id: string;
  ownerId: string;
  ownerName: string;
  level: string;
  institution?: string;
  offers: string;
  subjects?: string[];
  creditsCost: number;
  availability?: string;
  rating?: number;
  isVerified: boolean;
  isDemo: boolean;
}

export interface CreditTransactionDoc {
  id: string;
  ownerId: string;
  type: 'earned' | 'spent' | 'bonus';
  amount: number;
  description: string;
  refType: string;
  refId?: string;
  createdAt?: { seconds?: number };
}

export interface PaymentDoc {
  id: string;
  ownerId: string;
  purpose: 'quick_help' | 'tutor_booking' | 'expert_session' | 'group_study' | 'plus_subscription';
  description: string;
  subtotalNgn: number;
  creditDiscountNgn: number;
  totalNgn: number;
  method: 'debit_card_sandbox' | 'bank_transfer_sandbox' | 'free_starter';
  status: 'sandbox_paid' | 'refund_requested' | 'refunded';
  reference: string;
  isSimulated: boolean;
  createdAt?: { seconds?: number };
}

export interface NotificationDoc {
  id: string;
  ownerId: string;
  title: string;
  body: string;
  category: 'quick_help' | 'booking' | 'group' | 'credits' | 'milestone' | 'reminder' | 'assessment';
  read: boolean;
  createdAt?: { seconds?: number };
}

export interface PlatformPricing {
  quickHelpBaseNgn: number;
  peerTutor30MinNgn: number;
  peerTutor60MinNgn: number;
  groupStudyNgn: number;
  plusMonthlyNgn: number;
  schoolMonthlyNgn: number;
  creditsPer100Ngn: number;
}
