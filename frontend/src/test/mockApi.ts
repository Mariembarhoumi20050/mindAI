import { vi } from 'vitest'

// Faux serveur pour les tests : remplace fetch par des réponses prévues.
// Clé : « MÉTHODE /chemin » (sans /api/v1), « * » remplace un segment.

type Handler = (body: unknown) => { status?: number; json?: unknown }

export interface ApiCall {
  method: string
  path: string
  body: unknown
}

export function mockApi(routes: Record<string, Handler>) {
  const calls: ApiCall[] = []
  const entries = Object.entries(routes).map(([key, handler]) => {
    const [method, pattern] = key.split(' ')
    const re = new RegExp(`^${pattern.replace(/\*/g, '[^/]+')}$`)
    return { method, re, handler }
  })

  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString()
    const path = url.replace(/^.*\/api\/v1/, '')
    const method = init?.method ?? 'GET'
    const body = init?.body ? JSON.parse(String(init.body)) : undefined
    calls.push({ method, path, body })
    // Les paramètres (?period=…) ne comptent pas pour choisir la route ; ils restent dans `calls`
    const match = entries.find((e) => e.method === method && e.re.test(path.split('?')[0]))
    const { status = 200, json } = match ? match.handler(body) : { status: 404, json: { detail: 'Introuvable.' } }
    return new Response(status === 204 ? null : JSON.stringify(json ?? {}), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  })
  vi.stubGlobal('fetch', fetchMock)
  return calls
}

export const apiUser = (overrides: Record<string, unknown> = {}) => ({
  id: 'u-1',
  first_name: 'Amine',
  email: 'amine@test.tn',
  role: 'student',
  language: 'fr',
  faculty: null,
  level: null,
  created_at: '2026-12-05T10:00:00Z',
  ...overrides,
})

export const apiMessage = (id: string, role: 'user' | 'assistant', content: string) => ({
  id,
  role,
  content,
  created_at: '2026-12-05T10:00:00Z',
})

export const apiConversation = (id: string, title = 'Nouvelle conversation') => ({
  id,
  title,
  created_at: '2026-12-05T10:00:00Z',
  updated_at: '2026-12-05T10:00:00Z',
})

// Questionnaire d'exemple réduit : 2 questions sur une échelle 0-4
export const apiStartedAssessment = {
  id: 'a-1',
  questionnaires: [
    {
      code: 'stress-exemple',
      dimension: 'stress',
      title: 'Stress (exemple)',
      description: '',
      scale_min: 0,
      scale_max: 4,
      scale_labels: ['Jamais', 'Rarement', 'Parfois', 'Souvent', 'Très souvent'],
      questions: [
        { id: 'q-1', position: 1, text: 'Je me sens dépassé par mes cours.' },
        { id: 'q-2', position: 2, text: 'J’ai du mal à me détendre.' },
      ],
    },
  ],
}

export const apiAssessment = (id = 'a-1', completedAt = '2026-12-05T10:00:00Z') => ({
  id,
  completed_at: completedAt,
  scoring_version: '1.0-exemple',
  results: [
    { dimension: 'stress', score: 75, level: 'Élevé' },
    { dimension: 'procrastination', score: 50, level: 'Modéré' },
    { dimension: 'motivation', score: 60, level: 'Modéré' },
    { dimension: 'organisation', score: 30, level: 'Faible' },
  ],
})

export const apiRecommendation = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  code: 'respiration-4-6',
  title: 'Respiration 4-6',
  summary: 'Inspire 4 secondes, expire 6 secondes.',
  steps: ['Assieds-toi', 'Respire'],
  dimension: 'stress',
  duration_min: 3,
  reason: 'Stress élevé',
  feedback: null,
  ...overrides,
})

// Statistiques agrégées telles que l'API les renvoie (null = masqué)
export const apiAnalytics = (overrides: Record<string, unknown> = {}) => ({
  period: '90j',
  min_group_size: 10,
  enough_data: true,
  kpis: {
    participants: 42,
    assessments: 57,
    useful_rate: 71,
    retake_rate: 30,
    delta: { participants: 5, assessments: null, useful_rate: null, retake_rate: -2 },
  },
  trends: [
    { label: 'sept.', participants: null, masked: true, stress: null, procrastination: null, motivation: null, organisation: null },
    { label: 'oct.', participants: 18, masked: false, stress: 55, procrastination: 62, motivation: 58, organisation: 47 },
    { label: 'nov.', participants: 24, masked: false, stress: 60, procrastination: 64, motivation: 55, organisation: 45 },
  ],
  main_difficulty: [
    { dimension: 'procrastination', share: 40 },
    { dimension: 'stress', share: 35 },
    { dimension: 'none', share: 25 },
  ],
  average_scores: [
    { dimension: 'stress', score: 58 },
    { dimension: 'procrastination', score: 63 },
    { dimension: 'motivation', score: 56 },
    { dimension: 'organisation', score: 46 },
  ],
  recommendations: [
    { code: 'pomodoro', title: 'Méthode Pomodoro', participants: 20, useful_rate: 75, masked: false },
    { code: 'respiration-4-6', title: 'Respiration 4-6', participants: null, useful_rate: null, masked: true },
  ],
  by_faculty: [
    { faculty: 'Sciences', participants: 25, stress: 61, masked: false },
    { faculty: 'Autres facultés (regroupées)', participants: null, stress: null, masked: true },
  ],
  ...overrides,
})

export const chatConfig = {
  suggestions: ['Comment arrêter de procrastiner ?', 'Kifech nwalli motivé ?'],
  max_message_chars: 1000,
  max_messages_per_conversation: 40,
}
