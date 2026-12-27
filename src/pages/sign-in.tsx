import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useAccount } from '../common/components/Account'

export default function SignIn() {
  const { signedIn, ready, configured } = useAccount()
  const { query } = useRouter()
  return (
    <div className='account'>
      <Head>
        <title>Профиль | Moviex</title>
      </Head>
      <h1>{signedIn ? 'Профиль TMDB' : 'Войти в Moviex'}</h1>
      {query.error && (
        <p role='alert'>
          {query.error === 'denied'
            ? 'Вход отменён.'
            : 'Не удалось войти. Попробуйте позже.'}
        </p>
      )}
      {!ready ? (
        <p>Загрузка…</p>
      ) : signedIn ? (
        <form action='/api/auth/logout' method='post'>
          <p>Ваше избранное синхронизируется с TMDB.</p>
          <button className='button'>Выйти</button>
        </form>
      ) : (
        <>
          {configured && (
            <form action='/api/auth/start' method='post'>
              <p>
                Войдите на сайте TMDB, чтобы открывать своё избранное на разных
                устройствах.
              </p>
              <button className='button'>Войти через TMDB ↗</button>
              <a className='source' href='https://www.themoviedb.org/signup'>
                Создать аккаунт TMDB ↗
              </a>
            </form>
          )}
          <p>Без входа избранное хранится отдельно в этом браузере.</p>
          <Link href='/favorite' className='source'>
            Открыть избранное →
          </Link>
        </>
      )}
    </div>
  )
}
