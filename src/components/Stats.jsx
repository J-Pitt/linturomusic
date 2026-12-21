import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowLeft, ShieldCheck, RefreshCw } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { loadSiteStats } from '../lib/siteStats'

function formatDuration(sec) {
  const total = Math.max(0, Math.round(Number(sec) || 0))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  if (hours) return `${hours}h ${minutes}m`
  if (minutes) return `${minutes}m ${seconds}s`
  return `${seconds}s`
}

const panel = 'min-w-0 rounded-2xl border border-hairline bg-zinc-950 p-4 sm:p-6'
const button = 'inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 px-3 min-h-11 text-sm transition hover:border-paper focus-visible:outline-white disabled:opacity-50'
const colors = ['#5eead4', '#a5b4fc', '#fbbf24', '#a1a1aa']
const tooltip = { background: '#18181b', border: '1px solid #3f3f46', borderRadius: 10, color: '#fff' }
const dateLabel = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' })

function Visits({ days = [] }) {
  const [range, setRange] = useState(30)
  const counts = new Map(days.map(d => [d.date, d.count]))
  const data = Array.from({ length: range }, (_, i) => {
    const date = new Date()
    date.setUTCDate(date.getUTCDate() - range + i + 1)
    return { date: dateLabel.format(date), visits: counts.get(date.toISOString().slice(0, 10)) || 0 }
  })
  const total = data.reduce((sum, d) => sum + d.visits, 0)
  return (
    <section className={`${panel} lg:col-span-2`}>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="font-medium">Daily visits</h2>
          <p className="mt-1 text-sm text-mute">{total.toLocaleString()} visits · {range} days · UTC</p>
        </div>
        <div className="flex gap-1 rounded-xl bg-zinc-900 p-1" role="group" aria-label="Visit history">
          {[7, 30, 90].map(n => (
            <button key={n} aria-pressed={range === n} onClick={() => setRange(n)}
              className="rounded-lg px-3 py-2 text-sm text-mute hover:text-white aria-pressed:bg-zinc-700 aria-pressed:text-white">{n}d</button>
          ))}
        </div>
      </div>
      <div className="h-56 mt-6 text-xs">
        {total ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 14, bottom: 0, left: 0 }}>
              <defs><linearGradient id="visits" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={colors[0]} stopOpacity={0.35} />
                <stop offset="100%" stopColor={colors[0]} stopOpacity={0} />
              </linearGradient></defs>
              <CartesianGrid vertical={false} stroke="#27272a" strokeDasharray="3 4" />
              <XAxis dataKey="date" stroke="#a1a1aa" axisLine={false} tickLine={false} minTickGap={24} tickMargin={10} />
              <YAxis allowDecimals={false} width={34} stroke="#a1a1aa" axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltip} cursor={{ stroke: '#71717a' }} />
              <Area type="monotone" dataKey="visits" name="Visits" stroke={colors[0]} strokeWidth={2.5} fill="url(#visits)" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        ) : <p className="grid h-full place-items-center text-sm text-mute">No visits in this period.</p>}
      </div>
    </section>
  )
}

function Devices({ rows = [] }) {
  const total = rows.reduce((n, row) => n + row.count, 0)
  return (
    <section className={panel}>
      <h2 className="font-medium">Devices</h2>
      {total ? <>
        <div className="relative h-44 my-3">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={rows.map((r, i) => ({ ...r, fill: colors[i] }))} dataKey="count" innerRadius="72%" outerRadius="96%" stroke="#09090b" strokeWidth={3} isAnimationActive={false} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
            <span className="text-2xl tabular-nums">{total.toLocaleString()}</span>
            <span className="text-xs text-mute">visits</span>
          </div>
        </div>
        {rows.map(({ name, count }, i) => (
          <div key={name} className="flex items-center gap-2 text-sm py-1 tabular-nums">
            <span className="size-2 rounded-full" style={{ background: colors[i] }} />
            {name}<span className="ml-auto text-mute">{count.toLocaleString()}</span>
            <span className="w-12 text-right">{Math.round(count / total * 100)}%</span>
          </div>
        ))}
      </> : <p className="mt-4 text-sm text-mute">No device data yet.</p>}
    </section>
  )
}

function Ranking({ title, rows = [], total, color = colors[0] }) {
  const [all, setAll] = useState(false)
  return (
    <section className={panel}>
      <h2 className="flex justify-between gap-3 font-medium">{title}<span className="text-mute">{total?.toLocaleString()}</span></h2>
      {!rows.length && <p className="mt-4 text-sm text-mute">No data yet.</p>}
      {(all ? rows : rows.slice(0, 5)).map(row => (
        <div key={row.id || row.name} className="mt-4">
          <div className="flex justify-between gap-3 text-sm">
            <span className="min-w-0 break-words">{row.title || row.name}</span>
            <span className="tabular-nums text-zinc-300">{row.count.toLocaleString()}</span>
          </div>
          <div className="mt-2 h-1 rounded bg-zinc-800">
            <div className="h-full rounded" style={{ width: `${100 * row.count / rows[0].count}%`, background: color }} />
          </div>
        </div>
      ))}
      {rows.length > 5 && <button className="mt-4 min-h-10 text-sm text-mute hover:text-paper" onClick={() => setAll(!all)}>{all ? 'Show less' : `Show all ${rows.length}`}</button>}
    </section>
  )
}

export default function Stats() {
  const { isAuthenticated, logout } = useAuth()
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [request, setRequest] = useState({})

  useEffect(() => {
    if (!isAuthenticated) return
    let cancelled = false
    loadSiteStats(request.excluded)
      .then((data) => {
        if (!cancelled) setStats(data)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'Could not load stats')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [isAuthenticated, request])

  function reload(excluded) {
    setError('')
    setLoading(true)
    setRequest({ excluded })
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: { pathname: '/stats' } }} />
  }

  return (
    <div className="min-h-[100dvh] bg-ink text-paper">
      <header className="px-4 sm:px-6 py-4 border-b border-hairline flex items-center justify-between gap-4">
        <Link to="/" className="flex gap-2 items-center text-xs uppercase tracking-[0.18em] text-mute hover:text-paper">
          <ArrowLeft size={16} /> Linturo
        </Link>
        <div className="flex items-center gap-4 text-xs uppercase tracking-[0.18em]">
          <Link to="/live" state={{ openHost: true }} className="text-mute hover:text-paper">
            Live
          </Link>
          <button type="button" onClick={logout} className="text-mute hover:text-paper">
            Sign out
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-medium tracking-tight">Music stats</h1>
            <p className="mt-2 text-sm text-mute">All-time overview</p>
          </div>
          <button className={button} disabled={loading} onClick={() => reload()}><RefreshCw size={15} /> Refresh</button>
        </div>

        {loading && !stats ? <p className="text-sm text-mute">Loading…</p> : null}
        {error ? <p role="alert" className="text-sm text-rose-300">{error}</p> : null}

        {stats ? (
          <>
            <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                ['Visits', stats.visits || 0],
                ['Unique browsers', stats.uniques || 0],
                ['Avg time on site', formatDuration(stats.avgTimeSec)],
                ['Time on site', formatDuration(stats.timeSec)],
              ].map(([label, value]) => (
                <div key={label} className={panel}>
                  <p className="text-sm text-mute">{label}</p>
                  <p className="mt-2 text-xl sm:text-3xl font-medium tabular-nums">{value.toLocaleString()}</p>
                </div>
              ))}
            </section>
            <div className="grid gap-4 lg:grid-cols-3">
              <Visits days={stats.days} />
              <Devices rows={stats.devices} />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Ranking title="Video plays" total={stats.videoPlays} rows={stats.videos?.map(r => ({ ...r, count: r.plays }))} color={colors[1]} />
              <Ranking title="Mix plays" total={stats.mixPlays} rows={stats.mixes?.map(r => ({ ...r, count: r.plays }))} color={colors[1]} />
              <Ranking title="Countries" rows={stats.countries} />
              <Ranking title="Browsers" rows={stats.browsers} />
              <Ranking title="Traffic sources" rows={stats.sources} />
              <Ranking title="Entry pages" rows={stats.landings} />
            </div>
            <section className={`${panel} flex flex-wrap items-center justify-between gap-4`}>
              <div className="max-w-xl">
                <h2 className="flex items-center gap-2 font-medium"><ShieldCheck size={18} /> {stats.excluded ? 'This IP is excluded' : 'Traffic filtering'}</h2>
                <p className="mt-2 text-sm text-mute">Signed-in activity is skipped. Excluding this public IP also skips future activity from all devices sharing it, even when signed out.</p>
              </div>
              {typeof stats.excluded === 'boolean'
                ? <button className={button} disabled={loading} onClick={() => reload(!stats.excluded)}>{stats.excluded ? 'Count this IP again' : 'Exclude this IP'}</button>
                : <p className="text-sm text-mute">IP filtering unavailable.</p>}
            </section>
            <p className="text-sm leading-relaxed text-mute">One visit per browser per UTC day. Time counts visible tabs. Plays count the first start of each title per page load. Audience breakdowns start with the new tracker. Countries are approximate (GeoLite2 by <a className="underline" href="https://www.maxmind.com/">MaxMind</a>).</p>
          </>
        ) : null}
      </div>
    </div>
  )
}
