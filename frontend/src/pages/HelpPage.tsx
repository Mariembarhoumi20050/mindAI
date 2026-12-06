import { HeartHandshake, Phone, School, Users } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { IconBadge, PageHeader } from '../components/ui/misc'

// Numéros d'urgence publics en Tunisie. Aucun contact universitaire n'est inventé :
// les coordonnées vérifiées pourront être ajoutées quand l'établissement les fournira.
const emergency = [
  { label: 'SAMU (urgence médicale)', number: '190' },
  { label: 'Protection civile', number: '198' },
  { label: 'Police secours', number: '197' },
]

export function HelpPage() {
  return (
    <div className="grid max-w-[880px] animate-rise gap-5">
      <PageHeader title="Ressources d’aide" subtitle="Tu n’as pas à tout gérer seul·e. Ces personnes peuvent t’écouter et t’aider." />

      <Card className="border-bloom/20 bg-linear-to-br from-bloom-50 to-peach-50">
        <div className="flex gap-4">
          <IconBadge icon={Phone} tone="bloom" className="bg-white" />
          <div className="min-w-0">
            <h2 className="text-lg font-bold">En cas de danger immédiat</h2>
            <p className="mt-1 text-[15px]">Si toi ou quelqu’un d’autre êtes en danger, appelle immédiatement les secours.</p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-3">
              {emergency.map((e) => (
                <li key={e.number}>
                  <a href={`tel:${e.number}`} className="flex min-h-14 flex-col justify-center rounded-xl bg-white px-4 py-2 hover:ring-2 hover:ring-bloom/30">
                    <span className="text-2xl font-extrabold text-bloom tabular-nums">{e.number}</span>
                    <span className="text-[13px] text-mute">{e.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Card>

      <div className="grid gap-5 sm:grid-cols-2">
        <Card>
          <IconBadge icon={School} />
          <h2 className="mt-4 text-lg font-bold">Cellule d’écoute de ton université</h2>
          <p className="mt-2 text-[15px] text-mute">
            Beaucoup d’établissements ont une cellule d’écoute gratuite et confidentielle. Le secrétariat de ta faculté ou le service de la vie
            étudiante peut t’indiquer comment la joindre.
          </p>
        </Card>
        <Card>
          <IconBadge icon={HeartHandshake} tone="mint" />
          <h2 className="mt-4 text-lg font-bold">Médecine universitaire</h2>
          <p className="mt-2 text-[15px] text-mute">
            Le service de médecine universitaire peut t’écouter, t’orienter vers un psychologue ou un médecin, et t’accompagner dans la durée.
          </p>
        </Card>
      </div>

      <Card tone="tint" className="flex gap-4">
        <IconBadge icon={Users} className="bg-white" />
        <p className="text-[15px]">
          Parler à une personne de confiance, un ami, un membre de ta famille ou un enseignant, est souvent un premier pas précieux. MindBot peut t’aider à préparer
          ce que tu veux dire.
        </p>
      </Card>
    </div>
  )
}
