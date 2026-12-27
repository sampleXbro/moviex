import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { Movie } from '../types'

interface Account {
  ready: boolean
  configured: boolean
  signedIn: boolean
  local: Movie[]
  save: (movie: Movie) => void
}

const storeKey = 'moviex:favorites:v1'
const initial: Account = {
  ready: false,
  configured: false,
  signedIn: false,
  local: [],
  save: () => {},
}
const Context = createContext(initial)
export const useAccount = (): Account => useContext(Context)

function storedMovies(): Movie[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(storeKey) ?? '[]')
    return Array.isArray(data)
      ? data.filter(
          (m) =>
            Number.isSafeInteger(m?.id) &&
            typeof m.title === 'string' &&
            typeof m.release === 'string' &&
            typeof m.rating === 'number' &&
            Array.isArray(m.genres),
        )
      : []
  } catch {
    return []
  }
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState({
    ready: false,
    configured: false,
    signedIn: false,
  })
  const [local, setLocal] = useState<Movie[]>([])
  useEffect(() => {
    const controller = new AbortController()
    const sync = () => setLocal(storedMovies())
    sync()
    window.addEventListener('storage', sync)
    fetch('/api/auth/status', {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(6000)]),
    })
      .then((r) => r.json())
      .then(({ configured, signedIn }) =>
        setStatus({ ready: true, configured, signedIn }),
      )
      .catch(() => {
        if (!controller.signal.aborted) setStatus({ ...initial, ready: true })
      })
    return () => {
      controller.abort()
      window.removeEventListener('storage', sync)
    }
  }, [])
  function save(movie: Movie) {
    const next = local.some((m) => m.id === movie.id)
      ? local.filter((m) => m.id !== movie.id)
      : [movie, ...local]
    localStorage.setItem(storeKey, JSON.stringify(next))
    setLocal(next)
  }
  return (
    <Context.Provider value={{ ...status, local, save }}>
      {children}
    </Context.Provider>
  )
}
