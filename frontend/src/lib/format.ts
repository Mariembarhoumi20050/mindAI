const dateFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
const shortFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' })
const dayFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
const timeFmt = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' })

export const formatDate = (iso: string) => dateFmt.format(new Date(iso))
export const formatShortDate = (iso: string) => shortFmt.format(new Date(iso))
export const formatTime = (iso: string) => timeFmt.format(new Date(iso))

export function formatToday(d = new Date()) {
  const s = dayFmt.format(d)
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** Salutation selon l'heure, en Derja translittérée. */
export function greeting(d = new Date()) {
  const h = d.getHours()
  if (h < 12) return 'Sbah el khir'
  if (h < 18) return 'Ahla'
  return 'Mse el khir'
}
