// Données fictives de développement (Phase 2). Aucun contenu réel.
// Encore utilisées par les tests ; les pages étudiantes lisent l'API depuis la Phase 5.
import type { Assessment, Conversation, Questionnaire, Recommendation, User } from '../types'
import { DIMENSIONS } from '../lib/dimensions'

export { DIMENSIONS }

export const mockStudent: User = {
  id: 'u-001',
  firstName: 'Yasmine',
  email: 'yasmine.demo@etudiant.tn',
  role: 'student',
  faculty: 'Faculté des Sciences de Tunis',
  level: 'Licence 2',
  language: 'fr',
  createdAt: '2026-10-02T09:00:00',
}

export const mockAdmin: User = {
  id: 'u-900',
  firstName: 'Salma',
  email: 'admin.demo@mindai.tn',
  role: 'admin',
  language: 'fr',
  createdAt: '2026-09-15T09:00:00',
}

// Questions d'exemple uniquement : les instruments définitifs seront choisis et validés en Phase 5.
export const questionnaires: Questionnaire[] = [
  {
    code: 'stress',
    title: 'Stress académique',
    description: DIMENSIONS.stress.description,
    questions: [
      { id: 's1', text: 'Au cours du dernier mois, je me suis senti·e dépassé·e par la quantité de travail à fournir.' },
      { id: 's2', text: 'Au cours du dernier mois, la pensée des examens m’a empêché·e de me concentrer.' },
      { id: 's3', text: 'Au cours du dernier mois, j’ai eu le sentiment de pouvoir faire face à mes obligations universitaires.' },
    ],
  },
  {
    code: 'procrastination',
    title: 'Procrastination',
    description: DIMENSIONS.procrastination.description,
    questions: [
      { id: 'p1', text: 'Au cours du dernier mois, j’ai repoussé le début de mes révisions alors que j’avais le temps.' },
      { id: 'p2', text: 'Au cours du dernier mois, j’ai fait autre chose au lieu de travailler sur ce qui était prévu.' },
      { id: 'p3', text: 'Au cours du dernier mois, j’ai rendu un travail à la dernière minute.' },
    ],
  },
  {
    code: 'motivation',
    title: 'Motivation',
    description: DIMENSIONS.motivation.description,
    questions: [
      { id: 'm1', text: 'Au cours du dernier mois, j’ai trouvé du sens à ce que j’apprends.' },
      { id: 'm2', text: 'Au cours du dernier mois, j’ai eu envie d’aller en cours.' },
      { id: 'm3', text: 'Au cours du dernier mois, je me suis fixé des objectifs pour mes études.' },
    ],
  },
  {
    code: 'organisation',
    title: 'Organisation et gestion du temps',
    description: DIMENSIONS.organisation.description,
    questions: [
      { id: 'o1', text: 'Au cours du dernier mois, j’ai planifié mes séances de travail à l’avance.' },
      { id: 'o2', text: 'Au cours du dernier mois, j’ai su par quoi commencer quand j’avais plusieurs tâches.' },
      { id: 'o3', text: 'Au cours du dernier mois, j’ai respecté le planning que je m’étais fixé.' },
    ],
  },
]

export const LIKERT = ['Jamais', 'Rarement', 'Parfois', 'Souvent', 'Très souvent'] as const

export const assessments: Assessment[] = [
  {
    id: 'a-003',
    completedAt: '2026-12-01T18:20:00',
    results: [
      { dimension: 'stress', score: 62, level: 'Modéré' },
      { dimension: 'procrastination', score: 71, level: 'Élevé' },
      { dimension: 'motivation', score: 58, level: 'Modéré' },
      { dimension: 'organisation', score: 44, level: 'Modéré' },
    ],
  },
  {
    id: 'a-002',
    completedAt: '2026-11-10T20:05:00',
    results: [
      { dimension: 'stress', score: 55, level: 'Modéré' },
      { dimension: 'procrastination', score: 76, level: 'Élevé' },
      { dimension: 'motivation', score: 52, level: 'Modéré' },
      { dimension: 'organisation', score: 38, level: 'Faible' },
    ],
  },
  {
    id: 'a-001',
    completedAt: '2026-10-12T17:40:00',
    results: [
      { dimension: 'stress', score: 48, level: 'Modéré' },
      { dimension: 'procrastination', score: 80, level: 'Élevé' },
      { dimension: 'motivation', score: 49, level: 'Modéré' },
      { dimension: 'organisation', score: 31, level: 'Faible' },
    ],
  },
]

export const conversations: Conversation[] = [
  {
    id: 'c-003',
    title: 'Examen de lundi',
    updatedAt: '2026-12-04T21:12:00',
    messages: [
      { id: 'm1', role: 'user', content: '3andi examen nhar el thnin w ma bdit chay. 7asa rou7i mdabdab.', createdAt: '2026-12-04T21:10:00' },
      {
        id: 'm2',
        role: 'assistant',
        content:
          'C’est normal de te sentir dépassée quand l’examen approche, ça arrive à beaucoup d’étudiants. On découpe ensemble ?\n\n• Liste les 3 chapitres prioritaires\n• Aujourd’hui : un seul chapitre, en 2 sessions de 25 minutes\n• Ce soir : 10 minutes pour relire tes notes\n\nTu veux qu’on choisisse le premier chapitre maintenant ?',
        createdAt: '2026-12-04T21:12:00',
      },
    ],
  },
  {
    id: 'c-002',
    title: 'Motivation en baisse',
    updatedAt: '2026-11-28T16:40:00',
    messages: [
      { id: 'm1', role: 'user', content: 'Je n’arrive plus à me motiver pour aller en cours.', createdAt: '2026-11-28T16:38:00' },
      {
        id: 'm2',
        role: 'assistant',
        content:
          'Merci de me le dire. Une baisse de motivation peut avoir plusieurs causes : fatigue, manque de sens, surcharge. Qu’est-ce qui a changé ces dernières semaines ?',
        createdAt: '2026-11-28T16:40:00',
      },
    ],
  },
  {
    id: 'c-001',
    title: 'Organiser ma semaine',
    updatedAt: '2026-11-20T10:05:00',
    messages: [
      { id: 'm1', role: 'user', content: 'Comment organiser ma semaine de révisions ?', createdAt: '2026-11-20T10:02:00' },
      {
        id: 'm2',
        role: 'assistant',
        content: 'Commençons par tes contraintes fixes : cours, trajets, travail. Ensuite on place deux créneaux de révision par jour.',
        createdAt: '2026-11-20T10:05:00',
      },
    ],
  },
]

export const chatSuggestions = [
  'Comment arrêter de procrastiner ?',
  'J’ai peur d’échouer à mes examens',
  'Aide-moi à organiser ma semaine',
  'Kifech nwalli motivé ?',
]

export const recommendations: Recommendation[] = [
  {
    id: 'r-1',
    title: 'Méthode Pomodoro',
    summary: '25 minutes de travail concentré, 5 minutes de pause. Après 4 cycles, une pause longue.',
    steps: ['Choisis une seule tâche', 'Lance un minuteur de 25 minutes', 'Pause de 5 minutes, loin de l’écran', 'Note ce que tu as terminé'],
    dimension: 'procrastination',
    durationMin: 25,
    reason: 'Procrastination élevée',
    feedback: null,
  },
  {
    id: 'r-2',
    title: 'Découper une grosse tâche',
    summary: 'Transforme « réviser le module » en actions de moins de 30 minutes, faciles à commencer.',
    steps: ['Écris la tâche complète', 'Divise-la en étapes de 30 minutes maximum', 'Commence par la plus simple', 'Coche chaque étape terminée'],
    dimension: 'procrastination',
    durationMin: 15,
    reason: 'Procrastination élevée',
    feedback: 'useful',
  },
  {
    id: 'r-3',
    title: 'Planning hebdomadaire',
    summary: 'Bloque deux créneaux fixes de révision par jour et protège-les comme un cours.',
    steps: ['Note tes cours et contraintes fixes', 'Place 2 créneaux de révision par jour', 'Prévois une demi-journée libre', 'Ajuste le dimanche soir'],
    dimension: 'organisation',
    durationMin: 20,
    reason: 'Organisation à renforcer',
    feedback: null,
  },
  {
    id: 'r-4',
    title: 'Respiration 4-6',
    summary: 'Inspire 4 secondes, expire 6 secondes, pendant 2 minutes, avant de commencer à réviser.',
    steps: ['Assieds-toi confortablement', 'Inspire par le nez pendant 4 secondes', 'Expire lentement pendant 6 secondes', 'Répète pendant 2 minutes'],
    dimension: 'stress',
    durationMin: 2,
    reason: 'Stress modéré',
    feedback: null,
  },
  {
    id: 'r-5',
    title: 'Réduire les distractions',
    summary: 'Téléphone dans une autre pièce ou en mode concentration pendant chaque session.',
    steps: ['Active le mode concentration', 'Ferme les onglets inutiles', 'Prépare eau et matériel avant de commencer'],
    dimension: 'procrastination',
    durationMin: 5,
    reason: 'Procrastination élevée',
    feedback: 'not_useful',
  },
]

export const studentGoals = ['Valider mes examens de janvier', 'Réviser sans tout laisser à la dernière minute']

export const activeDays = [true, true, false, true, false, false, false]
