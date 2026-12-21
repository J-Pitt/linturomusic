import { useState } from 'react'
import { PauseIcon, PlayIcon } from '@heroicons/react/24/solid'
import { config } from '../config'
import { recordPlay } from '../lib/stats'
import waveform from '../around-we-go.webp'
import VolumeControl from './VolumeControl'

function clock(seconds) {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor(seconds / 60) % 60
  const pad = (n) => String(n).padStart(2, '0')
  return `${hours ? `${hours}:${pad(minutes)}` : minutes}:${pad(Math.floor(seconds % 60))}`
}

export default function NewestMix({ audioRef, onPlay, ...volumeProps }) {
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const progress = duration ? `${(time / duration) * 100}%` : '0%'

  const toggle = async () => {
    const audio = audioRef.current
    if (!audio.paused) {
      audio.pause()
      return
    }
    if (error) audio.load()
    setError(false)
    setLoading(true)
    try {
      await audio.play()
    } catch (err) {
      if (err.name !== 'AbortError') setError(true)
      setLoading(false)
    }
  }

  return (
    <section id="around-we-go" aria-labelledby="newest-mix-title" className="bg-ink border-t border-hairline scroll-mt-4">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <h2 id="newest-mix-title" className="mb-6 text-xl sm:text-2xl font-medium text-paper">
          <span className="text-mute">Newest Mix - </span>Around we go
        </h2>
        <audio
          ref={audioRef}
          src={config.AUDIO_FILES.AROUND_WE_GO}
          preload="metadata"
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onPlay={() => {
            onPlay()
            setPlaying(true)
            recordPlay('aroundWeGo', { kind: 'mix', title: 'Around we go' })
          }}
          onWaiting={() => setLoading(true)}
          onPlaying={() => setLoading(false)}
          onPause={() => { setPlaying(false); setLoading(false) }}
          onError={() => { setError(true); setPlaying(false); setLoading(false) }}
        />
        <div className="flex items-center gap-4 sm:gap-6">
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? 'Pause Around we go' : 'Play Around we go'}
            className="grid place-items-center shrink-0 rounded-full bg-paper text-ink w-12 h-12 sm:w-16 sm:h-16 hover:bg-white/80 focus-visible:outline-offset-4 transition-colors"
          >
            {loading ? (
              <span className="h-5 w-5 rounded-full border-2 border-ink border-t-transparent animate-spin" />
            ) : playing ? (
              <PauseIcon className="h-6 w-6" />
            ) : (
              <PlayIcon className="h-6 w-6 ml-0.5" />
            )}
          </button>
          <div className="relative flex-1 h-12 sm:h-16 group focus-within:outline focus-within:outline-offset-4">
            <img src={waveform} alt="" className="absolute w-full h-full opacity-50 group-hover:opacity-70" />
            <img src={waveform} alt="" className="absolute w-full h-full" style={{ clipPath: `inset(0 calc(100% - ${progress}) 0 0)` }} />
            <div className="absolute inset-y-0 w-0.5 bg-paper" style={{ left: progress }} />
            <input
              type="range"
              aria-label="Seek Around we go"
              aria-valuetext={`${clock(time)} of ${clock(duration)}`}
              min={0}
              max={duration}
              disabled={!duration}
              value={time}
              onChange={(e) => {
                audioRef.current.currentTime = e.target.valueAsNumber
                setTime(e.target.valueAsNumber)
              }}
              className="absolute inset-0 w-full h-full cursor-pointer opacity-0 disabled:cursor-default"
            />
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between text-xs sm:text-sm text-mute tabular-nums">
          <span>{clock(time)} / {duration ? clock(duration) : '–:––'}</span>
          <VolumeControl {...volumeProps} />
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-mute">Audio unavailable. Press play to retry.</p>}
      </div>
    </section>
  )
}
