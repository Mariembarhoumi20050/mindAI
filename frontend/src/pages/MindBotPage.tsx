import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, Plus, Send, Sparkles, Trash2 } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { CalmCorner } from '../components/illustrations/CalmCorner'
import { HelpCard } from '../components/HelpCard'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import type { ChatMessage, Conversation } from '../types'
import { api, ApiError } from '../lib/api'
import { formatShortDate } from '../lib/format'
import { cn } from '../lib/cn'

type Notice = { kind: 'help' } | { kind: 'error'; message: string } | null

interface ChatConfig {
  suggestions: string[]
  maxMessageChars: number
  maxMessagesPerConversation: number
}

const DEFAULT_CONFIG: ChatConfig = { suggestions: [], maxMessageChars: 1000, maxMessagesPerConversation: 40 }

const errorMessage = (e: unknown) => (e instanceof ApiError ? e.message : 'Une erreur est survenue. Réessaie.')

export function MindBotPage() {
  const { conversationId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const [config, setConfig] = useState<ChatConfig>(DEFAULT_CONFIG)
  const [items, setItems] = useState<Conversation[]>([])
  const [listError, setListError] = useState<string | null>(null)
  const [active, setActive] = useState<Conversation | null>(null)
  const [loadingConv, setLoadingConv] = useState(false)
  const [missing, setMissing] = useState(false)
  const [draft, setDraft] = useState(() => (location.state as { draft?: string } | null)?.draft ?? '')
  const [pendingText, setPendingText] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  // Conversation créée par l'envoi en cours : son contenu est déjà connu, inutile de la recharger
  const justCreated = useRef<string | null>(null)

  const isNew = !conversationId || conversationId === 'nouvelle'
  const pending = pendingText !== null
  const messageCount = active?.messages.length ?? 0
  const atLimit = messageCount + 2 > config.maxMessagesPerConversation

  // Configuration et liste des conversations
  useEffect(() => {
    let cancelled = false
    api.chatConfig().then((c) => !cancelled && setConfig(c)).catch(() => undefined)
    api
      .conversations()
      .then((list) => !cancelled && setItems(list))
      .catch((e) => !cancelled && setListError(errorMessage(e)))
    return () => {
      cancelled = true
    }
  }, [])

  // Conversation ouverte
  useEffect(() => {
    // Conversation créée par l'envoi en cours : la navigation (transition React Router) peut
    // arriver APRÈS la réponse ; on ne touche ni à son contenu ni à l'encart d'aide affiché.
    if (!isNew && justCreated.current === conversationId) return
    setNotice(null)
    setMissing(false)
    if (isNew) {
      setActive(null)
      return
    }
    let cancelled = false
    setLoadingConv(true)
    api
      .conversation(conversationId)
      .then((c) => !cancelled && setActive(c))
      .catch(() => {
        if (cancelled) return
        setActive(null)
        setMissing(true)
      })
      .finally(() => !cancelled && setLoadingConv(false))
    return () => {
      cancelled = true
    }
  }, [conversationId, isNew])

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' })
  }, [messageCount, pending, notice])

  const upsertSummary = useCallback((conv: Conversation) => {
    setItems((prev) => [{ ...conv, messages: [] }, ...prev.filter((c) => c.id !== conv.id)])
  }, [])

  async function send(text: string) {
    const content = text.trim()
    if (!content || pending || atLimit) return
    setNotice(null)
    setPendingText(content)
    setDraft('')
    let conv = active
    try {
      if (!conv) {
        conv = await api.createConversation()
        justCreated.current = conv.id
        setActive(conv)
        upsertSummary(conv)
        navigate(`/app/mindbot/${conv.id}`, { replace: true })
      }
      const r = await api.sendMessage(conv.id, content)
      const messages: ChatMessage[] = [...conv.messages, r.userMessage, r.assistantMessage]
      const updated: Conversation = { ...r.conversation, messages }
      setActive(updated)
      upsertSummary(updated)
      if (r.helpSuggested) setNotice({ kind: 'help' })
    } catch (e) {
      // Le message n'a pas été enregistré : on le rend à l'étudiant pour qu'il puisse réessayer
      setDraft(content)
      setNotice({ kind: 'error', message: errorMessage(e) })
    } finally {
      setPendingText(null)
      inputRef.current?.focus()
    }
  }

  async function remove(id: string) {
    setConfirmDelete(null)
    try {
      await api.deleteConversation(id)
      setItems((prev) => prev.filter((c) => c.id !== id))
      if (id === conversationId) navigate('/app/mindbot', { replace: true })
    } catch (e) {
      setListError(errorMessage(e))
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void send(draft)
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void send(draft)
    }
  }

  const showChatOnMobile = Boolean(conversationId)
  const title = active?.title ?? (isNew ? 'Nouvelle conversation' : '')

  return (
    <div className="-mt-2 grid h-[calc(100svh-12rem)] min-h-[520px] animate-rise gap-5 lg:h-[calc(100svh-5rem)] lg:grid-cols-[280px_minmax(0,1fr)]">
      {/* Liste des conversations */}
      <aside className={cn('min-h-0 flex-col rounded-2xl border border-line bg-white', showChatOnMobile ? 'hidden lg:flex' : 'flex')}>
        <div className="flex items-center justify-between gap-2 border-b border-line p-4">
          <h1 className="text-xl font-extrabold">MindBot</h1>
          <Button size="sm" onClick={() => navigate('/app/mindbot/nouvelle')}>
            <Plus className="size-4" aria-hidden />
            Nouvelle
          </Button>
        </div>
        <nav aria-label="Conversations" className="min-h-0 flex-1 overflow-y-auto p-2">
          {listError && (
            <p role="alert" className="m-2 rounded-xl bg-sun-50 p-3 text-sm">
              {listError}
            </p>
          )}
          {!listError && items.length === 0 && <p className="p-4 text-sm text-mute">Aucune conversation pour l’instant.</p>}
          <ul className="grid gap-1">
            {items.map((c) => (
              <li key={c.id} className="group relative">
                <Link
                  to={`/app/mindbot/${c.id}`}
                  className={cn(
                    'block rounded-xl py-2.5 pr-11 pl-3 transition-colors',
                    c.id === conversationId ? 'bg-brand-50 text-brand' : 'hover:bg-canvas',
                  )}
                >
                  <span className="block truncate text-[15px] font-semibold">{c.title}</span>
                  <span className="block text-[13px] text-mute">{formatShortDate(c.updatedAt)}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(c.id)}
                  className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-mute opacity-100 hover:bg-bloom-50 hover:text-bloom lg:opacity-0 lg:group-hover:opacity-100 lg:focus:opacity-100"
                  aria-label={`Supprimer la conversation ${c.title}`}
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <p className="border-t border-line p-4 text-[13px] text-mute">Tes conversations sont privées. Personne à l’université n’y a accès.</p>
      </aside>

      {/* Zone de discussion */}
      <section className={cn('min-h-0 flex-col overflow-hidden rounded-2xl border border-line bg-white', showChatOnMobile ? 'flex' : 'hidden lg:flex')}>
        <header className="flex items-center gap-2 border-b border-line px-3 py-3 sm:px-5">
          <Link to="/app/mindbot" className="grid size-10 place-items-center rounded-lg text-mute hover:bg-canvas lg:hidden" aria-label="Retour aux conversations">
            <ArrowLeft className="size-5" />
          </Link>
          <span className="grid size-9 flex-none place-items-center rounded-[10px] bg-brand text-white">
            <Sparkles className="size-[18px]" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-bold">{title}</h2>
            <p className="text-[13px] text-mute">Français ou Derja</p>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-6" aria-live="polite">
          {missing ? (
            <p className="text-center text-mute">Cette conversation n’existe plus.</p>
          ) : loadingConv ? (
            <p role="status" className="text-center text-mute">
              Chargement de la conversation…
            </p>
          ) : !active && !pending ? (
            <div className="mx-auto flex h-full max-w-[520px] flex-col justify-center text-center">
              <CalmCorner className="mx-auto h-auto w-full max-w-[220px]" label="Une étudiante sereine devant une fenêtre donnant sur la mer" />
              <h3 className="mt-2 text-2xl font-extrabold">De quoi as-tu envie de parler ?</h3>
              <p className="mt-2 text-mute">Écris comme tu parles, en français ou en Derja. Il n’y a pas de mauvaise question.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {config.suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void send(s)}
                    className="min-h-10 rounded-full border border-line px-4 text-sm transition-colors hover:border-brand hover:bg-brand-50 hover:text-brand"
                  >
                    {s}
                  </button>
                ))}
              </div>
              {notice?.kind === 'error' && <ErrorNotice message={notice.message} className="mt-6 text-left" />}
            </div>
          ) : (
            <ul className="mx-auto grid max-w-[760px] gap-3">
              {(active?.messages ?? []).map((m) => (
                <Bubble key={m.id} role={m.role} content={m.content} />
              ))}
              {pendingText !== null && (
                <>
                  <Bubble role="user" content={pendingText} />
                  <li className="flex" aria-label="MindBot écrit">
                    <span className="flex gap-1 rounded-[18px] rounded-bl-md bg-brand-50 px-4 py-4">
                      {[0, 1, 2].map((i) => (
                        <span key={i} className="size-2 animate-dot rounded-full bg-brand" style={{ animationDelay: `${i * 0.18}s` }} />
                      ))}
                    </span>
                  </li>
                </>
              )}
              {notice?.kind === 'help' && (
                <li>
                  <HelpCard />
                </li>
              )}
              {notice?.kind === 'error' && (
                <li>
                  <ErrorNotice message={notice.message} />
                </li>
              )}
              {atLimit && (
                <li className="rounded-2xl bg-canvas p-4 text-center text-[15px] text-mute">
                  Cette conversation a atteint sa longueur maximale. Démarre une nouvelle conversation pour continuer.
                </li>
              )}
              <div ref={endRef} />
            </ul>
          )}
        </div>

        <form onSubmit={onSubmit} className="border-t border-line p-3 sm:p-4">
          <div className="flex items-end gap-2 rounded-xl border border-line p-1.5 pl-4 focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15">
            <label htmlFor="chat-input" className="sr-only">
              Ton message
            </label>
            <textarea
              id="chat-input"
              ref={inputRef}
              rows={1}
              value={draft}
              maxLength={config.maxMessageChars}
              disabled={atLimit || missing}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Écris ton message…"
              className="max-h-32 min-h-11 flex-1 resize-none bg-transparent py-2.5 text-base outline-none placeholder:text-mute"
            />
            <Button type="submit" size="icon" disabled={!draft.trim() || pending || atLimit || missing} aria-label="Envoyer">
              <Send className="size-[18px]" />
            </Button>
          </div>
          <div className="mt-2 flex flex-wrap justify-between gap-2 px-1 text-[13px] text-mute">
            <span>MindBot n’est pas un psychologue et ne pose pas de diagnostic.</span>
            <span className="tabular-nums">
              {draft.length} / {config.maxMessageChars}
            </span>
          </div>
        </form>
      </section>

      {confirmDelete && (
        <ConfirmDialog
          title="Supprimer cette conversation ?"
          text="Elle sera définitivement effacée. Cette action est irréversible."
          onCancel={() => setConfirmDelete(null)}
          onConfirm={() => void remove(confirmDelete)}
        />
      )}
    </div>
  )
}

function Bubble({ role, content }: { role: ChatMessage['role']; content: string }) {
  return (
    <li className={cn('flex', role === 'user' ? 'justify-end' : 'justify-start')}>
      <p
        className={cn(
          'max-w-[85%] rounded-[18px] px-4 py-3 text-[15px] whitespace-pre-line',
          role === 'user' ? 'rounded-br-md bg-brand text-white' : 'rounded-bl-md bg-brand-50 text-ink',
        )}
      >
        <span className="sr-only">{role === 'user' ? 'Toi : ' : 'MindBot : '}</span>
        {content}
      </p>
    </li>
  )
}

function ErrorNotice({ message, className }: { message: string; className?: string }) {
  return (
    <p role="alert" className={cn('flex gap-3 rounded-2xl border border-sun/30 bg-sun-50 p-4 text-[15px]', className)}>
      <AlertTriangle className="mt-0.5 size-5 flex-none text-sun" aria-hidden />
      <span>{message}</span>
    </p>
  )
}
