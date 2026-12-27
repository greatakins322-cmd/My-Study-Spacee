import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));

// Initialize server-side Gemini client using recommended pattern
const getAiClient = (): GoogleGenAI => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
};

const handleAiError = (res: Response, err: unknown, fallbackLabel: string) => {
  const message = err instanceof Error ? err.message : String(err);
  if (message === 'GEMINI_API_KEY_MISSING') {
    return res.status(503).json({
      error: 'The AI Study Assistant key is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets.',
    });
  }
  if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
    return res.status(403).json({
      error: 'Unable to authenticate with the AI service. Please verify your API key in Settings > Secrets.',
    });
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return res.status(429).json({
      error: 'AI quota reached for now. Please try again shortly.',
    });
  }
  console.error(`[${fallbackLabel}]`, message);
  return res.status(502).json({
    error: `Unable to complete ${fallbackLabel} right now. Please try again in a moment.`,
  });
};

const calendarItemSchema = z.object({
  title: z.string().max(120),
  type: z.string().max(40),
  date: z.string().max(20),
  startTime: z.string().max(10),
  endTime: z.string().max(10),
  subject: z.string().max(80).optional(),
});

const topicItemSchema = z.object({
  topicTitle: z.string().max(120),
  subject: z.string().max(60),
  status: z.string().max(30),
  confidence: z.string().max(30),
  bestQuizScore: z.number().min(0).max(100).optional(),
});

const studentContextSchema = z.object({
  name: z.string().max(100).default('Student'),
  institution: z.string().max(120).optional(),
  department: z.string().max(120).optional(),
  course: z.string().max(120).optional(),
  level: z.string().max(40).optional(),
  semester: z.string().max(40).optional(),
  subjects: z.array(z.string().max(60)).max(12).default([]),
  goals: z.array(z.string().max(100)).max(10).default([]),
  challenges: z.array(z.string().max(100)).max(12).default([]),
  studyDays: z.array(z.string().max(20)).max(7).default([]),
  studyWindow: z.string().max(80).optional(),
  upcomingAssessment: z.string().max(160).optional(),
  upcomingAssessmentDate: z.string().max(40).optional(),
  topics: z.array(topicItemSchema).max(40).default([]),
  calendarEvents: z.array(calendarItemSchema).max(40).default([]),
  totalFocusMinutes: z.number().min(0).max(100000).default(0),
  quizAverage: z.number().min(0).max(100).nullable().default(null),
  completedTopicsCount: z.number().min(0).max(500).default(0),
  totalTopicsCount: z.number().min(0).max(500).default(0),
  streakDays: z.number().min(0).max(3650).default(0),
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timezone: 'Africa/Lagos' });
});

// 1. Personalised AI Study Assistant conversation
const assistantBodySchema = z.object({
  message: z.string().min(1).max(1500),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(2000),
      }),
    )
    .max(12)
    .default([]),
  context: studentContextSchema,
});

app.post('/api/ai/assistant', async (req: Request, res: Response) => {
  const parsed = assistantBodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid request payload.' });
  }
  const { message, history, context } = parsed.data;

  try {
    const ai = getAiClient();
    const systemInstruction = `You are the My Study Space AI Study Assistant for Nigerian students (default timezone: Africa/Lagos).
Your tone is calm, encouraging, clear, and concise—never condescending or robotic.

CRITICAL ACCURACY RULES:
1. Rely ONLY on the student's actual stored academic context provided below.
2. NEVER invent quiz scores, completed topics, lecture times, exam dates, or achievements. If essential data is missing, gently ask the student for it.
3. Clearly distinguish measured progress (recorded quizzes/completed topics) from AI recommendations.
4. Always explain briefly WHY you recommend a specific next step, and prioritize understanding over answer dumping.
5. Keep replies scannable and mobile-friendly (short paragraphs, bullet steps when helpful, max ~180 words unless the user asks for a full walkthrough).
6. Never suggest scheduling a study block over an existing lecture, practical, or confirmed tutor booking in the calendar.

AUTHENTICATED STUDENT CONTEXT:
${JSON.stringify(context, null, 2)}`;

    const transcript = history.length
      ? `${history.map((h) => `${h.role === 'user' ? 'Student' : 'Assistant'}: ${h.text}`).join('\n\n')}\n\nStudent: ${message}`
      : message;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: transcript,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      return res.status(502).json({ error: 'The assistant returned an empty response. Please try again.' });
    }
    return res.json({ reply, source: 'ai_assistant' });
  } catch (err) {
    return handleAiError(res, err, 'assistant response');
  }
});

// 2. Smart Conflict-Free Study Plan Generator
const planBodySchema = z.object({
  context: studentContextSchema,
  focusGoal: z.string().max(240).optional(),
  startDate: z.string().max(20),
});

app.post('/api/ai/study-plan', async (req: Request, res: Response) => {
  const parsed = planBodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid study plan request.' });
  }
  const { context, focusGoal, startDate } = parsed.data;

  try {
    const ai = getAiClient();
    const prompt = `Build a realistic 3 to 5 session personal study plan starting on ${startDate} (Africa/Lagos timezone) for ${context.name}.
Focus goal: ${focusGoal || 'Strengthen weak topics and prepare for upcoming assessments'}.

EXISTING BUSY EVENTS (DO NOT overlap any of these date + startTime-endTime slots):
${JSON.stringify(context.calendarEvents)}

STUDENT SUBJECTS, PROGRESS & AVAILABILITY:
${JSON.stringify({
  subjects: context.subjects,
  challenges: context.challenges,
  studyDays: context.studyDays,
  studyWindow: context.studyWindow,
  upcomingAssessment: context.upcomingAssessment,
  upcomingAssessmentDate: context.upcomingAssessmentDate,
  topics: context.topics,
})}

Return ONLY valid JSON matching the schema. Each session should explain clearly why it was chosen.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You are an academic study planner for Nigerian students. Never overlap existing lectures, practicals, or tutor bookings. Never invent fake scores or dates.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            rationale: { type: 'string' },
            sessions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  subject: { type: 'string' },
                  date: { type: 'string' },
                  startTime: { type: 'string' },
                  endTime: { type: 'string' },
                  reason: { type: 'string' },
                },
                required: ['title', 'subject', 'date', 'startTime', 'endTime', 'reason'],
              },
            },
          },
          required: ['title', 'rationale', 'sessions'],
        },
      },
    });

    const raw = interaction.output_text?.trim() || '{}';
    const plan = JSON.parse(raw);
    return res.json({ plan });
  } catch (err) {
    return handleAiError(res, err, 'study plan generation');
  }
});

// 3. Quick Help AI-Assisted Guidance (clearly labeled separate from human tutors)
const quickHelpSchema = z.object({
  subject: z.string().min(1).max(60),
  topic: z.string().min(1).max(100),
  question: z.string().min(5).max(1500),
  supportType: z.enum(['step_by_step', 'short_explanation', 'hint_only', 'practice_question']),
  level: z.string().max(40).optional(),
  imageBase64: z.string().max(1500000).optional(),
  imageMimeType: z.enum(['image/png', 'image/jpeg', 'image/webp']).optional(),
});

app.post('/api/ai/quick-help', async (req: Request, res: Response) => {
  const parsed = quickHelpSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please complete subject, topic, and question (at least 5 characters).' });
  }
  const { subject, topic, question, supportType, level, imageBase64, imageMimeType } = parsed.data;

  const formatGuide: Record<string, string> = {
    step_by_step: 'Give a clear step-by-step walkthrough explaining the reasoning behind every step so the student learns how to solve similar problems.',
    short_explanation: 'Give a crisp, plain-language explanation of the core concept and where students commonly get stuck.',
    hint_only: 'Give ONLY 1-2 gentle hints pointing the student to the next step—do NOT reveal the final answer.',
    practice_question: 'Briefly explain the method and then give ONE similar practice question with a check-your-step tip (hide the final answer).',
  };

  try {
    const ai = getAiClient();
    const textPrompt = `Subject: ${subject}
Topic: ${topic}
Student Level: ${level || 'Nigerian university / secondary student'}
Requested format: ${supportType.replace('_', ' ')} — ${formatGuide[supportType]}

Student Question:
${question}`;

    const inputPayload =
      imageBase64 && imageMimeType
        ? [
            { type: 'image' as const, mime_type: imageMimeType, data: imageBase64 },
            { type: 'text' as const, text: textPrompt },
          ]
        : textPrompt;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: inputPayload,
      system_instruction:
        'You are a patient My Study Space learning guide. Prioritise deep understanding over dumping answers. Keep math notation clean and readable on mobile.',
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const guidance = interaction.output_text?.trim();
    if (!guidance) {
      return res.status(502).json({ error: 'Could not generate guidance. Please try again.' });
    }
    return res.json({ guidance, responseSource: 'ai_guidance', responderName: 'Study Assistant (AI Guidance)' });
  } catch (err) {
    return handleAiError(res, err, 'Quick Help guidance');
  }
});

// 4. Weekly Learning Review
const reviewBodySchema = z.object({
  context: studentContextSchema,
  weekLabel: z.string().max(40),
});

app.post('/api/ai/weekly-review', async (req: Request, res: Response) => {
  const parsed = reviewBodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid weekly review payload.' });
  }
  const { context, weekLabel } = parsed.data;

  try {
    const ai = getAiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Generate a warm, encouraging Weekly Learning Review for ${weekLabel} using ONLY this real stored student data:\n${JSON.stringify(context)}`,
      system_instruction:
        'Never shame students for missed goals or low scores. Never invent numbers or completed topics. Return valid JSON matching the schema.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            celebration: { type: 'string' },
            focusAreas: { type: 'array', items: { type: 'string' } },
            nextWeekTip: { type: 'string' },
          },
          required: ['headline', 'celebration', 'focusAreas', 'nextWeekTip'],
        },
      },
    });
    const review = JSON.parse(interaction.output_text?.trim() || '{}');
    return res.json({ review });
  } catch (err) {
    return handleAiError(res, err, 'weekly learning review');
  }
});

// 5. Sandbox / Simulated Payment Verification (never handles raw card details)
const sandboxPaymentSchema = z.object({
  purpose: z.enum(['quick_help', 'tutor_booking', 'expert_session', 'group_study', 'plus_subscription']),
  subtotalNgn: z.number().int().min(0).max(500000),
  creditsToUse: z.number().int().min(0).max(5000).default(0),
  method: z.enum(['debit_card_sandbox', 'bank_transfer_sandbox', 'free_starter']),
});

app.post('/api/payments/sandbox', (req: Request, res: Response) => {
  const parsed = sandboxPaymentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid payment parameters.' });
  }
  const { subtotalNgn, creditsToUse, method } = parsed.data;
  const maxDiscount = Math.min(subtotalNgn, creditsToUse * 10); // 10 NGN per SkillSwap credit
  const totalNgn = Math.max(0, subtotalNgn - maxDiscount);
  const reference = `SIM-MSS-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

  return res.json({
    reference,
    subtotalNgn,
    creditDiscountNgn: maxDiscount,
    creditsUsed: Math.ceil(maxDiscount / 10),
    totalNgn,
    method,
    status: 'sandbox_paid',
    isSimulated: true,
    notice: 'Simulated sandbox payment only — no real money was charged.',
  });
});

// Mount Vite in development or static dist/ in production
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const staticRoot = fs.existsSync(distPath) ? distPath : __dirname;
    app.use(express.static(staticRoot));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(staticRoot, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`My Study Space server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
