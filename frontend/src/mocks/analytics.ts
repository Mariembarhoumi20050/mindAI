// Données agrégées fictives pour MindAnalytics. Aucun groupe sous le seuil n'est affiché.
export const MIN_GROUP_SIZE = 10

export type Period = '30j' | '90j' | '12m'

export const kpis: Record<Period, { participants: number; assessments: number; satisfaction: number; activeRate: number; delta: { participants: number; assessments: number; satisfaction: number; activeRate: number } }> = {
  '30j': { participants: 214, assessments: 168, satisfaction: 74, activeRate: 46, delta: { participants: 12, assessments: 9, satisfaction: 3, activeRate: -2 } },
  '90j': { participants: 512, assessments: 437, satisfaction: 71, activeRate: 41, delta: { participants: 28, assessments: 22, satisfaction: 4, activeRate: 5 } },
  '12m': { participants: 1186, assessments: 1043, satisfaction: 69, activeRate: 38, delta: { participants: 64, assessments: 58, satisfaction: 6, activeRate: 7 } },
}

export const difficulties = [
  { name: 'Procrastination', value: 38 },
  { name: 'Stress académique', value: 31 },
  { name: 'Organisation', value: 19 },
  { name: 'Motivation', value: 12 },
]

export const averageScores = [
  { name: 'Stress', score: 58 },
  { name: 'Procrastination', score: 64 },
  { name: 'Motivation', score: 55 },
  { name: 'Organisation', score: 47 },
]

export const recommendationsShare = [
  { name: 'Pomodoro', count: 142, useful: 78 },
  { name: 'Découpage des tâches', count: 118, useful: 81 },
  { name: 'Planning hebdo', count: 96, useful: 72 },
  { name: 'Respiration', count: 74, useful: 66 },
  { name: 'Distractions', count: 61, useful: 59 },
]

export const trends: Record<Period, { label: string; stress: number; procrastination: number; participants: number }[]> = {
  '30j': [
    { label: 'S1', stress: 55, procrastination: 63, participants: 48 },
    { label: 'S2', stress: 57, procrastination: 64, participants: 52 },
    { label: 'S3', stress: 60, procrastination: 66, participants: 55 },
    { label: 'S4', stress: 62, procrastination: 65, participants: 59 },
  ],
  '90j': [
    { label: 'Sept.', stress: 48, procrastination: 60, participants: 132 },
    { label: 'Oct.', stress: 53, procrastination: 62, participants: 166 },
    { label: 'Nov.', stress: 58, procrastination: 65, participants: 214 },
  ],
  '12m': [
    { label: 'Janv.', stress: 63, procrastination: 66, participants: 88 },
    { label: 'Févr.', stress: 52, procrastination: 61, participants: 64 },
    { label: 'Mars', stress: 50, procrastination: 60, participants: 71 },
    { label: 'Avr.', stress: 54, procrastination: 62, participants: 79 },
    { label: 'Mai', stress: 61, procrastination: 64, participants: 102 },
    { label: 'Juin', stress: 66, procrastination: 65, participants: 118 },
    { label: 'Juil.', stress: 40, procrastination: 55, participants: 31 },
    { label: 'Août', stress: 38, procrastination: 54, participants: 22 },
    { label: 'Sept.', stress: 48, procrastination: 60, participants: 132 },
    { label: 'Oct.', stress: 53, procrastination: 62, participants: 166 },
    { label: 'Nov.', stress: 58, procrastination: 65, participants: 214 },
    { label: 'Déc.', stress: 61, procrastination: 66, participants: 99 },
  ],
}

// Exemple de ventilation par faculté : une ligne sous le seuil est masquée.
export const byFaculty = [
  { name: 'Sciences', n: 86, stress: 60 },
  { name: 'Lettres', n: 54, stress: 55 },
  { name: 'Économie', n: 47, stress: 63 },
  { name: 'Ingénierie', n: 21, stress: 66 },
  { name: 'Beaux-arts', n: 6, stress: 51 },
]
