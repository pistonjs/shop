import { hexColorSchema } from './validation.js'

export function sanitizeHexColor(
  value: string | null | undefined,
  fallback: string,
): string {
  return hexColorSchema.safeParse(value).data ?? fallback
}

function parseRgb(hex: string): readonly [number, number, number] {
  return [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ]
}

function channelLuminance(channel: number): number {
  const normalized = channel / 255

  return normalized <= 0.03928
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4
}

function relativeLuminance(hex: string): number {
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

export function buttonTextColor(backgroundHex: string): '#ffffff' | '#000000' {
  const whiteContrast = contrastRatio(backgroundHex, '#ffffff')
  const blackContrast = contrastRatio(backgroundHex, '#000000')

  return whiteContrast >= blackContrast ? '#ffffff' : '#000000'
}

export function storeTheme(accentColor: string): {
  '--accent': string
  '--accent-ink': string
  '--accent-link': string
} {
  const accent = sanitizeHexColor(accentColor, '#141413')

  return {
    '--accent': accent,
    '--accent-ink': buttonTextColor(accent),
    '--accent-link': accessibleLinkColor(accent),
  }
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
  if (contrastRatio(accentHex, '#ffffff') >= 4.5) return accentHex

  const [r, g, b] = parseRgb(accentHex)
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
