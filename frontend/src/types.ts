// Types partagés. Ils préfigurent les schémas de l'API FastAPI (Phase 3).

export type Role = 'student' | 'admin'

export interface User {
  id: string
  firstName: string
  email: string
  role: Role
  faculty?: string
  level?: string
  language: 'fr' | 'derja'
  createdAt: string
}

export type DimensionCode = 'stress' | 'procrastination' | 'motivation' | 'organisation'

export type LevelLabel = 'Faible' | 'Modéré' | 'Élevé'

export interface DimensionResult {
  dimension: DimensionCode
  score: number // 0 à 100, calculé côté serveur (Python)
  level: LevelLabel
}

export interface Assessment {
  id: string
  completedAt: string
  results: DimensionResult[]
}

export interface QuestionnaireQuestion {
  id: string
  text: string
}

export interface Questionnaire {
  code: string
  dimension?: DimensionCode
  title: string
  description: string
  scaleLabels?: string[]
  scaleMin?: number
  questions: QuestionnaireQuestion[]
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
}

export interface Conversation {
  id: string
  title: string
  updatedAt: string
  messages: ChatMessage[]
}

export type Feedback = 'useful' | 'not_useful' | null

export interface Recommendation {
  id: string // identifiant de l'attribution à l'étudiant
  code?: string // code du conseil dans le catalogue
  title: string
  summary: string
  steps: string[]
  dimension: DimensionCode
  durationMin: number
  reason: string // règle qui a déclenché la recommandation
  feedback: Feedback
}
