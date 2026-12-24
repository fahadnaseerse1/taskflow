import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useAuth } from '../context/useAuth'
import { useAssignableUsers } from '../hooks/useAssignableUsers'
import { useAddComment, useComments } from '../hooks/useComments'
import { getErrorMessage } from '../lib/errors'
import type { TaskComment } from '../types'

interface Person {
  id: string
  name: string
}

const when = (iso: string) => new Date(iso).toLocaleString()

// Shows "@Name" for people who were mentioned in bold
function Content({
  comment,
  people,
  mine,
}: {
  comment: TaskComment
  people: Person[]
  mine: boolean
}) {
  const names = comment.mentions
    .map((id) => people.find((p) => p.id === id)?.name)
    .filter((n): n is string => !!n)

  if (names.length === 0) {
    return <p className="whitespace-pre-wrap break-words">{comment.content}</p>
  }

  const escaped = names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const parts = comment.content.split(new RegExp(`(@(?:${escaped.join('|')}))`, 'g'))

  return (
    <p className="whitespace-pre-wrap break-words">
      {parts.map((part, i) =>
        part.startsWith('@') && names.includes(part.slice(1)) ? (
          <strong key={i} className={mine ? 'underline' : 'text-acc'}>
            {part}
          </strong>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </p>
  )
}

export default function CommentsSection({ taskId }: { taskId: string }) {
  const { user } = useAuth()
  const { data: comments, isPending, isError, error } = useComments(taskId)
  const { data: users } = useAssignableUsers()
  const add = useAddComment(taskId)

  const [text, setText] = useState('')
  const [picked, setPicked] = useState<Person[]>([])
  const [query, setQuery] = useState<string | null>(null)
  const [formError, setFormError] = useState('')
  const box = useRef<HTMLTextAreaElement>(null)

  const people: Person[] = (users ?? []).map((u) => ({ id: u.id, name: u.name }))
  const matches =
    query === null
      ? []
      : people
          .filter((p) => p.id !== user?.id)
          .filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
          .slice(0, 6)

  // Looks for an "@word" right before the cursor
  const onChange = (value: string, cursor: number) => {
    setText(value)
    const found = /(^|\s)@([^\s@]*)$/.exec(value.slice(0, cursor))
    setQuery(found ? found[2] : null)
  }

  const choose = (person: Person) => {
    const el = box.current
    const cursor = el?.selectionStart ?? text.length
    const before = text.slice(0, cursor).replace(/@([^\s@]*)$/, '')
    const after = text.slice(cursor)
    const next = `${before}@${person.name} ${after}`
    setText(next)
    setQuery(null)
    setPicked((list) =>
      list.some((p) => p.id === person.id) ? list : [...list, person],
    )
    requestAnimationFrame(() => {
      const position = before.length + person.name.length + 2
      el?.focus()
      el?.setSelectionRange(position, position)
    })
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') setQuery(null)
    if (e.key === 'Enter' && query !== null && matches.length > 0) {
      e.preventDefault()
      choose(matches[0])
    }
  }

  const post = (e: FormEvent) => {
    e.preventDefault()
    const content = text.trim()
    if (!content) return
    setFormError('')
    // Only people whose "@Name" is still in the text are mentioned
    const mentionIds = picked
      .filter((p) => content.includes(`@${p.name}`))
      .map((p) => p.id)
    add.mutate(
      { content, mentionIds },
      {
        onSuccess: () => {
          setText('')
          setPicked([])
          setQuery(null)
        },
        onError: (err) => setFormError(getErrorMessage(err)),
      },
    )
  }

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-bold">
        Comments{comments ? ` (${comments.length})` : ''}
      </h2>

      <form onSubmit={post} className="relative flex flex-col gap-3">
        <label htmlFor="new-comment" className="sr-only">
          Write a comment
        </label>
        <textarea
          id="new-comment"
          ref={box}
          rows={3}
          value={text}
          maxLength={2000}
          placeholder="Write a comment. Type @ to mention someone."
          onChange={(e) => onChange(e.target.value, e.target.selectionStart)}
          onKeyDown={onKeyDown}
          className="w-full rounded-lg border border-line bg-page px-3 py-2 text-ink focus:outline-2 focus:outline-acc"
        />

        {matches.length > 0 && (
          <ul
            role="listbox"
            aria-label="People you can mention"
            className="absolute left-0 top-full z-20 mt-1 w-64 max-w-full overflow-hidden rounded-xl border border-line bg-page text-ink shadow-lg"
          >
            {matches.map((p) => (
              <li key={p.id} role="option" aria-selected="false">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(p)}
                  className="w-full px-4 py-2.5 text-left text-sm hover:bg-side"
                >
                  {p.name}
                </button>
              </li>
            ))}
          </ul>
        )}

        {formError && (
          <p role="alert" className="text-sm font-medium">
            {formError}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={add.isPending || text.trim().length === 0}
            className="min-h-11 rounded-lg bg-acc px-5 py-2 font-semibold text-acc-ink disabled:opacity-60"
          >
            {add.isPending ? 'Posting…' : 'Post comment'}
          </button>
        </div>
      </form>

      {isPending && <p className="text-muted">Loading comments…</p>}
      {isError && <p role="alert">{getErrorMessage(error)}</p>}
      {comments && comments.length === 0 && (
        <p className="text-muted">No comments yet. Be the first to write one.</p>
      )}

      <ul className="flex flex-col gap-3">
        {comments?.map((c) => {
          const mine = c.author.id === user?.id
          return (
            <li
              key={c.id}
              className={`flex flex-col gap-1.5 rounded-xl px-4 py-3 text-sm ${
                mine ? 'bg-acc text-acc-ink' : 'bg-chip text-chip-ink'
              }`}
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-semibold">{mine ? 'You' : c.author.name}</span>
                <time dateTime={c.createdAt} className="text-xs opacity-80">
                  {when(c.createdAt)}
                </time>
              </div>
              <Content comment={c} people={people} mine={mine} />
            </li>
          )
        })}
      </ul>
    </section>
  )
}