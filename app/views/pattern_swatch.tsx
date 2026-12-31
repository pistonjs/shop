import {
  type PatternInput,
  type SafePatternSettings,
  sanitizePatternSettings,
  sanitizeSvgId,
} from '../../lib/patterns.js'

interface PatternSwatchProps {
  readonly pattern: PatternInput
  readonly swatchId: string
  readonly label?: string
  readonly className?: string
  readonly decorative?: boolean
}

function renderMotif(settings: SafePatternSettings, id: string) {
  const { motif, color1, color2, color3, color4, scale, rotation } = settings
  const transform = rotation === 0 ? undefined : `rotate(${rotation})`

  if (motif === 'quarrel') {
    const w = scale
    const h = Math.round(scale * 1.4)
    const stroke = Math.max(1.2, scale * 0.03)

    return (
      <pattern
        id={id}
        patternUnits="userSpaceOnUse"
        width={w}
        height={h}
        patternTransform={transform}
      >
        <rect width={w} height={h} fill={color1} />
        <polygon
          points={`${w / 2},0 ${w},${h / 2} ${w / 2},${h} 0,${h / 2}`}
          fill={color2}
          stroke={color4}
          stroke-width={stroke}
        />
        <polygon
          points={`${w / 2},${h * 0.22} ${w * 0.78},${h / 2} ${w / 2},${h * 0.78} ${w * 0.22},${h / 2}`}
          fill={color3}
        />
      </pattern>
    )
  }

  if (motif === 'checker') {
    const half = scale / 2
    const inset = half * 0.28
    const inner = half * 0.44

    return (
      <pattern
        id={id}
        patternUnits="userSpaceOnUse"
        width={scale}
        height={scale}
        patternTransform={transform}
      >
        <rect width={scale} height={scale} fill={color1} />
        <rect x={0} y={0} width={half} height={half} fill={color2} />
        <rect x={half} y={half} width={half} height={half} fill={color2} />
        <rect
          x={half + inset}
          y={inset}
          width={inner}
          height={inner}
          fill={color3}
        />
        <rect
          x={inset}
          y={half + inset}
          width={inner}
          height={inner}
          fill={color3}
        />
        <rect
          x={inset * 1.4}
          y={inset * 1.4}
          width={half - inset * 2.8}
          height={half - inset * 2.8}
          fill={color4}
        />
      </pattern>
    )
  }

  if (motif === 'herringbone') {
    const u = scale / 4
    const stroke = Math.max(1, scale * 0.025)

    return (
      <pattern
        id={id}
        patternUnits="userSpaceOnUse"
        width={scale}
        height={scale}
        patternTransform={transform}
      >
        <rect width={scale} height={scale} fill={color1} />
        <g stroke={color1} stroke-width={stroke}>
          <rect x={0} y={0} width={2 * u} height={u} fill={color2} />
          <rect x={u} y={u} width={2 * u} height={u} fill={color2} />
          <rect x={2 * u} y={2 * u} width={2 * u} height={u} fill={color2} />
          <rect x={3 * u} y={3 * u} width={u} height={u} fill={color2} />
          <rect x={0} y={3 * u} width={u} height={u} fill={color2} />
          <rect x={0} y={u} width={u} height={2 * u} fill={color3} />
          <rect x={u} y={2 * u} width={u} height={2 * u} fill={color3} />
          <rect x={2 * u} y={3 * u} width={u} height={u} fill={color3} />
          <rect x={2 * u} y={0} width={u} height={u} fill={color3} />
          <rect x={3 * u} y={0} width={u} height={2 * u} fill={color4} />
        </g>
      </pattern>
    )
  }

  if (motif === 'stripe') {
    return (
      <pattern
        id={id}
        patternUnits="userSpaceOnUse"
        width={scale}
        height={scale}
        patternTransform={transform}
      >
        <rect width={scale} height={scale} fill={color1} />
        <rect x={0} y={0} width={scale * 0.36} height={scale} fill={color2} />
        <rect
          x={scale * 0.44}
          y={0}
          width={scale * 0.08}
          height={scale}
          fill={color3}
        />
        <rect
          x={scale * 0.58}
          y={0}
          width={scale * 0.08}
          height={scale}
          fill={color3}
        />
        <rect
          x={scale * 0.78}
          y={0}
          width={scale * 0.05}
          height={scale}
          fill={color4}
        />
      </pattern>
    )
  }

  if (motif === 'scallop') {
    const r = scale / 2
    const inner = r * 0.62
    const stroke = Math.max(1.2, scale * 0.03)
    const centers: ReadonlyArray<readonly [number, number]> = [
      [0, 0],
      [scale, 0],
      [r, r],
      [0, scale],
      [scale, scale],
    ]

    return (
      <pattern
        id={id}
        patternUnits="userSpaceOnUse"
        width={scale}
        height={scale}
        patternTransform={transform}
      >
        <rect width={scale} height={scale} fill={color1} />
        {centers.map(([cx, cy], idx) => (
          <g key={idx}>
            <circle
              cx={cx}
              cy={cy}
              r={r}
              fill={color2}
              stroke={color4}
              stroke-width={stroke}
            />
            <circle
              cx={cx}
              cy={cy}
              r={inner}
              fill={color3}
              stroke={color1}
              stroke-width={stroke * 0.7}
            />
          </g>
        ))}
      </pattern>
    )
  }

  if (motif === 'lattice') {
    const band = Math.max(2, scale * 0.14)
    const d = scale * 0.14
    const m = scale / 2
    const joints: ReadonlyArray<readonly [number, number]> = [
      [0, 0],
      [scale, 0],
      [0, scale],
      [scale, scale],
      [m, m],
    ]

    return (
      <pattern
        id={id}
        patternUnits="userSpaceOnUse"
        width={scale}
        height={scale}
        patternTransform={transform}
      >
        <rect width={scale} height={scale} fill={color1} />
        <g stroke={color2} stroke-width={band} stroke-linecap="square">
          <line x1={-m} y1={-m} x2={scale + m} y2={scale + m} />
          <line x1={scale + m} y1={-m} x2={-m} y2={scale + m} />
          <line x1={-m} y1={m} x2={m} y2={scale + m} />
          <line x1={m} y1={-m} x2={scale + m} y2={m} />
          <line x1={m} y1={-m} x2={-m} y2={m} />
          <line x1={scale + m} y1={m} x2={m} y2={scale + m} />
        </g>
        {joints.map(([cx, cy], idx) => (
          <g key={idx}>
            <polygon
              points={`${cx},${cy - d} ${cx + d},${cy} ${cx},${cy + d} ${cx - d},${cy}`}
              fill={color3}
            />
            <circle cx={cx} cy={cy} r={d * 0.35} fill={color4} />
          </g>
        ))}
      </pattern>
    )
  }

  if (motif === 'terrazzo') {
    const s = scale

    return (
      <pattern
        id={id}
        patternUnits="userSpaceOnUse"
        width={s}
        height={s}
        patternTransform={transform}
      >
        <rect width={s} height={s} fill={color1} />
        <polygon
          points={`${s * 0.12},${s * 0.14} ${s * 0.34},${s * 0.08} ${s * 0.28},${s * 0.3} ${s * 0.09},${s * 0.26}`}
          fill={color2}
        />
        <polygon
          points={`${s * 0.56},${s * 0.12} ${s * 0.78},${s * 0.19} ${s * 0.67},${s * 0.36}`}
          fill={color3}
        />
        <polygon
          points={`${s * 0.18},${s * 0.52} ${s * 0.42},${s * 0.48} ${s * 0.36},${s * 0.74} ${s * 0.14},${s * 0.68}`}
          fill={color4}
        />
        <polygon
          points={`${s * 0.58},${s * 0.55} ${s * 0.86},${s * 0.5} ${s * 0.81},${s * 0.78} ${s * 0.61},${s * 0.72}`}
          fill={color2}
        />
        <polygon
          points={`${s * 0.42},${s * 0.24} ${s * 0.52},${s * 0.36} ${s * 0.38},${s * 0.4}`}
          fill={color3}
        />
        <polygon
          points={`${s * 0.06},${s * 0.82} ${s * 0.22},${s * 0.86} ${s * 0.15},${s * 0.96}`}
          fill={color3}
        />
        <polygon
          points={`${s * 0.44},${s * 0.8} ${s * 0.62},${s * 0.84} ${s * 0.54},${s * 0.95} ${s * 0.4},${s * 0.91}`}
          fill={color4}
        />
        <polygon
          points={`${s * 0.84},${s * 0.22} ${s * 0.96},${s * 0.28} ${s * 0.91},${s * 0.42} ${s * 0.81},${s * 0.36}`}
          fill={color4}
        />
      </pattern>
    )
  }

  if (motif === 'bauhaus_arcs') {
    const h = scale / 2

    return (
      <pattern
        id={id}
        patternUnits="userSpaceOnUse"
        width={scale}
        height={scale}
        patternTransform={transform}
      >
        <rect width={scale} height={scale} fill={color1} />
        <path d={`M 0 0 L ${h} 0 A ${h} ${h} 0 0 1 0 ${h} Z`} fill={color2} />
        <path
          d={`M ${scale} 0 L ${scale} ${h} A ${h} ${h} 0 0 1 ${h} 0 Z`}
          fill={color3}
        />
        <path
          d={`M 0 ${scale} L 0 ${h} A ${h} ${h} 0 0 1 ${h} ${scale} Z`}
          fill={color3}
        />
        <path
          d={`M ${scale} ${scale} L ${h} ${scale} A ${h} ${h} 0 0 1 ${scale} ${h} Z`}
          fill={color2}
        />
        <circle cx={h} cy={h} r={scale * 0.12} fill={color4} />
      </pattern>
    )
  }

  // star_cross
  const m = scale / 2
  const a = scale * 0.25
  const r = scale * 0.35
  const c = scale * 0.2
  const stroke = Math.max(1.2, scale * 0.025)

  return (
    <pattern
      id={id}
      patternUnits="userSpaceOnUse"
      width={scale}
      height={scale}
      patternTransform={transform}
    >
      <rect width={scale} height={scale} fill={color1} />
      <rect
        x={m - a}
        y={m - a}
        width={a * 2}
        height={a * 2}
        fill={color2}
        stroke={color1}
        stroke-width={stroke}
      />
      <polygon
        points={`${m},${m - r} ${m + r},${m} ${m},${m + r} ${m - r},${m}`}
        fill={color2}
        stroke={color1}
        stroke-width={stroke}
      />
      <polygon
        points={`${m},${m - a * 0.72} ${m + a * 0.72},${m} ${m},${m + a * 0.72} ${m - a * 0.72},${m}`}
        fill={color3}
      />
      <rect x={0} y={0} width={c} height={c} fill={color4} />
      <rect x={scale - c} y={0} width={c} height={c} fill={color4} />
      <rect x={0} y={scale - c} width={c} height={c} fill={color4} />
      <rect x={scale - c} y={scale - c} width={c} height={c} fill={color4} />
    </pattern>
  )
}

export function PatternSwatch({
  pattern,
  swatchId,
  label,
  className,
  decorative = false,
}: PatternSwatchProps) {
  const safe = sanitizePatternSettings(pattern)
  const id = sanitizeSvgId(swatchId)

  return (
    <svg
      class={className ?? 'swatch-svg'}
      viewBox="0 0 400 400"
      preserveAspectRatio="xMidYMid slice"
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : (label ?? `${safe.motif} pattern`)}
      aria-hidden={decorative ? 'true' : undefined}
    >
      <defs>{renderMotif(safe, id)}</defs>
      <rect width="400" height="400" fill={`url(#${id})`} />
    </svg>
  )
}
