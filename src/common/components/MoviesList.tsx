import Link from 'next/link'
import type { MovieCard } from '../types'
import Poster from './Poster'

export function Rating({ value }: { value: number }) {
  return (
    <span className='rating'>
      <span aria-hidden='true'>★</span> {value > 0 ? value.toFixed(1) : '—'}
    </span>
  )
}

export default function MoviesList({
  movies,
  related = false,
}: {
  movies: MovieCard[]
  related?: boolean
}) {
  return (
    <div className='films'>
      {movies.map((film, i) => (
        <Link
          href={'/movies/' + film.id}
          key={film.id}
          className='film'
          prefetch={false}
        >
          <div className='art'>
            <Poster film={film} priority={!related && i < 4} />
            <Rating value={film.rating} />
          </div>
          {related ? <h3>{film.title}</h3> : <h2>{film.title}</h2>}
          <div className='metadata'>
            {[film.release.slice(0, 4), film.genres[0]]
              .filter(Boolean)
              .join(' · ')}
          </div>
        </Link>
      ))}
    </div>
  )
}

export function Pagination({
  page,
  pages,
  base,
}: {
  page: number
  pages: number
  base: string
}) {
  if (pages < 2) return null
  const first = Math.max(1, Math.min(page - 2, pages - 4))
  return (
    <nav className='paging' aria-label='Страницы'>
      {page > 1 && (
        <Link href={base + (page - 1)} aria-label='Назад'>
          ←
        </Link>
      )}
      {Array.from({ length: Math.min(5, pages) }, (_, i) => i + first).map(
        (num) => (
          <Link
            key={num}
            href={base + num}
            aria-current={page === num ? 'page' : undefined}
          >
            {num}
          </Link>
        ),
      )}
      {page < pages && (
        <Link href={base + (page + 1)} aria-label='Вперёд'>
          →
        </Link>
      )}
    </nav>
  )
}
