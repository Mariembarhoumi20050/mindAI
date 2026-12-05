import { ButtonLink } from '../components/ui/Button'
import { Logo } from '../components/ui/misc'

export function NotFoundPage() {
  return (
    <main className="grid min-h-svh place-items-center bg-canvas px-4">
      <div className="grid max-w-[420px] justify-items-center gap-4 text-center">
        <Logo />
        <h1 className="mt-4 text-[32px] leading-tight font-extrabold">Page introuvable</h1>
        <p className="text-mute">Cette page n’existe pas ou a été déplacée.</p>
        <ButtonLink to="/">Retour à l’accueil</ButtonLink>
      </div>
    </main>
  )
}
