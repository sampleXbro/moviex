import Head from 'next/head'
import type { Category, Results } from '../types'
import MoviesList, { Pagination } from './MoviesList'

export default function CatalogPage({
  data,
  category,
}: {
  data: Results
  category: Category
}) {
  const curated = data.source === 'collection'
  const title =
    category === 'top-rated'
      ? 'Самые рейтинговые'
      : curated
        ? 'Выбор редакции'
        : 'Популярно сейчас'
  return (
    <>
      <Head>
        <title>{title + ' · ' + data.page + ' | Moviex'}</title>
      </Head>
      <div className='heading'>
        <h1>{title}</h1>
        {curated && <span className='metadata'>Подборка Moviex</span>}
      </div>
      <MoviesList movies={data.movies} />
      <Pagination
        page={data.page}
        pages={data.pages}
        base={'/movies/' + category + '/'}
      />
    </>
  )
}
