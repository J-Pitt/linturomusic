import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { PlayIcon } from '@heroicons/react/24/solid'
import { tracks, trackPath } from '../lib/tracks'
import CopyTrackLink from './CopyTrackLink'
import MixPlayer from './MixPlayer'

export default function TrackDialog() {
  const { slug } = useParams()
  const track = tracks.find(item => item.slug === slug)
  const navigate = useNavigate()
  const { state } = useLocation()
  const dialogRef = useRef(null)
  const audioRef = useRef(null)
  const [volume, setVolume] = useState(1)
  const [muted, setMuted] = useState(false)

  const close = () => {
    if (state?.fromList) navigate(-1)
    else navigate('/', { replace: true })
  }

  useEffect(() => {
    const dialog = dialogRef.current
    dialog.showModal()
    dialog.focus()
    return () => dialog.close()
  }, [])

  useEffect(() => {
    document.title = track ? `${track.title} — Linturo` : 'Track unavailable — Linturo'
    dialogRef.current.scrollTop = 0
    return () => { document.title = 'linturo' }
  }, [track])

  const index = tracks.indexOf(track)
  const related = [...tracks.slice(index + 1), ...tracks.slice(0, index)].slice(0, 2)
  return (
    <>
      {track && (
        <img
          alt=""
          src={`/tracks/${track.slug}.jpg`}
          className="fixed inset-0 w-full h-full object-cover blur-3xl scale-110 opacity-50"
        />
      )}
      <dialog
        ref={dialogRef}
        aria-labelledby="track-title"
        onCancel={(event) => { event.preventDefault(); close() }}
        onClick={(event) => { if (event.target === event.currentTarget) close() }}
        className="fixed inset-0 m-auto w-[min(92vw,700px)] max-w-none max-h-[92dvh] overscroll-contain rounded-2xl bg-[#111214] text-paper shadow-2xl outline-none backdrop:bg-black/60"
      >
        <div className="relative" style={{ background: `linear-gradient(${track?.tone || '#27272a'}, #111214 67%)` }}>
          <button
            type="button"
            aria-label="Close player"
            onClick={close}
            className="absolute right-2 top-2 sm:right-4 sm:top-4 rounded-full p-2.5 bg-black/20 hover:bg-black/50 focus-visible:outline-white"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
          {!track ? (
            <div className="p-10">
              <h1 id="track-title" className="text-2xl font-semibold mb-4">Track unavailable</h1>
              <Link to="/sets" className="underline">Browse Linturo mixes</Link>
            </div>
          ) : (
            <>
              <header className="flex flex-col items-center text-center sm:flex-row sm:text-left sm:items-end gap-4 sm:gap-6 p-5 pt-8 sm:p-8">
                <img
                  src={`/tracks/${track.slug}.jpg`}
                  alt=""
                  width="800"
                  height="800"
                  className="w-[min(44vw,22dvh)] sm:w-44 aspect-square shadow-xl rounded-md"
                />
                <div className="min-w-0 sm:pb-1 sm:pr-5">
                  <h1
                    id="track-title"
                    className={`font-bold tracking-tight leading-[1.08] text-balance break-words ${
                      track.title.length > 20 ? 'text-2xl sm:text-4xl' : 'text-3xl sm:text-5xl'
                    }`}
                  >
                    {track.title}
                  </h1>
                  <div className="mt-1 sm:mt-3 flex items-center justify-center sm:justify-start gap-4">
                    <span className="text-base font-semibold">Linturo</span>
                    <span className="h-4 border-l border-white/25" />
                    <CopyTrackLink key={track.id} track={track} showLabel />
                  </div>
                </div>
              </header>
              <div className="px-5 sm:px-8">
                <MixPlayer
                  key={track.id}
                  track={track}
                  autoPlay
                  audioRef={audioRef}
                  volume={volume}
                  muted={muted}
                  onVolumeChange={(value) => {
                    if (value > 0) setVolume(value)
                    setMuted(value === 0)
                  }}
                  onToggleMute={() => setMuted(value => !value)}
                />
                <h2 className="mt-4 sm:mt-5 pt-4 pb-2 border-t border-white/10 text-base font-semibold">
                  More from Linturo
                </h2>
              </div>
              <div className="px-3 pb-4 sm:px-6 sm:pb-6">
                {related.map(item => (
                  <Link
                    key={item.id}
                    to={trackPath(item)}
                    state={state}
                    replace
                    className="flex items-center gap-3 rounded-lg p-2 hover:bg-white/10 focus-visible:bg-white/10"
                  >
                    <img src={`/tracks/${item.slug}.jpg`} alt="" width="44" height="44" className="rounded" />
                    <span className="flex-1 text-sm sm:text-base">{item.title}</span>
                    <PlayIcon className="w-5 h-5 mr-2" />
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      </dialog>
    </>
  )
}
