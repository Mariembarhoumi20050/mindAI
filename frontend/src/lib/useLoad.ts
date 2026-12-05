import { useCallback, useEffect, useState } from 'react'
import { ApiError } from './api'

/** Charge une donnée de l'API au montage du composant, avec état de chargement et d'erreur. */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    load()
      .then((d) => {
        if (cancelled) return
        setData(d)
        setError(null)
      })
      .catch((e: unknown) => !cancelled && setError(e instanceof ApiError ? e.message : 'Une erreur est survenue.'))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
    // `load` est une fonction de l'API, stable pour un écran donné
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return { data, setData, error, loading, reload }
}
