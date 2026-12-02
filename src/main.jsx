import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { categories, moods, prompt, readEntries, saveEntries } from './journal.js'
import '@fontsource-variable/dm-sans/wght.css'
import './styles.css'

const paths = {
  search: 'M21 21l-4.4-4.4M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  menu: 'M3 5h18M3 12h18M3 19h18',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4',
  layout: 'M5 4h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM5 19h14M8 22h8',
  down: 'm7 10 5 5 5-5',
}
const sections = ['Me', 'Logs', 'Goals', 'Fits', 'Club']
const dateFormat = new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' })
const monthFormat = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const shortMonth = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' })

function Icon({ name }) {
  return <svg width="22" height="22" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
}

function Art({ name }) {
  return <img className={'art art-' + name.toLowerCase()} src={import.meta.env.BASE_URL + 'art/' + name.toLowerCase() + '.png'} alt="" />
}

function DateBadge({ date, featured }) {
  return <time className={featured ? 'date featured' : 'date'} dateTime={date}><span>{dateFormat.format(new Date(date))}</span><strong>{Number(date.slice(-2))}</strong></time>
}

function EntryCard({ entry, onOpen }) {
  return <button className="entry surface" onClick={onOpen}>
    <span className="flex items-center justify-between gap-2">
      <DateBadge date={entry.date} featured={entry.featured} />
      {entry.kind && !entry.featured && <span className="entry-kind">{entry.kind === 'Morning' && '🌤️ '}{entry.kind}</span>}
    </span>
    <span className={entry.featured ? 'entry-text prompt' : 'entry-text'}>{entry.text}</span>
    {(!entry.featured && (entry.tags.length > 0 || entry.mood)) &&
      <span className="flex items-center justify-between gap-2">
        <span className="tags">{entry.tags.map(tag => '#' + tag).join(' ')}</span>
        {entry.mood && <span className="mood">{moods[entry.mood]} {entry.mood}</span>}
      </span>}
  </button>
}

function JournalDialog({ panel, onClose, onSave }) {
  const dialog = useRef(null)
  const [error, setError] = useState('')
  useEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])
  const entry = panel.entry
  return <dialog ref={dialog} aria-labelledby="journal-dialog-title" onCancel={onClose} onClick={event => {
    if (event.target === event.currentTarget) onClose()
  }}>
    <section>
      <div className="flex items-start justify-between gap-4">
        <h2 id="journal-dialog-title">{panel.title}</h2>
        <button type="button" className="dialog-close" aria-label="Close" onClick={onClose}>×</button>
      </div>
      {entry ? <form onSubmit={event => {
        event.preventDefault()
        const values = new FormData(event.currentTarget)
        const text = values.get('text').trim()
        if (!text) return setError('Write something before saving.')
        const tags = values.get('tags').split(/[\s,]+/).map(tag => tag.replace(/^#+/, '')).filter(Boolean)
        if (!onSave({ ...entry, text, tags: [...new Set(tags)], mood: values.get('mood'), featured: false })) {
          setError('This browser could not save the entry. Please try again.')
        }
      }}>
        <div className="form-field"><label htmlFor="entry-text">Entry</label><textarea id="entry-text" name="text" rows="5" defaultValue={entry.featured ? '' : entry.text} required autoFocus /></div>
        <div className="form-field"><label htmlFor="entry-tags">Tags</label><input id="entry-tags" name="tags" defaultValue={entry.tags.join(', ')} placeholder="e.g. night, friends" /></div>
        <div className="form-field"><label htmlFor="entry-mood">Mood</label><select id="entry-mood" name="mood" defaultValue={entry.mood}><option value="">Choose a mood</option>{Object.keys(moods).map(mood => <option key={mood}>{mood}</option>)}</select></div>
        {error && <p role="alert">{error}</p>}
        <button className="save" type="submit">Save entry</button>
      </form> : panel.message ? <p>{panel.message}</p> : <div className="menu-list">{sections.map(item =>
        <button key={item} onClick={() => panel.onSection(item)}>{item}</button>
      )}</div>}
    </section>
  </dialog>
}

function App() {
  const [entries, setEntries] = useState(readEntries)
  const [month, setMonth] = useState('2026-11')
  const [query, setQuery] = useState('')
  const [compact, setCompact] = useState(false)
  const [dark, setDark] = useState(false)
  const [panel, setPanel] = useState(null)
  const dailyPrompt = { id: 'daily-prompt', date: '2026-11-27', kind: '', text: prompt, tags: [], mood: '', featured: true }
  const rows = entries.some(entry => entry.id === dailyPrompt.id) ? entries : [...entries, dailyPrompt]
  const months = [...new Set([month, '2026-10', ...rows.map(entry => entry.date.slice(0, 7))])].sort().reverse()
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const visible = rows.filter(entry => {
    const searchable = [entry.text, entry.kind, entry.mood, ...entry.tags.map(tag => '#' + tag)].join(' ').toLowerCase()
    return entry.date.startsWith(month) && words.every(word => searchable.includes(word))
  }).sort((first, second) => second.date.localeCompare(first.date))

  function openSection(section) {
    setPanel(section === 'Logs' ? null : { title: section, message: section + ' will be available when its screen is connected.' })
  }

  function openEntry(entry) {
    setPanel({ title: entry.featured ? entry.text : entry.text ? 'Edit entry' : entry.kind + ' journal', entry })
  }

  function newEntry(kind) {
    const now = new Date()
    const date = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-')
    openEntry({ id: crypto.randomUUID(), date, kind, text: '', tags: [], mood: '' })
  }

  function saveEntry(entry) {
    const next = [...entries.filter(item => item.id !== entry.id), entry]
    try { saveEntries(next) } catch { return false }
    setEntries(next)
    setMonth(entry.date.slice(0, 7))
    setQuery('')
    setPanel(null)
    return true
  }

  return <div className={dark ? 'shell dark-theme' : 'shell'}>
    <header className="topbar">
      <div className="greeting flex items-center gap-2.5"><Art name="avatar" /><span>Hey, Aara</span></div>
      <div className="flex items-center gap-1">
        <button className="theme-toggle" role="switch" aria-checked={dark} aria-label="Dark theme" onClick={() => setDark(!dark)}><span aria-hidden="true">🌸</span></button>
        <button className="header-button" aria-label="Notifications" onClick={() => setPanel({ title: 'Notifications', message: 'No new notifications.' })}><Icon name="bell" /></button>
        <button className="header-button" aria-label="Menu" onClick={() => setPanel({ title: 'Menu', onSection: openSection })}><Icon name="menu" /></button>
      </div>
    </header>

    <main className="journal-layout">
      <section className="shortcuts" aria-labelledby="journal-title">
        <h1 id="journal-title">Journal</h1>
        <div className="categories">{categories.map(kind => <button key={kind} className="category surface" onClick={() => newEntry(kind)}><Art name={kind} />{kind}</button>)}</div>
      </section>

      <section className="daily" aria-labelledby="daily-title">
        <div className="daily-heading flex items-center justify-between gap-2">
          <h2 id="daily-title">Daily pages</h2>
          <div className="filters flex items-center gap-2">
            <button className="compact surface" aria-label="Compact entry layout" aria-pressed={compact} onClick={() => setCompact(!compact)}><Icon name="layout" /></button>
            <div className="month-picker surface"><select aria-label="Filter by month" value={month} onChange={event => setMonth(event.target.value)}>
              {months.map(value => <option key={value} value={value}>{shortMonth.format(new Date(value + '-01'))}</option>)}
            </select><Icon name="down" /></div>
          </div>
        </div>
        <label className="search surface flex items-center gap-3">
          <Icon name="search" />
          <input type="search" aria-label="Search by words or tags" placeholder="Search by words or tags" value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <div className="month-divider">{monthFormat.format(new Date(month + '-01'))}</div>
        <div className={compact ? 'entries is-compact' : 'entries'}>
          {visible.length ? visible.map(entry => <EntryCard key={entry.id} entry={entry} onOpen={() => openEntry(entry)} />)
            : <p className="empty surface" role="status">{query.trim() ? 'No entries match your search.' : 'No entries this month.'}</p>}
        </div>
      </section>
    </main>

    <nav className="dock" aria-label="SuperBae sections">{sections.map(section =>
      <button key={section} type="button" aria-label={section} aria-current={section === 'Logs' ? 'page' : undefined} onClick={() => openSection(section)}>
        <Art name={section} />{section === 'Logs' && <span>{section}</span>}
      </button>
    )}</nav>
    {panel && <JournalDialog key={panel.title} panel={panel} onClose={() => setPanel(null)} onSave={saveEntry} />}
  </div>
}

createRoot(document.getElementById('root')).render(<App />)
