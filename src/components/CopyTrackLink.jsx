import { useEffect, useState } from 'react'
import { CheckIcon, LinkIcon } from '@heroicons/react/24/outline'
import { trackUrl } from '../lib/tracks'

export default function CopyTrackLink({ track, showLabel = false }) {
  const [copied, setCopied] = useState(false)
  const url = trackUrl(track)

  useEffect(() => {
    if (!copied) return
    const timeout = setTimeout(() => setCopied(false), 2200)
    return () => clearTimeout(timeout)
  }, [copied])

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      window.prompt(`Copy link to ${track.title}`, url)
    }
  }

  const Icon = copied ? CheckIcon : LinkIcon
  const label = copied ? 'Link copied' : 'Copy link'
  return (
    <button
      type="button"
      onClick={copy}
      title={label}
      aria-label={`${label} for ${track.title}`}
      className={`inline-flex shrink-0 items-center justify-center gap-2 min-w-10 min-h-10 text-sm hover:text-white focus-visible:text-white transition-colors ${showLabel ? 'text-white/80' : 'text-mute'}`}
    >
      <Icon className="w-5 h-5" />
      <span role="status" className={showLabel ? '' : 'sr-only'}>{label}</span>
    </button>
  )
}
