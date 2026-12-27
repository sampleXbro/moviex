import type { CuePlayer } from './videoCheck'

interface Player extends CuePlayer {
  destroy: () => void
}
interface Options {
  events: {
    onReady: (event: { target: Player }) => void
    onError: () => void
  }
}
interface Api {
  Player: new (frame: HTMLIFrameElement, options: Options) => Player
}

declare global {
  interface Window {
    YT?: Api
    onYouTubeIframeAPIReady?: () => void
  }
}

let loading: Promise<Api> | undefined

function loadApi(): Promise<Api> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (loading) return loading
  loading = new Promise<Api>((resolve, reject) => {
    const script = document.createElement('script')
    const previous = window.onYouTubeIframeAPIReady
    const timer = setTimeout(fail, 10000)
    function clean() {
      clearTimeout(timer)
      window.onYouTubeIframeAPIReady = previous
      script.onerror = null
    }
    function fail() {
      clean()
      script.remove()
      loading = undefined
      reject(new Error('YouTube player unavailable'))
    }
    window.onYouTubeIframeAPIReady = () => {
      if (!window.YT?.Player) return fail()
      clean()
      resolve(window.YT)
      previous?.()
    }
    script.src = 'https://www.youtube.com/iframe_api'
    script.async = true
    script.onerror = fail
    document.head.appendChild(script)
  })
  return loading
}

// React owns the container. Only the player API owns the iframe inside it.
export function mountPlayer(
  container: HTMLDivElement,
  events: Options['events'],
  video?: { key: string; name: string },
): () => void {
  let player: Player | undefined
  let disposed = false
  const fail = () => {
    if (!disposed) events.onError()
  }
  const timer = setTimeout(fail, 15000)
  void loadApi()
    .then((api) => {
      if (disposed) return
      const frame = document.createElement('iframe')
      const url = new URL(
        'https://www.youtube-nocookie.com/embed/' + (video?.key ?? ''),
      )
      url.search = new URLSearchParams({
        enablejsapi: '1',
        playsinline: '1',
        origin: location.origin,
        autoplay: video ? '1' : '0',
      }).toString()
      frame.src = url.href
      frame.title = video?.name ?? 'Проверка доступности видео'
      frame.referrerPolicy = 'strict-origin-when-cross-origin'
      frame.allowFullscreen = true
      frame.allow =
        'encrypted-media; picture-in-picture; fullscreen' +
        (video ? '; autoplay' : '')
      if (!video) frame.tabIndex = -1
      container.replaceChildren(frame)
      player = new api.Player(frame, {
        events: {
          onReady: (event) => {
            clearTimeout(timer)
            if (!disposed) events.onReady(event)
          },
          onError: fail,
        },
      })
    })
    .catch(fail)
  return () => {
    disposed = true
    clearTimeout(timer)
    player?.destroy()
    container.replaceChildren()
  }
}
