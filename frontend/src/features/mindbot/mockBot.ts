// Réponses SIMULÉES de MindBot (Phase 2). En Phase 4, la réponse viendra du
// backend (couche LLM + prompt système) et la détection de détresse sera faite
// côté serveur, avant tout appel au modèle.

export const MAX_MESSAGE_LENGTH = 1000
export const MAX_MESSAGES_PER_CONVERSATION = 40

export type BotOutcome =
  | { kind: 'reply'; content: string }
  | { kind: 'help' } // orientation vers une aide humaine
  | { kind: 'error'; code: 'quota' | 'timeout' }

const CRISIS_PATTERNS = [/suicid/i, /me tuer/i, /en finir/i, /mourir/i, /nmout/i, /n9tel rou7i/i, /plus envie de vivre/i]

export function needsHumanHelp(text: string) {
  return CRISIS_PATTERNS.some((re) => re.test(text))
}

const replies: Array<{ test: RegExp; content: string }> = [
  {
    test: /procrastin|repous|dernière minute|ma bdit|commencer/i,
    content:
      'Repousser une tâche arrive souvent quand elle paraît trop grosse ou floue. On peut la rendre plus petite :\n\n• Choisis une seule tâche pour aujourd’hui\n• Découpe-la en étapes de 25 minutes\n• Commence par la plus simple, juste pour lancer la machine\n\nQuelle tâche te bloque le plus en ce moment ?',
  },
  {
    test: /stress|examen|angoiss|peur|mdabdab|échou/i,
    content:
      'Ce que tu ressens est fréquent en période d’examens. Deux choses peuvent aider tout de suite :\n\n• Deux minutes de respiration lente : inspire 4 secondes, expire 6 secondes\n• Écrire ce qui t’inquiète, puis noter une action concrète pour chaque point\n\nTu veux qu’on prépare ensemble un plan de révision réaliste ?',
  },
  {
    test: /motiv|envie|sens/i,
    content:
      'La motivation fluctue, c’est normal. Elle revient souvent après l’action plutôt qu’avant. Essayons de retrouver ce qui compte pour toi : qu’est-ce qui t’a donné envie de choisir cette filière ?',
  },
  {
    test: /organis|planning|semaine|temps/i,
    content:
      'Bonne idée de t’organiser. Commençons simple :\n\n• Note tes contraintes fixes (cours, trajets, travail)\n• Place deux créneaux de révision par jour\n• Garde une demi-journée libre pour souffler\n\nCombien de matières dois-tu réviser cette semaine ?',
  },
]

const fallback =
  'Merci de partager ça avec moi. Pour bien t’aider, peux-tu m’en dire un peu plus : depuis quand ressens-tu cela, et qu’est-ce qui te pèse le plus en ce moment ?'

/** Simule la latence et la réponse du serveur. */
export function simulateBot(text: string): Promise<BotOutcome> {
  return new Promise((resolve) => {
    window.setTimeout(() => {
      // Déclencheurs de démonstration des états d'erreur
      if (/#quota/i.test(text)) return resolve({ kind: 'error', code: 'quota' })
      if (/#timeout/i.test(text)) return resolve({ kind: 'error', code: 'timeout' })
      if (needsHumanHelp(text)) return resolve({ kind: 'help' })
      const match = replies.find((r) => r.test.test(text))
      resolve({ kind: 'reply', content: match?.content ?? fallback })
    }, 1100)
  })
}

export function titleFrom(text: string) {
  const t = text.replace(/\s+/g, ' ').trim()
  return t.length > 38 ? `${t.slice(0, 36).trimEnd()}…` : t
}
