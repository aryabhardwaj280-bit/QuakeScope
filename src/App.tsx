import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type WheelEvent as ReactWheelEvent } from 'react'
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  ChevronRight,
  CircleHelp,
  Clock3,
  Compass,
  Database,
  ExternalLink,
  Globe2,
  History,
  Info,
  Layers3,
  ListFilter,
  MapPin,
  Menu,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  X,
  Zap,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  fetchEarthquakes,
  getBandLabel,
  getMagnitudeBand,
  type EarthquakeEvent,
  type FeedPeriod,
  type MagnitudeBand,
} from './services/earthquakeApi'

type DateRange = 'all' | '24h' | '7d' | '30d'

const navItems = [
  { path: '/', label: 'Overview', icon: Compass },
  { path: '/monitor', label: 'Live monitor', icon: Activity },
  { path: '/analytics', label: 'Analytics', icon: BarChart3 },
  { path: '/india', label: 'India monitor', icon: MapPin },
  { path: '/history', label: 'History', icon: History },
  { path: '/learn', label: 'Learn', icon: CircleHelp },
]

const periodOptions: Array<{ value: FeedPeriod; label: string; short: string }> = [
  { value: 'hour', label: 'Past hour', short: '1H' },
  { value: 'day', label: 'Past 24 hours', short: '24H' },
  { value: 'week', label: 'Past 7 days', short: '7D' },
  { value: 'month', label: 'Past 30 days', short: '30D' },
]

function getPath() {
  const path = window.location.pathname
  return navItems.some((item) => item.path === path) ? path : '/'
}

function navigate(path: string) {
  window.history.pushState({}, '', path)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

function formatTime(timestamp: number | null, withDate = false) {
  if (!timestamp) return 'Time unavailable'
  return new Intl.DateTimeFormat('en', {
    month: withDate ? 'short' : undefined,
    day: withDate ? 'numeric' : undefined,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZoneName: 'short',
  }).format(timestamp)
}

function formatRelative(timestamp: number | null) {
  if (!timestamp) return 'time unavailable'
  const minutes = Math.max(0, Math.round((Date.now() - timestamp) / 60000))
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

function formatDepth(depth: unknown) {
  return typeof depth === 'number' && Number.isFinite(depth)
    ? `${depth.toFixed(1)} km deep`
    : 'Depth unavailable'
}

function magnitudeValue(event: EarthquakeEvent) {
  return event.magnitude === null ? '—' : event.magnitude.toFixed(1)
}

function categoryLabel(event: EarthquakeEvent) {
  const band = getMagnitudeBand(event.magnitude)
  return band === 'low' ? 'Low' : band === 'medium' ? 'Medium' : 'High'
}

function categoryClass(event: EarthquakeEvent) {
  return `band-${getMagnitudeBand(event.magnitude)}`
}

function App() {
  const [path, setPath] = useState(getPath)
  const [events, setEvents] = useState<EarthquakeEvent[]>([])
  const [period, setPeriod] = useState<FeedPeriod>('day')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<number | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [band, setBand] = useState<MagnitudeBand>('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<'newest' | 'strongest'>('newest')
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [dateRange, setDateRange] = useState<DateRange>('all')
  const [hasStaleData, setHasStaleData] = useState(false)
  const requestInFlight = useRef(false)
  const eventsRef = useRef<EarthquakeEvent[]>([])

  useEffect(() => {
    const handler = () => setPath(getPath())
    window.addEventListener('popstate', handler)
    return () => window.removeEventListener('popstate', handler)
  }, [])

  const loadEvents = useCallback(async (background = false) => {
    if (requestInFlight.current) return
    requestInFlight.current = true
    if (background) setIsRefreshing(true)
    else setIsLoading(true)
    setError(null)
    try {
      const next = await fetchEarthquakes(period)
      setEvents(next)
      eventsRef.current = next
      setLastUpdated(Date.now())
      setHasStaleData(false)
      setSelectedId((current) => current && next.some((event) => event.id === current) ? current : next[0]?.id ?? null)
    } catch (cause) {
      setHasStaleData(eventsRef.current.length > 0)
      setError(cause instanceof Error ? cause.message : 'Unable to reach the USGS earthquake feed.')
    } finally {
      requestInFlight.current = false
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [period])

  useEffect(() => {
    void loadEvents()
    const interval = window.setInterval(() => void loadEvents(true), 60000)
    return () => window.clearInterval(interval)
  }, [loadEvents])

  const visibleEvents = useMemo(() => {
    const filtered = events.filter((event) => {
      const bandMatch = band === 'all' || getMagnitudeBand(event.magnitude) === band
      const searchMatch = !query || `${event.place} ${event.title}`.toLowerCase().includes(query.toLowerCase())
      const rangeHours = dateRange === '24h' ? 24 : dateRange === '7d' ? 24 * 7 : dateRange === '30d' ? 24 * 30 : null
      const dateMatch = rangeHours === null || (event.time !== null && event.time >= Date.now() - rangeHours * 60 * 60 * 1000)
      return bandMatch && searchMatch && dateMatch
    })
    return filtered.sort((a, b) => {
      if (sort === 'strongest') return (b.magnitude ?? -1) - (a.magnitude ?? -1)
      return (b.time ?? 0) - (a.time ?? 0)
    })
  }, [band, dateRange, events, query, sort])

  const selectedEvent = events.find((event) => event.id === selectedId) ?? visibleEvents[0] ?? null
  const navigateTo = (nextPath: string) => {
    navigate(nextPath)
    setIsMobileNavOpen(false)
  }

  return (
    <div className="app-shell">
      <Sidebar path={path} onNavigate={navigateTo} isOpen={isMobileNavOpen} />
      {isMobileNavOpen && <button aria-label="Close navigation" className="mobile-nav-scrim" onClick={() => setIsMobileNavOpen(false)} />}
      <main className="app-main">
        <Topbar path={path} lastUpdated={lastUpdated} onRefresh={() => void loadEvents(true)} isRefreshing={isRefreshing} onMenu={() => setIsMobileNavOpen(true)} />
        <div className="page-wrap">
          {error && <DataNotice message={error} stale={hasStaleData} onRetry={() => void loadEvents()} />}
          {path === '/' && <Overview events={events} isLoading={isLoading} lastUpdated={lastUpdated} onExplore={() => navigateTo('/monitor')} onSelect={setSelectedId} />}
          {path === '/monitor' && <MonitorView events={events} visibleEvents={visibleEvents} selectedEvent={selectedEvent} isLoading={isLoading} period={period} setPeriod={setPeriod} band={band} setBand={setBand} query={query} setQuery={setQuery} dateRange={dateRange} setDateRange={setDateRange} sort={sort} setSort={setSort} onSelect={setSelectedId} lastUpdated={lastUpdated} onNavigate={navigateTo} />}
          {path === '/analytics' && <AnalyticsView events={events} isLoading={isLoading} period={period} setPeriod={setPeriod} />}
          {path === '/india' && <IndiaView events={events} isLoading={isLoading} onSelect={setSelectedId} onNavigate={navigateTo} />}
          {path === '/history' && <HistoryView events={events} isLoading={isLoading} onSelect={setSelectedId} period={period} setPeriod={setPeriod} />}
          {path === '/learn' && <LearnView />}
        </div>
      </main>
      {selectedEvent && path === '/' && <QuickInspector event={selectedEvent} onClose={() => setSelectedId(null)} />}
    </div>
  )
}

function Sidebar({ path, onNavigate, isOpen }: { path: string; onNavigate: (path: string) => void; isOpen: boolean }) {
  return (
    <aside className={`sidebar ${isOpen ? 'is-open' : ''}`}>
      <div className="brand-lockup" onClick={() => onNavigate('/')} role="button" tabIndex={0} onKeyDown={(event) => event.key === 'Enter' && onNavigate('/')}>
        <span className="brand-orbit"><span /></span>
        <span className="brand-name">QUAKE<span>SCOPE</span></span>
      </div>
      <div className="sidebar-label">Monitoring suite</div>
      <nav className="side-nav" aria-label="Primary navigation">
        {navItems.map(({ path: itemPath, label, icon: Icon }) => (
          <button key={itemPath} className={`side-nav-item ${path === itemPath ? 'active' : ''}`} onClick={() => onNavigate(itemPath)}>
            <Icon size={16} strokeWidth={1.8} />
            <span>{label}</span>
            {path === itemPath && <span className="nav-active-dot" />}
          </button>
        ))}
      </nav>
      <div className="sidebar-spacer" />
      <div className="system-card">
        <div className="system-card-header"><span className="status-dot live" /> System online <span className="mono">v0.9</span></div>
        <p>Informational monitoring only. Not an official emergency warning system.</p>
        <button onClick={() => onNavigate('/learn')} className="text-link">Read safety guidance <ChevronRight size={13} /></button>
      </div>
      <div className="sidebar-footer"><span>USGS / NCS reference</span><span className="mono">UTC+00:00</span></div>
    </aside>
  )
}

function Topbar({ path, lastUpdated, onRefresh, isRefreshing, onMenu }: { path: string; lastUpdated: number | null; onRefresh: () => void; isRefreshing: boolean; onMenu: () => void }) {
  const currentLabel = navItems.find((item) => item.path === path)?.label ?? 'Overview'
  return (
    <header className="topbar">
      <button className="mobile-menu-button" onClick={onMenu} aria-label="Open navigation"><Menu size={20} /></button>
      <div className="breadcrumb"><span className="eyebrow">QUAKESCOPE</span><ChevronRight size={13} /><span>{currentLabel}</span></div>
      <div className="topbar-actions">
        <div className="freshness"><span className="status-dot live" /><span>Live data</span><span className="freshness-time">{lastUpdated ? `updated ${formatRelative(lastUpdated)}` : 'connecting…'}</span></div>
        <button className="icon-button" title="Notifications"><Bell size={17} /></button>
        <button className="avatar" title="Profile">AB</button>
        <button className="refresh-button" onClick={onRefresh} disabled={isRefreshing}><RefreshCw size={14} className={isRefreshing ? 'spin' : ''} /> {isRefreshing ? 'Syncing' : 'Refresh'}</button>
      </div>
    </header>
  )
}

function DataNotice({ message, stale, onRetry }: { message: string; stale: boolean; onRetry: () => void }) {
  return <div className="data-notice"><div className="notice-icon"><Database size={17} /></div><div><strong>{stale ? 'Showing stale USGS data' : 'Live data is unavailable'}</strong><p>{message} {stale ? 'The last successful records remain visible.' : 'Nothing has been substituted.'}</p></div><button className="button secondary small" onClick={onRetry}>Retry <RefreshCw size={13} /></button></div>
}

function Overview({ events, isLoading, lastUpdated, onExplore, onSelect }: { events: EarthquakeEvent[]; isLoading: boolean; lastUpdated: number | null; onExplore: () => void; onSelect: (id: string) => void }) {
  const strong = events.filter((event) => (event.magnitude ?? 0) >= 5).sort((a, b) => (b.magnitude ?? 0) - (a.magnitude ?? 0))[0]
  const recent = events[0]
  return (
    <div className="overview-page">
      <section className="hero-grid">
        <div className="hero-copy">
          <div className="section-kicker"><span className="kicker-line" /> GLOBAL SEISMIC INTELLIGENCE</div>
          <h1>Understanding the Earth.<br /><em>One movement</em> at a time.</h1>
          <p className="hero-lede">Explore the planet’s seismic pulse through live monitoring, geographic context, and analytics grounded in the latest USGS records.</p>
          <div className="hero-actions"><button className="button primary" onClick={onExplore}>Explore live activity <ArrowUpRight size={15} /></button><button className="button ghost" onClick={() => document.getElementById('overview-signal')?.scrollIntoView({ behavior: 'smooth' })}>See the signal <ChevronRight size={15} /></button></div>
          <div className="hero-meta"><span><span className="status-dot live" /> USGS feed connected</span><span className="divider-dot" /> <span>Refreshes every 60 seconds</span></div>
        </div>
        <div className="hero-instrument"><GlobeScene events={events.slice(0, 90)} selectedId={null} onSelect={onSelect} hero /><div className="instrument-overlay instrument-top"><span>LIVE ORBITAL VIEW</span><span className="mono">LAT / LNG</span></div><div className="instrument-overlay instrument-bottom"><span className="mono">{isLoading ? 'SYNCING TELEMETRY' : `${events.length.toLocaleString()} EVENTS IN WINDOW`}</span><span>{lastUpdated ? formatTime(lastUpdated) : 'Awaiting first sync'}</span></div></div>
      </section>
      <section className="overview-signal" id="overview-signal">
        <div className="section-heading"><div><div className="section-kicker"><span className="kicker-line" /> CURRENT WINDOW</div><h2>Read the movement, not the noise.</h2></div><span className="heading-note">Latest USGS summary feed · past 24 hours</span></div>
        <div className="overview-stats">
          <StatCard label="Events detected" value={isLoading ? '—' : events.length.toLocaleString()} helper="past 24 hours" icon={<Activity size={17} />} accent="violet" />
          <StatCard label="Strongest event" value={isLoading ? '—' : strong ? `M ${magnitudeValue(strong)}` : 'None'} helper={strong?.place ?? 'No high magnitude event'} icon={<Zap size={17} />} accent="red" />
          <StatCard label="Most recent" value={isLoading ? '—' : recent ? formatRelative(recent.time) : '—'} helper={recent?.place ?? 'Awaiting records'} icon={<Clock3 size={17} />} accent="blue" />
        </div>
      </section>
      <section className="overview-lower-grid">
        <div className="panel latest-panel"><div className="panel-heading"><div><div className="eyebrow">LATEST EVENTS</div><h3>What just moved</h3></div><button className="icon-button" onClick={onExplore} title="Open live monitor"><ArrowUpRight size={16} /></button></div>{isLoading ? <SkeletonRows count={4} /> : events.slice(0, 4).map((event) => <EventRow key={event.id} event={event} onClick={() => onSelect(event.id)} />)}{!isLoading && !events.length && <EmptyState />}</div>
        <ExplanationPanel />
      </section>
    </div>
  )
}

function ExplanationPanel() {
  const [answer, setAnswer] = useState<{ title: string; text: string } | null>(null)
  const explanations = {
    magnitude: { title: 'What does magnitude mean?', text: 'Magnitude estimates the energy released at an earthquake source. It is logarithmic, so a one-point increase represents roughly 32 times more energy—not simply one unit more shaking.' },
    depth: { title: 'Explain earthquake depth', text: 'Depth is how far below the surface the earthquake began. A shallow event can produce stronger local shaking, while a deeper event may spread its motion over a wider area. Actual impact also depends on distance, geology, and building conditions.' },
    detection: { title: 'How are these events detected?', text: 'Seismometers record ground motion. Networks compare the arrival times of seismic waves at multiple stations to estimate an event’s location, depth, and magnitude before publishing the record.' },
  }
  return <div className="panel intelligence-panel"><div className="panel-heading"><div><div className="eyebrow">QUAKESCOPE INTELLIGENCE</div><h3>Context, not prediction.</h3></div><div className="intelligence-mark"><Sparkles size={17} /></div></div><p className={answer ? 'explanation-answer' : ''}>{answer?.text ?? 'Ask about earthquake magnitude, depth, or detection. These explanations are educational and do not forecast seismic activity.'}</p><div className="suggested-prompts">{Object.entries(explanations).map(([key, explanation]) => <button key={key} className={answer?.title === explanation.title ? 'active' : ''} onClick={() => setAnswer(explanation)}>{explanation.title}</button>)}</div><div className="ai-status"><span className="status-dot muted" /> Grounded educational explainer <Info size={13} /></div></div>
}

function MonitorView({ events, visibleEvents, selectedEvent, isLoading, period, setPeriod, band, setBand, query, setQuery, dateRange, setDateRange, sort, setSort, onSelect, lastUpdated, onNavigate }: { events: EarthquakeEvent[]; visibleEvents: EarthquakeEvent[]; selectedEvent: EarthquakeEvent | null; isLoading: boolean; period: FeedPeriod; setPeriod: (period: FeedPeriod) => void; band: MagnitudeBand; setBand: (band: MagnitudeBand) => void; query: string; setQuery: (query: string) => void; dateRange: DateRange; setDateRange: (range: DateRange) => void; sort: 'newest' | 'strongest'; setSort: (sort: 'newest' | 'strongest') => void; onSelect: (id: string) => void; lastUpdated: number | null; onNavigate: (path: string) => void }) {
  const low = events.filter((event) => getMagnitudeBand(event.magnitude) === 'low').length
  const medium = events.filter((event) => getMagnitudeBand(event.magnitude) === 'medium').length
  const high = events.filter((event) => getMagnitudeBand(event.magnitude) === 'high').length
  return (
    <div className="monitor-page">
      <PageIntro kicker="LIVE MONITOR" title="Global activity, in context." description="A live view of earthquake records published by the USGS. Select an event to inspect its origin, depth, and source record." actions={<><span className="data-chip"><span className="status-dot live" /> {lastUpdated ? `USGS synced ${formatRelative(lastUpdated)}` : 'Connecting to USGS'}</span></>} />
      <div className="stat-strip"><StatCard label="Total events" value={isLoading ? '—' : events.length.toLocaleString()} helper={periodOptions.find((item) => item.value === period)?.label ?? ''} icon={<Layers3 size={16} />} accent="violet" /><StatCard label="Low · < 3.0" value={isLoading ? '—' : low.toLocaleString()} helper="blue band" icon={<span className="stat-color-dot band-low" />} accent="blue" /><StatCard label="Medium · 3.0–4.9" value={isLoading ? '—' : medium.toLocaleString()} helper="yellow band" icon={<span className="stat-color-dot band-medium" />} accent="yellow" /><StatCard label="High · 5.0+" value={isLoading ? '—' : high.toLocaleString()} helper="red band" icon={<span className="stat-color-dot band-high" />} accent="red" /></div>
      <div className="filter-toolbar"><div className="period-toggle" role="tablist" aria-label="Time window">{periodOptions.map((item) => <button key={item.value} className={period === item.value ? 'active' : ''} onClick={() => setPeriod(item.value)}>{item.short}<span>{item.label}</span></button>)}</div><div className="filter-actions"><label className="search-field"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search locations" /></label><select value={band} onChange={(event) => setBand(event.target.value as MagnitudeBand)} aria-label="Magnitude filter"><option value="all">All magnitudes</option><option value="low">Low only</option><option value="medium">Medium only</option><option value="high">High only</option></select><select value={dateRange} onChange={(event) => setDateRange(event.target.value as DateRange)} aria-label="Date range filter"><option value="all">All dates in feed</option><option value="24h">Past 24 hours</option><option value="7d">Past 7 days</option><option value="30d">Past 30 days</option></select><select value={sort} onChange={(event) => setSort(event.target.value as 'newest' | 'strongest')} aria-label="Sort events"><option value="newest">Newest first</option><option value="strongest">Strongest first</option></select></div></div>
      <div className="monitor-layout"><section className="map-panel panel"><div className="panel-heading"><div><div className="eyebrow">SPATIAL OVERVIEW</div><h3>Global event field</h3></div><div className="map-tools"><span className="map-tool-label"><span className="map-tool-dot" /> {visibleEvents.length} plotted</span><button className="icon-button" title="Map layers"><SlidersHorizontal size={15} /></button></div></div><GlobeScene events={visibleEvents.slice(0, 110)} selectedId={selectedEvent?.id ?? null} onSelect={onSelect} /><div className="map-legend"><span className="eyebrow">MAGNITUDE</span><span><i className="legend-dot band-low" /> Low &lt; 3.0</span><span><i className="legend-dot band-medium" /> Medium 3.0–4.9</span><span><i className="legend-dot band-high" /> High 5.0+</span><a href="https://earthquake.usgs.gov/" target="_blank" rel="noreferrer">USGS data <ExternalLink size={12} /></a></div></section><section className="feed-panel panel"><div className="panel-heading"><div><div className="eyebrow">EVENT FEED</div><h3>{visibleEvents.length.toLocaleString()} records</h3></div><div className="feed-live"><span className="status-dot live" /> live</div></div><div className="feed-list">{isLoading ? <SkeletonRows count={7} /> : visibleEvents.slice(0, 26).map((event) => <EventRow key={event.id} event={event} selected={event.id === selectedEvent?.id} onClick={() => onSelect(event.id)} />)}{!isLoading && !visibleEvents.length && <EmptyState />}</div><div className="feed-footer"><span>Showing {Math.min(visibleEvents.length, 26)} of {visibleEvents.length}</span><button className="text-link" onClick={() => onNavigate('/history')}>Open history <ChevronRight size={13} /></button></div></section></div>
      {selectedEvent && <EventDetails event={selectedEvent} onClose={() => onSelect('')} />}
    </div>
  )
}

function AnalyticsView({ events, isLoading, period, setPeriod }: { events: EarthquakeEvent[]; isLoading: boolean; period: FeedPeriod; setPeriod: (period: FeedPeriod) => void }) {
  const timeline = useMemo(() => buildTimeline(events), [events])
  const distribution = useMemo(() => ['low', 'medium', 'high'].map((band) => ({ name: band === 'low' ? 'Low' : band === 'medium' ? 'Medium' : 'High', count: events.filter((event) => getMagnitudeBand(event.magnitude) === band).length, band })), [events])
  const depth = useMemo(() => buildDepthBins(events), [events])
  return <div className="analytics-page"><PageIntro kicker="SEISMIC ANALYTICS" title="See the pattern without overreading it." description="Charts are derived from the selected USGS feed window. They describe the records received; they do not predict future seismic activity." actions={<div className="period-pills">{periodOptions.map((item) => <button key={item.value} className={period === item.value ? 'active' : ''} onClick={() => setPeriod(item.value)}>{item.label}</button>)}</div>} /><div className="analytics-grid"><ChartPanel title="Frequency over time" eyebrow="EVENTS / UTC" className="wide"><ResponsiveContainer width="100%" height={260}><LineChart data={timeline} margin={{ top: 12, right: 12, left: -20, bottom: 0 }}><CartesianGrid stroke="#26364c" strokeDasharray="2 4" vertical={false} /><XAxis dataKey="label" stroke="#68788d" tickLine={false} axisLine={false} fontSize={11} /><YAxis stroke="#68788d" tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} /><Tooltip contentStyle={{ background: '#111b2b', border: '1px solid #26364c', borderRadius: 8, color: '#f4f6fa' }} /><Line type="monotone" dataKey="events" stroke="#7c8cff" strokeWidth={2.5} dot={false} /></LineChart></ResponsiveContainer></ChartPanel><ChartPanel title="Magnitude distribution" eyebrow="RECORDS / BAND"><ResponsiveContainer width="100%" height={260}><BarChart data={distribution} margin={{ top: 12, right: 8, left: -20, bottom: 0 }}><CartesianGrid stroke="#26364c" strokeDasharray="2 4" vertical={false} /><XAxis dataKey="name" stroke="#68788d" tickLine={false} axisLine={false} fontSize={11} /><YAxis stroke="#68788d" tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} /><Tooltip contentStyle={{ background: '#111b2b', border: '1px solid #26364c', borderRadius: 8, color: '#f4f6fa' }} /><Bar dataKey="count" radius={[4, 4, 0, 0]} fill="#3d9bff" /></BarChart></ResponsiveContainer></ChartPanel><ChartPanel title="Depth profile" eyebrow="DEPTH / KM"><ResponsiveContainer width="100%" height={260}><BarChart data={depth} margin={{ top: 12, right: 8, left: -20, bottom: 0 }}><CartesianGrid stroke="#26364c" strokeDasharray="2 4" vertical={false} /><XAxis dataKey="label" stroke="#68788d" tickLine={false} axisLine={false} fontSize={11} /><YAxis stroke="#68788d" tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} /><Tooltip contentStyle={{ background: '#111b2b', border: '1px solid #26364c', borderRadius: 8, color: '#f4f6fa' }} /><Bar dataKey="count" radius={[4, 4, 0, 0]} fill="#ffc247" /></BarChart></ResponsiveContainer></ChartPanel><div className="analysis-note"><div className="note-mark"><ShieldCheck size={19} /></div><div><div className="eyebrow">READING THE DATA</div><h3>Observed, not forecast.</h3><p>Frequency changes in a feed window can reflect the distribution and reporting behavior of the catalog. QuakeScope does not infer risk or forecast earthquakes from these charts.</p><a href="https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php" target="_blank" rel="noreferrer">USGS feed documentation <ExternalLink size={13} /></a></div></div></div>{isLoading && <div className="loading-overlay"><RefreshCw className="spin" size={18} /> Building charts from the live feed…</div>}</div>
}

function IndiaView({ events, isLoading, onSelect, onNavigate }: { events: EarthquakeEvent[]; isLoading: boolean; onSelect: (id: string) => void; onNavigate: (path: string) => void }) {
  const indiaEvents = events.filter((event) => event.lat >= 6 && event.lat <= 37 && event.lng >= 68 && event.lng <= 98)
  const strongest = indiaEvents.slice().sort((a, b) => (b.magnitude ?? -1) - (a.magnitude ?? -1))[0]
  return <div className="india-page"><PageIntro kicker="INDIA SEISMIC OBSERVATORY" title="A closer read on the subcontinent." description="This regional view uses verified USGS records inside an India bounding region. For official Indian reporting, always consult the National Centre for Seismology." actions={<a className="button secondary" href="https://seismo.gov.in/" target="_blank" rel="noreferrer">Open NCS <ExternalLink size={14} /></a>} /><div className="india-layout"><section className="panel india-map-panel"><div className="panel-heading"><div><div className="eyebrow">REGIONAL FIELD</div><h3>India and surrounding plates</h3></div><span className="data-chip">USGS area filter</span></div><GlobeScene events={indiaEvents.slice(0, 70)} selectedId={null} onSelect={onSelect} regional /><div className="map-legend"><span className="eyebrow">IN SCOPE</span><span>{indiaEvents.length} records</span><span><i className="legend-dot band-high" /> High magnitude markers</span></div></section><section className="india-side"><div className="panel region-card"><div className="eyebrow">REGIONAL SNAPSHOT</div><div className="region-number">{isLoading ? '—' : indiaEvents.length}</div><p>USGS records in the selected global window.</p><div className="region-rule" /><div className="region-stat"><span>Strongest in scope</span><strong>{strongest ? `M ${magnitudeValue(strongest)}` : '—'}</strong></div><div className="region-stat"><span>Reference authority</span><strong>NCS</strong></div></div><div className="panel ncs-card"><div className="ncs-mark"><MapPin size={17} /></div><div><div className="eyebrow">OFFICIAL REFERENCE</div><h3>National Centre for Seismology</h3><p>QuakeScope uses USGS for this regional fallback. NCS is the authoritative Indian source for local reporting and advisories.</p><a className="text-link" href="https://riseq.seismo.gov.in/riseq/earthquake/recent_earthquake" target="_blank" rel="noreferrer">Recent earthquake reports <ExternalLink size={13} /></a></div></div></section></div><section className="panel india-feed"><div className="panel-heading"><div><div className="eyebrow">RECENT REGIONAL RECORDS</div><h3>Latest India-area events</h3></div><button className="text-link" onClick={() => onNavigate('/monitor')}>Global monitor <ChevronRight size={13} /></button></div>{indiaEvents.slice(0, 6).map((event) => <EventRow key={event.id} event={event} onClick={() => onSelect(event.id)} />)}{!isLoading && !indiaEvents.length && <EmptyState label="No India-area records in this window" />}</section></div>
}

function HistoryView({ events, isLoading, onSelect, period, setPeriod }: { events: EarthquakeEvent[]; isLoading: boolean; onSelect: (id: string) => void; period: FeedPeriod; setPeriod: (period: FeedPeriod) => void }) {
  const sorted = events.slice().sort((a, b) => (b.magnitude ?? -1) - (a.magnitude ?? -1))
  return <div className="history-page"><PageIntro kicker="EARTHQUAKE HISTORY" title="Trace the catalogue." description="Explore the current USGS summary windows as a readable event table. For deep custom date ranges, use the original USGS Earthquake Catalog query service." actions={<div className="period-pills">{periodOptions.map((item) => <button key={item.value} className={period === item.value ? 'active' : ''} onClick={() => setPeriod(item.value)}>{item.label}</button>)}</div>} /><section className="panel history-table-panel"><div className="table-toolbar"><div className="eyebrow">{isLoading ? 'LOADING RECORDS' : `${events.length.toLocaleString()} RECORDS · SORTED BY MAGNITUDE`}</div><a className="text-link" href="https://earthquake.usgs.gov/fdsnws/event/1/" target="_blank" rel="noreferrer">USGS catalog API <ExternalLink size={13} /></a></div><div className="history-table-wrap"><table><thead><tr><th>Magnitude</th><th>Location</th><th>Depth</th><th>Origin time</th><th>Source</th><th /></tr></thead><tbody>{isLoading ? <tr><td colSpan={6}><div className="table-loading"><RefreshCw className="spin" size={16} /> Syncing USGS records</div></td></tr> : sorted.slice(0, 70).map((event) => <tr key={event.id} onClick={() => onSelect(event.id)}><td><span className={`magnitude-badge ${categoryClass(event)}`}>M {magnitudeValue(event)}</span></td><td className="location-cell">{event.place}</td><td>{formatDepth(event.depth)}</td><td className="mono">{formatTime(event.time, true)}</td><td><span className="source-label"><span className="source-dot" /> USGS</span></td><td><ChevronRight size={15} className="table-chevron" /></td></tr>)}</tbody></table></div></section></div>
}

function LearnView() {
  const cards = [{ title: 'Magnitude', text: 'Magnitude describes the size of an earthquake at its source. The QuakeScope interface groups records into low, medium, and high bands for exploration; these are not universal danger classifications.', icon: Activity }, { title: 'Depth', text: 'Depth is the distance below Earth’s surface where the event originated. The same magnitude can feel different depending on depth, geology, distance, and local conditions.', icon: Layers3 }, { title: 'Detection', text: 'Seismometers measure ground motion. Networks compare arrival times of seismic waves to locate an event and estimate its size.', icon: Target }, { title: 'Aftershocks', text: 'Aftershocks are smaller earthquakes that follow a larger event in the same region. Their timing and size vary, and they cannot be predicted precisely.', icon: Zap }]
  return <div className="learn-page"><PageIntro kicker="FIELD NOTES" title="A calmer way to understand seismic signals." description="QuakeScope is an informational lens on published earthquake records. This primer is educational, not a substitute for local emergency guidance." actions={<a className="button secondary" href="https://www.ready.gov/earthquakes" target="_blank" rel="noreferrer">Preparedness guide <ExternalLink size={14} /></a>} /><div className="learn-grid">{cards.map(({ title, text, icon: Icon }) => <article className="panel learn-card" key={title}><div className="learn-card-icon"><Icon size={18} /></div><div className="eyebrow">FIELD NOTE</div><h3>{title}</h3><p>{text}</p></article>)}</div><section className="panel preparedness"><div><div className="eyebrow">PRACTICAL PREPAREDNESS</div><h2>Drop. Cover. Hold On.</h2><p>During an earthquake, move away from windows and heavy objects. Drop to your hands and knees, cover your head and neck, and hold on to sturdy shelter. Follow official local guidance for your area.</p></div><div className="prep-steps"><span><b>01</b> Drop</span><span><b>02</b> Cover</span><span><b>03</b> Hold on</span></div></section></div>
}

function PageIntro({ kicker, title, description, actions }: { kicker: string; title: string; description: string; actions?: ReactNode }) {
  return <section className="page-intro"><div><div className="section-kicker"><span className="kicker-line" /> {kicker}</div><h1>{title}</h1><p>{description}</p></div>{actions && <div className="page-intro-actions">{actions}</div>}</section>
}

function StatCard({ label, value, helper, icon, accent }: { label: string; value: string; helper: string; icon: ReactNode; accent: string }) {
  return <div className={`stat-card accent-${accent}`}><div className="stat-card-top"><span>{label}</span><span className="stat-icon">{icon}</span></div><strong>{value}</strong><small>{helper}</small></div>
}

function GlobeScene({ events, selectedId, onSelect, hero = false, regional = false }: { events: EarthquakeEvent[]; selectedId: string | null; onSelect: (id: string) => void; hero?: boolean; regional?: boolean }) {
  const surfaceEvents = regional ? events.map((event) => ({ ...event, lat: (event.lat - 21) * 1.5, lng: (event.lng - 83) * 1.8 })) : events
  const [focusedId, setFocusedId] = useState<string | null>(selectedId || null)
  const [showDetailedMap, setShowDetailedMap] = useState(true)
  const [rotation, setRotation] = useState({ x: 0, y: 0 })
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [pointer, setPointer] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [manualZoom, setManualZoom] = useState(regional ? 1.7 : 1)
  const dragStart = useRef<{ x: number; y: number; rotation: { x: number; y: number }; pan: { x: number; y: number } } | null>(null)
  const initialSelection = useRef<string | null>(selectedId)
  useEffect(() => {
    if (initialSelection.current === null && selectedId) {
      initialSelection.current = selectedId
      return
    }
    if (selectedId !== initialSelection.current) setFocusedId(selectedId || null)
    initialSelection.current = selectedId
  }, [selectedId])
  const focusedEvent = surfaceEvents.find((event) => event.id === focusedId)
  const focusX = focusedEvent ? Math.min(96, Math.max(4, ((focusedEvent.lng + 180) / 360) * 100)) : 50
  const focusY = focusedEvent ? Math.min(91, Math.max(9, ((90 - focusedEvent.lat) / 180) * 100)) : 50
  const tiltX = Math.max(-9, Math.min(9, rotation.x - pointer.y * 4))
  const tiltY = Math.max(-9, Math.min(9, rotation.y + pointer.x * 4))
  const globeStyle = {
    '--focus-dx': `${focusedEvent ? (50 - focusX) * 1.55 : 0}%`,
    '--focus-dy': `${focusedEvent ? (50 - focusY) * 1.55 : 0}%`,
    '--flat-focus-dx': `${focusedEvent ? (50 - focusX) * 0.7 : 0}%`,
    '--flat-focus-dy': `${focusedEvent ? (50 - focusY) * 0.7 : 0}%`,
    '--flat-pan-x': `${pan.x}px`,
    '--flat-pan-y': `${pan.y}px`,
    '--focus-scale': `${(focusedEvent ? 1.55 : 1) * manualZoom}`,
    '--rotate-x': `${tiltX}deg`,
    '--rotate-y': `${tiltY}deg`,
    '--cursor-dx': `${pointer.x * 12}px`,
    '--cursor-dy': `${pointer.y * 8}px`,
  } as CSSProperties
  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect()
    setPointer({ x: (event.clientX - (bounds.left + bounds.width / 2)) / (bounds.width / 2), y: (event.clientY - (bounds.top + bounds.height / 2)) / (bounds.height / 2) })
    if (!dragStart.current) return
    setRotation({ x: dragStart.current.rotation.x + (event.clientY - dragStart.current.y) * 0.35, y: dragStart.current.rotation.y + (event.clientX - dragStart.current.x) * 0.35 })
    setPan({ x: dragStart.current.pan.x + event.clientX - dragStart.current.x, y: dragStart.current.pan.y + event.clientY - dragStart.current.y })
  }
  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    if ((event.target as HTMLElement).closest('button, a')) return
    if (manualZoom <= 1 && !focusedEvent) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragStart.current = { x: event.clientX, y: event.clientY, rotation, pan }
    setIsDragging(true)
  }
  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    dragStart.current = null
    setIsDragging(false)
  }
  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
    const step = event.deltaY > 0 ? -0.12 : 0.12
    setManualZoom((current) => Math.max(1, Math.min(3, Number((current + step).toFixed(2)))))
  }
  const changeZoom = (delta: number) => {
    setManualZoom((current) => {
      const next = Math.max(1, Math.min(3, Number((current + delta).toFixed(2))))
      if (next === 1) setPan({ x: 0, y: 0 })
      return next
    })
  }
  const selectEvent = (id: string) => { setFocusedId(id); onSelect(id) }
  return <div className={`globe-scene flat-map ${!showDetailedMap ? 'original-map' : ''} ${hero ? 'hero-globe' : ''} ${regional ? 'regional-globe' : ''} ${isDragging ? 'is-dragging' : ''}`} onPointerMove={handlePointerMove} onPointerDown={handlePointerDown} onPointerUp={handlePointerUp} onPointerCancel={handlePointerUp} onWheel={handleWheel} onPointerLeave={() => !isDragging && setPointer({ x: 0, y: 0 })}><div className="globe-horizon" /><div className="globe-shell" aria-label={showDetailedMap ? 'Detailed world map with earthquake markers' : 'Original QuakeScope map with earthquake markers'} style={globeStyle}><div className="globe-grid grid-a" /><div className="globe-grid grid-b" /><div className="globe-equator" />{surfaceEvents.map((event) => { const x = Math.min(96, Math.max(4, ((event.lng + 180) / 360) * 100)); const y = Math.min(91, Math.max(9, ((90 - event.lat) / 180) * 100)); const size = Math.min(22, Math.max(6, 5 + (event.magnitude ?? 1) * 2)); const style = { left: `${x}%`, top: `${y}%`, width: `${size}px`, height: `${size}px` } as CSSProperties; return <button key={event.id} aria-label={`Magnitude ${magnitudeValue(event)} at ${event.place}`} className={`event-marker ${categoryClass(event)} ${event.id === selectedId ? 'selected' : ''}`} style={style} onClick={() => selectEvent(event.id)}><span /></button> })}</div><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="globe-crosshair"><span /><span /></div><div className="globe-coordinates mono"><span>90°N</span><span>EQ</span><span>90°S</span></div><div className="globe-label label-left mono">LONGITUDE FIELD</div><div className="globe-label label-right mono">{regional ? 'INDIA / 21.0°N' : 'EARTH / 01'}</div><div className="map-zoom-controls" aria-label="Map zoom controls"><button type="button" aria-label="Zoom in" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); changeZoom(0.2) }}>+</button><span className="map-zoom-level mono">{manualZoom.toFixed(1)}×</span><button type="button" aria-label="Zoom out" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); changeZoom(-0.2) }}>−</button></div><button className="map-visibility-toggle" type="button" aria-pressed={!showDetailedMap} onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); setShowDetailedMap((visible) => !visible) }}>{showDetailedMap ? 'Hide map' : 'Show map'}</button>{focusedEvent && <button className="globe-reset" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); setFocusedId(null); setManualZoom(regional ? 1.7 : 1); setPan({ x: 0, y: 0 }) }}><Target size={12} /> Reset view</button>}</div>
}

function EventRow({ event, selected = false, onClick }: { event: EarthquakeEvent; selected?: boolean; onClick: () => void }) {
  return <button className={`event-row ${selected ? 'selected' : ''}`} onClick={onClick}><span className={`magnitude-badge ${categoryClass(event)}`}>M {magnitudeValue(event)}</span><span className="event-row-main"><strong>{event.place.replace(/^\w+ of /, '')}</strong><small>{formatDepth(event.depth)} <span>·</span> {formatRelative(event.time)}</small></span><span className="event-row-arrow"><ChevronRight size={15} /></span></button>
}

function EventDetails({ event, onClose }: { event: EarthquakeEvent; onClose: () => void }) {
  return <section className="event-details panel"><div className="details-heading"><div><div className="eyebrow">SELECTED EVENT · {event.source}</div><h2>Magnitude {magnitudeValue(event)}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close event details"><X size={17} /></button></div><div className="details-location"><MapPin size={16} /><span>{event.place}</span></div><div className="details-grid"><div><span>Origin time</span><strong>{formatTime(event.time, true)}</strong></div><div><span>Depth</span><strong>{formatDepth(event.depth)}</strong></div><div><span>Coordinates</span><strong className="mono">{event.lat.toFixed(3)}°, {event.lng.toFixed(3)}°</strong></div><div><span>Record status</span><strong>{event.status ?? 'Not supplied'}</strong></div></div><EarthquakeBrief event={event} /><div className="details-actions"><a className="button secondary" href={event.url} target="_blank" rel="noreferrer">Open official record <ExternalLink size={14} /></a></div><div className="details-disclaimer"><Info size={14} /> USGS supplies the origin record. Casualties, damage, street-level detail, and government response require confirmation from local authorities.</div></section>
}

function EarthquakeBrief({ event }: { event: EarthquakeEvent }) {
  return <div className="earthquake-brief"><div className="eyebrow">EARTHQUAKE BRIEF</div><p><strong>What was recorded:</strong> USGS recorded a magnitude {magnitudeValue(event)} event at {event.place}, at {formatTime(event.time, true)}. The recorded depth is {formatDepth(event.depth).toLowerCase()}.</p><div className="brief-grid"><div><span>Street-level location</span><strong>Not supplied by USGS</strong></div><div><span>Casualties</span><strong>Not reported in this feed</strong></div><div><span>Public-property damage</span><strong>Not reported in this feed</strong></div><div><span>Government response</span><strong>Check local authority updates</strong></div></div><p className="brief-note">This dashboard reports the verified seismic record only. Absence of a USGS report does not confirm that no damage or injuries occurred.</p></div>
}

function QuickInspector({ event, onClose }: { event: EarthquakeEvent; onClose: () => void }) {
  return <div className="quick-inspector"><div className="eyebrow">LATEST SIGNAL</div><button className="quick-close" onClick={onClose} aria-label="Close latest signal"><X size={14} /></button><div className="quick-main"><span className={`magnitude-badge large ${categoryClass(event)}`}>M {magnitudeValue(event)}</span><div><strong>{event.place}</strong><small>{formatRelative(event.time)} · {formatDepth(event.depth)}</small></div></div><a href={event.url} target="_blank" rel="noreferrer">View USGS record <ExternalLink size={12} /></a></div>
}

function ChartPanel({ title, eyebrow, children, className = '' }: { title: string; eyebrow: string; children: ReactNode; className?: string }) {
  return <section className={`panel chart-panel ${className}`}><div className="panel-heading"><div><div className="eyebrow">{eyebrow}</div><h3>{title}</h3></div><BarChart3 size={17} className="panel-muted-icon" /></div>{children}</section>
}

function SkeletonRows({ count }: { count: number }) {
  return <div className="skeleton-list">{Array.from({ length: count }).map((_, index) => <div className="skeleton-row" key={index}><span /><div><b /><i /></div></div>)}</div>
}

function EmptyState({ label = 'No records match this view' }: { label?: string }) {
  return <div className="empty-state"><ListFilter size={17} /><span>{label}</span></div>
}

function buildTimeline(events: EarthquakeEvent[]) {
  const buckets = new Map<string, number>()
  events.forEach((event) => { if (!event.time) return; const date = new Date(event.time); const label = `${date.getUTCHours().toString().padStart(2, '0')}:00`; buckets.set(label, (buckets.get(label) ?? 0) + 1) })
  return Array.from(buckets.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([label, count]) => ({ label, events: count }))
}

function buildDepthBins(events: EarthquakeEvent[]) {
  const ranges = [{ label: '0–10', min: 0, max: 10 }, { label: '10–30', min: 10, max: 30 }, { label: '30–70', min: 30, max: 70 }, { label: '70–150', min: 70, max: 150 }, { label: '150+', min: 150, max: Infinity }]
  return ranges.map((range) => ({ label: range.label, count: events.filter((event) => event.depth !== null && event.depth >= range.min && event.depth < range.max).length }))
}

export default App
