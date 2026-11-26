import { useMemo, useState } from 'react'
import { record, usePersisted, type Data, type Settings } from '../lib/store'
import { CUSTOM_MAX, normalize, splitPages } from '../lib/text'
import type { Result } from '../lib/engine'
import { TypingTest } from '../components/TypingTest'
import { Results } from '../components/Results'
import { Keyboard } from '../components/Keyboard'

interface Props {
  settings: Settings
  setData: (f: (d: Data) => Data) => void
}

export function Custom({ settings, setData }: Props) {
  const [custom, setCustom] = usePersisted('custom', { text: '', page: 0 })
  const pages = useMemo(() => splitPages(custom.text), [custom.text])
  const [editing, setEditing] = useState(!custom.text)
  const [draft, setDraft] = useState(custom.text)
  const [seed, setSeed] = useState(0)
  const [result, setResult] = useState<{ r: Result; page: number } | null>(null)
  const page = Math.min(custom.page, Math.max(pages.length - 1, 0))

  const goto = (p: number) => {
    setCustom((c) => ({ ...c, page: p }))
    setResult(null)
    setSeed((s) => s + 1)
  }

  if (editing || !pages.length) {
    const clean = normalize(draft)
    return (
      <div className="custom-editor">
        <p className="muted">
          Paste any text, up to {CUSTOM_MAX.toLocaleString()} characters. It is split into pages and your place is saved. Curly quotes,
          dashes and accents are converted to plain keys, and line breaks become spaces.
        </p>
        <textarea
          value={draft}
          maxLength={CUSTOM_MAX}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="paste a chapter here…"
          spellCheck={false}
          autoFocus
        />
        <div className="editor-actions">
          <span className="muted">
            {draft.length.toLocaleString()} / {CUSTOM_MAX.toLocaleString()} · {splitPages(clean).length} pages
          </span>
          {custom.text && (
            <button className="btn" onClick={() => setEditing(false)}>
              cancel
            </button>
          )}
          <button
            className="btn primary"
            disabled={!clean}
            onClick={() => {
              setCustom({ text: clean, page: clean === custom.text ? custom.page : 0 })
              setEditing(false)
              setSeed((s) => s + 1)
            }}
          >
            start typing
          </button>
        </div>
      </div>
    )
  }

  if (result) {
    const done = result.page
    const last = done >= pages.length - 1
    return (
      <Results
        result={result.r}
        title={`custom · page ${done + 1}/${pages.length}`}
        banner={last ? <div className="banner pass">you finished the whole text</div> : undefined}
        primary={last ? { label: 'start over', run: () => goto(0) } : { label: 'next page', run: () => goto(done + 1) }}
        secondary={{ label: 'retry page', run: () => goto(done) }}
      />
    )
  }

  return (
    <>
      <div className="config-bar">
        <div className="group">
          <button className="text-btn" disabled={page === 0} onClick={() => goto(page - 1)}>
            ‹
          </button>
          <span className="text-btn active">
            page {page + 1}/{pages.length}
          </span>
          <button className="text-btn" disabled={page >= pages.length - 1} onClick={() => goto(page + 1)}>
            ›
          </button>
        </div>
        <div className="group">
          <button
            className="text-btn"
            onClick={() => {
              setDraft(custom.text)
              setEditing(true)
            }}
          >
            edit text
          </button>
          <button className="text-btn" onClick={() => goto(0)}>
            restart from page 1
          </button>
        </div>
      </div>
      <div className="progress-line" style={{ width: `${(100 * page) / pages.length}%` }} />
      <TypingTest
        key={`${page}-${seed}`}
        text={pages[page]}
        mode="custom"
        settings={settings}
        onComplete={(r) => {
          setData((d) => record(d, 'custom', `custom · page ${page + 1}`, r))
          setCustom((c) => ({ ...c, page: Math.min(page + 1, pages.length - 1) }))
          setResult({ r, page })
        }}
        onRestart={() => goto(page)}
        below={(next) => settings.showKeyboard.custom && <Keyboard next={settings.keyHints ? next : undefined} />}
      />
    </>
  )
}
