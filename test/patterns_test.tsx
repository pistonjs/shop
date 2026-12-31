import { expect, test } from 'vitest'
import {
  accessibleLinkColor,
  buttonTextColor,
  contrastRatio,
} from '../lib/color.js'
import { PATTERN_MOTIFS } from '../lib/patterns.js'

test('renders every geometric motif as a repeating SVG pattern', () => {
  for (const motif of PATTERN_MOTIFS) {
    const html = String(
      PatternSwatch({
        pattern: {
          patternMotif: motif,
          patternColor1: '#f2eadf',
          patternColor2: '#b55d2c',
          patternColor3: '#384745',
          patternColor4: '#d9a441',
          patternScale: 64,
          patternRotation: 15,
        },
        swatchId: `motif-${motif}`,
        label: `Sample ${motif}`,
      }),
    )

    expect(html).toContain('<svg')
    expect(html).toContain(`<pattern id="pat_motif-${motif}"`)
    expect(html).toContain(`fill="url(#pat_motif-${motif})"`)
    expect(html).toContain('patternTransform="rotate(15)"')
  }
})

test('sanitizes and escapes untrusted pattern settings and labels', () => {
  const html = String(
    PatternSwatch({
      pattern: {
        patternMotif: '"><script>alert(1)</script>',
        patternColor1: '" onload="alert(1)',
        patternColor2: 'url(javascript:alert(1))',
        patternColor3: '#123456"><svg onload=alert(1)>',
        patternColor4: 'red',
        patternScale: Number.NaN,
        patternRotation: Number.POSITIVE_INFINITY,
      },
      swatchId: 'bad"><script>alert(1)</script>',
      label: 'Tile <script>alert(1)</script>',
    }),
  )

  expect(html).not.toContain('<script')
  expect(html).not.toContain('onload=')
  expect(html).not.toContain('javascript:')
  expect(html).toContain('fill="#f2f1ed"')
  expect(html).toContain('fill="#243038"')
  expect(html).toContain(
    'aria-label="Tile &lt;script&gt;alert(1)&lt;/script&gt;"',
  )
})

test('maintains WCAG AA contrast for any shopkeeper accent colour', () => {
  const accents = [
    '#1d4e4f',
    '#9e3422',
    '#f5d547',
    '#777777',
    '#ffffff',
    '#000000',
    '#7fd1ae',
    '#ff6b6b',
  ]

  for (const accent of accents) {
    const buttonInk = buttonTextColor(accent)
    expect(contrastRatio(accent, buttonInk)).toBeGreaterThanOrEqual(4.5)

    const linkColor = accessibleLinkColor(accent)
    expect(contrastRatio(linkColor, '#ffffff')).toBeGreaterThanOrEqual(4.5)
  }

  expect(buttonTextColor('#777777')).toBe('#000000')
  expect(buttonTextColor('#f5d547')).toBe('#000000')
  expect(buttonTextColor('#1d4e4f')).toBe('#ffffff')
})
