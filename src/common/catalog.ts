import { details, videoCandidates, type VideoCandidate } from './details.ts'
import { collection } from './collection.ts'
import { configured, tmdb, TmdbError } from './tmdb.ts'
import type { Category, Movie, MovieDetails, Results } from './types.ts'

const genres: Record<number, string> = {
  28: 'Боевик',
  12: 'Приключения',
  16: 'Мультфильм',
  35: 'Комедия',
  80: 'Криминал',
  99: 'Документальный',
  18: 'Драма',
  10751: 'Семейный',
  14: 'Фэнтези',
  36: 'История',
  27: 'Ужасы',
  10402: 'Музыка',
  9648: 'Детектив',
  10749: 'Мелодрама',
  878: 'Фантастика',
  10770: 'Телефильм',
  53: 'Триллер',
  10752: 'Военный',
  37: 'Вестерн',
}
interface TmdbFilm {
  id: number
  title: string
  original_title?: string
  release_date?: string
  vote_average?: number
  poster_path?: string | null
  genre_ids?: number[]
  genres?: { id?: number; name: string }[]
  overview?: string
  budget?: number
  adult?: boolean
  videos?: { results: VideoCandidate[] }
  similar?: TmdbPage
  recommendations?: TmdbPage
}
export interface TmdbPage {
  results: TmdbFilm[]
  total_pages: number
}

function normalize(f: TmdbFilm): Movie {
  if (!Number.isSafeInteger(f.id) || typeof f.title !== 'string')
    throw new TmdbError(502)
  return {
    id: f.id,
    title: f.title,
    original: f.original_title ?? '',
    release: typeof f.release_date === 'string' ? f.release_date : '',
    rating: typeof f.vote_average === 'number' ? f.vote_average : 0,
    genres: Array.isArray(f.genres)
      ? f.genres
          .map((g) => (g?.id && genres[g.id]) || g?.name)
          .filter((name) => typeof name === 'string' && name.trim())
      : Array.isArray(f.genre_ids)
        ? f.genre_ids.map((id) => genres[id]).filter(Boolean)
        : [],
    poster: typeof f.poster_path === 'string' ? f.poster_path : null,
    overview: f.overview ?? '',
    budget: f.budget || null,
    videos: videoCandidates(f.videos?.results),
  }
}

export function pageNumber(input: unknown, limit = 500): number | null {
  return typeof input === 'string' &&
    /^[1-9]\d*$/.test(input) &&
    Number(input) <= limit
    ? Number(input)
    : null
}

export function asResults(data: TmdbPage, page: number): Results {
  if (!Number.isInteger(data.total_pages) || !Array.isArray(data.results))
    throw new TmdbError(502)
  return {
    movies: data.results.map(normalize),
    page,
    pages: Math.min(data.total_pages, 500),
    source: 'tmdb',
  }
}

const fold = (str: string): string =>
  str.trim().toLowerCase().replaceAll('ё', 'е')
async function list(
  category: Category,
  page: number,
  query?: string,
): Promise<Results> {
  if (configured()) {
    const endpoint =
      query !== undefined
        ? 'search/movie'
        : category === 'popular'
          ? 'movie/popular'
          : 'movie/top_rated'
    const params: Record<string, string> = {
      language: 'ru-RU',
      page: String(page),
    }
    if (query !== undefined)
      Object.assign(params, { query, include_adult: 'false' })
    try {
      return asResults(await tmdb<TmdbPage>(endpoint, params), page)
    } catch (error) {
      if (!(error instanceof TmdbError)) throw error
      console.warn('TMDB catalog unavailable', error.status)
    }
  }
  const titles =
    query !== undefined
      ? collection.filter((m) =>
          fold(m.title + ' ' + m.original).includes(fold(query)),
        )
      : category === 'top-rated'
        ? [...collection].sort((a, b) => b.rating - a.rating)
        : collection
  const size = 12
  return {
    movies: titles.slice((page - 1) * size, page * size),
    page,
    pages: Math.ceil(titles.length / size),
    source: 'collection',
  }
}
export function catalog(category: Category, page: number): Promise<Results> {
  return list(category, page)
}
export function search(query: string, page: number): Promise<Results> {
  return list('popular', page, query.trim())
}

function related(data: TmdbFilm): Movie[] {
  const movies: Movie[] = []
  for (const page of [data.recommendations, data.similar]) {
    if (!Array.isArray(page?.results)) continue
    for (const item of page.results) {
      if (
        !item ||
        item.adult ||
        item.id === data.id ||
        !Number.isSafeInteger(item.id) ||
        item.id <= 0 ||
        typeof item.title !== 'string' ||
        !item.title.trim()
      )
        continue
      movies.push(normalize(item))
    }
  }
  return movies
}

export async function movie(id: number): Promise<MovieDetails | null> {
  const saved = collection.find((m) => m.id === id)
  if (!configured()) return saved ? details(saved) : null
  try {
    const data = await tmdb<TmdbFilm>('movie/' + id, {
      language: 'ru-RU',
      append_to_response: 'videos,similar,recommendations',
      include_video_language: 'ru,en',
    })
    return details(normalize(data), related(data))
  } catch (error) {
    if (error instanceof TmdbError && error.status === 404) return null
    if (!saved) throw error
    return details(saved)
  }
}
