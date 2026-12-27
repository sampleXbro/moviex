import Link from 'next/link'
import { useRouter } from 'next/router'
import type { ReactNode } from 'react'
import LiveSearch from './LiveSearch'
import { useAccount } from './Account'

const routes = [
  ['/movies/popular/1', 'Популярные'],
  ['/movies/top-rated/1', 'Рейтинговые'],
  ['/favorite', 'Избранное'],
]

export default function MainLayout({ children }: { children: ReactNode }) {
  const { pathname, asPath } = useRouter()
  const { signedIn } = useAccount()
  return (
    <>
      <header>
        <div className='wrap bar'>
          <Link href='/' className='brand' aria-label='Moviex'>
            <span aria-hidden='true'>▶</span>MOVIEX
          </Link>
          <nav aria-label='Каталог'>
            {routes.map(([path, label]) => (
              <Link
                key={path}
                href={path}
                aria-current={
                  pathname.startsWith(path.replace(/\/1$/, ''))
                    ? 'page'
                    : undefined
                }
              >
                {label}
              </Link>
            ))}
          </nav>
          <LiveSearch key={asPath.split('?')[0]} />
          <Link
            href='/sign-in'
            className='profile'
            aria-label={signedIn ? 'Профиль' : 'Войти'}
            title={signedIn ? 'Профиль' : 'Войти'}
          >
            <svg
              viewBox='0 0 24 24'
              width='23'
              height='23'
              fill='none'
              stroke='currentColor'
              strokeWidth='1.8'
              aria-hidden='true'
            >
              <circle cx='12' cy='8' r='4' />
              <path d='M4 21v-1a8 7 0 0 1 16 0v1' />
            </svg>
          </Link>
        </div>
      </header>
      <main className='wrap'>{children}</main>
      <footer className='wrap'>
        <a href='https://www.themoviedb.org/' rel='noreferrer'>
          <img src='/tmdb.svg' alt='TMDB' width='54' height='39' />
        </a>
        <div>
          <strong>О проекте Moviex</strong>
          <br />
          <span lang='en'>
            This product uses the TMDB API but is not endorsed or certified by
            TMDB.
          </span>
        </div>
      </footer>
    </>
  )
}
