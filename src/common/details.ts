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

export function details(
  film: Movie,
  candidates: MovieCard[] = [],
): MovieDetails {
  const local = candidates.length === 0
  const source = local ? collection : candidates
  const sourceGenres = new Set(film.genres.map((g) => g.toLowerCase()))
  // Preserve the provider's ordering for equally close matches.
  const ranked = source
    .map((movie) => ({
      movie,
      score: movie.genres.filter((g) => sourceGenres.has(g.toLowerCase()))
        .length,
    }))
    .sort((a, b) => b.score - a.score)
  const seen = new Set([film.id])
  const similar: MovieCard[] = []
  for (const { movie, score } of ranked) {
    if (seen.has(movie.id) || (local && score === 0)) continue
    seen.add(movie.id)
    const { id, title, release, rating, genres, poster } = movie
    similar.push({ id, title, release, rating, genres, poster })
    if (similar.length === limit) break
  }
  return { film, similar }
}
