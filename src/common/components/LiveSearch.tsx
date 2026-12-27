import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import type { Results } from '../types'
import Poster from './Poster'

export default function LiveSearch() {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [data, setData] = useState<Results | null>(null)
  const [page, setPage] = useState(1)
  const [failed, setFailed] = useState(false)
  const ref = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const term = query.trim()
  const visible = open && term.length > 0

  useEffect(() => {
    if (!visible) return
    const controller = new AbortController()
    const timer = setTimeout(
      async () => {
        try {
          const params = new URLSearchParams({ q: term, page: String(page) })
          const response = await fetch('/api/search?' + params, {
            signal: controller.signal,
          })
          if (!response.ok) throw new Error()
          const next: Results = await response.json()
          if (controller.signal.aborted) return
          setData((prev) => {
            if (page === 1 || !prev) return next
            const unique = new Map(
              [...prev.movies, ...next.movies].map((f) => [f.id, f]),
            )
            return { ...next, movies: [...unique.values()] }
          })
        } catch {
          if (!controller.signal.aborted) setFailed(true)
        }
      },
      page === 1 ? 260 : 0,
    )
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [term, page, visible])

  function clear() {
    setQuery('')
    setPage(1)
    setData(null)
    setOpen(false)
    setFailed(false)
  }
  return (
    <div
      className='search'
      role='search'
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          clear()
          ref.current?.focus()
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <svg
        width='20'
        height='20'
        viewBox='0 0 24 24'
        fill='none'
        stroke='currentColor'
        strokeWidth='2'
        aria-hidden='true'
      >
        <circle cx='10' cy='10' r='7' />
        <path d='m15 15 6 6' />
      </svg>
      <input
        id='searchInput'
        ref={ref}
        type='search'
        maxLength={120}
        value={query}
        aria-label='Поиск фильмов'
        autoComplete='off'
        placeholder='Поиск фильмов'
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
          if (e.target.value.trim() === term) return
          setFailed(false)
          setPage(1)
          setData(null)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && data?.movies[0]) {
            void router.push('/movies/' + data.movies[0].id)
            clear()
          }
        }}
      />
      {visible && (
        <div className='suggestions' aria-live='polite'>
          {data?.movies.map((m) => (
            <Link
              key={m.id}
              prefetch={false}
              href={'/movies/' + m.id}
              onClick={clear}
            >
              <Poster film={m} small />
              <strong>{m.title}</strong>
              <span>{m.release.slice(0, 4)}</span>
            </Link>
          ))}
          {failed ? (
            <p>Не удалось выполнить поиск.</p>
          ) : !data ? (
            <p>Ищем…</p>
          ) : !data.movies.length ? (
            <p>
              {data.source === 'collection'
                ? 'В подборке нет такого фильма.'
                : 'Ничего не найдено.'}
            </p>
          ) : (
            data.page < data.pages && (
              <button
                disabled={data.page !== page}
                onClick={() => setPage(page + 1)}
              >
                Показать ещё
              </button>
            )
          )}
        </div>
      )}
    </div>
  )
}
