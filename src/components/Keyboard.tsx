import { BASE, BASE_SHIFT, HOLD_KEY, SHIFT_KEY, SYM, SYM_ALT, charInfo, describe, posKey, type Hand, type Layer } from '../data/keymap'
import { heatColor } from '../lib/store'

interface Props {
  next?: string // character to hint
  heat?: Record<string, number | null> // accuracy per char
  layer?: Layer // fixed layer; default follows the next character
  picked?: Set<string> // picker mode: keys are buttons; click picks the key's character, shift-click its shifted one
  onPick?: (ch: string) => void
}

const shiftOf = (legend: string) => BASE_SHIFT[legend] ?? (/^[a-z]$/.test(legend) ? legend.toUpperCase() : undefined)

// Column stagger (in key units) read off the silakka54 drawing.
const STAGGER: Record<Hand, number[]> = { L: [0.25, 0.25, 0.12, 0, 0.12, 0.25], R: [0.25, 0.12, 0, 0.12, 0.25, 0.25] }
const GAP = 1.2 // key units between halves

export function Keyboard({ next, heat, layer, picked, onPick }: Props) {
  const info = next ? charInfo(next) : undefined
  const shown: Layer = layer ?? (info ? info.layer : 'sym')
  const rows = shown === 'sym' ? SYM : BASE
  const active = new Set<string>()
  const hold = new Set<string>()
  if (info && info.layer === shown) {
    active.add(posKey(info.pos))
    if (info.layer === 'sym') hold.add(posKey(HOLD_KEY[info.pos.hand === 'L' ? 'R' : 'L']))
    if (info.shift) hold.add(posKey(SHIFT_KEY))
  }

  const keys = (['L', 'R'] as Hand[]).flatMap((hand) =>
    rows[hand].flatMap((row, r) =>
      row.map((legend, c) => {
        const pos = { hand, row: r, col: c }
        const id = posKey(pos)
        const isThumb = r === 4
        const x = hand === 'L' ? (isThumb ? 3 + c : c) : 6 + GAP + c
        const y = isThumb ? 4.35 + (hand === 'L' ? [0, 0.1, 0.25][c] : [0.25, 0.1, 0][c]) : r + STAGGER[hand][c]
        // Characters whose taught position is this key, for heat colouring.
        const own = [legend, shown === 'base' ? BASE_SHIFT[legend] : undefined].filter(
          (ch): ch is string => !!ch && ch.length === 1 && charInfo(ch)?.layer === shown && posKey(charInfo(ch)!.pos) === id,
        )
        const accs = own.map((ch) => heat?.[ch]).filter((a): a is number => a != null)
        const bg = heat && accs.length ? heatColor(Math.min(...accs)) : undefined
        const pickable = onPick && own.includes(legend)
        const shifted = shown === 'base' ? shiftOf(legend) : undefined
        const cls = [
          'key',
          shown === 'sym' && legend === 'HOLD' && 'holdkey',
          shown === 'sym' && SYM_ALT.has(id) && 'alt',
          !legend && 'empty',
          r === 0 && 'fn',
          active.has(id) && 'next',
          hold.has(id) && 'hold',
          bg && 'heat',
          (legend === 'HOLD' ? 3 : legend.length) > 1 && 'long',
          pickable && 'pickable',
          pickable && (picked?.has(legend) || (shifted && picked?.has(shifted))) && 'picked',
        ]
          .filter(Boolean)
          .join(' ')
        const label = legend === 'HOLD' ? (hand === 'L' ? 'Esc' : "'") : legend
        const style = { left: `calc(${x} * var(--u))`, top: `calc(${y} * var(--u))`, background: bg }
        const body = (
          <>
            {shown === 'base' && BASE_SHIFT[legend] && <small>{BASE_SHIFT[legend]}</small>}
            <span>{label}</span>
          </>
        )
        return pickable ? (
          <button
            key={id}
            className={cls}
            style={style}
            aria-pressed={picked?.has(legend)}
            title={shifted ? `shift-click for ${shifted}` : undefined}
            onClick={(e) => onPick(e.shiftKey && shifted ? shifted : legend)}
          >
            {body}
          </button>
        ) : (
          <div key={id} className={cls} style={style}>
            {body}
          </div>
        )
      }),
    ),
  )

  return (
    <div className="keyboard-wrap">
      <div className="keyboard" aria-hidden={!onPick}>
        {keys}
      </div>
      <div className="kb-caption">
        {shown === 'sym' ? 'symbols layer' : 'base layer'}
        {info && next && next !== ' ' && next !== '\n' && <> · <b>{next}</b> = {describe(next)}</>}
      </div>
    </div>
  )
}

