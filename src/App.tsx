import { useRef, useState, useSyncExternalStore } from 'react'
import { DEFAULT_SETTINGS, EMPTY_DATA, getSaveError, subscribeSaveError, usePersisted, type Settings } from './lib/store'
import type { Track } from './data/levels'
import { Training } from './views/Training'
import { Hone } from './views/Hone'
import { Practice } from './views/Practice'
import { Snippets } from './views/Snippets'
import { Custom } from './views/Custom'
import { Stats } from './views/Stats'
import { SettingsDialog } from './components/SettingsDialog'

const VIEWS = ['training', 'practice', 'hone', 'react', 'bash', 'custom'] as const
type View = (typeof VIEWS)[number] | 'stats'
const ICONS: Record<(typeof VIEWS)[number], string> = { training: '⌁', practice: '✦', hone: '◎', react: '</>', bash: '$_', custom: '¶' }

export default function App() {
  const [settings, setSettings] = usePersisted<Settings>('settings', DEFAULT_SETTINGS)
  const [data, setData] = usePersisted('stats', EMPTY_DATA)
  // level/part are the symbols-track position (saved before the text track existed).
  const [ui, setUi] = usePersisted('ui', {
    view: 'training' as View,
    level: 1,
    part: 0,
    textLevel: 1,
    textPart: 0,
    trainingTrack: 'symbols' as Track,
    honeTrack: 'symbols' as Track,
    practiceTrack: 'symbols' as Track,
    practiceKeys: { symbols: [], text: [] } as Record<Track, string[]>,
  })
  const [showSettings, setShowSettings] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  const saveError = useSyncExternalStore(subscribeSaveError, getSaveError)

  const view = ui.view
  const setView = (v: View) => setUi((u) => ({ ...u, view: v }))

  return (
    <div className="app">
      {saveError && <div className="save-error">{saveError}</div>}
      <header>
        <button className="logo" onClick={() => setView('training')}>
          <span className="logo-mark">{'{;}'}</span>
          <span className="logo-text">symtype</span>
        </button>
        <nav className="modes">
          <button className={`nav-btn mode-trigger ${view !== 'stats' ? 'active' : ''}`} popoverTarget="mode-menu">
            {view === 'stats' ? (
              'modes'
            ) : (
              <>
                <span className="nav-icon">{ICONS[view]}</span>
                {view}
              </>
            )}
            <span className="nav-caret">▾</span>
          </button>
          <div id="mode-menu" className="mode-menu" popover="auto" ref={menu}>
            {VIEWS.map((m) => (
              <button
                key={m}
                className={`nav-btn ${view === m ? 'active' : ''}`}
                onClick={() => {
                  setView(m)
                  menu.current?.hidePopover()
                }}
              >
                <span className="nav-icon">{ICONS[m]}</span>
                {m}
              </button>
            ))}
          </div>
        </nav>
        <nav className="side">
          <button className={`nav-btn ${view === 'stats' ? 'active' : ''}`} onClick={() => setView('stats')}>
            <span className="nav-icon">▥</span>stats
          </button>
          <button className="nav-btn" onClick={() => setShowSettings(true)}>
            <span className="nav-icon">⚙</span>settings
          </button>
        </nav>
      </header>

      <main key={view}>
        {view === 'training' && (
          <Training
            key={ui.trainingTrack}
            track={ui.trainingTrack}
            setTrack={(t) => setUi((u) => ({ ...u, trainingTrack: t }))}
            settings={settings}
            data={data}
            setData={setData}
            pos={ui.trainingTrack === 'text' ? { level: ui.textLevel, part: ui.textPart } : { level: ui.level, part: ui.part }}
            setPos={(p) => setUi((u) => ({ ...u, ...(u.trainingTrack === 'text' ? { textLevel: p.level, textPart: p.part } : p) }))}
          />
        )}
        {view === 'hone' && (
          <Hone
            key={`${ui.honeTrack}-${settings.honeSymbols}-${settings.honeNumbers}`}
            track={ui.honeTrack}
            setTrack={(t) => setUi((u) => ({ ...u, honeTrack: t }))}
            settings={settings}
            setSettings={setSettings}
            data={data}
            setData={setData}
          />
        )}
        {view === 'practice' && (
          <Practice
            key={ui.practiceTrack}
            track={ui.practiceTrack}
            setTrack={(t) => setUi((u) => ({ ...u, practiceTrack: t }))}
            picks={ui.practiceKeys[ui.practiceTrack]}
            setPicks={(f) => setUi((u) => ({ ...u, practiceKeys: { ...u.practiceKeys, [u.practiceTrack]: f(u.practiceKeys[u.practiceTrack]) } }))}
            settings={settings}
            setData={setData}
          />
        )}
        {(view === 'react' || view === 'bash') && <Snippets key={view} kind={view} settings={settings} setData={setData} />}
        {view === 'custom' && <Custom settings={settings} setData={setData} />}
        {view === 'stats' && <Stats settings={settings} data={data} />}
      </main>

      <footer>
        <span>
          <kbd>tab</kbd> new text / retry
        </span>
        <span>
          <kbd>enter</kbd> continue after results
        </span>
        <span>
          <kbd>ctrl</kbd>+<kbd>bksp</kbd> delete word
        </span>
      </footer>

      {showSettings && <SettingsDialog settings={settings} setSettings={setSettings} setData={setData} onClose={() => setShowSettings(false)} />}
    </div>
  )
}
