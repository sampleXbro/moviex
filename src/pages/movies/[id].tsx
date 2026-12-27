import Videos from '../../common/components/Videos'
import Head from 'next/head'
import type { GetStaticProps } from 'next'
import type { MovieDetails } from '../../common/types'
import { noBuildRequests } from '../../common/api/pages'
import { movie, pageNumber } from '../../common/catalog'
import Poster from '../../common/components/Poster'
import MoviesList, { Rating } from '../../common/components/MoviesList'
import FavoriteButton from '../../common/components/FavoriteButton'

export const getStaticPaths = noBuildRequests
export const getStaticProps: GetStaticProps<MovieDetails> = async ({
  params,
}) => {
  const id = pageNumber(params?.id, 2147483647)
  if (!id) return { notFound: true }
  const data = await movie(id)
  return data
    ? { props: data, revalidate: 3600 }
    : { notFound: true, revalidate: 300 }
}

export default function MoviePage({ film, similar }: MovieDetails) {
  return (
    <article className='movie-page'>
      <div className='detail'>
        <Head>
          <title>{film.title + ' | Moviex'}</title>
        </Head>
        <Poster film={film} priority />
        <div>
          <h1>{film.title}</h1>
          {film.original !== film.title && (
            <p className='metadata'>{film.original}</p>
          )}
          <div className='info'>
            <Rating value={film.rating} />
            {[film.release, film.genres.join(', ')].filter(Boolean).join(' · ')}
          </div>
          <FavoriteButton key={film.id} film={film} />
          <p>{film.overview || 'Описание пока недоступно.'}</p>
          {film.budget && (
            <p>Бюджет: {film.budget.toLocaleString('ru-RU')} USD</p>
          )}
          <Videos key={film.id} items={film.videos} />
          <a
            className='source'
            href={'https://www.themoviedb.org/movie/' + film.id}
            target='_blank'
            rel='noopener noreferrer'
          >
            Фильм на TMDB ↗
          </a>
        </div>
      </div>
      {similar.length > 0 && (
        <section aria-labelledby='similar-heading' className='similar'>
          <h2 id='similar-heading'>Похожие фильмы</h2>
          <MoviesList movies={similar} related />
        </section>
      )}
    </article>
  )
}
