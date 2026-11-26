import { useEffect, useRef, useState, type PointerEvent } from 'react'

export interface Series {
  label: string
  values: number[]
  color: string
  dashed?: boolean
}

interface Props {
  series: Series[] // all share one y axis and unit
  unit: string
  xLabel: (i: number) => string
  markers?: { i: number; label: string }[] // drawn on the first series
  height?: number
  yMin?: number
  yMax?: number
}

const PAD = { l: 40, r: 12, t: 10, b: 22 }

export function LineChart({ series, unit, xLabel, markers = [], height = 200, yMin, yMax }: Props) {
  const wrap = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(600)
  const [hover, setHover] = useState<number | null>(null)

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const n = Math.max(...series.map((s) => s.values.length))
  if (n === 0) return <div className="chart-empty">no data yet</div>
  const all = series.flatMap((s) => s.values)
  const lo = yMin ?? 0
  const hi = yMax ?? niceMax(Math.max(...all, 1))
  const w = width - PAD.l - PAD.r
  const h = height - PAD.t - PAD.b
  const x = (i: number) => PAD.l + (n === 1 ? w / 2 : (i / (n - 1)) * w)
  const y = (v: number) => PAD.t + h - ((Math.min(Math.max(v, lo), hi) - lo) / (hi - lo)) * h
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => lo + f * (hi - lo))

  const onMove = (e: PointerEvent) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const i = Math.round(((e.clientX - rect.left - PAD.l) / w) * (n - 1))
    setHover(Math.max(0, Math.min(n - 1, i)))
  }

  return (
    <div className="chart" ref={wrap}>
      <div className="legend">
        {series.map((s) => (
          <span key={s.label}>
            <svg width="16" height="8">
              <line x1="0" y1="4" x2="16" y2="4" stroke={s.color} strokeWidth="2" strokeDasharray={s.dashed ? '4 3' : undefined} />
            </svg>
            {s.label}
          </span>
        ))}
        {markers.length > 0 && (
          <span>
            <span className="x-marker">×</span> errors
          </span>
        )}
      </div>
      <svg width={width} height={height} onPointerMove={onMove} onPointerLeave={() => setHover(null)} role="img">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={width - PAD.r} y1={y(t)} y2={y(t)} className="grid" />
            <text x={PAD.l - 6} y={y(t) + 4} textAnchor="end" className="axis">
              {Math.round(t)}
            </text>
          </g>
        ))}
        <text x={PAD.l} y={height - 4} className="axis">
          {xLabel(0)}
        </text>
        <text x={width - PAD.r} y={height - 4} textAnchor="end" className="axis">
          {xLabel(n - 1)}
        </text>
        {series.map((s) => (
          <polyline
            key={s.label}
            fill="none"
            stroke={s.color}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeDasharray={s.dashed ? '4 3' : undefined}
            points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
          />
        ))}
        {n === 1 && series.map((s) => <circle key={s.label} cx={x(0)} cy={y(s.values[0])} r="4" fill={s.color} />)}
        {markers.map((m) => (
          <text key={m.i} x={x(m.i)} y={y(series[0].values[m.i]) - 8} textAnchor="middle" className="x-marker">
            ×
          </text>
        ))}
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={PAD.t + h} className="crosshair" />
            {series.map((s) =>
              s.values[hover] !== undefined ? <circle key={s.label} cx={x(hover)} cy={y(s.values[hover])} r="4" fill={s.color} className="dot" /> : null,
            )}
          </g>
        )}
      </svg>
      {hover !== null && (
        <div className="tooltip" style={{ left: Math.min(x(hover) + 12, width - 160) }}>
          <div className="tt-x">{xLabel(hover)}</div>
          {series.map((s) =>
            s.values[hover] !== undefined ? (
              <div key={s.label}>
                <svg width="12" height="8">
                  <line x1="0" y1="4" x2="12" y2="4" stroke={s.color} strokeWidth="2" />
                </svg>
                <b>{Math.round(s.values[hover])}</b> {unit} <span className="muted">{s.label}</span>
              </div>
            ) : null,
          )}
          {markers.filter((m) => m.i === hover).map((m) => (
            <div key="m" className="muted">
              {m.label}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Smallest 4 × nice-step above v, so the five gridlines land on round numbers. */
function niceMax(v: number) {
  const raw = v / 4
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw)!
  return step * 4
}
