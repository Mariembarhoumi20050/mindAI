import { useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Download, EyeOff, Lock, Minus } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, CardLabel } from '../components/ui/Card'
import { DIMENSIONS } from '../lib/dimensions'
import { analyticsExportUrl, api, type Analytics, type AnalyticsPeriod } from '../lib/api'
import { useLoad } from '../lib/useLoad'
import { cn } from '../lib/cn'

const C = { brand: '#1f5fae', mint: '#2f9e7a', sun: '#c97a12', bloom: '#d6336c', line: '#dfe6ef', mute: '#566275', soft: '#b9d1ee' }
const PIE = [C.brand, C.sun, C.mint, C.bloom, C.soft]
const tick = { fill: C.mute, fontSize: 13 }
const tooltip = { borderRadius: 12, borderColor: C.line, fontSize: 14 }

const periods: Array<[AnalyticsPeriod, string]> = [
  ['30j', '30 jours'],
  ['90j', '90 jours'],
  ['12m', '12 mois'],
]

// Pour la motivation et l'organisation, c'est un niveau FAIBLE qui signale une difficulté
const difficultyLabel = (d: Analytics['main_difficulty'][number]['dimension']) =>
  d === 'none'
    ? 'Aucune difficulté marquée'
    : d === 'motivation' || d === 'organisation'
      ? `${DIMENSIONS[d].short} faible`
      : DIMENSIONS[d].label

export function AdminAnalyticsPage() {
  const [period, setPeriod] = useState<AnalyticsPeriod>('90j')
  const { data, error, loading, reload } = useLoad(() => api.analytics(period))

  function choose(p: AnalyticsPeriod) {
    if (p === period) return
    setPeriod(p)
    reload()
  }

  const top = data?.main_difficulty.find((d) => d.dimension !== 'none')
  const title = data?.enough_data && top ? `${difficultyLabel(top.dimension)} : première difficulté observée` : 'Tendances du bien-être étudiant'

  return (
    <div className="grid animate-rise gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-tight font-extrabold sm:text-[32px]">{title}</h1>
          <p className="mt-1 text-mute">MindAnalytics · tendances anonymes et agrégées</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-line bg-white p-1" role="group" aria-label="Période">
            {periods.map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={period === value}
                onClick={() => choose(value)}
                className={cn('min-h-9 rounded-lg px-3.5 text-sm font-semibold transition-colors', period === value ? 'bg-brand text-white' : 'text-mute hover:text-ink')}
              >
                {label}
              </button>
            ))}
          </div>
          <a
            href={analyticsExportUrl(period)}
            download
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold hover:border-brand-200"
            title="Fichier CSV agrégé, à ouvrir dans Power BI ou un tableur"
          >
            <Download className="size-4" aria-hidden />
            Export CSV
          </a>
        </div>
      </header>

      {loading && !data ? (
        <p role="status" className="py-16 text-center text-mute">
          Calcul des statistiques…
        </p>
      ) : error ? (
        <p role="alert" className="rounded-xl bg-bloom-50 p-4 font-semibold text-bloom">
          {error}
        </p>
      ) : data && !data.enough_data ? (
        <Card className="grid justify-items-start gap-2 p-6">
          <CardLabel icon={Lock}>Pas encore assez de participants</CardLabel>
          <p className="max-w-[62ch] text-[15px] text-mute">
            Moins de {data.min_group_size} étudiants ayant accepté les statistiques ont fait une auto-évaluation sur cette période. Pour que
            personne ne puisse être reconnu, aucun chiffre n’est affiché tant que ce seuil n’est pas atteint. Essaie une période plus longue.
          </p>
        </Card>
      ) : data ? (
        <Dashboard data={data} />
      ) : null}

      <p className="flex items-start gap-2 text-[13px] text-mute">
        <Lock className="mt-0.5 size-4 flex-none" aria-hidden />
        Seuls les étudiants ayant accepté l’usage statistique de leurs résultats sont comptés, une fois chacun (leur dernière évaluation de la
        période). Aucun groupe de moins de {data?.min_group_size ?? 10} personnes n’est affiché. Aucune conversation et aucun résultat individuel ne
        sont accessibles depuis cet espace.
      </p>
    </div>
  )
}

function Dashboard({ data }: { data: Analytics }) {
  const k = data.kpis
  const cards = [
    { label: 'Participants', value: fmt(k.participants), delta: k.delta.participants, unit: '', empty: '' },
    { label: 'Évaluations terminées', value: fmt(k.assessments), delta: k.delta.assessments, unit: '', empty: '' },
    { label: 'Conseils jugés utiles', value: pct(k.useful_rate), delta: k.delta.useful_rate, unit: ' pts', empty: `Moins de ${data.min_group_size} avis` },
    { label: 'Ont refait une évaluation', value: pct(k.retake_rate), delta: k.delta.retake_rate, unit: ' pts', empty: '' },
  ]
  const shownRecos = data.recommendations.filter((r) => !r.masked)
  const hiddenRecos = data.recommendations.length - shownRecos.length
  const maskedBuckets = data.trends.filter((t) => t.masked).length

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label} className="p-4 sm:p-5">
            <p className="text-[13px] font-bold text-mute">{c.label}</p>
            <p className="mt-2 text-[clamp(26px,3vw,34px)] leading-none font-extrabold tabular-nums">{c.value}</p>
            <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-[13px]">
              {c.value === '—' && c.empty ? (
                <span className="text-mute">{c.empty}</span>
              ) : c.delta === null ? (
                <span className="inline-flex items-center gap-1 text-mute">
                  <Minus className="size-4" aria-hidden />
                  Pas de comparaison possible
                </span>
              ) : (
                <>
                  <span className={cn('inline-flex items-center gap-0.5 font-semibold whitespace-nowrap', c.delta >= 0 ? 'text-mint' : 'text-bloom')}>
                    {c.delta >= 0 ? <ArrowUpRight className="size-4" aria-hidden /> : <ArrowDownRight className="size-4" aria-hidden />}
                    {c.delta > 0 ? '+' : ''}
                    {c.delta}
                    {c.unit}
                  </span>
                  <span className="text-mute">vs période précédente</span>
                </>
              )}
            </p>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card>
          <CardLabel>Évolution des scores moyens et de la participation</CardLabel>
          <div className="h-[300px]" role="img" aria-label="Courbes d’évolution du stress et de la procrastination moyens">
            <ResponsiveContainer>
              <LineChart data={data.trends} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                <CartesianGrid stroke={C.line} vertical={false} />
                <XAxis dataKey="label" tick={tick} axisLine={false} tickLine={false} />
                <YAxis yAxisId="score" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={tick} axisLine={false} tickLine={false} />
                <YAxis yAxisId="n" orientation="right" hide />
                <Tooltip contentStyle={tooltip} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 14 }} />
                <Line yAxisId="score" type="monotone" dataKey="procrastination" name="Procrastination" stroke={C.sun} strokeWidth={2.5} dot={{ r: 3 }} />
                <Line yAxisId="score" type="monotone" dataKey="stress" name="Stress" stroke={C.brand} strokeWidth={2.5} dot={{ r: 3 }} />
                <Line yAxisId="n" type="monotone" dataKey="participants" name="Participants" stroke={C.soft} strokeWidth={2} strokeDasharray="4 4" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          {maskedBuckets > 0 && (
            <p className="mt-2 flex items-center gap-1.5 text-[13px] text-mute">
              <EyeOff className="size-4" aria-hidden />
              {maskedBuckets === 1 ? 'Une tranche de temps est masquée' : `${maskedBuckets} tranches de temps sont masquées`} (moins de{' '}
              {data.min_group_size} participants).
            </p>
          )}
        </Card>

        <Card>
          <CardLabel>Difficulté principale, d’après les indicateurs</CardLabel>
          <div className="grid items-center gap-4 sm:grid-cols-[180px_minmax(0,1fr)] lg:grid-cols-1 xl:grid-cols-[180px_minmax(0,1fr)]">
            <div className="mx-auto size-[180px]" role="img" aria-label="Répartition des difficultés principales">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={data.main_difficulty} dataKey="share" nameKey="dimension" innerRadius={52} outerRadius={84} paddingAngle={2} stroke="none">
                    {data.main_difficulty.map((d, i) => (
                      <Cell key={d.dimension} fill={PIE[i % PIE.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltip} formatter={(v, name) => [`${v} %`, difficultyLabel(name as never)]} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="grid gap-2 text-[15px]">
              {data.main_difficulty.map((d, i) => (
                <li key={d.dimension} className="flex items-center gap-2.5">
                  <span className="size-3 flex-none rounded-full" style={{ background: PIE[i % PIE.length] }} aria-hidden />
                  <span className="flex-1">{difficultyLabel(d.dimension)}</span>
                  <span className="font-bold tabular-nums">{d.share} %</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardLabel>Scores moyens par dimension (0 à 100)</CardLabel>
          <ul className="grid gap-3">
            {data.average_scores.map((s) => (
              <li key={s.dimension} className="grid grid-cols-[8.5rem_minmax(0,1fr)_2.5rem] items-center gap-3 text-sm">
                <span className="font-medium">{DIMENSIONS[s.dimension].short}</span>
                <span className="h-3 overflow-hidden rounded-full bg-brand-50">
                  <span className="block h-full rounded-full bg-brand" style={{ width: `${s.score}%` }} />
                </span>
                <span className="text-right font-bold tabular-nums">{s.score}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[13px] text-mute">Stress et procrastination : plus haut = plus de difficulté. Motivation et organisation : plus haut = mieux.</p>
        </Card>

        <Card>
          <CardLabel>Conseils attribués (participants) et part jugée utile</CardLabel>
          {shownRecos.length > 0 ? (
            <div className="h-[230px]" role="img" aria-label="Nombre de participants ayant reçu chaque conseil">
              <ResponsiveContainer>
                <BarChart data={shownRecos} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 8 }}>
                  <CartesianGrid stroke={C.line} horizontal={false} />
                  <XAxis type="number" tick={tick} axisLine={false} tickLine={false} allowDecimals={false} />
                  <YAxis type="category" dataKey="title" tick={tick} axisLine={false} tickLine={false} width={150} />
                  <Tooltip
                    contentStyle={tooltip}
                    formatter={(v, _name, item) => [
                      `${v} (utile : ${item.payload.useful_rate === null ? 'trop peu d’avis' : `${item.payload.useful_rate} %`})`,
                      'Participants',
                    ]}
                  />
                  <Bar dataKey="participants" fill={C.brand} radius={[0, 6, 6, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-[15px] text-mute">Aucun conseil n’a encore été reçu par au moins {data.min_group_size} participants.</p>
          )}
          {hiddenRecos > 0 && (
            <p className="mt-2 flex items-center gap-1.5 text-[13px] text-mute">
              <EyeOff className="size-4" aria-hidden />
              {hiddenRecos} conseil{hiddenRecos > 1 ? 's' : ''} masqué{hiddenRecos > 1 ? 's' : ''} (moins de {data.min_group_size} participants).
            </p>
          )}
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <CardLabel>Stress moyen par faculté</CardLabel>
          <p className="flex items-center gap-1.5 text-[13px] text-mute">
            <EyeOff className="size-4" aria-hidden />
            Facultés de moins de {data.min_group_size} participants regroupées
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-[15px]">
            <thead>
              <tr className="border-b border-line text-left text-[13px] text-mute">
                <th className="py-2 pr-3 font-bold">Faculté</th>
                <th className="py-2 pr-3 text-right font-bold">Participants</th>
                <th className="py-2 font-bold">Stress moyen</th>
              </tr>
            </thead>
            <tbody>
              {data.by_faculty.map((f) => (
                <tr key={f.faculty} className="border-b border-line last:border-0">
                  <td className="py-3 pr-3 font-medium">{f.faculty}</td>
                  <td className="py-3 pr-3 text-right tabular-nums">{f.masked ? `< ${data.min_group_size}` : f.participants}</td>
                  <td className="py-3">
                    {f.masked || f.stress === null ? (
                      <span className="flex items-center gap-1.5 text-[13px] text-mute">
                        <Lock className="size-3.5" aria-hidden />
                        Masqué pour protéger l’anonymat
                      </span>
                    ) : (
                      <span className="flex items-center gap-3">
                        <span className="h-2.5 w-full max-w-[220px] overflow-hidden rounded-full bg-brand-50">
                          <span className="block h-full rounded-full bg-brand" style={{ width: `${f.stress}%` }} />
                        </span>
                        <span className="font-bold tabular-nums">{f.stress}</span>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}

const fmt = (n: number | null) => (n === null ? '—' : n.toLocaleString('fr-FR'))
const pct = (n: number | null) => (n === null ? '—' : `${n} %`)
