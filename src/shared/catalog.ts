import type { PlatformPricing, StudyGroupDoc, TutorProfileDoc, SkillSwapOfferDoc } from './types';

export const BRAND_LOGO_URL = '/assets/aistudio/My_Study_Space_Logo_80509406.png';

export const DEFAULT_PRICING: PlatformPricing = {
  quickHelpBaseNgn: 500,
  peerTutor30MinNgn: 1500,
  peerTutor60MinNgn: 2800,
  groupStudyNgn: 800,
  plusMonthlyNgn: 2500,
  schoolMonthlyNgn: 500,
  creditsPer100Ngn: 10,
};

export const NIGERIAN_INSTITUTIONS = [
  'University of Lagos (UNILAG)',
  'University of Ibadan (UI)',
  'Lagos State University (LASU)',
  'Yaba College of Technology (YABATECH)',
  'Federal University of Technology, Akure (FUTA)',
  'Obafemi Awolowo University (OAU)',
  'Ahmadu Bello University (ABU)',
  'University of Nigeria, Nsukka (UNN)',
  'Covenant University',
  'Senior Secondary School (WAEC / NECO / JAMB)',
];

export const SUBJECT_LIST = [
  'Mathematics',
  'Chemistry',
  'Physics',
  'Computer Science',
  'Biology',
  'English Language',
  'Economics',
  'Accounting',
];

export const ACADEMIC_LEVELS = [
  'SS1–SS3 (WAEC/JAMB)',
  '100 Level',
  '200 Level',
  '300 Level',
  '400 Level',
  '500 Level',
  'ND1 / ND2',
  'HND1 / HND2',
  'Postgraduate',
];

export const LEARNING_GOALS = [
  'Improve academic performance',
  'Understand difficult topics',
  'Prepare for examinations',
  'Find study partners',
  'Improve study habits',
  'Develop new skills',
];

export const STUDY_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export interface CurriculumQuestion {
  q: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface CurriculumTopic {
  topicId: string;
  subject: string;
  moduleName: string;
  topicTitle: string;
  description: string;
  estimatedMinutes: number;
  resourceSummary: string;
  offlineSizeKb: number;
  notesContent: string[];
  quiz: CurriculumQuestion[];
}

export const CURRICULUM_TOPICS: CurriculumTopic[] = [
  {
    topicId: 'mth-linear-eq',
    subject: 'Mathematics',
    moduleName: 'Algebra',
    topicTitle: 'Linear Equations',
    description: 'Single-variable balancing and word problems',
    estimatedMinutes: 25,
    resourceSummary: 'Worked notes + 3 JAMB-style practice questions',
    offlineSizeKb: 42,
    notesContent: [
      'A linear equation keeps the unknown raised to power 1 (for example, 3(2x − 4) = 5x + 2).',
      'Always expand brackets first, collect like terms on opposite sides, and check your final value by substituting back into the original equation.',
      'Watch negative signs carefully when moving a term across the equals sign: subtraction flips to addition and vice versa.',
    ],
    quiz: [
      {
        q: 'Solve for x: 3(2x − 4) = 5x + 2',
        options: ['x = 10', 'x = 14', 'x = 6', 'x = −10'],
        answerIndex: 1,
        explanation: 'Expanding gives 6x − 12 = 5x + 2. Subtract 5x and add 12 to get x = 14.',
      },
      {
        q: 'If 4y − 7 = 2y + 9, what is y?',
        options: ['8', '1', '2', '16'],
        answerIndex: 0,
        explanation: '4y − 2y = 9 + 7 → 2y = 16 → y = 8.',
      },
      {
        q: 'A pen costs ₦x and a notebook costs ₦(x + 300). Together they cost ₦900. Find x.',
        options: ['₦600', '₦450', '₦300', '₦200'],
        answerIndex: 2,
        explanation: '2x + 300 = 900 → 2x = 600 → x = ₦300.',
      },
    ],
  },
  {
    topicId: 'mth-simultaneous-eq',
    subject: 'Mathematics',
    moduleName: 'Algebra',
    topicTitle: 'Simultaneous Equations',
    description: 'Substitution and elimination methods',
    estimatedMinutes: 35,
    resourceSummary: 'Worked notes + 3 practice questions',
    offlineSizeKb: 58,
    notesContent: [
      'Use elimination when matching coefficients line up cleanly; multiply one or both equations so the variable cancels when you add or subtract.',
      'Remember: when subtracting equation (2) from equation (1), distribute the minus sign to EVERY term in equation (2).',
      'Use substitution when one equation already expresses x or y on its own.',
    ],
    quiz: [
      {
        q: 'Solve: x + y = 10 and x − y = 4',
        options: ['x = 7, y = 3', 'x = 6, y = 4', 'x = 8, y = 2', 'x = 5, y = 5'],
        answerIndex: 0,
        explanation: 'Adding the equations gives 2x = 14, so x = 7 and y = 10 − 7 = 3.',
      },
      {
        q: 'When subtracting (2x − y = 3) from (2x + 3y = 11), what is the new left side?',
        options: ['2y', '4y', '−4y', '−2y'],
        answerIndex: 1,
        explanation: '(2x + 3y) − (2x − y) = 3y + y = 4y.',
      },
      {
        q: 'If y = 2x and 3x + y = 15, find x.',
        options: ['5', '2', '3', '6'],
        answerIndex: 2,
        explanation: 'Substitute y = 2x into 3x + 2x = 15 → 5x = 15 → x = 3.',
      },
    ],
  },
  {
    topicId: 'mth-quadratic-eq',
    subject: 'Mathematics',
    moduleName: 'Algebra',
    topicTitle: 'Quadratic Equations',
    description: 'Factorisation, completing the square, formula',
    estimatedMinutes: 40,
    resourceSummary: 'Factoring cheat sheet + 3 practice questions',
    offlineSizeKb: 64,
    notesContent: [
      'Standard quadratic form is ax² + bx + c = 0. Look for two numbers that multiply to ac and add to b.',
      'When factoring feels slow, apply x = [−b ± √(b² − 4ac)] / 2a.',
      'The discriminant Δ = b² − 4ac tells you whether roots are real and distinct (Δ > 0), equal (Δ = 0), or complex (Δ < 0).',
    ],
    quiz: [
      {
        q: 'Factorise x² − 5x + 6 = 0',
        options: ['(x − 2)(x − 3) = 0', '(x + 2)(x + 3) = 0', '(x − 1)(x − 6) = 0', '(x − 2)(x + 3) = 0'],
        answerIndex: 0,
        explanation: '−2 and −3 multiply to +6 and add to −5.',
      },
      {
        q: 'For x² − 6x + 9 = 0, the roots are:',
        options: ['x = 3 only (equal roots)', 'x = ±3', 'x = −3 only', 'No real roots'],
        answerIndex: 0,
        explanation: '(x − 3)² = 0 gives equal real roots x = 3.',
      },
      {
        q: 'What is the discriminant of 2x² + 4x + 2 = 0?',
        options: ['16', '0', '8', '−8'],
        answerIndex: 1,
        explanation: 'b² − 4ac = 16 − 4(2)(2) = 0.',
      },
    ],
  },
  {
    topicId: 'mth-integration-parts',
    subject: 'Mathematics',
    moduleName: 'Calculus',
    topicTitle: 'Integration by Parts',
    description: 'LIATE rule and reversing the product rule',
    estimatedMinutes: 30,
    resourceSummary: 'LIATE guide + worked examples',
    offlineSizeKb: 48,
    notesContent: [
      'Integration by parts reverses the product rule: ∫u dv = uv − ∫v du.',
      'Use LIATE to choose u first: Logarithmic, Inverse trig, Algebraic (x, x²), Trig, Exponential.',
      'Pick u so differentiating it simplifies the remaining integral.',
    ],
    quiz: [
      {
        q: 'In ∫ x·eˣ dx, which should you choose as u using LIATE?',
        options: ['eˣ', 'x', 'x·eˣ', 'dx'],
        answerIndex: 1,
        explanation: 'Algebraic (x) comes before Exponential (eˣ) in LIATE.',
      },
      {
        q: 'What is the correct formula for integration by parts?',
        options: ['uv + ∫v du', 'uv − ∫v du', 'u dv − v du', 'u′v + uv′'],
        answerIndex: 1,
        explanation: '∫u dv = uv − ∫v du.',
      },
      {
        q: 'Evaluate ∫ x·eˣ dx:',
        options: ['x·eˣ − eˣ + C', 'x·eˣ + eˣ + C', 'x²·eˣ + C', 'eˣ + C'],
        answerIndex: 0,
        explanation: 'u = x, dv = eˣ dx → du = dx, v = eˣ → x·eˣ − ∫eˣ dx = x·eˣ − eˣ + C.',
      },
    ],
  },
  {
    topicId: 'chm-redox',
    subject: 'Chemistry',
    moduleName: 'Physical & Inorganic',
    topicTitle: 'Redox Equations in Acidic Medium',
    description: 'Half-reaction balancing with H⁺ and H₂O',
    estimatedMinutes: 30,
    resourceSummary: 'Stepwise balancing template',
    offlineSizeKb: 45,
    notesContent: [
      'Split into oxidation and reduction half-equations first.',
      'Balance atoms other than O and H, then add H₂O for O, H⁺ for H, and e⁻ for charge.',
      'Multiply half-reactions so electrons cancel cleanly before adding together.',
    ],
    quiz: [
      {
        q: 'In acidic medium, which species balances missing oxygen atoms?',
        options: ['OH⁻', 'H₂O', 'O₂', 'H₂'],
        answerIndex: 1,
        explanation: 'Add H₂O to the oxygen-deficient side, then balance H with H⁺.',
      },
      {
        q: 'Oxidation is defined as:',
        options: ['Gain of electrons', 'Loss of electrons', 'Decrease in oxidation number', 'Adding water'],
        answerIndex: 1,
        explanation: 'OIL RIG: Oxidation Is Loss of electrons.',
      },
      {
        q: 'What is the oxidation state of Mn in MnO₄⁻?',
        options: ['+4', '+5', '+6', '+7'],
        answerIndex: 3,
        explanation: 'Mn + 4(−2) = −1 → Mn = +7.',
      },
    ],
  },
  {
    topicId: 'chm-titration',
    subject: 'Chemistry',
    moduleName: 'Volumetric Analysis',
    topicTitle: 'Acid–Base Titration',
    description: 'Mole ratios, indicators, and WAEC/UTME calculations',
    estimatedMinutes: 25,
    resourceSummary: 'Practical checklist + calculation formula',
    offlineSizeKb: 38,
    notesContent: [
      'Use (CₐVₐ)/(C_bV_b) = nₐ/n_b where nₐ and n_b come from the balanced equation.',
      'Use concordant titre values (within 0.10–0.20 cm³) when finding the average volume.',
      'Methyl orange suits strong acid + weak base; phenolphthalein suits weak acid + strong base.',
    ],
    quiz: [
      {
        q: 'Which indicator works best for HCl vs NH₃?',
        options: ['Phenolphthalein', 'Methyl orange', 'Starch', 'Bromine water'],
        answerIndex: 1,
        explanation: 'Strong acid vs weak base has an acidic equivalence point, suited for methyl orange.',
      },
      {
        q: 'For H₂SO₄ + 2NaOH → Na₂SO₄ + 2H₂O, what is nₐ / n_b?',
        options: ['2/1', '1/2', '1/1', '1/3'],
        answerIndex: 1,
        explanation: '1 mol acid reacts with 2 mol base.',
      },
    ],
  },
  {
    topicId: 'phy-kinematics',
    subject: 'Physics',
    moduleName: 'Mechanics',
    topicTitle: 'Kinematics & Motion',
    description: 'Equations of uniform acceleration and velocity–time graphs',
    estimatedMinutes: 25,
    resourceSummary: 'Formula card + graph reading drill',
    offlineSizeKb: 40,
    notesContent: [
      'Four core SUVAT formulas: v = u + at, s = ut + ½at², v² = u² + 2as, s = ½(u + v)t.',
      'On a velocity–time graph, the slope equals acceleration and the area under the line equals displacement.',
      'Always convert km/h to m/s by dividing by 3.6.',
    ],
    quiz: [
      {
        q: 'What does the area under a velocity–time graph represent?',
        options: ['Acceleration', 'Displacement', 'Force', 'Momentum'],
        answerIndex: 1,
        explanation: 'Area = velocity × time = displacement.',
      },
      {
        q: 'A car starts from rest and accelerates at 2 m/s² for 5 s. Its speed is:',
        options: ['7 m/s', '10 m/s', '25 m/s', '2.5 m/s'],
        answerIndex: 1,
        explanation: 'v = u + at = 0 + 2(5) = 10 m/s.',
      },
    ],
  },
  {
    topicId: 'csc-python-basics',
    subject: 'Computer Science',
    moduleName: 'Programming Foundations',
    topicTitle: 'Python Functions & Debugging',
    description: 'Writing reusable functions and tracing common errors',
    estimatedMinutes: 30,
    resourceSummary: 'Starter code patterns + trace exercises',
    offlineSizeKb: 50,
    notesContent: [
      'Define functions with def name(params): and return values rather than only printing them.',
      'Read tracebacks from the bottom line upward to spot the exact error type and line number.',
      'Check edge cases such as empty lists, zero division, and string vs integer types.',
    ],
    quiz: [
      {
        q: 'What keyword defines a function in Python?',
        options: ['func', 'function', 'def', 'fn'],
        answerIndex: 2,
        explanation: 'Python functions are declared using def.',
      },
      {
        q: 'Which error occurs when calling int("abc")?',
        options: ['TypeError', 'ValueError', 'IndexError', 'SyntaxError'],
        answerIndex: 1,
        explanation: '"abc" is a valid string type but cannot be parsed as a base-10 integer.',
      },
    ],
  },
];

// Clearly labelled demonstration seed records for admin-initialised showcase
export const DEMO_TUTORS: Omit<TutorProfileDoc, 'id'>[] = [
  {
    ownerId: 'demo-tunde-adeyemi',
    name: 'Tunde Adeyemi',
    tutorType: 'peer_tutor',
    title: '400L B.Sc. Mathematics • Peer Tutor',
    institution: 'University of Lagos (UNILAG)',
    bio: 'I break down tricky algebra and calculus steps into plain everyday language. We work through your exact assignment or past questions together so you can solve similar problems on your own.',
    category: 'Exam Prep',
    subjects: ['Mathematics', 'Physics'],
    tags: ['Algebra', 'Calculus I', 'JAMB & WAEC Maths'],
    pricePer30Min: 1500,
    pricePer60Min: 2800,
    availabilityLabel: 'Available today',
    availableSlots: ['Today, 4:30 PM', 'Tomorrow, 10:00 AM', 'Sat, 2:00 PM', 'Sun, 5:00 PM'],
    isVerified: true,
    verificationStatus: 'approved',
    isDemo: true,
    rating: 4.9,
    sessionsCount: 42,
    voiceIntroDuration: '0:42',
    voiceIntroSizeKb: 180,
  },
  {
    ownerId: 'demo-zainab-bello',
    name: 'Zainab Bello',
    tutorType: 'peer_tutor',
    title: 'Graduate Tutor • Chemistry & Biology',
    institution: 'University of Ibadan (UI)',
    bio: 'Organic chemistry reactions, stoichiometry, redox balancing, and WAEC/NECO practical prep delivered patiently with clear worked sheets.',
    category: 'Exam Prep',
    subjects: ['Chemistry', 'Biology'],
    tags: ['Organic Chemistry', 'Titration', 'WAEC Practicals'],
    pricePer30Min: 2000,
    pricePer60Min: 3600,
    availabilityLabel: 'Available tomorrow',
    availableSlots: ['Tomorrow, 11:00 AM', 'Tomorrow, 4:00 PM', 'Fri, 3:00 PM', 'Sat, 11:00 AM'],
    isVerified: true,
    verificationStatus: 'approved',
    isDemo: true,
    rating: 4.8,
    sessionsCount: 68,
    voiceIntroDuration: '0:36',
    voiceIntroSizeKb: 152,
  },
  {
    ownerId: 'demo-chidi-nwosu',
    name: 'Chidi Nwosu',
    tutorType: 'peer_tutor',
    title: 'Specialist • Computer Science & Coding',
    institution: 'Federal University of Technology, Akure (FUTA)',
    bio: 'Python fundamentals, data structures, flowcharts, and first-year CSC assignment guidance focused on helping you debug independently.',
    category: 'Coding',
    subjects: ['Computer Science', 'Mathematics'],
    tags: ['Python', 'Data Structures', 'CSC 101/201'],
    pricePer30Min: 1800,
    pricePer60Min: 3200,
    availabilityLabel: 'Available today',
    availableSlots: ['Today, 6:00 PM', 'Tomorrow, 2:00 PM', 'Sat, 4:00 PM'],
    isVerified: true,
    verificationStatus: 'approved',
    isDemo: true,
    rating: 5.0,
    sessionsCount: 31,
    voiceIntroDuration: '0:29',
    voiceIntroSizeKb: 118,
  },
  {
    ownerId: 'demo-dr-adewale',
    name: 'Dr. Oluwaseun Adewale',
    tutorType: 'expert',
    title: 'Senior Lecturer • Physics & Exam Strategy',
    institution: 'Lagos Academic Specialist (Demo)',
    bio: '12 years preparing Nigerian students for UTME, Post-UTME, and university physics assessments. Focused 1-on-1 or small-group revision sessions.',
    category: 'Exam Prep',
    subjects: ['Physics', 'Mathematics'],
    tags: ['UTME Strategy', 'Mechanics', 'Electromagnetism'],
    pricePer30Min: 4500,
    pricePer60Min: 8000,
    availabilityLabel: 'Mon, Wed & Fri',
    availableSlots: ['Tomorrow, 5:00 PM', 'Wed, 6:00 PM', 'Fri, 4:00 PM'],
    isVerified: true,
    verificationStatus: 'approved',
    isDemo: true,
    rating: 4.9,
    sessionsCount: 114,
  },
  {
    ownerId: 'demo-ngozi-eze',
    name: 'Ngozi Eze',
    tutorType: 'expert',
    title: 'Senior Software Engineer • Python & Projects',
    institution: 'Industry Mentor (Demo)',
    bio: 'Final-year project architecture, coding interviews, career direction, and practical Python mentorship for university undergraduates.',
    category: 'Coding',
    subjects: ['Computer Science'],
    tags: ['Final Year Project', 'Career Advice', 'Python'],
    pricePer30Min: 5000,
    pricePer60Min: 9000,
    availabilityLabel: 'Available Sat & Sun',
    availableSlots: ['Sat, 10:00 AM', 'Sat, 3:00 PM', 'Sun, 1:00 PM'],
    isVerified: true,
    verificationStatus: 'approved',
    isDemo: true,
    rating: 5.0,
    sessionsCount: 54,
  },
];

export const DEMO_GROUPS: Omit<StudyGroupDoc, 'id'>[] = [
  {
    name: 'UNILAG Mathematics Community',
    subject: 'Mathematics',
    institution: 'University of Lagos (Demo Circle)',
    description: 'Weekly algebra problem sets, MTH 201 past questions, and peer voice-note walkthroughs.',
    rules: 'No answer dumping — always show the step where you got stuck. Be respectful and cite past question years clearly.',
    activityStatus: 'Active now',
    memberCount: 148,
    moderationStatus: 'Moderated • Safe space',
    upcomingEventTitle: 'MTH 201 Past Questions',
    upcomingEventTime: 'Friday, 6:00 PM',
    upcomingRsvpCount: 18,
    isDemo: true,
  },
  {
    name: 'First-Year Computer Science',
    subject: 'Computer Science',
    institution: 'Nigeria Inter-Campus (Demo Circle)',
    description: 'Python basics, flowcharts, and collaborative debugging for 100-level CSC students.',
    rules: 'Share minimal code snippets when asking for help. Explain what error message you saw first.',
    activityStatus: 'Active 2h ago',
    memberCount: 96,
    moderationStatus: 'Moderated • Safe space',
    upcomingEventTitle: 'Live Python Debugging Clinic',
    upcomingEventTime: 'Saturday, 11:00 AM',
    upcomingRsvpCount: 14,
    isDemo: true,
  },
  {
    name: 'JAMB Science Preparation',
    subject: 'Chemistry',
    institution: 'WAEC / UTME Focus (Demo Circle)',
    description: 'Timed Physics, Chemistry, and Biology quizzes with daily topic recaps and formula cards.',
    rules: 'Keep posts exam-focused. Zero spam or unverified exam leak claims.',
    activityStatus: 'Active today',
    memberCount: 214,
    moderationStatus: 'Moderated • Safe space',
    upcomingEventTitle: 'Timed UTME Chemistry Sprint',
    upcomingEventTime: 'Sunday, 4:00 PM',
    upcomingRsvpCount: 31,
    isDemo: true,
  },
];

export const DEMO_SKILLSWAP_OFFERS: Omit<SkillSwapOfferDoc, 'id'>[] = [
  {
    ownerId: 'demo-sadiq-ibrahim',
    ownerName: 'Sadiq Ibrahim',
    level: '300L',
    institution: 'YABATECH (Demo)',
    offers: 'Organic Chemistry & Titration calculations',
    subjects: ['Chemistry'],
    creditsCost: 20,
    availability: 'Weekdays after 5 PM',
    rating: 4.9,
    isVerified: true,
    isDemo: true,
  },
  {
    ownerId: 'demo-kemi-balogun',
    ownerName: 'Kemi Balogun',
    level: '200L',
    institution: 'LASU (Demo)',
    offers: 'Python loops, lists & flowchart assignments',
    subjects: ['Computer Science'],
    creditsCost: 15,
    availability: 'Tue, Thu & Sat',
    rating: 4.8,
    isVerified: true,
    isDemo: true,
  },
  {
    ownerId: 'demo-ifeanyi-okoro',
    ownerName: 'Ifeanyi Okoro',
    level: '400L',
    institution: 'FUTA (Demo)',
    offers: 'Kinematics, vectors & circuit diagrams',
    subjects: ['Physics'],
    creditsCost: 20,
    availability: 'Weekends',
    rating: 4.9,
    isVerified: true,
    isDemo: true,
  },
];
