import type { Track } from '../data/levels'

export function TrackToggle({ track, setTrack }: { track: Track; setTrack: (t: Track) => void }) {
  return (
    <div className="group">
      {(['symbols', 'text'] as Track[]).map((t) => (
        <button key={t} className={`text-btn ${track === t ? 'active' : ''}`} onClick={() => setTrack(t)}>
          {t}
        </button>
      ))}
    </div>
  )
}
