/**
 * Aero Webring — Zero-dependency Shadow DOM Web Component
 * Usage:
 *   <script src="https://lemonwebring.xyz/webring-widget.js" defer></script>
 *   <aero-webring site="your-slug" theme="aqua"></aero-webring>
 *
 * Themes: "aqua" (default), "glass", "compact"
 */
(function () {
  if (typeof window === 'undefined' || !window.customElements) return;
  if (window.customElements.get('aero-webring')) return;

  const currentScript = document.currentScript;
  const scriptBase = currentScript && currentScript.src
    ? new URL('.', currentScript.src).href
    : 'https://lemonwebring.xyz/';

  const DEFAULT_DATA_URL = new URL('webring.json', scriptBase).href;

  function normalizeUrl(input) {
    if (!input) return '';
    return String(input)
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .replace(/\/+$/, '');
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  class AeroWebringWidget extends HTMLElement {
    static get observedAttributes() {
      return ['site', 'theme', 'data-url'];
    }

    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._data = null;
    }

    connectedCallback() {
      this._loadAndRender();
    }

    attributeChangedCallback() {
      if (this.isConnected) {
        this._render();
      }
    }

    async _loadAndRender() {
      const dataUrl = this.getAttribute('data-url') || DEFAULT_DATA_URL;
      this._renderLoading();

      try {
        const res = await fetch(dataUrl, { mode: 'cors' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        this._data = await res.json();
        this._render();
      } catch {
        this._renderError();
      }
    }

    _getStyles(theme) {
      const isGlass = theme === 'glass';
      const isCompact = theme === 'compact';

      return `
        :host {
          display: inline-block;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          color: #0b3957;
          max-width: 100%;
        }
        .ring {
          position: relative;
          display: inline-flex;
          flex-direction: ${isCompact ? 'row' : 'column'};
          align-items: center;
          gap: ${isCompact ? '10px' : '8px'};
          padding: ${isCompact ? '6px 12px' : '10px 14px'};
          border-radius: ${isCompact ? '999px' : '12px'};
          background: ${
            isGlass
              ? 'linear-gradient(180deg, rgba(255,255,255,0.62) 0%, rgba(210,242,255,0.42) 50%, rgba(165,224,255,0.34) 100%)'
              : 'linear-gradient(180deg, #f3fcff 0%, #c8eeff 48%, #9cdfff 52%, #cbf7ef 100%)'
          };
          backdrop-filter: blur(12px) saturate(1.5);
          -webkit-backdrop-filter: blur(12px) saturate(1.5);
          border: 1px solid ${isGlass ? 'rgba(255,255,255,0.75)' : 'rgba(56, 134, 189, 0.7)'};
          box-shadow:
            0 1px 0 rgba(255,255,255,0.92) inset,
            0 6px 18px rgba(15, 76, 128, 0.18);
          box-sizing: border-box;
          flex-wrap: wrap;
          justify-content: center;
        }
        .header {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-size: 13px;
          font-weight: 700;
          color: #073352;
        }
        .orb {
          width: 12px;
          height: 12px;
          border-radius: 50%;
          flex-shrink: 0;
          background: radial-gradient(circle at 32% 30%, #ffffff 0%, #b4ffde 45%, #0ea5e9 100%);
          border: 1px solid rgba(255,255,255,0.9);
          box-shadow: 0 0 6px rgba(56, 189, 248, 0.7);
        }
        .title-link {
          color: #073352;
          text-decoration: none;
        }
        .title-link:hover {
          text-decoration: underline;
        }
        .controls {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
          justify-content: center;
        }
        .btn {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 4px 10px;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 600;
          color: #093b5e;
          text-decoration: none;
          background: linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(210,244,255,0.88) 50%, rgba(164,225,255,0.85) 100%);
          border: 1px solid rgba(72, 141, 194, 0.65);
          box-shadow: 0 1px 0 rgba(255,255,255,0.9) inset, 0 2px 5px rgba(15, 76, 128, 0.12);
          transition: transform 140ms ease, box-shadow 140ms ease;
        }
        .btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 1px 0 rgba(255,255,255,0.95) inset, 0 4px 10px rgba(15, 76, 128, 0.22);
        }
        .btn.mint {
          background: linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(224,255,242,0.92) 50%, rgba(176,250,221,0.88) 100%);
          border-color: rgba(74, 165, 138, 0.65);
        }
        .meta {
          font-size: 11px;
          color: #215778;
          opacity: 0.9;
        }
      `;
    }

    _renderLoading() {
      const theme = this.getAttribute('theme') || 'aqua';
      this.shadowRoot.innerHTML = `
        <style>${this._getStyles(theme)}</style>
        <nav class="ring" aria-label="Aero Webring">
          <span class="header"><span class="orb"></span>Loading Aero Webring…</span>
        </nav>
      `;
    }

    _renderError() {
      const theme = this.getAttribute('theme') || 'aqua';
      this.shadowRoot.innerHTML = `
        <style>${this._getStyles(theme)}</style>
        <nav class="ring" aria-label="Aero Webring">
          <span class="header">
            <span class="orb"></span>
            <a class="title-link" href="https://lemonwebring.xyz/#webring" target="_top" rel="noopener">Aero Webring</a>
          </span>
          <a class="btn" href="https://lemonwebring.xyz/#webring" target="_top" rel="noopener">Directory</a>
        </nav>
      `;
    }

    _render() {
      if (!this._data || !Array.isArray(this._data.members) || this._data.members.length === 0) {
        this._renderError();
        return;
      }

      const theme = this.getAttribute('theme') || 'aqua';
      const siteAttr = (this.getAttribute('site') || '').trim().toLowerCase();
      const currentOrigin = normalizeUrl(window.location.href);
      const members = this._data.members;

      let idx = members.findIndex((m) => {
        if (siteAttr && m.slug && m.slug.toLowerCase() === siteAttr) return true;
        const mNorm = normalizeUrl(m.url);
        if (siteAttr && mNorm === normalizeUrl(siteAttr)) return true;
        return mNorm && currentOrigin.startsWith(mNorm);
      });

      const found = idx !== -1;
      if (!found) idx = 0;

      const prevSite = members[(idx - 1 + members.length) % members.length];
      const nextSite = members[(idx + 1) % members.length];
      const otherSites = members.length > 1 ? members.filter((_, i) => i !== idx) : members;
      const randomSite = otherSites[Math.floor(Math.random() * otherSites.length)];

      const ringName = escapeHtml(this._data.name || 'Aero Webring');
      const homepage = escapeHtml((this._data.homepage || 'https://lemonwebring.xyz').replace(/\/$/, '') + '/#webring');

      this.shadowRoot.innerHTML = `
        <style>${this._getStyles(theme)}</style>
        <nav class="ring" aria-label="${ringName}">
          <span class="header">
            <span class="orb" aria-hidden="true"></span>
            <a class="title-link" href="${homepage}" target="_top" rel="noopener">${ringName}</a>
          </span>
          <div class="controls">
            <a class="btn" href="${escapeHtml(prevSite.url)}" target="_top" rel="noopener" title="Previous: ${escapeHtml(prevSite.name)}">← Prev</a>
            <a class="btn mint" href="${escapeHtml(randomSite.url)}" target="_top" rel="noopener" title="Random: ${escapeHtml(randomSite.name)}">🎲 Random</a>
            <a class="btn" href="${escapeHtml(nextSite.url)}" target="_top" rel="noopener" title="Next: ${escapeHtml(nextSite.name)}">Next →</a>
          </div>
          ${!found && theme !== 'compact' ? `<span class="meta">Previewing ring · <a class="title-link" href="${homepage}" target="_top">Join ring</a></span>` : ''}
        </nav>
      `;
    }
  }

  window.customElements.define('aero-webring', AeroWebringWidget);
})();
