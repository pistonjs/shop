import * as z from 'zod'
import { sanitizeHexColor } from './color.js'

export const PATTERN_MOTIFS = [
  'quarrel',
  'checker',
  'herringbone',
  'stripe',
  'scallop',
  'lattice',
  'terrazzo',
  'bauhaus_arcs',
  'star_cross',
] as const

export type PatternMotif = (typeof PATTERN_MOTIFS)[number]

export const patternMotifSchema = z.enum(PATTERN_MOTIFS)

export const MOTIF_LABELS: Readonly<Record<PatternMotif, string>> = {
  quarrel: 'Quarrel diamond',
  checker: 'Checker',
  herringbone: 'Herringbone',
  stripe: 'Stripe',
  scallop: 'Scallop',
  lattice: 'Lattice',
  terrazzo: 'Terrazzo',
  bauhaus_arcs: 'Quarter arc',
  star_cross: 'Star and cross',
}

export interface PatternInput {
  readonly patternMotif: string
  readonly patternColor1: string
  readonly patternColor2: string
  readonly patternColor3?: string | null | undefined
  readonly patternColor4?: string | null | undefined
  readonly patternScale: number
  readonly patternRotation: number
}

export interface SafePatternSettings {
  readonly motif: PatternMotif
  readonly color1: string
  readonly color2: string
  readonly color3: string
  readonly color4: string
  readonly scale: number
  readonly rotation: number
}

const validMotifs = new Set<string>(PATTERN_MOTIFS)

export function sanitizePatternSettings(
  input: PatternInput,
): SafePatternSettings {
  const motif: PatternMotif = validMotifs.has(input.patternMotif)
    ? (input.patternMotif as PatternMotif)
    : 'quarrel'

  const color1 = sanitizeHexColor(input.patternColor1, '#f2f1ed')
  const color2 = sanitizeHexColor(input.patternColor2, '#243038')
  const color3 = sanitizeHexColor(input.patternColor3, color2)
  const color4 = sanitizeHexColor(input.patternColor4, color1)

  const scale = Number.isFinite(input.patternScale)
    ? Math.max(20, Math.min(200, Math.round(input.patternScale)))
    : 64

  const rotation = Number.isFinite(input.patternRotation)
    ? ((Math.round(input.patternRotation) % 360) + 360) % 360
    : 0

  return { motif, color1, color2, color3, color4, scale, rotation }
}

export function sanitizeSvgId(raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9_-]/g, '')

  return clean.length > 0 ? `pat_${clean}` : 'pat_swatch'
}
