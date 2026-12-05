// Client de l'API FastAPI. La session est un cookie httpOnly posé par le serveur :
// le JavaScript ne voit jamais le jeton, il envoie seulement le cookie (credentials).
// En développement, Vite redirige /api vers http://localhost:8000 (vite.config.ts).

import type { Assessment, ChatMessage, Conversation, DimensionCode, DimensionResult, Feedback, Questionnaire, Recommendation, User } from '../types'

const BASE = '/api/v1'

export class ApiError extends Error {
  status: number
  code?: string

  constructor(status: number, message: string, code?: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

const NETWORK_MESSAGE = 'Impossible de joindre le serveur MindAI. Vérifie ta connexion et réessaie.'

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      credentials: 'include',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, NETWORK_MESSAGE, 'network')
  }
  if (res.status === 204) return undefined as T
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const detail = data && typeof data.detail === 'string' ? data.detail : 'Une erreur est survenue. Réessaie.'
    throw new ApiError(res.status, detail, data?.code)
  }
  return data as T
}

// --- Formats de l'API (snake_case) et conversion -------------------------------

interface ApiUser {
  id: string
  first_name: string
  email: string
  role: User['role']
  language: User['language']
  faculty: string | null
  level: string | null
  created_at: string
}

interface ApiMessage {
  id: string
  role: ChatMessage['role']
  content: string
  created_at: string
}

interface ApiConversationSummary {
  id: string
  title: string
  created_at: string
  updated_at: string
}

interface ApiConversation extends ApiConversationSummary {
  messages: ApiMessage[]
}

const toUser = (u: ApiUser): User => ({
  id: u.id,
  firstName: u.first_name,
  email: u.email,
  role: u.role,
  language: u.language,
  faculty: u.faculty ?? undefined,
  level: u.level ?? undefined,
  createdAt: u.created_at,
})

const toMessage = (m: ApiMessage): ChatMessage => ({ id: m.id, role: m.role, content: m.content, createdAt: m.created_at })

const toConversation = (c: ApiConversationSummary, messages: ApiMessage[] = []): Conversation => ({
  id: c.id,
  title: c.title,
  updatedAt: c.updated_at,
  messages: messages.map(toMessage),
})

interface ApiQuestionnaire {
  code: string
  dimension: Questionnaire['dimension']
  title: string
  description: string
  scale_min: number
  scale_max: number
  scale_labels: string[]
  questions: { id: string; position: number; text: string }[]
}

interface ApiAssessment {
  id: string
  completed_at: string
  scoring_version: string
  results: DimensionResult[]
}

interface ApiRecommendation {
  id: string
  code: string
  title: string
  summary: string
  steps: string[]
  dimension: Recommendation['dimension']
  duration_min: number
  reason: string
  feedback: Feedback
}

const toQuestionnaire = (q: ApiQuestionnaire): Questionnaire => ({
  code: q.code,
  dimension: q.dimension,
  title: q.title,
  description: q.description,
  scaleLabels: q.scale_labels,
  scaleMin: q.scale_min,
  questions: q.questions.map((x) => ({ id: x.id, text: x.text })),
})

const toAssessment = (a: ApiAssessment): Assessment => ({ id: a.id, completedAt: a.completed_at, results: a.results })

const toRecommendation = (r: ApiRecommendation): Recommendation => ({
  id: r.id,
  code: r.code,
  title: r.title,
  summary: r.summary,
  steps: r.steps,
  dimension: r.dimension,
  durationMin: r.duration_min,
  reason: r.reason,
  feedback: r.feedback,
})

// --- MindAnalytics (agrégats uniquement ; null = groupe masqué, moins de 10 personnes) ---

export type AnalyticsPeriod = '30j' | '90j' | '12m'

interface AnalyticsKpis {
  participants: number | null
  assessments: number | null
  useful_rate: number | null
  retake_rate: number | null
}

export interface Analytics {
  period: AnalyticsPeriod
  min_group_size: number
  enough_data: boolean
  kpis: AnalyticsKpis & { delta: AnalyticsKpis }
  trends: ({ label: string; participants: number | null; masked: boolean } & Record<DimensionCode, number | null>)[]
  main_difficulty: { dimension: DimensionCode | 'none'; share: number }[]
  average_scores: { dimension: DimensionCode; score: number }[]
  recommendations: { code: string; title: string; participants: number | null; useful_rate: number | null; masked: boolean }[]
  by_faculty: { faculty: string; participants: number | null; stress: number | null; masked: boolean }[]
}

export const analyticsExportUrl = (period: AnalyticsPeriod) => `${BASE}/admin/analytics/export.csv?period=${period}`

// --- Authentification et compte -------------------------------------------------

export interface ConsentState {
  terms: boolean
  research: boolean
}

export const api = {
  me: async () => toUser(await request<ApiUser>('GET', '/auth/me')),
  login: async (email: string, password: string) => toUser(await request<ApiUser>('POST', '/auth/login', { email, password })),
  register: async (input: { firstName: string; email: string; password: string; consentTerms: boolean; consentResearch: boolean }) =>
    toUser(
      await request<ApiUser>('POST', '/auth/register', {
        first_name: input.firstName,
        email: input.email,
        password: input.password,
        consent_terms: input.consentTerms,
        consent_research: input.consentResearch,
      }),
    ),
  logout: () => request<void>('POST', '/auth/logout'),

  updateMe: async (patch: { firstName?: string; language?: User['language']; faculty?: string; level?: string }) =>
    toUser(
      await request<ApiUser>('PATCH', '/users/me', {
        first_name: patch.firstName,
        language: patch.language,
        faculty: patch.faculty,
        level: patch.level,
      }),
    ),
  exportMe: () => request<unknown>('GET', '/users/me/export'),
  deleteMe: () => request<void>('DELETE', '/users/me'),
  consents: () => request<ConsentState>('GET', '/consents'),
  setConsent: (consentType: 'terms' | 'research', granted: boolean) =>
    request<ConsentState>('POST', '/consents', { consent_type: consentType, granted }),

  // --- MindProfile --------------------------------------------------------------

  startAssessment: async () => {
    const r = await request<{ id: string; questionnaires: ApiQuestionnaire[] }>('POST', '/assessments')
    return { id: r.id, questionnaires: r.questionnaires.map(toQuestionnaire) }
  },
  saveResponses: (id: string, answers: Record<string, number>) =>
    request<void>('PUT', `/assessments/${id}/responses`, {
      responses: Object.entries(answers).map(([questionId, value]) => ({ question_id: questionId, value })),
    }),
  submitAssessment: async (id: string) => toAssessment(await request<ApiAssessment>('POST', `/assessments/${id}/submit`)),
  assessments: async () => (await request<ApiAssessment[]>('GET', '/assessments')).map(toAssessment),
  deleteAssessments: () => request<void>('DELETE', '/assessments'),

  // --- MindCoach ----------------------------------------------------------------

  goals: async () => (await request<{ goals: string[] }>('GET', '/goals')).goals,
  saveGoals: async (goals: string[]) => (await request<{ goals: string[] }>('PUT', '/goals', { goals })).goals,
  recommendations: async () => (await request<ApiRecommendation[]>('GET', '/recommendations')).map(toRecommendation),
  regenerateRecommendations: async () => (await request<ApiRecommendation[]>('POST', '/recommendations/generate')).map(toRecommendation),
  sendFeedback: (id: string, value: Feedback) => request<void>('POST', `/recommendations/${id}/feedback`, { value }),

  // --- MindAnalytics (administrateurs) --------------------------------------------

  analytics: (period: AnalyticsPeriod) => request<Analytics>('GET', `/admin/analytics?period=${period}`),

  // --- MindBot ------------------------------------------------------------------

  chatConfig: async () => {
    const c = await request<{ suggestions: string[]; max_message_chars: number; max_messages_per_conversation: number }>('GET', '/chat/suggestions')
    return { suggestions: c.suggestions, maxMessageChars: c.max_message_chars, maxMessagesPerConversation: c.max_messages_per_conversation }
  },
  conversations: async () => (await request<ApiConversationSummary[]>('GET', '/conversations')).map((c) => toConversation(c)),
  conversation: async (id: string) => {
    const c = await request<ApiConversation>('GET', `/conversations/${id}`)
    return toConversation(c, c.messages)
  },
  createConversation: async () => toConversation(await request<ApiConversationSummary>('POST', '/conversations', {})),
  deleteConversation: (id: string) => request<void>('DELETE', `/conversations/${id}`),
  deleteAllConversations: () => request<void>('DELETE', '/conversations'),
  sendMessage: async (id: string, content: string) => {
    const r = await request<{
      user_message: ApiMessage
      assistant_message: ApiMessage
      help_suggested: boolean
      conversation: ApiConversationSummary
    }>('POST', `/conversations/${id}/messages`, { content })
    return {
      userMessage: toMessage(r.user_message),
      assistantMessage: toMessage(r.assistant_message),
      helpSuggested: r.help_suggested,
      conversation: toConversation(r.conversation),
    }
  },
}
