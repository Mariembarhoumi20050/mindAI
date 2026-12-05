import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp, renderWithProviders } from './utils'
import { mockAdmin, mockStudent, assessments } from '../mocks/data'
import { DimensionBars } from '../components/DimensionBars'
import {
  apiAnalytics,
  apiAssessment,
  apiConversation,
  apiMessage,
  apiRecommendation,
  apiStartedAssessment,
  apiUser,
  chatConfig,
  mockApi,
} from './mockApi'

describe('Routage et autorisations', () => {
  it('affiche la landing page', () => {
    renderApp({ route: '/' })
    expect(screen.getByRole('heading', { level: 1, name: /ta vie d’étudiant/i })).toBeInTheDocument()
  })

  it('redirige un visiteur non connecté vers la connexion', () => {
    renderApp({ route: '/app' })
    expect(screen.getByRole('heading', { name: /bon retour/i })).toBeInTheDocument()
  })

  it('empêche un étudiant d’ouvrir l’espace administrateur', () => {
    renderApp({ route: '/admin', user: mockStudent })
    expect(screen.queryByText(/mindanalytics · tendances/i)).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: /yasmine/i })).toBeInTheDocument()
  })

  it('ouvre MindAnalytics pour un administrateur', async () => {
    mockApi({ 'GET /admin/analytics': () => ({ json: apiAnalytics() }) })
    renderApp({ route: '/admin', user: mockAdmin })
    // La page est chargée à la demande (Recharts) : on laisse le temps à l'import.
    expect(await screen.findByText(/mindanalytics · tendances/i, {}, { timeout: 8000 })).toBeInTheDocument()
    expect(await screen.findByText(/masqué pour protéger l’anonymat/i)).toBeInTheDocument()
  })
})

describe('MindAnalytics', () => {
  it('affiche les agrégats du serveur et signale ce qui est masqué', async () => {
    const calls = mockApi({ 'GET /admin/analytics': () => ({ json: apiAnalytics() }) })
    renderApp({ route: '/admin', user: mockAdmin })
    expect(await screen.findByRole('heading', { level: 1, name: /procrastination : première difficulté observée/i }, { timeout: 8000 })).toBeInTheDocument()
    expect(screen.getByText('42')).toBeInTheDocument()
    expect(screen.getByText('71 %')).toBeInTheDocument()
    expect(screen.getByText(/une tranche de temps est masquée/i)).toBeInTheDocument()
    expect(screen.getByText(/1 conseil masqué/i)).toBeInTheDocument()
    expect(screen.getByText('< 10')).toBeInTheDocument()
    expect(calls[0].path).toBe('/admin/analytics?period=90j')
    expect(screen.getByRole('link', { name: /export csv/i })).toHaveAttribute('href', '/api/v1/admin/analytics/export.csv?period=90j')
  })

  it('n’affiche aucun chiffre sous le seuil de 10 participants', async () => {
    mockApi({
      'GET /admin/analytics': () => ({
        json: apiAnalytics({
          enough_data: false,
          kpis: {
            participants: null,
            assessments: null,
            useful_rate: null,
            retake_rate: null,
            delta: { participants: null, assessments: null, useful_rate: null, retake_rate: null },
          },
          main_difficulty: [],
          average_scores: [],
          recommendations: [],
          by_faculty: [],
        }),
      }),
    })
    renderApp({ route: '/admin', user: mockAdmin })
    expect(await screen.findByText(/pas encore assez de participants/i, {}, { timeout: 8000 })).toBeInTheDocument()
    expect(screen.queryByText(/stress moyen par faculté/i)).not.toBeInTheDocument()
  })

  it('recharge les statistiques quand on change de période', async () => {
    const calls = mockApi({ 'GET /admin/analytics': () => ({ json: apiAnalytics() }) })
    const user = userEvent.setup()
    renderApp({ route: '/admin', user: mockAdmin })
    await screen.findByText('42', {}, { timeout: 8000 })
    await user.click(screen.getByRole('button', { name: '12 mois' }))
    expect(screen.getByRole('link', { name: /export csv/i })).toHaveAttribute('href', '/api/v1/admin/analytics/export.csv?period=12m')
    await screen.findByText('42')
    expect(calls.map((c) => c.path)).toContain('/admin/analytics?period=12m')
  })
})

describe('Session', () => {
  it('retrouve la session existante auprès du serveur', async () => {
    mockApi({ 'GET /auth/me': () => ({ json: apiUser() }) })
    renderApp({ route: '/app', user: 'server' })
    expect(await screen.findByRole('heading', { level: 1, name: /amine/i })).toBeInTheDocument()
  })

  it('affiche une erreur claire si les identifiants sont faux', async () => {
    const calls = mockApi({ 'POST /auth/login': () => ({ status: 401, json: { detail: 'Identifiants invalides.' } }) })
    const user = userEvent.setup()
    renderApp({ route: '/connexion' })
    await user.type(screen.getByLabelText('Adresse e-mail'), 'amine@test.tn')
    await user.type(screen.getByLabelText('Mot de passe'), 'mauvais-mdp')
    await user.click(screen.getByRole('button', { name: /se connecter/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/e-mail ou mot de passe incorrect/i)
    expect(calls[0].body).toEqual({ email: 'amine@test.tn', password: 'mauvais-mdp' })
  })
})

describe('Inscription', () => {
  it('exige le consentement explicite', async () => {
    const calls = mockApi({ 'POST /auth/register': () => ({ status: 201, json: apiUser() }) })
    const user = userEvent.setup()
    renderApp({ route: '/inscription' })
    await user.type(screen.getByLabelText('Prénom'), 'Amine')
    await user.type(screen.getByLabelText('Adresse e-mail'), 'amine@test.tn')
    await user.type(screen.getByLabelText('Mot de passe'), 'motdepasse1')
    await user.click(screen.getByRole('button', { name: /créer mon compte/i }))
    expect(screen.getByText(/ce consentement est nécessaire/i)).toBeInTheDocument()

    expect(calls).toHaveLength(0) // rien n'est envoyé sans consentement

    await user.click(screen.getByLabelText(/j’accepte que mindai/i))
    await user.click(screen.getByRole('button', { name: /créer mon compte/i }))
    expect(await screen.findByRole('heading', { level: 1, name: /amine/i })).toBeInTheDocument()
    expect(calls[0].body).toMatchObject({ first_name: 'Amine', consent_terms: true, consent_research: false })
  })
})

describe('MindProfile', () => {
  it('refuse de passer à la question suivante sans réponse', async () => {
    mockApi({ 'POST /assessments': () => ({ status: 201, json: apiStartedAssessment }) })
    const user = userEvent.setup()
    renderApp({ route: '/app/mindprofile/evaluation', user: mockStudent })
    expect(await screen.findByText(/question 1 sur 2/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /suivante/i }))
    expect(screen.getByRole('alert')).toHaveTextContent(/choisis une réponse/i)

    await user.click(screen.getByRole('radio', { name: 'Souvent' }))
    await user.click(screen.getByRole('button', { name: /suivante/i }))
    expect(screen.getByText(/question 2 sur 2/i)).toBeInTheDocument()
  })

  it('envoie les réponses brutes, puis affiche les résultats calculés par le serveur', async () => {
    const calls = mockApi({
      'POST /assessments': () => ({ status: 201, json: apiStartedAssessment }),
      'PUT /assessments/a-1/responses': () => ({ status: 204 }),
      'POST /assessments/a-1/submit': () => ({ json: apiAssessment() }),
      'GET /assessments': () => ({ json: [apiAssessment()] }),
    })
    const user = userEvent.setup()
    renderApp({ route: '/app/mindprofile/evaluation', user: mockStudent })
    await user.click(await screen.findByRole('radio', { name: 'Souvent' }))
    await user.click(screen.getByRole('button', { name: /suivante/i }))
    await user.click(screen.getByRole('radio', { name: 'Jamais' }))
    await user.click(screen.getByRole('button', { name: /voir mes résultats/i }))

    // Page des résultats chargée à la demande (Recharts)
    expect(await screen.findByText(/ton auto-évaluation est enregistrée/i, {}, { timeout: 8000 })).toBeInTheDocument()
    // Le frontend n'envoie que les valeurs choisies : aucun score n'est calculé ici
    const save = calls.find((c) => c.method === 'PUT')
    expect(save?.body).toEqual({
      responses: [
        { question_id: 'q-1', value: 3 },
        { question_id: 'q-2', value: 0 },
      ],
    })
    expect(screen.getAllByText('Élevé').length).toBeGreaterThan(0)
  })

  it('garde les réponses et explique l’erreur si l’envoi échoue', async () => {
    mockApi({
      'POST /assessments': () => ({ status: 201, json: apiStartedAssessment }),
      'PUT /assessments/a-1/responses': () => ({ status: 422, json: { detail: 'Il reste 1 question(s) sans réponse.' } }),
    })
    const user = userEvent.setup()
    renderApp({ route: '/app/mindprofile/evaluation', user: mockStudent })
    await user.click(await screen.findByRole('radio', { name: 'Souvent' }))
    await user.click(screen.getByRole('button', { name: /suivante/i }))
    await user.click(screen.getByRole('radio', { name: 'Parfois' }))
    await user.click(screen.getByRole('button', { name: /voir mes résultats/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/sans réponse/i)
    expect(screen.getByRole('radio', { name: 'Parfois' })).toHaveAttribute('aria-checked', 'true')
  })

  it('invite à faire une première évaluation quand l’historique est vide', async () => {
    mockApi({ 'GET /assessments': () => ({ json: [] }) })
    renderApp({ route: '/app/mindprofile', user: mockStudent })
    expect(await screen.findByText(/pas encore fait d’auto-évaluation/i)).toBeInTheDocument()
  })

  it('affiche les niveaux sans les présenter comme un diagnostic', () => {
    renderWithProviders(<DimensionBars results={assessments[0].results} />)
    expect(screen.getByText('Procrastination')).toBeInTheDocument()
    expect(screen.getByText('Élevé')).toBeInTheDocument()
    expect(screen.queryByText(/diagnostic/i)).not.toBeInTheDocument()
  })
})

describe('MindCoach', () => {
  it('propose de faire l’évaluation quand il n’y a pas encore de conseils', async () => {
    mockApi({ 'GET /recommendations': () => ({ json: [] }), 'GET /goals': () => ({ json: { goals: [] } }) })
    renderApp({ route: '/app/mindcoach', user: mockStudent })
    expect(await screen.findByText(/pas encore de conseils/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /faire mon auto-évaluation/i })).toBeInTheDocument()
  })

  it('affiche la raison du conseil et enregistre l’avis', async () => {
    const calls = mockApi({
      'GET /recommendations': () => ({ json: [apiRecommendation('ur-1')] }),
      'GET /goals': () => ({ json: { goals: [] } }),
      'POST /recommendations/ur-1/feedback': () => ({ status: 204 }),
    })
    const user = userEvent.setup()
    renderApp({ route: '/app/mindcoach', user: mockStudent })
    expect(await screen.findByText(/stress élevé dans ta dernière auto-évaluation/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /utile/i }))
    expect(await screen.findByText(/merci, c’est noté/i)).toBeInTheDocument()
    expect(calls.find((c) => c.method === 'POST')?.body).toEqual({ value: 'useful' })
  })

  it('annule l’avis affiché si le serveur le refuse', async () => {
    mockApi({
      'GET /recommendations': () => ({ json: [apiRecommendation('ur-1')] }),
      'GET /goals': () => ({ json: { goals: [] } }),
      'POST /recommendations/ur-1/feedback': () => ({ status: 500, json: { detail: 'Erreur' } }),
    })
    const user = userEvent.setup()
    renderApp({ route: '/app/mindcoach', user: mockStudent })
    await user.click(await screen.findByRole('button', { name: /utile/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/n’a pas pu être enregistré/i)
    expect(screen.getByRole('button', { name: /utile/i })).toHaveAttribute('aria-pressed', 'false')
  })

  it('enregistre un objectif puis recalcule les conseils', async () => {
    const calls = mockApi({
      'GET /recommendations': () => ({ json: [apiRecommendation('ur-1')] }),
      'GET /goals': () => ({ json: { goals: [] } }),
      'PUT /goals': (body) => ({ json: body }),
      'POST /recommendations/generate': () => ({
        json: [apiRecommendation('ur-2', { code: 'planning-hebdo', title: 'Planning de la semaine', reason: 'En lien avec tes objectifs' })],
      }),
    })
    const user = userEvent.setup()
    renderApp({ route: '/app/mindcoach', user: mockStudent })
    await screen.findByText('Respiration 4-6')
    await user.type(screen.getByLabelText('Nouvel objectif'), 'Mieux organiser mes révisions{Enter}')
    expect(await screen.findByText('Planning de la semaine')).toBeInTheDocument()
    expect(screen.getByText('Mieux organiser mes révisions')).toBeInTheDocument()
    expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ goals: ['Mieux organiser mes révisions'] })
  })
})

describe('Tableau de bord et paramètres', () => {
  it('montre un tableau de bord vide avant la première évaluation', async () => {
    mockApi({
      'GET /assessments': () => ({ json: [] }),
      'GET /recommendations': () => ({ json: [] }),
      'GET /goals': () => ({ json: { goals: [] } }),
    })
    renderApp({ route: '/app', user: mockStudent })
    expect(await screen.findByRole('heading', { name: /fais ta première auto-évaluation/i })).toBeInTheDocument()
    expect(screen.getByText(/apparaîtront après ta première auto-évaluation/i)).toBeInTheDocument()
  })

  it('supprime l’historique d’évaluations après confirmation', async () => {
    const calls = mockApi({
      'GET /consents': () => ({ json: { terms: true, research: false } }),
      'DELETE /assessments': () => ({ status: 204 }),
    })
    const user = userEvent.setup()
    renderApp({ route: '/app/parametres', user: mockStudent })
    const row = screen.getByText('Supprimer mon historique d’évaluations').closest('div')!.parentElement!
    await user.click(within(row).getByRole('button', { name: 'Supprimer' }))
    await user.click(screen.getByRole('button', { name: 'Supprimer l’historique' }))
    expect(await screen.findByRole('status')).toHaveTextContent(/historique d’évaluations et tes conseils ont été supprimés/i)
    expect(calls.some((c) => c.method === 'DELETE' && c.path === '/assessments')).toBe(true)
  })
})

describe('Suppression du compte', () => {
  it('ramène à l’accueil (et non à la connexion) après la suppression', async () => {
    const calls = mockApi({
      'GET /consents': () => ({ json: { terms: true, research: false } }),
      'DELETE /users/me': () => ({ status: 204 }),
    })
    const user = userEvent.setup()
    renderApp({ route: '/app/parametres', user: mockStudent })
    await user.click(screen.getByRole('button', { name: 'Supprimer le compte' }))
    await user.click(screen.getByRole('button', { name: 'Supprimer mon compte' }))
    expect(await screen.findByRole('heading', { level: 1, name: /ta vie d’étudiant/i })).toBeInTheDocument()
    expect(calls.some((c) => c.method === 'DELETE' && c.path === '/users/me')).toBe(true)
  })
})

function mindbotRoutes(sendHandler: (body: unknown) => { status?: number; json?: unknown }) {
  return mockApi({
    'GET /chat/suggestions': () => ({ json: chatConfig }),
    'GET /conversations': () => ({ json: [] }),
    'POST /conversations': () => ({ status: 201, json: { ...apiConversation('c-1'), messages: [] } }),
    'POST /conversations/*/messages': sendHandler,
  })
}

describe('MindBot', () => {
  it('propose les suggestions du serveur dans une nouvelle conversation', async () => {
    mindbotRoutes(() => ({}))
    renderApp({ route: '/app/mindbot/nouvelle', user: mockStudent })
    expect(await screen.findByRole('button', { name: /comment arrêter de procrastiner/i })).toBeInTheDocument()
  })

  it('crée la conversation, envoie le message et affiche la réponse', async () => {
    const calls = mindbotRoutes((body) => ({
      status: 201,
      json: {
        user_message: apiMessage('m-1', 'user', (body as { content: string }).content),
        assistant_message: apiMessage('m-2', 'assistant', 'Découpe ta tâche en petites étapes.'),
        help_suggested: false,
        conversation: apiConversation('c-1', 'J’ai un examen lundi'),
      },
    }))
    const user = userEvent.setup()
    renderApp({ route: '/app/mindbot/nouvelle', user: mockStudent })
    await user.type(screen.getByLabelText('Ton message'), 'J’ai un examen lundi{Enter}')
    expect(await screen.findByText('Découpe ta tâche en petites étapes.')).toBeInTheDocument()
    expect(calls.map((c) => `${c.method} ${c.path}`)).toContain('POST /conversations/c-1/messages')
    expect(screen.getAllByText('J’ai un examen lundi').length).toBeGreaterThan(0)
  })

  it('affiche les ressources d’aide quand le serveur le demande', async () => {
    mindbotRoutes(() => ({
      status: 201,
      json: {
        user_message: apiMessage('m-1', 'user', '…'),
        assistant_message: apiMessage('m-2', 'assistant', 'Merci de m’avoir confié ça.'),
        help_suggested: true,
        conversation: apiConversation('c-1'),
      },
    }))
    const user = userEvent.setup()
    renderApp({ route: '/app/mindbot/nouvelle', user: mockStudent })
    await user.type(screen.getByLabelText('Ton message'), 'message difficile{Enter}')
    expect(await screen.findByText(/merci de m’avoir confié ça/i)).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: /voir toutes les ressources d’aide/i })).toBeInTheDocument()
  })

  it('garde le message et explique l’erreur si le quota est atteint', async () => {
    mindbotRoutes(() => ({ status: 429, json: { detail: 'MindBot reçoit beaucoup de messages en ce moment.', code: 'llm_quota' } }))
    const user = userEvent.setup()
    renderApp({ route: '/app/mindbot/nouvelle', user: mockStudent })
    await user.type(screen.getByLabelText('Ton message'), 'Bonjour{Enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent(/beaucoup de messages/i)
    expect(screen.getByLabelText('Ton message')).toHaveValue('Bonjour')
  })
})
