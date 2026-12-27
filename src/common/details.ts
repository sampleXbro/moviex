import type { Movie, MovieCard, MovieDetails } from './types.ts'
import { collection } from './collection.ts'

const limit = 10
export interface VideoCandidate {
  key: string
  site: string
  name: string
  type: string
  iso_639_1?: string
  official?: boolean
}

function priority(video: VideoCandidate): number {
  const kind = video.type === 'Trailer' ? 0 : video.type === 'Teaser' ? 1 : 2
  return (
    kind * 4 + (video.iso_639_1 === 'ru' ? 0 : 2) + (video.official ? 0 : 1)
  )
}

export function videoCandidates(
  items: VideoCandidate[] | undefined,
): Movie['videos'] {
  if (!Array.isArray(items)) return []
  const candidates = items
    .filter(
      (v) =>
        v?.site === 'YouTube' &&
        typeof v.key === 'string' &&
        /^[\w-]{11}$/.test(v.key),
    )
    .sort((a, b) => priority(a) - priority(b))
  const videos = new Map<string, Movie['videos'][number]>()
  for (const { key, name, type } of candidates) {
    if (videos.has(key)) continue
    const label = typeof name === 'string' ? name.trim() : ''
    videos.set(key, {
      key,
      name: label || (type === 'Trailer' ? 'Трейлер' : 'Видео'),
    })
  }
  return Array.from(videos.values())
}

function matchingGenres(film: Movie): MovieCard[] {
  return collection
    .map((movie) => ({
      movie,
      score: movie.genres.filter((g) => film.genres.includes(g)).length,
    }))
    .filter((item) => item.score > 0 && item.movie.id !== film.id)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.movie)
}

export function details(
  film: Movie,
  candidates: MovieCard[] = [],
): MovieDetails {
  const seen = new Set([film.id])
  const similar: MovieCard[] = []
  for (const m of candidates.length ? candidates : matchingGenres(film)) {
    if (seen.has(m.id)) continue
    seen.add(m.id)
    const { id, title, release, rating, genres, poster } = m
    similar.push({ id, title, release, rating, genres, poster })
    if (similar.length === limit) break
  }
  return { film, similar }
}
