import Videos from '../../common/components/Videos'
import Head from 'next/head'
import type { GetStaticProps } from 'next'
import type { Movie } from '../../common/types'
import { noBuildRequests } from '../../common/api/pages'
import { movie, pageNumber } from '../../common/catalog'
import Poster from '../../common/components/Poster'
import { Rating } from '../../common/components/MoviesList'
import FavoriteButton from '../../common/components/FavoriteButton'

export const getStaticPaths = noBuildRequests
export const getStaticProps: GetStaticProps<{ film: Movie }> = async ({
  params,
}) => {
  const id = pageNumber(params?.id, 2147483647)
  if (!id) return { notFound: true }
  const film = await movie(id)
  return film
    ? { props: { film }, revalidate: 3600 }
    : { notFound: true, revalidate: 300 }
}

export default function MoviePage({ film }: { film: Movie }) {
  return (
    <article className='detail'>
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
    </article>
  )
}
