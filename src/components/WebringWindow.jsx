import { useEffect, useMemo, useState } from 'react'

function getRandomMember(members, excludeIndex) {
  if (!members.length) return null
  if (members.length === 1) return members[0]
  const pool = members.filter((_, idx) => idx !== excludeIndex)
  return pool[Math.floor(Math.random() * pool.length)]
}

export function WebringWindow({
  config,
  ringData,
  ringError,
  onMinimize,
  onMaximize,
  onClose,
  isMaximized,
  WaterDroplets,
}) {
  const [activeTab, setActiveTab] = useState('directory')
  const [selectedTag, setSelectedTag] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')

  // Embed customizer state
  const [embedMode, setEmbedMode] = useState('widget')
  const [widgetTheme, setWidgetTheme] = useState('aqua')
  const [customSlug, setCustomSlug] = useState(config.siteSlug || 'your-slug')
  const [copiedKey, setCopiedKey] = useState('')

  // Join JSON generator state
  const [joinForm, setJoinForm] = useState({
    slug: '',
    name: '',
    owner: '',
    url: '',
    description: '',
    tags: 'Aero, Personal',
  })

  // Load the standalone Shadow DOM widget script once for live preview
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.customElements && window.customElements.get('aero-webring')) return
    const existing = document.querySelector('script[data-aero-webring-script]')
    if (existing) return

    const script = document.createElement('script')
    script.src = '/webring-widget.js'
    script.async = true
    script.dataset.aeroWebringScript = 'true'
    document.body.appendChild(script)
  }, [])

  const members = useMemo(() => ringData?.members ?? [], [ringData])

  const currentIndex = useMemo(() => {
    const idx = members.findIndex((m) => m.slug === config.siteSlug)
    return idx >= 0 ? idx : 0
  }, [members, config.siteSlug])

  const prevSite = members.length
    ? members[(currentIndex - 1 + members.length) % members.length]
    : null
  const nextSite = members.length
    ? members[(currentIndex + 1) % members.length]
    : null

  const allTags = useMemo(() => {
    const tagSet = new Set(['All'])
    members.forEach((m) => {
      ;(m.tags || []).forEach((t) => tagSet.add(t))
    })
    return Array.from(tagSet)
  }, [members])

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return members.filter((m) => {
      const matchesTag =
        selectedTag === 'All' || (m.tags || []).includes(selectedTag)
      const matchesQuery =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.owner.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        (m.tags || []).some((t) => t.toLowerCase().includes(q))
      return matchesTag && matchesQuery
    })
  }, [members, selectedTag, searchQuery])

  const homepage = (ringData?.homepage || 'https://lemonwebring.xyz').replace(/\/$/, '')
  const widgetUrl = ringData?.widgetUrl || `${homepage}/webring-widget.js`
  const badgeUrl = ringData?.badgeUrl || `${homepage}/webring-badge-88x31.svg`
  const safeSlug = (customSlug || 'your-slug')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-') || 'your-slug'

  const embedSnippet = useMemo(() => {
    if (embedMode === 'widget') {
      return `<script src="${widgetUrl}" defer></script>\n<aero-webring site="${safeSlug}" theme="${widgetTheme}"></aero-webring>`
    }
    if (embedMode === 'badge') {
      return `<a href="${homepage}/#webring" target="_blank" rel="noopener">\n  <img src="${badgeUrl}" alt="Aero Webring" width="88" height="31" />\n</a>`
    }
    return `<nav aria-label="Aero Webring">\n  <a href="${homepage}/?ring=prev&from=${safeSlug}">← Prev</a> |\n  <a href="${homepage}/#webring">Aero Webring</a> |\n  <a href="${homepage}/?ring=random&from=${safeSlug}">🎲 Random</a> |\n  <a href="${homepage}/?ring=next&from=${safeSlug}">Next →</a>\n</nav>`
  }, [embedMode, widgetUrl, safeSlug, widgetTheme, homepage, badgeUrl])

  const generatedMemberJson = useMemo(() => {
    const cleanSlug = (joinForm.slug || 'my-aero-site')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'my-aero-site'

    const parsedTags = joinForm.tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)

    return JSON.stringify(
      {
        slug: cleanSlug,
        name: joinForm.name.trim() || 'My Aero Site',
        owner: joinForm.owner.trim() || '@yourhandle',
        url: joinForm.url.trim() || 'https://yoursite.example',
        description:
          joinForm.description.trim() ||
          'My hand-coded Frutiger Aero personal corner on the small web.',
        tags: parsedTags.length ? parsedTags : ['Aero'],
        accent: '#4b97ff',
        badge: '',
        rss: '',
      },
      null,
      2
    )
  }, [joinForm])

  const handleCopy = (text, key) => {
    if (!navigator.clipboard) return
    navigator.clipboard.writeText(text)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(''), 2000)
  }

  const handleOpenRandom = () => {
    const target = getRandomMember(members, currentIndex)
    if (target) {
      window.open(target.url, '_blank', 'noopener,noreferrer')
    }
  }

  return (
    <section
      className={`window webring-window glass${isMaximized ? ' window-maximized' : ''}`}
      id="webring"
      aria-labelledby="webring-window-title"
    >
      <div className="title-bar">
        <div className="title-bar-text" id="webring-window-title">
          {config.windowTitle}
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

      <div className="window-body webring-body">
        {WaterDroplets && <WaterDroplets count={5} />}

        {/* ── Live Ring Surfing Bar ── */}
        <div className="webring-surf-bar">
          <div className="webring-surf-info">
            <span className="webring-live-pill">
              <span className="webring-live-orb" aria-hidden="true" />
              {ringData?.name || 'Aero Webring'} · {members.length} sites
            </span>
            <p className="webring-tagline">
              {ringData?.tagline ||
                'Surf hand-picked Frutiger Aero & small-web sites in a circular loop.'}
            </p>
          </div>

          <div className="webring-surf-actions">
            {prevSite && (
              <a
                href={prevSite.url}
                target="_blank"
                rel="noreferrer"
                className="push-button aero-btn webring-nav-btn"
                title={`Previous: ${prevSite.name}`}
              >
                ← Prev: {prevSite.name}
              </a>
            )}
            <button
              type="button"
              className="push-button aero-btn alt webring-nav-btn"
              onClick={handleOpenRandom}
              disabled={!members.length}
            >
              🎲 Random Site
            </button>
            {nextSite && (
              <a
                href={nextSite.url}
                target="_blank"
                rel="noreferrer"
                className="push-button aero-btn webring-nav-btn"
                title={`Next: ${nextSite.name}`}
              >
                Next: {nextSite.name} →
              </a>
            )}
          </div>
        </div>

        {/* ── Tabs ── */}
        <div className="webring-tabs" role="tablist" aria-label="Webring sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'directory'}
            className={`webring-tab${activeTab === 'directory' ? ' active' : ''}`}
            onClick={() => setActiveTab('directory')}
          >
            🌐 Directory ({members.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'embed'}
            className={`webring-tab${activeTab === 'embed' ? ' active' : ''}`}
            onClick={() => setActiveTab('embed')}
          >
            🧩 Embed Widget
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'join'}
            className={`webring-tab${activeTab === 'join' ? ' active' : ''}`}
            onClick={() => setActiveTab('join')}
          >
            ✨ Join via GitHub PR
          </button>
        </div>

        {ringError && (
          <p className="webring-error">
            Could not load <code>{config.dataUrl}</code>. Make sure{' '}
            <code>public/webring.json</code> is present.
          </p>
        )}

        {/* ── Tab 1: Directory ── */}
        {activeTab === 'directory' && (
          <div className="webring-tab-panel">
            <div className="webring-filters">
              <div className="webring-tag-pills">
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={`webring-tag-pill${selectedTag === tag ? ' active' : ''}`}
                    onClick={() => setSelectedTag(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
              <input
                type="search"
                className="webring-search"
                placeholder="Filter sites, owners, or tags…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Filter webring sites"
              />
            </div>

            <div className="webring-directory-grid">
              {filteredMembers.map((member, index) => (
                <a
                  key={member.slug}
                  href={member.url}
                  target="_blank"
                  rel="noreferrer"
                  className="webring-member-card"
                  style={{ '--card-accent': member.accent || '#4b97ff' }}
                >
                  <div className="webring-member-top">
                    <span className="webring-dot" aria-hidden="true" />
                    <div className="webring-member-headings">
                      <strong className="webring-member-name">{member.name}</strong>
                      <span className="webring-member-owner">by {member.owner}</span>
                    </div>
                    <span className="webring-member-index">
                      #{String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <p className="webring-member-desc">{member.description}</p>
                  <div className="webring-member-footer">
                    <div className="webring-member-tags">
                      {(member.tags || []).map((tag) => (
                        <span key={tag} className="webring-mini-tag">
                          {tag}
                        </span>
                      ))}
                    </div>
                    {member.badge && (
                      <img
                        src={member.badge}
                        alt={`${member.name} 88x31 badge`}
                        width="88"
                        height="31"
                        className="webring-member-badge"
                      />
                    )}
                  </div>
                </a>
              ))}
              {filteredMembers.length === 0 && (
                <p className="webring-empty">
                  No sites match &ldquo;{searchQuery}&rdquo; in {selectedTag}.
                </p>
              )}
            </div>
          </div>
        )}

        {/* ── Tab 2: Embed Widget Customizer ── */}
        {activeTab === 'embed' && (
          <div className="webring-tab-panel webring-embed-panel">
            <div className="webring-embed-controls">
              <div className="webring-control-group">
                <span className="webring-control-label">Embed Format</span>
                <div className="webring-segmented">
                  <button
                    type="button"
                    className={embedMode === 'widget' ? 'active' : ''}
                    onClick={() => setEmbedMode('widget')}
                  >
                    Aero Web Component
                  </button>
                  <button
                    type="button"
                    className={embedMode === 'badge' ? 'active' : ''}
                    onClick={() => setEmbedMode('badge')}
                  >
                    88×31 Badge
                  </button>
                  <button
                    type="button"
                    className={embedMode === 'nojs' ? 'active' : ''}
                    onClick={() => setEmbedMode('nojs')}
                  >
                    Pure HTML (No JS)
                  </button>
                </div>
              </div>

              {embedMode === 'widget' && (
                <div className="webring-control-group">
                  <span className="webring-control-label">Widget Theme</span>
                  <div className="webring-segmented">
                    {['aqua', 'glass', 'compact'].map((t) => (
                      <button
                        key={t}
                        type="button"
                        className={widgetTheme === t ? 'active' : ''}
                        onClick={() => setWidgetTheme(t)}
                      >
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {embedMode !== 'badge' && (
                <div className="webring-control-group">
                  <label className="webring-control-label" htmlFor="webring-slug-input">
                    Your Site Slug
                  </label>
                  <input
                    id="webring-slug-input"
                    type="text"
                    className="webring-input"
                    value={customSlug}
                    onChange={(e) => setCustomSlug(e.target.value)}
                    placeholder="your-site-slug"
                  />
                </div>
              )}
            </div>

            <div className="webring-preview-stage">
              <span className="webring-preview-label">Live Preview</span>
              {embedMode === 'widget' && (
                <aero-webring
                  site={safeSlug}
                  theme={widgetTheme}
                  data-url={config.dataUrl}
                />
              )}
              {embedMode === 'badge' && (
                <a href="#webring" className="webring-badge-preview-link">
                  <img
                    src="/webring-badge-88x31.svg"
                    alt="Aero Webring 88x31 Badge"
                    width="88"
                    height="31"
                  />
                </a>
              )}
              {embedMode === 'nojs' && (
                <div className="webring-nojs-preview">
                  <a href={`?ring=prev&from=${safeSlug}`}>← Prev</a>
                  <span>|</span>
                  <a href="#webring">Aero Webring</a>
                  <span>|</span>
                  <a href={`?ring=random&from=${safeSlug}`}>🎲 Random</a>
                  <span>|</span>
                  <a href={`?ring=next&from=${safeSlug}`}>Next →</a>
                </div>
              )}
            </div>

            <div className="webring-code-wrap">
              <textarea
                className="webring-code-box"
                readOnly
                rows={4}
                value={embedSnippet}
                onClick={(e) => e.target.select()}
                aria-label="Webring embed HTML code"
              />
              <button
                type="button"
                className="push-button aero-btn alt"
                onClick={() => handleCopy(embedSnippet, 'embed')}
              >
                {copiedKey === 'embed' ? 'Copied Snippet! ✅' : 'Copy Embed Code 📋'}
              </button>
            </div>
          </div>
        )}

        {/* ── Tab 3: Join via GitHub PR ── */}
        {activeTab === 'join' && (
          <div className="webring-tab-panel webring-join-panel">
            <ol className="webring-join-steps">
              {(config.joinSteps || []).map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>

            <div className="webring-join-builder">
              <div className="webring-join-fields">
                <input
                  type="text"
                  className="webring-input"
                  placeholder="slug (e.g. sky-garden)"
                  value={joinForm.slug}
                  onChange={(e) => setJoinForm({ ...joinForm, slug: e.target.value })}
                />
                <input
                  type="text"
                  className="webring-input"
                  placeholder="Site Name"
                  value={joinForm.name}
                  onChange={(e) => setJoinForm({ ...joinForm, name: e.target.value })}
                />
                <input
                  type="text"
                  className="webring-input"
                  placeholder="Owner / Handle"
                  value={joinForm.owner}
                  onChange={(e) => setJoinForm({ ...joinForm, owner: e.target.value })}
                />
                <input
                  type="url"
                  className="webring-input"
                  placeholder="https://yoursite.com"
                  value={joinForm.url}
                  onChange={(e) => setJoinForm({ ...joinForm, url: e.target.value })}
                />
                <input
                  type="text"
                  className="webring-input webring-input-full"
                  placeholder="Short description of your site"
                  value={joinForm.description}
                  onChange={(e) =>
                    setJoinForm({ ...joinForm, description: e.target.value })
                  }
                />
                <input
                  type="text"
                  className="webring-input webring-input-full"
                  placeholder="Tags (comma-separated, e.g. Aero, Blog, Shrine)"
                  value={joinForm.tags}
                  onChange={(e) => setJoinForm({ ...joinForm, tags: e.target.value })}
                />
              </div>

              <div className="webring-code-wrap">
                <textarea
                  className="webring-code-box webring-json-box"
                  readOnly
                  rows={10}
                  value={generatedMemberJson}
                  onClick={(e) => e.target.select()}
                  aria-label="Generated webring.json member entry"
                />
                <div className="webring-join-actions">
                  <button
                    type="button"
                    className="push-button aero-btn alt"
                    onClick={() => handleCopy(generatedMemberJson, 'join')}
                  >
                    {copiedKey === 'join' ? 'Copied JSON! ✅' : 'Copy JSON Entry 📋'}
                  </button>
                  <a
                    href={config.joinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="push-button aero-btn"
                  >
                    Open public/webring.json on GitHub →
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
