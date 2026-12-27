import { useState } from 'react'
import type { Movie } from '../types'

export default function Videos({ items }: { items: Movie['videos'] }) {
  const [active, setActive] = useState<Movie['videos'][number]>()
  if (!items.length) return null
  return (
    <section>
      <h2>Официальные видео</h2>
      {active && (
        <iframe
          className='player'
          title={active.name}
          allowFullScreen
          src={'https://www.youtube-nocookie.com/embed/' + active.key}
        />
      )}
      {items.map((item) => (
        <button
          type='button'
          className='video'
          key={item.key}
          aria-pressed={active?.key === item.key}
          onClick={() => setActive(active?.key === item.key ? undefined : item)}
        >
          {active?.key === item.key ? 'Закрыть' : '▶'} {item.name}
        </button>
      ))}
    </section>
  )
}
