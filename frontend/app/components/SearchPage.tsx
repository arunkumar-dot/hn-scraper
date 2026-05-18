'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000'

interface Result {
  id: number
  title: string
  url: string
  by: string
  time: string | null
  score: number
  rank: number
}

interface Stats {
  storedItems: number
  queue: { waiting: number; active: number; completed: number; failed: number }
}

function fmt(n: number) {
  return n.toLocaleString()
}

function pad(i: number) {
  return String(i + 1).padStart(2, '0')
}

function ExternalLinkIcon({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  )
}

export default function SearchPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialQuery = searchParams.get('q') ?? ''

  const [input, setInput] = useState(initialQuery)
  const [results, setResults] = useState<Result[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [selectedIdx, setSelectedIdx] = useState(-1)

  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch(`${API}/stats`)
      .then(r => r.json())
      .then(setStats)
      .catch(() => {})
  }, [])

  const doSearch = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([])
      setSearched(false)
      return
    }
    setLoading(true)
    setSearched(true)
    setSelectedIdx(-1)
    try {
      const res = await fetch(`${API}/search?q=${encodeURIComponent(q.trim())}`)
      const data = await res.json()
      setResults(Array.isArray(data) ? data : [])
    } catch {
      setResults([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (initialQuery) doSearch(initialQuery)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // "/" global shortcut to focus input
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      const inEditable = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable
      if (e.key === '/' && !inEditable) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  // Arrow/Enter/Esc key nav on results (when input not focused)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (document.activeElement === inputRef.current) return

      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIdx(i => Math.min(i + 1, results.length - 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIdx(i => {
          if (i <= 0) {
            inputRef.current?.focus()
            return -1
          }
          return i - 1
        })
      } else if (e.key === 'Enter') {
        const r = results[selectedIdx]
        if (r) window.open(r.url || `https://news.ycombinator.com/item?id=${r.id}`, '_blank')
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [results, selectedIdx])

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault()
    const q = input.trim()
    if (!q) return
    router.replace(`/?q=${encodeURIComponent(q)}`)
    doSearch(q)
  }

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSubmit()
    } else if (e.key === 'Escape') {
      setInput('')
      setResults([])
      setSearched(false)
      router.replace('/')
    } else if (e.key === 'ArrowDown' && results.length > 0) {
      e.preventDefault()
      inputRef.current?.blur()
      setSelectedIdx(0)
    }
  }

  const storedItems = stats?.storedItems ?? 0

  return (
    <div suppressHydrationWarning style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#0a0a0a', color: '#fff', fontFamily: 'var(--font-mono, monospace)', fontSize: '14px' }}>

      {/* ── NAV ── */}
      <header className="nav-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ color: '#FF6600', fontSize: '8px', lineHeight: 1 }} className="live-dot">●</span>
          <span style={{ color: '#FF6600', fontWeight: 600, letterSpacing: '-0.02em' }}>Hacker News Search</span>
          <span style={{ color: '#333' }}>·</span>
          <span style={{ color: '#555', fontSize: '12px' }}>full-text index over hacker news</span>
        </div>
        <div className="nav-meta" style={{ display: 'flex', alignItems: 'center', gap: '20px', fontSize: '12px', color: '#555' }}>
          <span>docs <span style={{ color: '#888' }}>{storedItems ? fmt(storedItems) : '--'}</span></span>
          <span>p50 <span style={{ color: '#888' }}>--ms</span></span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ color: '#00ff41', fontSize: '7px' }} className="live-dot">●</span>
            <span style={{ color: '#00ff41' }}>live</span>
          </span>
        </div>
      </header>

      {/* ── MAIN ── */}
      <main style={{ flex: 1, padding: '0 24px 64px', maxWidth: '1100px', width: '100%', margin: '0 auto' }}>

        {/* Breadcrumb */}
        <div style={{ padding: '10px 0 20px', fontSize: '11px', color: '#444', letterSpacing: '0.02em' }}>
          search / full-text search over{' '}
          <span style={{ color: '#555' }}>{storedItems ? fmt(storedItems) : '--'}</span> stories
        </div>

        {/* Search form */}
        <form
          onSubmit={handleSubmit}
          className="search-border-focus"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            paddingBottom: '14px',
            marginBottom: '4px',
          }}
        >
          <SearchIcon />
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="ask anything..."
            autoFocus
            autoComplete="off"
            spellCheck={false}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: '#fff',
              fontSize: '26px',
              fontFamily: 'inherit',
              fontWeight: 300,
              letterSpacing: '-0.02em',
            }}
          />
          <button type="submit" className="submit-btn" title="Search (Enter)">↵</button>
        </form>

        {/* States */}
        {!searched && !loading && (
          <p style={{ color: '#3a3a3a', fontSize: '13px', margin: '20px 0 0', letterSpacing: '0.02em' }}>
            type to search hacker news stories
          </p>
        )}

        {loading && (
          <p style={{ color: '#555', fontSize: '13px', margin: '20px 0 0' }}>
            searching<span style={{ animation: 'blink 1s step-end infinite', display: 'inline-block' }}>_</span>
          </p>
        )}

        {!loading && searched && results.length === 0 && (
          <p style={{ color: '#3a3a3a', fontSize: '13px', margin: '20px 0 0' }}>
            no results
          </p>
        )}

        {/* Results */}
        {!loading && results.length > 0 && (
          <div style={{ marginTop: '8px' }}>
            {results.map((r, i) => (
              <div
                key={r.id}
                className="result-row"
                style={{
                  animationDelay: `${i * 25}ms`,
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: '14px',
                  padding: '11px 8px',
                  borderBottom: '1px solid #141414',
                  background: selectedIdx === i ? '#0e0e0e' : 'transparent',
                  cursor: 'pointer',
                  transition: 'background 0.08s',
                }}
                onClick={() => {
                  window.open(r.url || `https://news.ycombinator.com/item?id=${r.id}`, '_blank')
                }}
                onMouseEnter={() => setSelectedIdx(i)}
                onMouseLeave={() => setSelectedIdx(-1)}
              >
                {/* Row index */}
                <span style={{
                  flexShrink: 0,
                  width: '22px',
                  fontSize: '11px',
                  fontWeight: 300,
                  color: selectedIdx === i ? '#FF6600' : '#333',
                  transition: 'color 0.08s',
                  userSelect: 'none',
                }}>
                  {pad(i)}
                </span>

                {/* Title */}
                <a
                  className="result-title-link"
                  href={r.url || `https://news.ycombinator.com/item?id=${r.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ flex: 1, fontSize: '14px', lineHeight: 1.5, fontWeight: 400 }}
                  onClick={e => e.stopPropagation()}
                >
                  {!r.url && (
                    <span style={{ color: '#FF6600', fontSize: '11px', fontWeight: 500, marginRight: '6px', opacity: 0.8 }}>[Ask HN]</span>
                  )}
                  {r.title}
                </a>

                {/* Meta */}
                <div style={{
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  color: '#555',
                  fontSize: '12px',
                  fontWeight: 300,
                }}>
                  <span>by <span style={{ color: '#666' }}>{r.by}</span> · <span style={{ color: '#666' }}>{r.score}</span> pts{(() => { const y = r.time ? new Date(r.time).getFullYear() : null; return y && !isNaN(y) ? <> · <span style={{ color: '#444' }}>{y}</span></> : null })()} </span>
                  <a
                    href={`https://news.ycombinator.com/item?id=${r.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={e => e.stopPropagation()}
                    style={{ color: '#666', fontSize: '11px', textDecoration: 'none', transition: 'color 0.1s' }}
                    onMouseEnter={e => (e.currentTarget.style.color = '#FF6600')}
                    onMouseLeave={e => (e.currentTarget.style.color = '#666')}
                  >
                    discuss
                  </a>
                </div>
              </div>
            ))}

            {/* Stats panel */}
            <div className="stats-grid">
              {([
                ['DOCUMENTS', storedItems ? fmt(storedItems) : '--'],
                ['INDEX', 'GIN'],
                ['ENGINE', 'Postgres FTS'],
                ['LAST SYNC', 'live'],
                ['P50', '--ms'],
                ['UPTIME', 'live'],
              ] as [string, string][]).map(([label, value]) => (
                <div key={label} className="stats-cell">
                  <div style={{ color: '#3a3a3a', fontSize: '10px', letterSpacing: '0.08em', marginBottom: '5px' }}>
                    {label}
                  </div>
                  <div style={{ color: '#888', fontSize: '13px', fontWeight: 400 }}>
                    {value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* ── BOTTOM BAR ── */}
      <footer className="bottom-bar">
        <div style={{ fontSize: '11px', color: '#2a2a2a', letterSpacing: '0.02em', minWidth: '220px' }}>
          Hacker News Search v1.0.0 · postgres fts · gin index
        </div>
        <div style={{ display: 'flex', gap: '20px', fontSize: '11px' }}>
          {[['/', 'focus'], ['↵', 'open'], ['↑↓', 'nav'], ['esc', 'clear']].map(([key, label]) => (
            <span key={key} style={{ color: '#444' }}>
              <span className="kbd">{key}</span>
              <span style={{ color: '#333', marginLeft: '4px' }}>{label}</span>
            </span>
          ))}
        </div>
        <div style={{ minWidth: '220px' }} />
      </footer>
    </div>
  )
}
