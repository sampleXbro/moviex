import { useCallback, useEffect, useRef, useState } from 'react'
import type { Movie } from '../types'
import {
  canEmbed,
  checkCue,
  recentlyFailed,
  rememberFailure,
  type CuePlayer,
} from '../videoCheck'
import { mountPlayer } from '../youtube'

type Video = Movie['videos'][number]
interface VerifiedVideo extends Video {
  duration: number
}

const batchSize = 4

function durationLabel(duration: number): string {
  const seconds = Math.round(duration)
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}

function Playback({
  video,
  failed,
}: {
  video: Video
  failed: (key: string) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!ref.current) return
    return mountPlayer(
      ref.current,
      { onReady: () => {}, onError: () => failed(video.key) },
      video,
    )
  }, [video, failed])
  return <div ref={ref} className='player' />
}

// One non-playing frame per batch. A rejected video never becomes a button.
function VideoCheck({
  items,
  from,
  accept,
  complete,
}: {
  items: Video[]
  from: number
  accept: (video: VerifiedVideo) => void
  complete: (next: number) => void
}) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = host.current
    if (!element) return
    const controller = new AbortController()
    const { signal } = controller
    let current: ReturnType<typeof checkCue> | undefined
    let started = false
    let dispose: (() => void) | undefined
    async function run(player: CuePlayer) {
      let count = 0
      let index = from
      while (index < items.length && count < batchSize && !signal.aborted) {
        const video = items[index++]
        if (recentlyFailed(video.key)) continue
        if (!(await canEmbed(video.key, signal)) || signal.aborted) continue
        current = checkCue(player, video.key, signal)
        const duration = await current.result
        current = undefined
        if (duration !== null && !signal.aborted) {
          accept({ ...video, duration })
          count++
        }
      }
      if (!signal.aborted) complete(index)
    }
    function start(container: HTMLDivElement) {
      dispose = mountPlayer(container, {
        onReady: ({ target }) => {
          if (started) return
          started = true
          void run(target)
        },
        onError: () => {
          if (!started) complete(items.length)
          else current?.fail()
        },
      })
    }
    // Avoid loading third-party scripts for visitors who never reach the videos.
    const observer = new IntersectionObserver(
      (entries) => {
        if (!signal.aborted && entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect()
          start(element)
        }
      },
      { rootMargin: '350px' },
    )
    observer.observe(element)
    return () => {
      observer.disconnect()
      controller.abort()
      dispose?.()
    }
  }, [items, from, accept, complete])
  return <div ref={host} aria-hidden='true' className='video-check' />
}

export default function Videos({ items }: { items: Movie['videos'] }) {
  const [videos, setVideos] = useState<VerifiedVideo[]>([])
  const [active, setActive] = useState<Video>()
  const [checking, setChecking] = useState(true)
  const [cursor, setCursor] = useState(0)
  const [error, setError] = useState(false)
  const accept = useCallback(
    (entry: VerifiedVideo) => setVideos((prev) => [...prev, entry]),
    [],
  )
  const complete = useCallback((next: number) => {
    setCursor(next)
    setChecking(false)
  }, [])
  const failed = useCallback((key: string) => {
    rememberFailure(key)
    setVideos((prev) => prev.filter((item) => item.key !== key))
    setActive(undefined)
    setError(true)
  }, [])

  if (!items.length || (!checking && !videos.length && !error)) return null
  return (
    <section className='videos' aria-labelledby='video-heading'>
      <h2 id='video-heading'>Трейлеры и видео</h2>
      {checking && (
        <VideoCheck
          items={items}
          from={cursor}
          accept={accept}
          complete={complete}
        />
      )}
      {videos.map((video) => {
        const selected = active?.key === video.key
        return (
          <div className='video-row' key={video.key}>
            <button
              type='button'
              className='video'
              aria-expanded={selected}
              onClick={() => {
                setActive(selected ? undefined : video)
                setError(false)
              }}
            >
              <span className='video-icon' aria-hidden='true'>
                {selected ? '×' : '▶'}
              </span>
              <span>{video.name}</span>
              <span className='duration'>
                {selected ? 'Закрыть' : durationLabel(video.duration)}
              </span>
            </button>
            {selected && <Playback video={video} failed={failed} />}
          </div>
        )
      })}
      {error && (
        <p role='status'>
          Не удалось воспроизвести видео. Оно временно скрыто.
        </p>
      )}
      {checking && (
        <p className='metadata' role='status'>
          {videos.length
            ? 'Проверяем другие видео…'
            : 'Проверяем доступность видео…'}
        </p>
      )}
      {!checking && cursor < items.length && (
        <button
          type='button'
          className='more-videos'
          onClick={() => setChecking(true)}
        >
          Показать ещё видео
        </button>
      )}
    </section>
  )
}
