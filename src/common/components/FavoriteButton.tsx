import { useEffect, useState } from 'react'
import { useAccount } from './Account'
import type { Movie } from '../types'

export default function FavoriteButton({ film }: { film: Movie }) {
  const { ready, signedIn, save, local } = useAccount()
  const [remote, setRemote] = useState<boolean | null>(null)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const url = '/api/favorites?id=' + film.id
  const active = signedIn ? remote : local.some((m) => m.id === film.id)

  useEffect(() => {
    if (!signedIn) return
    const controller = new AbortController()
    fetch(url, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error()
        setRemote((await res.json()).favorite)
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [signedIn, url])

  async function toggle() {
    setPending(true)
    setFailed(false)
    try {
      if (!signedIn) return save(film)
      const result = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ favorite: !active }),
      })
      if (!result.ok) throw new Error()
      setRemote(!active)
    } catch {
      setFailed(true)
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <button
        className='button'
        disabled={!ready || pending || active === null}
        aria-pressed={Boolean(active)}
        onClick={toggle}
      >
        {active ? '★ Убрать из избранного' : '☆ В избранное'}
      </button>
      {failed && (
        <p role='alert'>
          Избранное недоступно. Обновите страницу или войдите снова.
        </p>
      )}
    </>
  )
}
