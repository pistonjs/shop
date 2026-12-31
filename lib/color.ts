const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/

export function sanitizeHexColor(
  value: string | null | undefined,
  fallback: string,
): string {
  if (typeof value === 'string' && HEX_COLOR_RE.test(value.trim())) {
    return value.trim().toLowerCase()
  }

  return fallback
}

function parseRgb(hex: string): readonly [number, number, number] {
  const clean = sanitizeHexColor(hex, '#141413')

  return [
    Number.parseInt(clean.slice(1, 3), 16),
    Number.parseInt(clean.slice(3, 5), 16),
    Number.parseInt(clean.slice(5, 7), 16),
  ]
}

function channelLuminance(channel: number): number {
  const normalized = channel / 255

  return normalized <= 0.03928
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseRgb(hex)

  return (
    0.2126 * channelLuminance(r) +
    0.7152 * channelLuminance(g) +
    0.0722 * channelLuminance(b)
  )
}

export function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA)
  const lumB = relativeLuminance(hexB)
  const lighter = Math.max(lumA, lumB)
  const darker = Math.min(lumA, lumB)

  return (lighter + 0.05) / (darker + 0.05)
}

/** Chooses black or white button text to meet WCAG AA contrast on any accent. */
export function buttonTextColor(backgroundHex: string): '#ffffff' | '#111111' {
  const safe = sanitizeHexColor(backgroundHex, '#141413')
  const whiteContrast = contrastRatio(safe, '#ffffff')
  const blackContrast = contrastRatio(safe, '#111111')

  return whiteContrast >= blackContrast ? '#ffffff' : '#111111'
}

function toHex(r: number, g: number, b: number): string {
  const part = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0')

  return `#${part(r)}${part(g)}${part(b)}`
}

/** Darkens light accent colours when used as text links on a white surface. */
export function accessibleLinkColor(accentHex: string): string {
  const safe = sanitizeHexColor(accentHex, '#141413')

  if (contrastRatio(safe, '#ffffff') >= 4.5) return safe

  const [r, g, b] = parseRgb(safe)
  let low = 0
  let high = 1

  for (let step = 0; step < 16; step++) {
    const mid = (low + high) / 2
    const candidate = toHex(r * mid, g * mid, b * mid)

    if (contrastRatio(candidate, '#ffffff') >= 4.5) {
      low = mid
    } else {
      high = mid
    }
  }

  return toHex(r * low, g * low, b * low)
}
