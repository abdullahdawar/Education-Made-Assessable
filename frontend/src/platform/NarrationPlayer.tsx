import { useLayoutEffect, useRef, useState } from 'react'
import { pick, text } from './api'
import type { Language, Localized, NarrationLanguage } from './api'
import { useRequest } from './useRequest'

export interface NarrationSection {
  id: string
  label: Localized
  body?: Localized
}

export type Highlight = (value: { section: string; language: string; start: number; end: number } | null) => void

interface Track {
  id: number
  section: string
  narrator: string
  label: string
  language: string
  duration: number
  experimental: boolean
  wordTiming?: unknown
  url: string
}

function preference(language: NarrationLanguage) {
  try { return localStorage.getItem(`ema.narrator.${language}`) ?? '' } catch { return '' }
}

function remember(language: NarrationLanguage, narrator: string) {
  try { localStorage.setItem(`ema.narrator.${language}`, narrator) } catch { /* storage is optional */ }
}

export default function NarrationPlayer({ unit, language, sections, allowed, guidedRecitation, highlight }: {
  unit: string; language: Language; sections: NarrationSection[]; allowed: NarrationLanguage[]; guidedRecitation?: boolean; highlight: Highlight
}) {
  const [sectionId, setSection] = useState(sections[0]?.id ?? '')
  const [sound, setSound] = useState({ volume: 1, muted: false })
  const [selection, setSelection] = useState<{ presentation: Language; locale: NarrationLanguage }>()
  const chosen = selection?.presentation === language ? selection.locale : language
  const locale = allowed.includes(chosen) ? chosen : allowed[0]
  const current = sections.find(section => section.id === sectionId)
  const source = typeof current?.body === 'object' ? current.body.ar || current.body.en : current?.body
  if (!locale) return null
  return <>
    <NarrationSession key={`${language}/${locale}`} unit={unit} language={language} locale={locale} sections={sections}
      highlight={highlight} sectionId={sectionId} setSection={setSection} sound={sound} setSound={setSound}
      localePicker={<label>{pick(language,'Narration language','د غږ ژبه')}
        {allowed.length > 1 ? <select value={locale} onChange={e => setSelection({ presentation:language, locale:e.target.value as NarrationLanguage })}>
          {allowed.map(item => <option key={item} value={item}>{languageNames[item]}</option>)}
        </select> : <span lang={locale}>{languageNames[locale]}</span>}
      </label>} />
    {guidedRecitation && source && /[\u0620-\u06ff]/.test(source) && <p>
      {pick(language,'Ask a qualified adult to guide the Arabic reading or recitation.',
        'د عربي تلاوت لپاره له وړ مشر څخه لارښوونه وغواړئ.')}
    </p>}
  </>
}

const languageNames = { en: "English", ps: "پښتو", ur: "اردو" }

type Sound = { volume: number; muted: boolean }

function NarrationSession({ unit, language, locale, sections, sectionId, setSection, sound, setSound, localePicker, highlight }: {
  highlight: Highlight
  unit: string; language: Language; sections: NarrationSection[]
  sectionId: string; setSection: (id: string) => void
  sound: Sound; setSound: (sound: Sound) => void
  locale: NarrationLanguage; localePicker: import('react').ReactNode
}) {
  const { data, error } = useRequest<Track[]>(`/units/${encodeURIComponent(unit)}/narration`)
  const [selected, setSelected] = useState(() => preference(locale))
  const [intent, setIntent] = useState<{ id: number; continuous: boolean; attempt: number }>()
  const [speed, setSpeed] = useState(1)
  const tr = (en: string, ps: string) => pick(language, en, ps)
  const index = Math.max(0, sections.findIndex(item => item.id === sectionId))
  const localized = (data ?? []).filter(item => item.language === locale
    && new RegExp(`^/api/v2/units/${Number(unit)}/narration/[1-9]\\d*$`).test(item.url))
  const isBella = (id: string) => id === 'bella' || id.startsWith('bella-')
  const choices = [...new Map(localized.map(item => [item.narrator, item.label])).entries()]
    .sort(([a], [b]) => Number(isBella(b)) - Number(isBella(a)) || a.localeCompare(b))
  const narrator = choices.some(([key]) => key === selected) ? selected : choices[0]?.[0]
  const findTrack = (section: NarrationSection | undefined) => localized.find(item =>
    item.section === section?.id && item.narrator === narrator)
  const track = findTrack(sections[index])
  const fullAvailable = locale !== 'ur' && sections.length > 1 && sections.every(findTrack)
  const playing = track && intent?.id === track.id

  const audioHost = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const audio = audioHost.current?.querySelector('audio')
    const source = sections[index]?.body
    const body = typeof source === 'object' ? source[locale] : undefined
    if (!playing || !audio || !body || !Array.isArray(track.wordTiming)) return
    const cues = track.wordTiming as { start: number; end: number; from: number; to: number }[]
    let previousTime = 0
    let previousOffset = 0
    for (const cue of cues) {
      if (!cue || !Number.isFinite(cue.from) || !Number.isFinite(cue.to) ||
          cue.from < previousTime || cue.to <= cue.from || cue.to > track.duration ||
          !Number.isInteger(cue.start) || !Number.isInteger(cue.end) ||
          cue.start < previousOffset || cue.end <= cue.start || cue.end > body.length ||
          !/^[\p{L}\p{M}\p{N}]+$/u.test(body.slice(cue.start, cue.end)) ||
          /[\p{L}\p{M}\p{N}]/u.test(body[cue.start - 1] ?? '') ||
          /[\p{L}\p{M}\p{N}]/u.test(body[cue.end] ?? '')) return
      previousTime = cue.to
      previousOffset = cue.end
    }
    let frame = 0
    let last: typeof cues[number] | undefined
    function update() {
      const cue = audio!.ended || audio!.error ? undefined :
        cues.find(c => c.from <= audio!.currentTime && audio!.currentTime < c.to)
      if (cue !== last) {
        last = cue
        highlight(cue ? { section: track!.section, language: locale, start: cue.start, end: cue.end } : null)
      }
      frame = requestAnimationFrame(update)
    }
    update()
    return () => {
      cancelAnimationFrame(frame)
      highlight(null)
    }
  }, [playing, track, sections, index, locale, highlight])

  const inspect = (next: number) => {
    setIntent(undefined)
    setSection(sections[next].id)
  }
  function start(next: number, continuous: boolean) {
    const recording = findTrack(sections[next])
    if (!recording) return
    setSection(sections[next].id)
    setIntent(previous => ({ id: recording.id, continuous, attempt: (previous?.attempt ?? 0) + 1 }))
  }
  const duration = track ? `${Math.floor(track.duration / 60)}:${String(Math.floor(track.duration % 60)).padStart(2, '0')}` : ''
  return <section className="classroom-narration" aria-label={tr('Lesson narration', 'د درس غږ')}>
    <h3>{tr('Listen to the lesson', 'درس واورئ')}</h3>
    <div className="narration-settings">
      {localePicker}
      <label>{tr('Section', 'برخه')}
        <select aria-label={tr('Section', 'برخه')} value={sections[index]?.id} onChange={event => inspect(sections.findIndex(s => s.id === event.target.value))}>
          {sections.map(item => <option key={item.id} value={item.id}>{text(item.label, language)}</option>)}
        </select>
      </label>
      {!!choices.length && <label>{tr('Narrator', 'ویاند')}
        <select aria-label={tr('Narrator', 'ویاند')} value={narrator} onChange={event => {
          remember(locale, event.target.value)
          setSelected(event.target.value)
          setIntent(undefined)
        }}>
          {choices.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </select>
      </label>}
      {track && <label>{tr('Speed', 'سرعت')}
        <select value={speed} onChange={event => setSpeed(Number(event.target.value))}>
          {[0.75, 1, 1.25, 1.5].map(value => <option key={value} value={value}>{value}×</option>)}
        </select>
      </label>}
    </div>
    <div className="narration-actions">
      <button type="button" className="platform-secondary" disabled={index === 0} onClick={() => inspect(index - 1)}>{tr('Previous section', 'مخکینۍ برخه')}</button>
      <button type="button" className="platform-secondary" disabled={index >= sections.length - 1} onClick={() => inspect(index + 1)}>{tr('Next section', 'بله برخه')}</button>
      {track && !playing && <button type="button" className="platform-primary" onClick={() => start(index, false)}>{tr('Play section', 'برخه واورئ')}</button>}
      {fullAvailable && <button type="button" className="platform-secondary" onClick={() => start(0, true)}>{tr('Play complete lecture', 'ټول درس واورئ')}</button>}
    </div>
    {track && locale === 'ur' && typeof sections[index]?.body === 'object' && <details>
      <summary>{tr('Urdu reading excerpt', 'د اردو لوست برخه')}</summary>
      <p dir="rtl" lang="ur">{sections[index].body.ur}</p>
    </details>}
    {track?.experimental && <p>{tr('Experimental audio for review', 'د ارزونې لپاره ازمایښتي غږ')}</p>}
    <div ref={audioHost}>{playing ? <Recording key={`${track.id}/${intent.attempt}`} src={track.url} speed={speed} language={language} sound={sound} setSound={setSound}
      ended={() => {
        if (intent.continuous && index + 1 < sections.length) start(index + 1, true)
      }} /> : <p role="status">
      {error ? tr('Narration is unavailable. You can continue reading.', 'غږ نشته. لوستلو ته دوام ورکړئ.')
        : !data ? tr('Checking for narration…', 'غږ لټول کېږي…')
          : track ? duration : tr('Audio is unavailable for this section.', 'د دې برخې غږ نشته.')}
    </p>}</div>
  </section>
}

function Recording({ src, speed, language, ended, sound, setSound }: {
  src: string; speed: number; language: Language; ended: () => void
  sound: Sound; setSound: (sound: Sound) => void
}) {
  const ref = useRef<HTMLAudioElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const tr = (en: string, ps: string) => pick(language, en, ps)
  useLayoutEffect(() => {
    const player = ref.current
    if (player) {
      player.volume = sound.volume
      player.muted = sound.muted
    }
  }, [sound])
  useLayoutEffect(() => {
    const player = ref.current!
    player.src = src
    void player.play().catch(() => {})
    return () => {
      player.pause()
      player.removeAttribute('src')
      player.load()
    }
  }, [src])
  useLayoutEffect(() => { if (ref.current) ref.current.playbackRate = speed }, [speed, src])
  return <>
    <audio ref={ref} controls preload="none" aria-label={tr('Section recording', 'د برخې غږ')}
      onVolumeChange={event => {
        const { volume, muted } = event.currentTarget
        if (volume !== sound.volume || muted !== sound.muted) setSound({ volume, muted })
      }}
      onCanPlay={() => setStatus('ready')} onError={() => setStatus('error')} onEnded={ended} />
    <button type="button" className="platform-secondary" disabled={status !== 'ready'} onClick={() => {
      if (ref.current) ref.current.currentTime = 0
    }}>{tr('Restart section', 'برخه له سره پیل کړئ')}</button>
    <div className="narration-settings">
      <label>{tr('Volume', 'د غږ کچه')}
        <input type="range" min="0" max="1" step="0.05" value={sound.volume} onChange={event => setSound({ ...sound, volume: Number(event.target.value) })} />
      </label>
      <button type="button" className="platform-secondary" aria-pressed={sound.muted} onClick={() => setSound({ ...sound, muted: !sound.muted })}>{tr('Mute', 'غږ بند کړئ')}</button>
    </div>
    {status !== 'ready' && <p role="status">{status === 'loading'
      ? tr('Loading recording…', 'غږ پورته کېږي…')
      : tr('This recording could not be played. You can continue reading.', 'دا غږ نه غږېږي. لوستلو ته دوام ورکړئ.')}</p>}
  </>
}
