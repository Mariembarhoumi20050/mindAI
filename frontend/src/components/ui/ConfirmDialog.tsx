import { useEffect, useRef } from 'react'

/** Boîte de confirmation accessible pour les actions irréversibles. */
export function ConfirmDialog({ title, text, confirmLabel = 'Supprimer', onCancel, onConfirm }: { title: string; text: string; confirmLabel?: string; onCancel: () => void; onConfirm: () => void }) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    cancelRef.current?.focus()
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4" onClick={onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-text"
        className="w-full max-w-[420px] animate-rise rounded-2xl bg-white p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-title" className="text-xl font-extrabold">
          {title}
        </h2>
        <p id="confirm-text" className="mt-2 text-mute">
          {text}
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button ref={cancelRef} type="button" onClick={onCancel} className="min-h-11 rounded-xl border border-line px-5 font-semibold hover:bg-canvas">
            Annuler
          </button>
          <button type="button" onClick={onConfirm} className="min-h-11 rounded-xl bg-bloom px-5 font-semibold text-white hover:bg-bloom/90">
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
