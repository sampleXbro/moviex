export function originMatches(
  origin: string | undefined,
  host: string | undefined,
): boolean {
  if (!host || !origin) return false
  return (
    origin === 'https://' + host ||
    (process.env.NODE_ENV !== 'production' && origin === 'http://' + host)
  )
}

export function cookie(name: string, value: string, seconds: number): string {
  return (
    'moviex_' +
    name +
    '=' +
    encodeURIComponent(value) +
    '; Max-Age=' +
    seconds +
    '; Path=/api; HttpOnly; SameSite=Lax' +
    (process.env.NODE_ENV === 'production' ? '; Secure' : '')
  )
}

export function approved(
  issued: string | undefined,
  returned: unknown,
): boolean {
  return Boolean(issued && issued === returned)
}

export function session(value: string | undefined): string | null {
  return value && /^[a-zA-Z0-9_-]{20,128}$/.test(value) ? value : null
}
