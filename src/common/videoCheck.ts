// Run in the viewer's browser. The availability of an embed can vary by region.
export async function canEmbed(
  key: string,
  signal: AbortSignal,
): Promise<boolean> {
  if (signal.aborted || !/^[\w-]{11}$/.test(key)) return false
  const url = new URL('https://www.youtube.com/oembed')
  url.searchParams.set('format', 'json')
  url.searchParams.set('url', 'https://www.youtube.com/watch?v=' + key)
  try {
    const response = await fetch(url, {
      credentials: 'omit',
      signal: AbortSignal.any([signal, AbortSignal.timeout(4500)]),
    })
    if (!response.ok) return false
    const data: unknown = await response.json()
    if (
      !data ||
      typeof data !== 'object' ||
      !('type' in data) ||
      data.type !== 'video' ||
      !('provider_name' in data) ||
      data.provider_name !== 'YouTube' ||
      !('html' in data) ||
      typeof data.html !== 'string'
    )
      return false
    // Only check the referenced URL. Never insert provider-supplied markup.
    const src = data.html.match(/<iframe\b[^>]*\ssrc=["']([^"']+)["']/i)?.[1]
    if (!src) return false
    const embed = new URL(src)
    return (
      embed.origin === 'https://www.youtube.com' &&
      embed.pathname === '/embed/' + key
    )
  } catch {
    return false
  }
}

export interface CuePlayer {
  cueVideoById: (id: string) => void
  getVideoUrl: () => string
  getPlayerState: () => number
  getDuration: () => number
}

interface CueCheck {
  result: Promise<number | null>
  fail: () => void
}

// Cue only. Playback must always be initiated by the viewer.
// YouTube can signal CUED before duration is available, or for a preceding ID.
export function checkCue(
  player: CuePlayer,
  key: string,
  signal: AbortSignal,
): CueCheck {
  const { promise, resolve } = Promise.withResolvers<number | null>()
  const fail = () => resolve(null)
  const interval = setInterval(() => {
    try {
      if (player.getPlayerState() !== 5) return
      const duration = player.getDuration()
      if (
        Number.isFinite(duration) &&
        duration > 0 &&
        new URL(player.getVideoUrl()).searchParams.get('v') === key
      )
        resolve(duration)
    } catch {
      fail()
    }
  }, 150)
  const timeout = setTimeout(fail, 4500)
  signal.addEventListener('abort', fail, { once: true })
  try {
    if (signal.aborted) fail()
    else player.cueVideoById(key)
  } catch {
    fail()
  }
  const result = promise.finally(() => {
    clearInterval(interval)
    clearTimeout(timeout)
    signal.removeEventListener('abort', fail)
  })
  return { result, fail }
}

// Playback restrictions can change after sign-in. Keep these out of shared caches.
const failureKey = (id: string): string => 'moviex:video-failed:' + id
export function recentlyFailed(id: string): boolean {
  try {
    return Number(sessionStorage.getItem(failureKey(id))) > Date.now()
  } catch {
    return false
  }
}

export function rememberFailure(id: string): void {
  try {
    sessionStorage.setItem(failureKey(id), String(Date.now() + 5 * 60 * 1000))
  } catch {
    // The failed item is still removed from the current view without storage.
  }
}
