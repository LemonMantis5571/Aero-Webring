import { useState, useEffect, useRef, useMemo } from 'react'
import './App.css'
import siteData from './siteData.json'
import { WebringWindow } from './components/WebringWindow.jsx'

const spriteUrl = (id) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/${id}.gif`

const spriteStatic = (id) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`

const WINDOW_LABELS = {
  hero: '🌿 welcome.exe',
  about: '👤 about_me.txt',
  music: '🎵 now_playing.wma',
  projects: '💻 github_projects.exe',
  pokedex: '⚡ pokedex.exe',
  webring: '🌐 webring.exe',
  links: '🔗 links.ini',
  pet: '🐣 pet_adopt.exe',
  guestbook: '📝 guestbook.exe',
}

const HASH_TO_WINDOW = {
  '#about': 'about',
  '#projects': 'projects',
  '#pokedex': 'pokedex',
  '#webring': 'webring',
  '#links': 'links',
  '#guestbook': 'guestbook',
}

function clamp(val, min = 0, max = 100) {
  return Math.max(min, Math.min(max, val))
}

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

function normalizeUrl(input) {
  return String(input || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/+$/, '')
}

/* ── Isolated Topbar Clock (avoids re-rendering whole desktop every second) ── */
function ClockWidget() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="clock-widget">
      <span className="clock-icon">🕐</span>
      <span>
        {now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })}
      </span>
    </div>
  )
}

/* ── Reusable Windows 7 Title Bar ── */
function WindowTitleBar({ title, titleId, onMinimize, onMaximize, onClose }) {
  return (
    <div className="title-bar">
      <div className="title-bar-text" id={titleId}>
        {title}
      </div>
      <div className="title-bar-controls">
        <button
          type="button"
          aria-label="Minimize"
          onClick={(e) => {
            e.currentTarget.blur()
            onMinimize()
          }}
        />
        <button
          type="button"
          aria-label="Maximize"
          onClick={(e) => {
            e.currentTarget.blur()
            onMaximize()
          }}
        />
        <button
          type="button"
          aria-label="Close"
          onClick={(e) => {
            e.currentTarget.blur()
            onClose()
          }}
        />
      </div>
    </div>
  )
}

/* ── Walking NPCs with conversation system ── */
function NpcLayer({ disabled }) {
  const npc1Ref = useRef(null)
  const npc2Ref = useRef(null)
  const pos1 = useRef({ x: 20, y: 200 })
  const pos2 = useRef({ x: 200, y: 400 })
  const target1 = useRef({ x: 200, y: 400 })
  const target2 = useRef({ x: 100, y: 200 })
  const facing1 = useRef(1)
  const facing2 = useRef(-1)
  const frameRef = useRef(0)

  const [bubble1, setBubble1] = useState(null)
  const [bubble2, setBubble2] = useState(null)
  const chatCooldown = useRef(0)
  const soloCooldown1 = useRef(0)
  const soloCooldown2 = useRef(0)

  useEffect(() => {
    if (disabled) return undefined

    const pickTarget = () => {
      const vpW = window.innerWidth
      const vpH = window.innerHeight
      return {
        x: 20 + Math.random() * Math.max(120, vpW - 140),
        y: 60 + Math.random() * Math.max(120, vpH - 180),
      }
    }

    target1.current = pickTarget()
    target2.current = pickTarget()

    let ticks = 0

    const animate = () => {
      ticks++

      // Move NPC 1
      const p1 = pos1.current
      const t1 = target1.current
      const dx1 = t1.x - p1.x
      const dy1 = t1.y - p1.y
      const dist1 = Math.sqrt(dx1 * dx1 + dy1 * dy1)
      if (dist1 < 10) {
        target1.current = pickTarget()
      } else {
        const mx1 = (dx1 / dist1) * 1.0
        const my1 = (dy1 / dist1) * 1.0
        p1.x += mx1
        p1.y += my1
        if (mx1 > 0.1) facing1.current = 1
        else if (mx1 < -0.1) facing1.current = -1
      }

      // Move NPC 2
      const p2 = pos2.current
      const t2 = target2.current
      const dx2 = t2.x - p2.x
      const dy2 = t2.y - p2.y
      const dist2 = Math.sqrt(dx2 * dx2 + dy2 * dy2)
      if (dist2 < 10) {
        target2.current = pickTarget()
      } else {
        const mx2 = (dx2 / dist2) * 1.4
        const my2 = (dy2 / dist2) * 1.4
        p2.x += mx2
        p2.y += my2
        if (mx2 > 0.1) facing2.current = 1
        else if (mx2 < -0.1) facing2.current = -1
      }

      // Apply transforms
      if (npc1Ref.current) {
        npc1Ref.current.style.transform = `translate(${p1.x}px, ${p1.y}px) scaleX(${facing1.current})`
      }
      if (npc2Ref.current) {
        npc2Ref.current.style.transform = `translate(${p2.x}px, ${p2.y}px) scaleX(${facing2.current})`
      }

      // Check proximity for conversation (every 60 frames)
      if (ticks % 60 === 0) {
        chatCooldown.current = Math.max(0, chatCooldown.current - 1)
        soloCooldown1.current = Math.max(0, soloCooldown1.current - 1)
        soloCooldown2.current = Math.max(0, soloCooldown2.current - 1)

        const cdx = p1.x - p2.x
        const cdy = p1.y - p2.y
        const closeness = Math.sqrt(cdx * cdx + cdy * cdy)

        if (closeness < 250 && chatCooldown.current <= 0 && Math.random() < 0.45) {
          const convo =
            siteData.npc.conversation[
              Math.floor(Math.random() * siteData.npc.conversation.length)
            ]
          setBubble1(convo.a)
          setTimeout(() => setBubble2(convo.b), 1200)
          setTimeout(() => {
            setBubble1(null)
            setBubble2(null)
          }, 5000)
          chatCooldown.current = 12
        } else {
          if (soloCooldown1.current <= 0 && Math.random() < 0.08) {
            const lines = siteData.npc.solo.byakuren
            setBubble1(lines[Math.floor(Math.random() * lines.length)])
            setTimeout(() => setBubble1(null), 3500)
            soloCooldown1.current = 8
          }
          if (soloCooldown2.current <= 0 && Math.random() < 0.08) {
            const lines = siteData.npc.solo.mokou
            setBubble2(lines[Math.floor(Math.random() * lines.length)])
            setTimeout(() => setBubble2(null), 3500)
            soloCooldown2.current = 8
          }
        }
      }

      frameRef.current = requestAnimationFrame(animate)
    }

    frameRef.current = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frameRef.current)
  }, [disabled])

  if (disabled) return null

  return (
    <div className="npc-layer" aria-hidden="true">
      <div ref={npc1Ref} className="npc">
        {bubble1 && <div className="npc-bubble npc-bubble-left">{bubble1}</div>}
        <img src={siteData.npc.sprites.left} alt="" className="npc-sprite" />
      </div>
      <div ref={npc2Ref} className="npc">
        {bubble2 && <div className="npc-bubble npc-bubble-right">{bubble2}</div>}
        <img src={siteData.npc.sprites.right} alt="" className="npc-sprite" />
      </div>
    </div>
  )
}

/* ── Bubble decorations ── */
function Bubbles({ disabled }) {
  if (disabled) return null

  const bubbles = Array.from({ length: 18 }, (_, i) => ({
    id: i,
    size: 8 + (i % 5) * 5,
    left: (i * 11 + (i % 3) * 7) % 100,
    delay: (i % 6) * 1.15,
    duration: 7 + (i % 4) * 2,
  }))

  return (
    <div className="bubbles-container" aria-hidden="true">
      {bubbles.map((b) => (
        <div
          key={b.id}
          className="bubble"
          style={{
            width: b.size,
            height: b.size,
            left: `${b.left}%`,
            animationDelay: `${b.delay}s`,
            animationDuration: `${b.duration}s`,
          }}
        />
      ))}
    </div>
  )
}

/* ── Water Droplets ── */
function WaterDroplets({ count = 8 }) {
  const [drops] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      id: i,
      left: 5 + Math.random() * 90,
      top: 5 + Math.random() * 90,
      size: 6 + Math.random() * 12,
      delay: Math.random() * 3,
    }))
  )

  return (
    <div className="water-droplets-overlay" aria-hidden="true">
      {drops.map((d) => (
        <div
          key={d.id}
          className="water-droplet"
          style={{
            left: `${d.left}%`,
            top: `${d.top}%`,
            width: `${d.size}px`,
            height: `${d.size * 0.9}px`,
            animationDelay: `${d.delay}s`,
          }}
        />
      ))}
    </div>
  )
}

/* ── Static pixel NPC decorations (JSON-driven) ── */
function StaticPageNpcs({ liteMode }) {
  const npcs = useMemo(() => siteData.npc.staticNpcs || [], [])

  const [activeDialogue, setActiveDialogue] = useState(() =>
    Object.fromEntries(npcs.map((n) => [n.id, 0]))
  )

  useEffect(() => {
    if (liteMode || !npcs.length) return undefined
    const timer = setInterval(() => {
      setActiveDialogue((current) => {
        const next = { ...current }
        npcs.forEach((n) => {
          const len = Math.max(1, n.dialogue.length)
          next[n.id] = ((current[n.id] || 0) + 1) % len
        })
        return next
      })
    }, 12000)
    return () => clearInterval(timer)
  }, [liteMode, npcs])

  const handleNpcClick = (id, dialogueCount) => {
    setActiveDialogue((current) => ({
      ...current,
      [id]: ((current[id] || 0) + 1) % Math.max(1, dialogueCount),
    }))
  }

  return (
    <div className="static-npc-layer" aria-label="Pixel character NPCs">
      {npcs.map((npc) => (
        <button
          key={npc.id}
          type="button"
          className={`static-page-npc ${npc.className}`}
          onClick={() => handleNpcClick(npc.id, npc.dialogue.length)}
          aria-label={`Talk to ${npc.name}`}
        >
          <span className="static-npc-bubble" role="status">
            {npc.dialogue[activeDialogue[npc.id] || 0]}
          </span>
          <img src={npc.src} alt="" className="static-npc-sprite" />
        </button>
      ))}
    </div>
  )
}

/* ── Main App ── */
function App() {
  const [todayLabel] = useState(() => new Date().toLocaleDateString())

  // Desktop preferences: Wallpaper & Lite Mode
  const wallpapers = useMemo(
    () =>
      siteData.desktop?.wallpapers?.length
        ? siteData.desktop.wallpapers
        : [{ id: 'tropical', label: 'Tropical Vista', src: '/wallpaper1.jpg' }],
    []
  )
  const [wallpaperIdx, setWallpaperIdx] = useState(() => {
    try {
      const saved = localStorage.getItem('aero_wallpaper')
      const idx = wallpapers.findIndex((w) => w.id === saved)
      return idx >= 0 ? idx : 0
    } catch {
      return 0
    }
  })

  const [liteMode, setLiteMode] = useState(() => {
    try {
      const saved = localStorage.getItem('aero_lite_mode')
      if (saved !== null) return saved === 'true'
      return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false
    } catch {
      return false
    }
  })

  // Window state (minimized / maximized)
  const [minimizedWindows, setMinimizedWindows] = useState([])
  const [maximizedWindow, setMaximizedWindow] = useState(null)

  // Webring data + ?ring=prev|next|random redirect banner
  const [ringData, setRingData] = useState(null)
  const [ringError, setRingError] = useState(false)
  const [teleportTarget, setTeleportTarget] = useState(null)

  // Music player state
  const playlist = useMemo(() => {
    if (siteData.music.playlist?.length) return siteData.music.playlist
    return [
      {
        title: siteData.music.trackTitle,
        artist: siteData.music.trackArtist,
        src: siteData.music.audioSrc,
      },
    ]
  }, [])
  const [trackIndex, setTrackIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [volume, setVolume] = useState(0.75)
  const [isMuted, setIsMuted] = useState(false)
  const [audioProgress, setAudioProgress] = useState({ current: 0, duration: 0 })
  const audioRef = useRef(null)

  // Links badge modal state
  const [showWebringModal, setShowWebringModal] = useState(false)
  const [copied, setCopied] = useState(false)

  // Interactive Virtual Pet (Meneito) state persisted in localStorage
  const [petStats, setPetStats] = useState(() => {
    const defaults = Object.fromEntries(
      siteData.pet.stats.map((s) => [s.key || s.label.toLowerCase(), s.value])
    )
    try {
      const saved = JSON.parse(localStorage.getItem('aero_pet_stats') || 'null')
      if (saved && typeof saved === 'object') {
        return { ...defaults, ...saved }
      }
    } catch {
      // ignore storage errors
    }
    return defaults
  })
  const [petMoodMsg, setPetMoodMsg] = useState('')
  const petMsgTimer = useRef(null)

  const currentTrack = playlist[trackIndex] || playlist[0]
  const currentWallpaper = wallpapers[wallpaperIdx] || wallpapers[0]

  // Sync wallpaper CSS variable
  useEffect(() => {
    document.documentElement.style.setProperty(
      '--desktop-wallpaper',
      `url('${currentWallpaper.src}')`
    )
    try {
      localStorage.setItem('aero_wallpaper', currentWallpaper.id)
    } catch {
      // ignore
    }
  }, [currentWallpaper])

  // Sync Lite Mode class
  useEffect(() => {
    document.body.classList.toggle('lite-mode', liteMode)
    try {
      localStorage.setItem('aero_lite_mode', String(liteMode))
    } catch {
      // ignore
    }
  }, [liteMode])

  // Sync pet stats to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('aero_pet_stats', JSON.stringify(petStats))
    } catch {
      // ignore
    }
  }, [petStats])

  // Fetch public/webring.json once and process ?ring=prev|next|random redirects
  useEffect(() => {
    let active = true
    let redirectTimer = null

    fetch(siteData.webring?.dataUrl || '/webring.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then((data) => {
        if (!active) return
        setRingData(data)

        const params = new URLSearchParams(window.location.search)
        const action = (params.get('ring') || '').toLowerCase()
        const from = (params.get('from') || '').trim().toLowerCase()
        const members = data?.members || []

        if (['prev', 'next', 'random'].includes(action) && members.length > 0) {
          let idx = members.findIndex(
            (m) => m.slug.toLowerCase() === from || normalizeUrl(m.url) === normalizeUrl(from)
          )
          if (idx === -1) idx = 0

          let target
          if (action === 'prev') {
            target = members[(idx - 1 + members.length) % members.length]
          } else if (action === 'next') {
            target = members[(idx + 1) % members.length]
          } else {
            const pool = members.length > 1 ? members.filter((_, i) => i !== idx) : members
            target = pool[Math.floor(Math.random() * pool.length)]
          }

          if (target) {
            setTeleportTarget({ action, target })
            redirectTimer = setTimeout(() => {
              window.location.replace(target.url)
            }, 900)
          }
        }
      })
      .catch(() => {
        if (active) setRingError(true)
      })

    return () => {
      active = false
      if (redirectTimer) clearTimeout(redirectTimer)
    }
  }, [])

  // Sync audio element volume, mute, and progress events
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return undefined
    audio.volume = isMuted ? 0 : volume

    const onTimeUpdate = () => {
      setAudioProgress({
        current: audio.currentTime || 0,
        duration: audio.duration || 0,
      })
    }
    audio.addEventListener('timeupdate', onTimeUpdate)
    audio.addEventListener('loadedmetadata', onTimeUpdate)

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate)
      audio.removeEventListener('loadedmetadata', onTimeUpdate)
    }
  }, [volume, isMuted, trackIndex])

  const minimizeWindow = (id) => {
    setMinimizedWindows((prev) => (prev.includes(id) ? prev : [...prev, id]))
    setMaximizedWindow((prev) => (prev === id ? null : prev))
  }

  const restoreWindow = (id) => {
    setMinimizedWindows((prev) => prev.filter((item) => item !== id))
  }

  const toggleMaximizeWindow = (id) => {
    setMaximizedWindow((prev) => (prev === id ? null : id))
  }

  const isWindowVisible = (id) => !minimizedWindows.includes(id)

  const handleNavClick = (href) => {
    const winId = HASH_TO_WINDOW[href]
    if (winId && minimizedWindows.includes(winId)) {
      restoreWindow(winId)
    }
  }

  const togglePlay = () => {
    if (!audioRef.current) return
    if (isPlaying) {
      audioRef.current.pause()
      setIsPlaying(false)
    } else {
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => {
          console.warn(
            'Playback prevented by browser policy. User interaction required first.',
            err
          )
        })
    }
  }

  const switchTrack = (direction) => {
    if (!audioRef.current) return
    if (playlist.length <= 1) {
      audioRef.current.currentTime = 0
      return
    }
    const nextIdx = (trackIndex + direction + playlist.length) % playlist.length
    setTrackIndex(nextIdx)
    if (isPlaying) {
      setTimeout(() => {
        audioRef.current?.play().catch(() => {})
      }, 60)
    }
  }

  const handleSeek = (e) => {
    const audio = audioRef.current
    if (!audio || !audioProgress.duration) return
    const nextTime = Number(e.target.value)
    audio.currentTime = nextTime
    setAudioProgress((prev) => ({ ...prev, current: nextTime }))
  }

  const handleCopyWebringCode = () => {
    navigator.clipboard?.writeText(siteData.links.webringCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handlePetAction = (type) => {
    let message = ''
    setPetStats((prev) => {
      const hunger = prev.hunger ?? 85
      const love = prev.love ?? 100
      const energy = prev.energy ?? 90

      if (type === 'feed') {
        message = `${siteData.pet.name} loved the spicy berry! 🍓🔥`
        return {
          ...prev,
          hunger: clamp(hunger + 15),
          energy: clamp(energy + 6),
        }
      }
      if (type === 'pet') {
        message = `${siteData.pet.name} flapped happily! 💖✨`
        return {
          ...prev,
          love: clamp(love + 15),
        }
      }
      message = `${siteData.pet.name} did a fiery loop-de-loop! 🔥`
      return {
        ...prev,
        love: clamp(love + 12),
        energy: clamp(energy - 8),
        hunger: clamp(hunger - 5),
      }
    })

    setPetMoodMsg(message)
    if (petMsgTimer.current) clearTimeout(petMsgTimer.current)
    petMsgTimer.current = setTimeout(() => setPetMoodMsg(''), 3000)
  }

  const showAboutRow = isWindowVisible('about') || isWindowVisible('music')
  const showLinksRow = isWindowVisible('links') || isWindowVisible('pet')

  return (
    <div className="aero-shell">
      <Bubbles disabled={liteMode} />

      {/* Hidden background audio element */}
      <audio
        ref={audioRef}
        src={currentTrack.src}
        loop={playlist.length <= 1}
        onEnded={() => {
          if (playlist.length > 1) switchTrack(1)
        }}
      />

      {/* Walking NPCs — roam the entire page and chat */}
      <NpcLayer disabled={liteMode} />

      {/* ── No-JS Webring Teleport Banner (?ring=prev|next|random) ── */}
      {teleportTarget && (
        <div className="webring-teleport-banner" role="status">
          <span>
            🌐 Aero Webring ({teleportTarget.action}) — warping to{' '}
            <strong>{teleportTarget.target.name}</strong>…
          </span>
          <div className="webring-teleport-actions">
            <a href={teleportTarget.target.url} className="push-button aero-btn">
              Go Now →
            </a>
            <button
              type="button"
              className="push-button aero-btn alt"
              onClick={() => {
                setTeleportTarget(null)
                window.history.replaceState({}, '', window.location.pathname)
              }}
            >
              Stay Here
            </button>
          </div>
        </div>
      )}

      {/* ── Top Bar ── */}
      <header className="topbar">
        <div className="brand-pill">
          <span className="brand-orb" aria-hidden="true" />
          {siteData.site.brand}
        </div>
        <nav className="quick-links" aria-label="Quick links">
          {siteData.navigation.map((link) => (
            <a
              key={link.label}
              href={link.href}
              target={link.external ? '_blank' : undefined}
              rel={link.external ? 'noreferrer' : undefined}
              onClick={() => handleNavClick(link.href)}
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div className="topbar-tools">
          <button
            type="button"
            className="topbar-tool-btn"
            onClick={() => setWallpaperIdx((idx) => (idx + 1) % wallpapers.length)}
            title={`Switch wallpaper (Current: ${currentWallpaper.label})`}
          >
            🖼️ {currentWallpaper.label}
          </button>
          <button
            type="button"
            className={`topbar-tool-btn${liteMode ? ' active' : ''}`}
            onClick={() => setLiteMode((v) => !v)}
            aria-pressed={liteMode}
            title="Toggle Lite Mode (pauses bubbles, sunbeams, and roaming NPCs)"
          >
            {liteMode ? '⚡ Lite' : '✨ Full'}
          </button>
          <ClockWidget />
        </div>
      </header>

      <main className="desktop">
        <StaticPageNpcs liteMode={liteMode} />

        {/* ── Hero Banner ── */}
        {isWindowVisible('hero') && (
          <section
            className={`window hero-window glass active no-window-glare${
              maximizedWindow === 'hero' ? ' window-maximized' : ''
            }`}
            aria-labelledby="hero-title"
          >
            <WindowTitleBar
              title={siteData.site.heroWindowTitle}
              titleId="hero-title"
              onMinimize={() => minimizeWindow('hero')}
              onMaximize={() => toggleMaximizeWindow('hero')}
              onClose={() => minimizeWindow('hero')}
            />
            <div className="window-body hero-body">
              <WaterDroplets count={8} />
              <div className="hero-copy">
                <h1>{siteData.site.heroTitle}</h1>
                <p className="hero-subtitle">{siteData.site.heroSubtitle}</p>

                <div className="hero-actions">
                  {siteData.site.heroActions.map((action) => (
                    <a
                      key={action.label}
                      className={`push-button aero-btn${action.variant === 'alt' ? ' alt' : ''}`}
                      href={action.href}
                      target={action.external ? '_blank' : undefined}
                      rel={action.external ? 'noreferrer' : undefined}
                      onClick={() => handleNavClick(action.href)}
                    >
                      {action.label}
                    </a>
                  ))}
                </div>
              </div>

              <div className="hero-visual" aria-hidden="true">
                <div className="pokemon-showcase">
                  <img
                    src={spriteUrl(siteData.pokemonTeam[0].id)}
                    alt=""
                    className="showcase-sprite bounce-1"
                  />
                  <img
                    src={spriteUrl(siteData.pokemonTeam[1].id)}
                    alt=""
                    className="showcase-sprite bounce-2 showcase-large"
                  />
                  <img
                    src={spriteUrl(siteData.pokemonTeam[2].id)}
                    alt=""
                    className="showcase-sprite bounce-3"
                  />
                </div>
              </div>
            </div>
            <div className="status-bar">
              <p className="status-bar-field">🌤️ {todayLabel}</p>
              <p className="status-bar-field">
                🎵{' '}
                {isPlaying
                  ? `${siteData.music.playingLabelPrefix} ${currentTrack.title} - ${currentTrack.artist}`
                  : siteData.music.pausedLabel}
              </p>
              <p className="status-bar-field">
                🌐 Aero Webring ({ringData?.members?.length || 0} sites)
              </p>
            </div>
          </section>
        )}

        {/* ── Japanese-style marquee ticker ── */}
        <div className="jp-ticker">
          <div className="jp-ticker-inner">
            <span>{siteData.site.tickerPrimary}</span>
          </div>
        </div>

        {/* ── About Me & Now Playing ── */}
        {showAboutRow && (
          <section className="grid-panels" id="about">
            {isWindowVisible('about') && (
              <article
                className={`window panel-window glass${
                  maximizedWindow === 'about' ? ' window-maximized' : ''
                }`}
              >
                <WindowTitleBar
                  title={siteData.about.windowTitle}
                  onMinimize={() => minimizeWindow('about')}
                  onMaximize={() => toggleMaximizeWindow('about')}
                  onClose={() => minimizeWindow('about')}
                />
                <div className="window-body about-body">
                  <WaterDroplets count={5} />
                  <div className="about-avatar-section">
                    <div className="avatar-frame">
                      <img
                        src={siteData.about.avatarUrl}
                        alt={siteData.about.name}
                        className="avatar-github"
                      />
                    </div>
                    <h2 className="about-username">{siteData.about.name}</h2>
                    <p className="about-handle">{siteData.about.handle}</p>
                    <div className="about-badges">
                      {siteData.about.badges.map((badge) => (
                        <span key={badge} className="about-badge">
                          {badge}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="about-text">
                    <p>{siteData.about.intro}</p>

                    {siteData.about.status && (
                      <div className="about-status-box">
                        <div className="about-status-head">
                          <span className="about-status-mood">
                            {siteData.about.status.mood}
                          </span>
                          <span className="about-status-time">
                            /now · {siteData.about.status.updated}
                          </span>
                        </div>
                        <p className="about-status-text">{siteData.about.status.now}</p>
                      </div>
                    )}

                    {siteData.about.fields.map((field) => (
                      <div key={field.label} className="field-row about-field">
                        <label>{field.label}</label>
                        <span>{field.value}</span>
                      </div>
                    ))}
                    <div className="about-fav-sprites">
                      <img
                        src={spriteUrl(siteData.pokemonTeam[0].id)}
                        alt={siteData.pokemonTeam[0].name}
                        className="fav-sprite"
                      />
                      <img
                        src={spriteUrl(siteData.pokemonTeam[1].id)}
                        alt={siteData.pokemonTeam[1].name}
                        className="fav-sprite fav-sprite-large"
                      />
                    </div>
                  </div>
                </div>
              </article>
            )}

            {/* ── Now Playing ── */}
            {isWindowVisible('music') && (
              <article
                className={`window panel-window glass status-panel${
                  maximizedWindow === 'music' ? ' window-maximized' : ''
                }`}
              >
                <WindowTitleBar
                  title={siteData.music.windowTitle}
                  onMinimize={() => minimizeWindow('music')}
                  onMaximize={() => toggleMaximizeWindow('music')}
                  onClose={() => minimizeWindow('music')}
                />
                <div className="window-body">
                  <div className={`now-playing ${isPlaying ? 'playing' : ''}`}>
                    <div className="music-visualizer" aria-hidden="true">
                      {Array.from({ length: 12 }).map((_, i) => (
                        <div
                          key={i}
                          className="viz-bar"
                          style={{ animationDelay: `${i * 0.12}s` }}
                        />
                      ))}
                    </div>
                    <div className="track-info">
                      <span className="track-title">{currentTrack.title}</span>
                      <span className="track-artist">
                        {currentTrack.artist}
                        {playlist.length > 1
                          ? ` (${trackIndex + 1}/${playlist.length})`
                          : ''}
                      </span>
                    </div>

                    <div className="music-seek-row">
                      <span className="music-time">
                        {formatTime(audioProgress.current)}
                      </span>
                      <input
                        type="range"
                        className="music-slider"
                        min={0}
                        max={audioProgress.duration || 100}
                        step={0.5}
                        value={audioProgress.current}
                        onChange={handleSeek}
                        aria-label="Seek track position"
                      />
                      <span className="music-time">
                        {formatTime(audioProgress.duration)}
                      </span>
                    </div>

                    <div className="music-controls">
                      <button
                        className="music-btn"
                        type="button"
                        onClick={() => switchTrack(-1)}
                        aria-label={
                          playlist.length > 1 ? 'Previous track' : 'Restart song'
                        }
                      >
                        ⏮
                      </button>
                      <button
                        className="music-btn play-btn"
                        type="button"
                        onClick={togglePlay}
                        aria-label={isPlaying ? 'Pause music' : 'Play music'}
                      >
                        {isPlaying ? '⏸' : '▶'}
                      </button>
                      <button
                        className="music-btn"
                        type="button"
                        onClick={() => switchTrack(1)}
                        aria-label={playlist.length > 1 ? 'Next track' : 'Restart song'}
                      >
                        ⏭
                      </button>
                    </div>

                    <div className="music-volume-row">
                      <button
                        type="button"
                        className="music-mute-btn"
                        onClick={() => setIsMuted((m) => !m)}
                        aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                      >
                        {isMuted || volume === 0 ? '🔇' : volume < 0.5 ? '🔉' : '🔊'}
                      </button>
                      <input
                        type="range"
                        className="music-slider volume-slider"
                        min={0}
                        max={1}
                        step={0.05}
                        value={isMuted ? 0 : volume}
                        onChange={(e) => {
                          const v = Number(e.target.value)
                          setVolume(v)
                          if (v > 0 && isMuted) setIsMuted(false)
                        }}
                        aria-label="Audio volume"
                      />
                    </div>
                  </div>
                </div>
              </article>
            )}
          </section>
        )}

        {/* ── Jennie Aero Decoration ── */}
        <div className="aero-decor aero-decor-jennie">
          <img
            src="/a5ff3035c3f1e8d364ad4b8e13d24511.jpg"
            alt=""
            className="aero-decor-img"
          />
        </div>

        {/* ── Projects from GitHub ── */}
        {isWindowVisible('projects') && (
          <section
            className={`window projects-window glass${
              maximizedWindow === 'projects' ? ' window-maximized' : ''
            }`}
            id="projects"
          >
            <WindowTitleBar
              title={siteData.projects.windowTitle}
              onMinimize={() => minimizeWindow('projects')}
              onMaximize={() => toggleMaximizeWindow('projects')}
              onClose={() => minimizeWindow('projects')}
            />
            <div className="window-body">
              <WaterDroplets count={6} />
              <div className="projects-grid">
                {siteData.projects.items.map((proj) => (
                  <a
                    key={proj.name}
                    className="project-card"
                    href={proj.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <div className="project-header">
                      <strong className="project-name">📁 {proj.name}</strong>
                      {proj.stars > 0 && (
                        <span className="project-stars">⭐ {proj.stars}</span>
                      )}
                    </div>
                    <p className="project-desc">{proj.desc}</p>
                    <div className="project-footer">
                      <span
                        className="project-lang"
                        style={{ '--lang-color': proj.langColor || '#666' }}
                      >
                        <span className="lang-dot" />
                        {proj.lang}
                      </span>
                      {proj.live && <span className="project-live">🌐 Live</span>}
                    </div>
                  </a>
                ))}
              </div>
              <div className="projects-cta">
                <a
                  href={siteData.projects.ctaHref}
                  target="_blank"
                  rel="noreferrer"
                  className="push-button aero-btn"
                >
                  {siteData.projects.ctaLabel}
                </a>
              </div>
            </div>
          </section>
        )}

        {/* ── BLACKPINK Japanese-style Ad Banner ── */}
        <div className="bp-ad-banner">
          <div className="bp-ad-glow" />
          <div className="bp-ad-content">
            <img src="/giphy.gif" alt="BLACKPINK" className="bp-ad-gif" />
            <div className="bp-ad-text">
              <span className="bp-ad-jp">ブラックピンク</span>
              <span className="bp-ad-title">BLACKPINK IN YOUR AREA</span>
              <span className="bp-ad-sub">블랙핑크 ♪ THE REVOLUTION</span>
            </div>
            <img
              src="/giphy.gif"
              alt="BLACKPINK"
              className="bp-ad-gif bp-ad-gif-mirror"
            />
          </div>
          <div className="bp-ad-ticker">
            <span>
              ★ BLACKPINK ★ ブラックピンク ★ 블랙핑크 ★ HOW YOU LIKE THAT ★ PINK VENOM ★
              SHUT DOWN ★ DDU-DU DDU-DU ★ BLACKPINK ★ ブラックピンク ★ 블랙핑크 ★ HOW
              YOU LIKE THAT ★ PINK VENOM ★ SHUT DOWN ★ DDU-DU DDU-DU ★
            </span>
          </div>
        </div>

        {/* ── Japanese-style ticker 2 ── */}
        <div className="jp-ticker jp-ticker-reverse">
          <div className="jp-ticker-inner">
            <span>{siteData.site.tickerSecondary}</span>
          </div>
        </div>

        {/* ── Pokédex ── */}
        {isWindowVisible('pokedex') && (
          <section
            className={`window pokedex-window glass${
              maximizedWindow === 'pokedex' ? ' window-maximized' : ''
            }`}
            id="pokedex"
          >
            <WindowTitleBar
              title={siteData.pokedex.windowTitle}
              onMinimize={() => minimizeWindow('pokedex')}
              onMaximize={() => toggleMaximizeWindow('pokedex')}
              onClose={() => minimizeWindow('pokedex')}
            />
            <div className="window-body">
              <WaterDroplets count={6} />
              <div className="pokemon-grid">
                {siteData.pokemonTeam.map((poke) => (
                  <PokemonCard key={poke.id} pokemon={poke} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ── Dedicated Webring Directory & Embed Window ── */}
        {isWindowVisible('webring') && (
          <WebringWindow
            config={siteData.webring}
            ringData={ringData}
            ringError={ringError}
            onMinimize={() => minimizeWindow('webring')}
            onMaximize={() => toggleMaximizeWindow('webring')}
            onClose={() => minimizeWindow('webring')}
            isMaximized={maximizedWindow === 'webring'}
            WaterDroplets={WaterDroplets}
          />
        )}

        {/* ── Lisa Aero Decoration ── */}
        <div className="aero-decor aero-decor-lisa">
          <img
            src="/00e94b0b88daf71b60a25f6963ef7c92.jpg"
            alt=""
            className="aero-decor-img"
          />
        </div>

        {/* ── Links (with 88×31 Button Wall) & Interactive Pet ── */}
        {showLinksRow && (
          <section className="grid-panels" id="links">
            {isWindowVisible('links') && (
              <article
                className={`window panel-window glass${
                  maximizedWindow === 'links' ? ' window-maximized' : ''
                }`}
              >
                <WindowTitleBar
                  title={siteData.links.windowTitle}
                  onMinimize={() => minimizeWindow('links')}
                  onMaximize={() => toggleMaximizeWindow('links')}
                  onClose={() => minimizeWindow('links')}
                />
                <div className="window-body">
                  <WaterDroplets count={4} />
                  <div className="links-grid">
                    {siteData.links.items.map((link) => (
                      <a
                        key={link.name}
                        className="link-button"
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <span className="link-icon">{link.icon}</span>
                        <span>{link.name}</span>
                      </a>
                    ))}
                  </div>

                  {/* ── 88×31 Button Wall ── */}
                  {siteData.links.buttonWall?.length > 0 && (
                    <div className="button-wall">
                      <h3>88×31 Button Wall</h3>
                      <div className="buttons-row">
                        {siteData.links.buttonWall.map((btn) =>
                          btn.img ? (
                            <a
                              key={btn.label}
                              href={btn.url}
                              target="_blank"
                              rel="noreferrer"
                              className="aero-88x31-link"
                              title={btn.title || btn.label}
                            >
                              <img
                                src={btn.img}
                                alt={btn.label}
                                width="88"
                                height="31"
                              />
                            </a>
                          ) : (
                            <a
                              key={btn.label}
                              href={btn.url}
                              target="_blank"
                              rel="noreferrer"
                              className="aero-88x31-badge"
                              style={{ background: btn.gradient }}
                              title={btn.label}
                            >
                              <span className="aero-88x31-main">{btn.label}</span>
                              {btn.sub && (
                                <span className="aero-88x31-sub">{btn.sub}</span>
                              )}
                            </a>
                          )
                        )}
                      </div>
                    </div>
                  )}

                  <div className="links-webring-share">
                    <button
                      type="button"
                      className="push-button aero-btn links-webring-btn"
                      onClick={() => setShowWebringModal(!showWebringModal)}
                    >
                      {showWebringModal
                        ? siteData.links.webringButtonHide
                        : siteData.links.webringButtonShow}
                    </button>

                    {showWebringModal && (
                      <div className="links-webring-panel">
                        <div className="links-badge-preview">
                          <img
                            src="/webring-badge-88x31.svg"
                            alt="Aero Webring 88x31 Badge"
                            width="88"
                            height="31"
                          />
                        </div>
                        <p className="links-webring-desc">
                          {siteData.links.webringDescription}
                        </p>
                        <textarea
                          className="webring-code-box"
                          readOnly
                          value={siteData.links.webringCode}
                          onClick={(e) => e.target.select()}
                        />
                        <div className="links-webring-row">
                          <button
                            type="button"
                            className="push-button aero-btn alt"
                            onClick={handleCopyWebringCode}
                          >
                            {copied
                              ? siteData.links.webringCopiedLabel
                              : siteData.links.webringCopyLabel}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            )}

            {isWindowVisible('pet') && (
              <article
                className={`window panel-window glass pet-window${
                  maximizedWindow === 'pet' ? ' window-maximized' : ''
                }`}
              >
                <WindowTitleBar
                  title={siteData.pet.windowTitle}
                  onMinimize={() => minimizeWindow('pet')}
                  onMaximize={() => toggleMaximizeWindow('pet')}
                  onClose={() => minimizeWindow('pet')}
                />
                <div className="window-body pet-window-body">
                  <WaterDroplets count={3} />
                  <div className="pet-display">
                    <div className="pet-habitat">
                      <div className="pet-glow-aura" />
                      <a
                        href={siteData.pet.adoptionUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="pet-sprite-link"
                      >
                        <img
                          src={siteData.pet.spriteUrl}
                          alt={siteData.pet.species}
                          className="pet-animated-sprite"
                        />
                      </a>
                    </div>
                    <div className="pet-info">
                      <h3 className="pet-name">{siteData.pet.name}</h3>
                      <p className="pet-species">{siteData.pet.species}</p>
                      <div className="pet-mood-slot">
                        {petMoodMsg && (
                          <span className="pet-mood-toast" role="status">
                            {petMoodMsg}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pet-stats">
                    {siteData.pet.stats.map((stat) => {
                      const key = stat.key || stat.label.toLowerCase()
                      const val = clamp(petStats[key] ?? stat.value)
                      return (
                        <div key={stat.label} className="pet-stat-row">
                          <span className="pet-stat-label">{stat.label}</span>
                          <div className="pet-stat-bar">
                            <div
                              className={`pet-stat-fill ${stat.className}`.trim()}
                              style={{ width: `${val}%` }}
                            />
                          </div>
                          <span className="pet-stat-val">{val}%</span>
                        </div>
                      )
                    })}
                  </div>

                  <div className="pet-actions">
                    <button
                      type="button"
                      className="pet-action-btn"
                      onClick={() => handlePetAction('feed')}
                    >
                      🍓 Feed
                    </button>
                    <button
                      type="button"
                      className="pet-action-btn"
                      onClick={() => handlePetAction('pet')}
                    >
                      💖 Pet
                    </button>
                    <button
                      type="button"
                      className="pet-action-btn"
                      onClick={() => handlePetAction('play')}
                    >
                      🔥 Play
                    </button>
                  </div>

                  <div className="pet-adoption-cta">
                    <span className="pet-tagline">{siteData.pet.tagline}</span>
                    <a
                      href={siteData.pet.adoptionUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="push-button aero-btn alt pet-adopt-btn"
                    >
                      {siteData.pet.adoptionLabel}
                    </a>
                  </div>
                </div>
              </article>
            )}
          </section>
        )}

        {/* ── Guestbook ── */}
        {isWindowVisible('guestbook') && (
          <section
            className={`window guestbook-window glass${
              maximizedWindow === 'guestbook' ? ' window-maximized' : ''
            }`}
            id="guestbook"
          >
            <WindowTitleBar
              title={siteData.guestbook.windowTitle}
              onMinimize={() => minimizeWindow('guestbook')}
              onMaximize={() => toggleMaximizeWindow('guestbook')}
              onClose={() => minimizeWindow('guestbook')}
            />
            <div className="window-body">
              <WaterDroplets count={5} />
              <p className="guestbook-tip">{siteData.guestbook.tip}</p>
              <div className="guestbook-iframe-container">
                <iframe
                  src={siteData.guestbook.iframeSrc}
                  title={siteData.guestbook.iframeTitle}
                  className="guestbook-iframe"
                  scrolling="yes"
                />
              </div>
            </div>
          </section>
        )}

        {/* ── Footer ── */}
        <footer className="site-footer">
          <div className="footer-sprites" aria-hidden="true">
            <img
              src={spriteUrl(siteData.pokemonTeam[0].id)}
              alt=""
              className="footer-sprite"
            />
            <img
              src={spriteUrl(siteData.pokemonTeam[1].id)}
              alt=""
              className="footer-sprite footer-sprite-large"
            />
            <img
              src={spriteUrl(siteData.pokemonTeam[2].id)}
              alt=""
              className="footer-sprite"
            />
          </div>
          <a
            href={siteData.links.webringSourceHref}
            target="_blank"
            rel="noreferrer"
            className="footer-source-link"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="footer-source-icon"
            >
              <path
                fill="currentColor"
                d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.38 7.86 10.9.57.11.78-.25.78-.55 0-.27-.01-1.17-.01-2.12-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.69.08-.69 1.15.08 1.75 1.18 1.75 1.18 1.02 1.74 2.67 1.24 3.32.95.1-.74.4-1.24.72-1.53-2.55-.29-5.23-1.27-5.23-5.67 0-1.25.45-2.27 1.18-3.07-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.14 1.17A10.9 10.9 0 0 1 12 6.03c.97 0 1.95.13 2.86.38 2.18-1.48 3.13-1.17 3.13-1.17.63 1.59.24 2.76.12 3.05.74.8 1.18 1.82 1.18 3.07 0 4.41-2.69 5.37-5.26 5.66.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .3.2.67.79.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"
              />
            </svg>
            <span>{siteData.links.webringSourceLabel}</span>
          </a>
          <p>
            © {new Date().getFullYear()} Leonel Guerrero — Made with{' '}
            <a
              href="https://khang-nd.github.io/7.css/"
              target="_blank"
              rel="noreferrer"
            >
              7.css
            </a>
          </p>
          <div className="jp-ticker jp-ticker-footer">
            <div className="jp-ticker-inner">
              <span>{siteData.site.footerTicker}</span>
            </div>
          </div>
        </footer>
      </main>

      {/* ── Windows 7 Taskbar (appears when any window is minimized/closed) ── */}
      {minimizedWindows.length > 0 && (
        <aside className="aero-taskbar" aria-label="Minimized windows taskbar">
          <span className="aero-taskbar-orb" aria-hidden="true" />
          <div className="aero-taskbar-items">
            {minimizedWindows.map((id) => (
              <button
                key={id}
                type="button"
                className="aero-taskbar-pill"
                onClick={() => restoreWindow(id)}
              >
                {WINDOW_LABELS[id] || id}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="aero-taskbar-restore"
            onClick={() => setMinimizedWindows([])}
          >
            Restore All
          </button>
        </aside>
      )}
    </div>
  )
}

/* ── Pokémon Card Component ── */
function PokemonCard({ pokemon }) {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <div
      className="pokemon-card"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="pokemon-sprite-container">
        <img
          src={isHovered ? spriteUrl(pokemon.id) : spriteStatic(pokemon.id)}
          alt={`${pokemon.name} sprite`}
          className={`pokemon-sprite ${isHovered ? 'animated' : ''}`}
        />
      </div>
      <span className="pokemon-name">{pokemon.name}</span>
      <span className="pokemon-id">#{String(pokemon.id).padStart(3, '0')}</span>
    </div>
  )
}

export default App
