# design-scheme.md — Apple Pitch Black Glassmorphism Design Token System

> Implemented in **`app/globals.css`**. Every page route consumes these tokens via the
> shared utility classes below — no page may hand-roll its own glass styles.
> Aesthetic target: OLED pitch black with specular, frosted-glass surfaces in the
> manner of Apple's visionOS / iOS dark materials.

---

## 1. Core Philosophy

1. **True black canvas** (`#000000`) — OLED pixels turn fully off; UI floats as light.
2. **Depth = blur + translucency**, never drop-shadow-on-gray. Layers read through
   backdrop-filter over ambient halos.
3. **Specular realism** — every surface carries a 1px top highlight like light
   catching a beveled edge.
4. **Motion obeys springs** — one canonical easing curve everywhere; nothing linear,
   nothing bouncy-cartoonish.

## 2. Color Palette

### 2.1 Canvas & ambient halos

```css
body {
  background-color: #000000;
  background-image:
    radial-gradient(ellipse 80% 50% at 20% -10%, rgba(6,182,212,0.08), transparent 60%),
    radial-gradient(ellipse 60% 40% at 85% 110%, rgba(139,92,246,0.07), transparent 60%);
}
```

| Token | Value | Use |
|---|---|---|
| `--bg-pitch` | `#000000` | Page background |
| `--halo-cyan` | `rgba(6,182,212,0.08)` | Ambient radial glow (top-left bias) |
| `--halo-violet` | `rgba(139,92,246,0.07)` | Counter glow (bottom-right) |

### 2.2 Accents & semantics

| Token | Value | Use |
|---|---|---|
| `--accent-cyan` | `#22d3ee` | Primary action, focus ring, live indicators |
| `--accent-emerald` | `#34d399` | Success, in-stock badges |
| `--accent-violet` | `#a78bfa` | AI/vision features (Tab 4, inspector) |
| `--accent-amber` | `#fbbf24` | Low-stock warning, due-soon loans |
| `--danger-red` | `#f87171` | Destructive admin controls, out-of-stock |
| `--text-primary` | `rgba(255,255,255,0.95)` | Headings |
| `--text-secondary` | `rgba(255,255,255,0.60)` | Body copy |
| `--text-tertiary` | `rgba(255,255,255,0.35)` | Captures, metadata |

## 3. Glassmorphism Rules

### 3.1 The canonical surface — `.glass-card`

```css
.glass-card {
  background: rgba(17, 24, 39, 0.42);
  -webkit-backdrop-filter: blur(32px) saturate(200%);
  backdrop-filter: blur(32px) saturate(200%);
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 24px;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.12),   /* specular top edge */
    0 24px 48px -12px rgba(0, 0, 0, 0.6);       /* depth under glass */
  transition: transform 0.5s cubic-bezier(0.16, 1, 0.3, 1),
              box-shadow 0.5s cubic-bezier(0.16, 1, 0.3, 1),
              border-color 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}
.glass-card:hover {
  border-color: rgba(255, 255, 255, 0.16);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.18),
    0 32px 64px -16px rgba(0, 0, 0, 0.7);
}
```

**Blur law:** primary surfaces `blur(32px) saturate(200%)`; nested/secondary panels
may drop to `blur(18px) saturate(160%)`; never below 12px or the material reads as
flat gray. **Translucent border law:** resting `rgba(255,255,255,0.09)`, hover
`rgba(255,255,255,0.16)`, active/focus tinted toward cyan at `0.25`.

### 3.2 Glow utilities

```css
.glow-cyan   { box-shadow: 0 0 24px rgba(34,211,238,0.35), 0 0 64px rgba(34,211,238,0.15); }
.glow-emerald{ box-shadow: 0 0 24px rgba(52,211,153,0.30), 0 0 56px rgba(52,211,153,0.12); }
.glow-danger { box-shadow: 0 0 24px rgba(248,113,113,0.30); }
```

Applied to: primary CTAs and the kiosk reticle (`glow-cyan`), success toasts and
in-stock pills (`glow-emerald`), Emergency Reset (`glow-danger`). Glows always layer
*on top of* the glass shadow stack, replacing it while lit.

### 3.3 Shimmer sweep & animated badge

```css
.shimmer-sweep { position: relative; overflow: hidden; }
.shimmer-sweep::after {
  content: ''; position: absolute; inset: 0;
  background: linear-gradient(105deg, transparent 40%,
              rgba(255,255,255,0.10) 50%, transparent 60%);
  transform: translateX(-100%);
  transition: transform 0.9s cubic-bezier(0.16, 1, 0.3, 1);
}
.shimmer-sweep:hover::after { transform: translateX(100%); }

@keyframes shimmer-badge {
  0%   { background-position: 200% center; }
  100% { background-position: -200% center; }
}
.shimmer-badge {
  background: linear-gradient(90deg, #22d3ee 0%, #a78bfa 25%, #22d3ee 50%, #a78bfa 75%, #22d3ee 100%);
  background-size: 200% auto;
  animation: shimmer-badge 4s linear infinite;
  -webkit-background-clip: text; background-clip: text; color: transparent;
}   /* text variant; for pill badges use the same gradient on background with white text */
```

Hover sweep runs once per hover entry (900 ms). Badge shimmer loops continuously but
is reserved for ≤2 elements per screen (hero metric, verified-PIN badge).

## 4. Typography

```css
font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text',
             'Inter', 'Segoe UI', Roboto, sans-serif;
font-feature-settings: 'ss01', 'cv11';  /* SF alternate glyphs where available */
-webkit-font-smoothing: antialiased;
letter-spacing: -0.02em;                 /* display sizes only */
```

| Role | Size / line-height | Weight |
|---|---|---|
| Hero title | clamp(2.5rem → 4rem) / 1.05 | 700, tight −0.03em tracking |
| Section heading | 1.5rem–2rem / 1.15 | 600 |
| Card title | 1.125rem / 1.3 | 600 |
| Body | 0.9375rem / 1.6 | 400, `--text-secondary` |
| Metric number | 2.25rem / 1 | 700, tabular-nums |
| Caption/meta | 0.75rem / 1.4 | 500 uppercase, +0.08em tracking, `--text-tertiary` |

## 5. Animation & Spring Parameters

Canonical easing — the "Apple spring":

```css
--spring: cubic-bezier(0.16, 1, 0.3, 1);
/* Framer Motion equivalent: type: 'spring', stiffness: 260, damping: 26, mass: 1 */
```

| Interaction | Duration | Curve | Notes |
|---|---|---|---|
| Card hover lift | 500 ms | spring | `translateY(-4px)` + border brighten |
| Modal enter | 450 ms | spring | scale 0.96→1, opacity 0→1 |
| Tab underline | 350 ms | spring | layoutId shared element (Framer Motion) |
| Shimmer sweep | 900 ms | spring | single pass per hover |
| Badge gradient loop | 4 s | linear | continuous |
| Reticle pulse | 2 s ease-in-out infinite | opacity 0.6↔1, subtle scale 1↔1.02 |
| Error shake | 380 ms | keyframed ±6px × 3 | failed PIN/barcode verification |
| SSE stock tick | 300 ms | spring | changed metric flashes `glow-cyan` once |

Reduced motion: wrap looping animations in
`@media (prefers-reduced-motion: reduce) { animation: none; transition-duration: 0.01ms; }`.

## 6. Component Recipes

| Class / recipe | Composition |
|---|---|
| `.glass-card` | base surface for every panel, modal, access card |
| `.glass-card .shimmer-sweep` | landing access cards (`/scan`, `/manual-entry`, `/register-barcode`, `/inventory`) |
| `.glow-cyan` | kiosk reticle frame, primary "Verify" buttons, live SSE indicator dot |
| `.shimmer-badge` | hero metric highlights, verified-PIN badge, recognized-part name |
| `.glass-card` + `border-radius: 9999px` | filter chips on `/inventory` (Microcontroller, Sensor, Actuator, Power) |
| ID-1 print card (`/print-barcode`) | matte variant: **no blur/glow** (print fidelity) — pure white card, black marks, exact 85.60 mm × 53.98 mm ratio |

Dark-mode is mandatory and sole theme; no light variant exists by design.
