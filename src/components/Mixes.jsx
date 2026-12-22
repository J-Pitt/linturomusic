import { motion as Motion } from 'framer-motion'
import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeftIcon, PauseIcon, PlayIcon } from '@heroicons/react/24/outline'
import { config } from '../config'
import { archiveMixes as MIXES, trackById, trackPath } from '../lib/tracks'
import CopyTrackLink from './CopyTrackLink'
import { recordPlay } from '../lib/stats'
import SiteNav from './SiteNav'
import VolumeControl from './VolumeControl'

const Mixes = () => {
  const [currentSet, setCurrentSet] = useState(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [audioError, setAudioError] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [showControls, setShowControls] = useState(false)
  const [volume, setVolume] = useState(1)
  const [muted, setMuted] = useState(false)
  const lastVolumeRef = useRef(1)
  const audioRef = useRef(null)
  const navigate = useNavigate()

  const handleSeek = (e) => {
    if (!audioRef.current) return
    const rect = e.currentTarget.getBoundingClientRect()
    const clickPosition = (e.clientX - rect.left) / rect.width
    const newTime = clickPosition * duration
    audioRef.current.currentTime = newTime
    setCurrentTime(newTime)
  }

  const stopAudio = () => {
    const audio = audioRef.current
    if (!audio) return
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    audioRef.current = null
  }

  const handleAudioToggle = async (setType) => {
    const switching = currentSet !== setType
    if (switching) {
      stopAudio()
      setIsPlaying(false)
      setCurrentTime(0)
      setDuration(0)
      setShowControls(false)
      setAudioError(false)
      setCurrentSet(setType)
    }

    if (audioError) {
      setAudioError(false)
      audioRef.current = null
    }

    if (!audioRef.current) {
      setIsLoading(true)
      try {
        audioRef.current = new Audio()
        audioRef.current.preload = 'metadata'
        audioRef.current.playbackRate = 1
        audioRef.current.defaultPlaybackRate = 1
        audioRef.current.preservesPitch = true
        audioRef.current.webkitPreservesPitch = true

        audioRef.current.addEventListener('loadedmetadata', () => {
          setIsLoading(false)
          setDuration(audioRef.current.duration)
        })

        audioRef.current.addEventListener('timeupdate', () => {
          setCurrentTime(audioRef.current.currentTime)
        })

        audioRef.current.addEventListener('ended', () => {
          setIsPlaying(false)
          setShowControls(false)
          setCurrentTime(0)
        })

        audioRef.current.addEventListener('error', () => {
          setIsPlaying(false)
          setIsLoading(false)
          setAudioError(true)
          setShowControls(false)
        })

        audioRef.current.src = config.AUDIO_FILES[trackById[setType].audio]
        audioRef.current.volume = muted ? 0 : volume
        audioRef.current.muted = muted
        await audioRef.current.load()
      } catch {
        setIsLoading(false)
        setAudioError(true)
        return
      }
    }

    if (!switching && isPlaying) {
      audioRef.current.pause()
      setIsPlaying(false)
      setShowControls(false)
    } else {
      try {
        setIsLoading(true)
        await audioRef.current.play()
        setIsPlaying(true)
        setShowControls(true)
        setIsLoading(false)
        const mix = MIXES.find((item) => item.id === setType)
        recordPlay(setType, { kind: 'mix', title: mix?.title || '' })
      } catch {
        setIsPlaying(false)
        setIsLoading(false)
        setAudioError(true)
        setShowControls(false)
      }
    }
  }

  useEffect(() => {
    if (!audioRef.current) return
    audioRef.current.volume = muted ? 0 : volume
    audioRef.current.muted = muted
  }, [volume, muted])

  useEffect(() => {
    return () => {
      stopAudio()
    }
  }, [])

  const handleVolumeChange = (v) => {
    setVolume(v)
    if (v > 0) lastVolumeRef.current = v
    setMuted(v === 0)
  }

  const handleToggleMute = () => {
    if (muted || volume === 0) {
      const restore = lastVolumeRef.current || 1
      setVolume(restore)
      setMuted(false)
    } else {
      lastVolumeRef.current = volume || 1
      setMuted(true)
    }
  }

  const currentMix = MIXES.find((m) => m.id === currentSet)

  return (
    <section className="min-h-screen bg-ink pb-16">
      <SiteNav />

      <div className="px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 text-sm text-mute hover:text-paper transition-colors mb-8"
        >
          <ArrowLeftIcon className="w-4 h-4" />
          Home
        </button>

        <Motion.div
          className="max-w-5xl mx-auto"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <p className="text-xs uppercase tracking-[0.28em] text-mute mb-3">Archive</p>
          <h1 className="text-2xl sm:text-3xl font-medium text-paper mb-3">Hour-long sets</h1>
          <p className="text-sm sm:text-base text-mute max-w-xl leading-relaxed mb-10">
            Longer mixes kept off the homepage.
          </p>

          {showControls && currentMix && (
            <Motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 border border-hairline"
            >
              <p className="text-center text-mute text-sm mb-3">{currentMix.title}</p>
              <div
                className="w-full h-1 bg-hairline cursor-pointer overflow-hidden mb-2"
                onClick={handleSeek}
              >
                <div
                  className="h-full bg-paper transition-all duration-100"
                  style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
                />
              </div>
              <div className="flex justify-center items-center text-xs text-mute">
                <VolumeControl
                  volume={volume}
                  muted={muted}
                  onVolumeChange={handleVolumeChange}
                  onToggleMute={handleToggleMute}
                />
              </div>
            </Motion.div>
          )}

          {audioError && (
            <p className="text-mute text-sm mb-6">
              Audio temporarily unavailable. Please try again.
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {MIXES.map((mix, index) => {
              const playing = currentSet === mix.id && isPlaying
              const loading = isLoading && currentSet === mix.id
              const number = String(index + 1).padStart(2, '0')

              return (
                <div
                  key={mix.id}
                  className={`flex items-center gap-2 px-3 py-1 border text-left transition-colors ${
                    playing
                      ? 'border-paper bg-white/[0.04]'
                      : 'border-hairline hover:border-mute/60'
                  }`}
                >
                  <span className="tabular-nums text-xs text-mute shrink-0 w-6">{number}</span>
                  <button
                    type="button"
                    onClick={() => handleAudioToggle(mix.id)}
                    disabled={loading}
                    aria-label={playing ? `Pause ${mix.title}` : `Play ${mix.title}`}
                    className="grid place-items-center w-10 h-10 shrink-0 disabled:opacity-60"
                  >
                    {loading ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b border-paper" />
                    ) : playing ? (
                      <PauseIcon className="w-4 h-4 text-paper" />
                    ) : (
                      <PlayIcon className="w-4 h-4 text-mute" />
                    )}
                  </button>
                  <Link to={trackPath(mix)} state={{ fromList: true }} className={`flex-1 truncate py-2 text-sm sm:text-base hover:text-paper hover:underline ${playing ? 'text-paper' : 'text-mute'}`}>
                    {mix.title}
                  </Link>
                  <CopyTrackLink track={mix} />
                </div>
              )
            })}
          </div>
        </Motion.div>
      </div>
    </section>
  )
}

export default Mixes
