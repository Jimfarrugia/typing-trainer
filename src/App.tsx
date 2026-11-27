import { useState, useSyncExternalStore } from 'react'
import { DEFAULT_SETTINGS, EMPTY_DATA, MODES, getSaveError, subscribeSaveError, usePersisted, type Mode, type Settings } from './lib/store'
import { Training } from './views/Training'
import { Hone } from './views/Hone'
import { Snippets } from './views/Snippets'
import { Custom } from './views/Custom'
import { Stats } from './views/Stats'
import { SettingsDialog } from './components/SettingsDialog'

type View = Mode | 'stats'
const ICONS: Record<Mode, string> = { training: '⌁', hone: '◎', react: '</>', bash: '$_', custom: '¶' }

export default function App() {
  const [settings, setSettings] = usePersisted<Settings>('settings', DEFAULT_SETTINGS)
  const [data, setData] = usePersisted('stats', EMPTY_DATA)
  const [ui, setUi] = usePersisted('ui', { view: 'training' as View, level: 1, part: 0 })
  const [showSettings, setShowSettings] = useState(false)
  const saveError = useSyncExternalStore(subscribeSaveError, getSaveError)

  const view = ui.view
  const setView = (v: View) => setUi((u) => ({ ...u, view: v }))

  return (
    <div className="app">
      {saveError && <div className="save-error">{saveError}</div>}
      <header>
        <button className="logo" onClick={() => setView('training')}>
          <span className="logo-mark">{'{;}'}</span>
          <span className="logo-text">
            <small>silakka54</small>symtype
          </span>
        </button>
        <nav className="modes">
          {MODES.map((m) => (
            <button key={m} className={`nav-btn ${view === m ? 'active' : ''}`} onClick={() => setView(m)}>
              <span className="nav-icon">{ICONS[m]}</span>
              {m}
            </button>
          ))}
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
            settings={settings}
            data={data}
            setData={setData}
            pos={{ level: ui.level, part: ui.part }}
            setPos={(p) => setUi((u) => ({ ...u, ...p }))}
          />
        )}
        {view === 'hone' && <Hone settings={settings} setSettings={setSettings} data={data} setData={setData} />}
        {(view === 'react' || view === 'bash') && <Snippets key={view} kind={view} settings={settings} setData={setData} />}
        {view === 'custom' && <Custom settings={settings} setData={setData} />}
        {view === 'stats' && <Stats settings={settings} data={data} setData={setData} />}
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
