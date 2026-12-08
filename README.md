# Aero-Webring

A React + Vite Frutiger Aero personal site & **working small-web webring hub** built on top of `7.css`.

This repo is meant to be easy to fork and easy to join. Site content lives in [`src/siteData.json`](src/siteData.json), and the live webring member registry lives in [`public/webring.json`](public/webring.json).

## Features

- **Working Webring Engine (`webring.exe`)**:
  - Central [`public/webring.json`](public/webring.json) member registry with tag filters & search
  - Live `← Prev`, `🎲 Random`, and `Next →` ring surfing
  - Zero-dependency Shadow DOM Web Component ([`public/webring-widget.js`](public/webring-widget.js) → `<aero-webring>`) with `aqua`, `glass`, and `compact` themes
  - No-JS static redirect routes (`?ring=prev|next|random&from=<slug>`) for CSP/JS-restricted hosts
  - Custom glossy `88×31` SVG badge ([`public/webring-badge-88x31.svg`](public/webring-badge-88x31.svg)) & 88×31 Button Wall
  - GitHub PR onboarding template (`.github/PULL_REQUEST_TEMPLATE.md`) + automated weekly link-health GitHub Action (`.github/workflows/webring-check.yml`)
- **Interactive Frutiger Aero Desktop**:
  - Functional Windows 7 Minimize, Maximize, and Close buttons with a floating bottom Aero Taskbar for restoring minimized windows
  - Topbar Wallpaper Switcher (`wallpaper1.jpg` / `wallpaper2.jpg`) & **Lite Mode** toggle (pauses bubbles, sunbeams, marquees, and roaming NPCs)
  - `/now` micro-status box inside `about_me.txt`
  - Multi-track music player (`now_playing.wma`) with seek bar, volume slider, and mute toggle
  - Interactive virtual pet (`pet_adopt.exe` — Meneito) with Feed / Pet / Play actions persisted in `localStorage`
  - Pokémon sprite showcase powered by PokéAPI & JSON-driven desktop/static NPCs

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Join the Webring

1. Fork this repository on GitHub.
2. Add your site entry to [`public/webring.json`](public/webring.json) with a unique lowercase `slug`.
3. Validate locally with `npm run check:webring`.
4. Embed one of the snippets below on your site, then open a Pull Request!

### Embed the Shadow DOM Widget

```html
<script src="https://lemonwebring.xyz/webring-widget.js" defer></script>
<aero-webring site="your-slug" theme="aqua"></aero-webring>
```

### Embed the 88×31 Badge

```html
<a href="https://lemonwebring.xyz/#webring" target="_blank" rel="noopener">
  <img src="https://lemonwebring.xyz/webring-badge-88x31.svg" alt="Aero Webring" width="88" height="31" />
</a>
```

### Pure HTML (No JS) Ring Links

```html
<nav aria-label="Aero Webring">
  <a href="https://lemonwebring.xyz/?ring=prev&from=your-slug">← Prev</a> |
  <a href="https://lemonwebring.xyz/#webring">Aero Webring</a> |
  <a href="https://lemonwebring.xyz/?ring=random&from=your-slug">🎲 Random</a> |
  <a href="https://lemonwebring.xyz/?ring=next&from=your-slug">Next →</a>
</nav>
```

## Project Structure

- [`public/webring.json`](public/webring.json): central webring member list
- [`public/webring-widget.js`](public/webring-widget.js): standalone Shadow DOM `<aero-webring>` embed widget
- [`public/webring-badge-88x31.svg`](public/webring-badge-88x31.svg): glossy 88×31 Aero Webring badge
- [`src/components/WebringWindow.jsx`](src/components/WebringWindow.jsx): interactive `webring.exe` directory, embed customizer, and PR builder
- [`src/App.jsx`](src/App.jsx): desktop layout, window controls, pet, music player, and `?ring=` redirect handler
- [`src/siteData.json`](src/siteData.json): editable personal site content & NPCs
- [`scripts/check-webring.mjs`](scripts/check-webring.mjs): schema & live reachability validator

## Scripts

```bash
npm run dev
npm run build
npm run lint
npm run check:webring
```
