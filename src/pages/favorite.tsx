import Head from 'next/head'
import { useRouter } from 'next/router'
import { useState, useEffect } from 'react'
import type { Results } from '../common/types'
import { useAccount } from '../common/components/Account'
import MoviesList, { Pagination } from '../common/components/MoviesList'

export default function Favorite() {
  const { ready, signedIn, local } = useAccount()
  const router = useRouter()
  const page = Number(router.query.page) || 1
  const [remote, setRemote] = useState<Results | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!signedIn) return
    const controller = new AbortController()
    setFailed(false)
    fetch('/api/favorites?page=' + page, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error()
        setRemote(await res.json())
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [page, signedIn])
  const movies = signedIn
    ? remote?.page === page
      ? remote.movies
      : null
    : local
  return (
    <>
      <Head>
        <title>Избранное | Moviex</title>
      </Head>
      <h1>Избранное</h1>
      {ready && !signedIn && <p>Фильмы сохраняются в этом браузере.</p>}
      {failed ? (
        <p role='alert'>
          Не удалось загрузить избранное. Попробуйте войти снова.
        </p>
      ) : !ready || !movies ? (
        <p>Загрузка…</p>
      ) : movies.length ? (
        <MoviesList movies={movies} />
      ) : (
        <p>Откройте фильм и нажмите «В избранное».</p>
      )}
      {signedIn && remote && (
        <Pagination base='/favorite?page=' page={page} pages={remote.pages} />
      )}
    </>
  )
}
