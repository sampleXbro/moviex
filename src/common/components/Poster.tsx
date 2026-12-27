import { useState } from 'react'
import type { MovieCard } from '../types'

export default function Poster({
  film,
  priority = false,
  small = false,
}: {
  film: MovieCard
  priority?: boolean
  small?: boolean
}) {
  const [failed, setFailed] = useState<string | null>(null)
  const path = film.poster
  if (!path || failed === path || !/^\/[\w.-]+$/.test(path))
    return (
      <span className='poster missing' aria-hidden='true'>
        {film.title.slice(0, 1)}
      </span>
    )
  return (
    <img
      className='poster'
      width={342}
      height={513}
      src={'https://image.tmdb.org/t/p/' + (small ? 'w92' : 'w342') + path}
      alt=''
      loading={priority ? 'eager' : 'lazy'}
      decoding='async'
      onError={() => setFailed(path)}
    />
  )
}
