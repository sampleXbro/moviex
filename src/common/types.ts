export type Category = 'popular' | 'top-rated'

export interface Movie {
  id: number
  title: string
  original: string
  release: string
  rating: number
  genres: string[]
  poster: string | null
  overview: string
  budget: number | null
  videos: { key: string; name: string }[]
}

export interface Results {
  movies: Movie[]
  page: number
  pages: number
  source: 'collection' | 'tmdb'
}
