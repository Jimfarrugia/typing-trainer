import { useEffect, useRef, type ReactNode } from 'react'
import { DEFAULT_SETTINGS, type Data, type Settings } from '../lib/store'

interface Props {
  settings: Settings
  setSettings: (f: (s: Settings) => Settings) => void
  setData: (f: (d: Data) => Data) => void
  onClose: () => void
}

export function SettingsDialog({ settings, setSettings, setData, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => ref.current?.showModal(), [])
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setSettings((s) => ({ ...s, [k]: v }))

  const toggle = (k: 'stopOnError' | 'unlockAll' | 'showKeyboard' | 'keyHints' | 'heatmap' | 'liveStats', on: string, off: string) => (
    <Choice options={[[off, false], [on, true]]} value={settings[k]} onChange={(v) => set(k, v)} />
  )

  return (
    <dialog ref={ref} className="settings" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <h2>settings</h2>
      <Row label="on error" hint="Monkeytype style lets you type past mistakes and backspace them. Stop on error waits for the right key.">
        {toggle('stopOnError', 'stop', 'keep typing')}
      </Row>
      <Row label="pass accuracy" hint="Accuracy needed to pass a training part and unlock the next level.">
        <Choice options={[90, 95, 98, 100].map((n) => [`${n}%`, n])} value={settings.passAccuracy} onChange={(v) => set('passAccuracy', v)} />
      </Row>
      <Row label="unlock all levels">{toggle('unlockAll', 'on', 'off')}</Row>
      <Row label="keyboard" hint="Show the split keyboard under the text.">
        {toggle('showKeyboard', 'show', 'hide')}
      </Row>
      <Row label="next key hint" hint="Highlight the next key and the layer key to hold. Turn off to test your recall.">
        {toggle('keyHints', 'on', 'off')}
      </Row>
      <Row label="hone heatmap" hint="Colour the keyboard by your recent accuracy in Hone mode.">
        {toggle('heatmap', 'on', 'off')}
      </Row>
      <Row label="live stats">{toggle('liveStats', 'show', 'hide')}</Row>
      <Row label="hone target speed" hint="Keys slower than this count as weak in Hone mode.">
        <Choice options={[20, 30, 40, 50, 60].map((n) => [`${n} wpm`, n])} value={settings.targetWpm} onChange={(v) => set('targetWpm', v)} />
      </Row>
      <Row label="font size">
        <Choice options={[1.25, 1.5, 1.75, 2, 2.5].map((n) => [`${n}`, n])} value={settings.fontSize} onChange={(v) => set('fontSize', v)} />
      </Row>
      <Row label="reset level progress" hint="Re-lock every level after level 1. Statistics are kept.">
        <button
          className="btn danger"
          onClick={() => confirm('Reset level progress? Every level after 1 will be locked again. This cannot be undone.') && setData((d) => ({ ...d, progress: {} }))}
        >
          reset progress
        </button>
      </Row>
      <Row label="reset statistics" hint="Delete test history and per-key accuracy (charts, heatmaps, Hone data). Level progress is kept.">
        <button
          className="btn danger"
          onClick={() => confirm('Reset statistics? All test history and per-key data will be deleted. This cannot be undone.') && setData((d) => ({ ...d, sessions: [], chars: {} }))}
        >
          reset statistics
        </button>
      </Row>
      <div className="settings-actions">
        <button className="btn" onClick={() => setSettings(() => DEFAULT_SETTINGS)}>
          reset settings
        </button>
        <button className="btn primary" onClick={() => ref.current?.close()}>
          done
        </button>
      </div>
    </dialog>
  )
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="setting-row">
      <div>
        <div className="setting-label">{label}</div>
        {hint && <div className="setting-hint">{hint}</div>}
      </div>
      {children}
    </div>
  )
}

function Choice<T>({ options, value, onChange }: { options: [string, T][]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="choice">
      {options.map(([label, v]) => (
        <button key={label} className={`text-btn ${v === value ? 'active' : ''}`} onClick={() => onChange(v)}>
          {label}
        </button>
      ))}
    </div>
  )
}
