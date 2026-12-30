---
version: 1.0.0
name: SMP-Apple-Grade-Design-System
description: Academic Editorial meets Apple Liquid Glass. Preserves SMP's calm mathematical identity (Light, Dark, and Parchment canvases; Playfair Display, EB Garamond, and JetBrains Mono typography; monochrome SVG icons; SMP Teal accent) with Apple-grade spatial rhythm, specular glass chrome, ambient shadows, spring physics, and WCAG AA accessibility.

brand:
  primary: "#009eb3"
  primary-hover: "#008294"
  primary-on-dark: "#5ce1e6"
  accent-amber: "#d97706"
  accent-emerald: "#16a34a"
  accent-crimson: "#dc2626"

themes:
  light:
    canvas: "#f4f6f9"
    paper: "#ffffff"
    surface: "rgba(255, 255, 255, 0.94)"
    surface-solid: "#ffffff"
    field: "#f1f5f9"
    text: "#0f172a"
    text-secondary: "#334155"
    muted: "#475569" # 7.5:1 on #ffffff (WCAG AAA)
    line: "rgba(15, 23, 42, 0.10)"
    specular: "rgba(255, 255, 255, 0.72)"
  dark:
    canvas: "#0b1120"
    paper: "#141c28"
    surface: "rgba(20, 28, 40, 0.94)"
    surface-solid: "#141c28"
    field: "#1e293b"
    text: "#f1f5f9"
    text-secondary: "#cbd5e1"
    muted: "#94a3b8" # 5.4:1 on #141c28 (WCAG AA)
    line: "rgba(255, 255, 255, 0.12)"
    specular: "rgba(255, 255, 255, 0.10)"
  parchment:
    canvas: "#ece8dd"
    paper: "#faf8f2"
    surface: "rgba(250, 248, 242, 0.94)"
    surface-solid: "#faf8f2"
    field: "#f1ece0"
    text: "#1e293b"
    text-secondary: "#334155"
    muted: "#57534e" # 6.7:1 on #faf8f2 (WCAG AA+)
    line: "rgba(30, 41, 59, 0.12)"
    specular: "rgba(255, 255, 255, 0.65)"

typography:
  display:
    fontFamily: "'Playfair Display', Georgia, serif"
    letterSpacing: "-0.02em"
    lineHeight: 1.15
  math-prose:
    fontFamily: "'EB Garamond', Georgia, serif"
    lineHeight: 1.55
  ui-mono:
    fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace"
    letterSpacing: "-0.01em"
    lineHeight: 1.35
  scale:
    page-title: "28px / 700"
    section-heading: "18px / 700"
    modal-title: "15px / 700"
    body: "14px / 400"
    control: "13px / 600"
    caption: "12px / 500"
    micro: "11px / 600"

materials:
  liquid-glass-light: "background: rgba(255, 255, 255, 0.88); backdrop-filter: blur(20px) saturate(185%); border: 1px solid rgba(15, 23, 42, 0.08); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.72), 0 12px 32px rgba(15, 23, 42, 0.10), 0 2px 6px rgba(15, 23, 42, 0.04);"
  liquid-glass-dark: "background: rgba(20, 28, 40, 0.86); backdrop-filter: blur(22px) saturate(175%); border: 1px solid rgba(255, 255, 255, 0.12); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 16px 40px rgba(0, 0, 0, 0.36), 0 2px 8px rgba(0, 0, 0, 0.20);"

radius:
  pill: "9999px"
  modal: "20px"
  card: "16px"
  popover: "16px"
  control: "10px"
  badge: "6px"

spacing:
  grid: "4px / 8px base unit"
  bento-gap: "8px desktop / 6px compact"
  section-gap: "20px"
  card-padding: "14px 16px"
  modal-padding: "20px 22px"

motion:
  ease-spring: "cubic-bezier(0.22, 1, 0.36, 1)"
  ease-bounce: "cubic-bezier(0.32, 1.18, 0.5, 1)"
  duration-press: "100ms"
  duration-popover: "200ms"
  duration-modal: "260ms"
  duration-theme: "420ms"
  reduced-motion: "Disable transforms & keyframe animations under prefers-reduced-motion: reduce"

accessibility:
  contrast-minimum: "4.5:1 for body & UI labels across Light, Dark, and Parchment"
  touch-target-desktop: "36px–40px minimum"
  touch-target-mobile-ipad: "40px–44px minimum on @media (pointer: coarse)"
  safe-area: "Respect env(safe-area-inset-*) on notched iPhones & iPadOS Home Indicator"
  focus-ring: "2px solid var(--studio-accent) with 2px offset on :focus-visible"
  icons: "Monochrome inline SVG only — no emoji icons inside core toolbars"
---

# SMP Apple-Grade Design System

## 1. Philosophy
1. **Clarity:** Mathematics stays front and center. Chrome uses subtle hairlines (`1px solid var(--studio-line)`) and restrained monochrome icons so equations, diagrams, and handwritten proofs dominate the canvas.
2. **Deference:** Floating toolbars (`Dynamic Island`, top bar, popovers, Quick Look) use frosted Liquid Glass translucency that lets the paper gently bleed through without sacrificing legibility.
3. **Depth:** Layer hierarchy relies on multi-layer ambient shadows (never harsh pure-black drop shadows), specular inner top hairlines, and uniform GPU-composited spring motion (`transform` + `opacity` only).

## 2. Semantic Token Map (CSS Variables)
All SMP Studio modals, popovers, segmented controls, and buttons consume semantic tokens so switching Light / Dark / Parchment updates every surface coherently:

| Token | Light | Dark | Parchment |
|---|---|---|---|
| `--studio-surface` | `rgba(255,255,255,0.95)` | `rgba(20,28,40,0.95)` | `rgba(250,248,242,0.95)` |
| `--studio-field` | `#f1f5f9` | `#1e293b` | `#f1ece0` |
| `--studio-text` | `#0f172a` | `#f1f5f9` | `#1e293b` |
| `--studio-muted` | `#475569` | `#94a3b8` | `#57534e` |
| `--studio-line` | `rgba(15,23,42,0.10)` | `rgba(255,255,255,0.12)` | `rgba(30,41,59,0.12)` |
| `--studio-accent` | `#009eb3` | `#5ce1e6` | `#009eb3` |

## 3. Component & Layout Rules
- **Bento Quick Launch Grid:** Balanced equal-height tiles (`align-items: stretch`), no orphan cells, crisp `translateY(-2px)` hover, `scale(0.968)` tactile press.
- **Popovers & Modals:** Solid-feeling high-alpha frosted surface (`0.94–0.96`), `16px–20px` radius, `0.5px–1px` specular border, single-line header with circular close control.
- **Dynamic Island:** Anchored top edge so switching modes (`Viết` / `Sơ đồ` / `Hình` / `Toán`) never jumps vertically; 40–44px tap targets on touch devices.
- **Security & Robustness:** Never inject untrusted HTML via `innerHTML` or unvalidated `iframe` URLs; enforce `referrerPolicy="no-referrer"`, payload bounds on `#smp=` share links and `.smpnote` imports, and preserve MathJax CHTML & Astro `<ClientRouter />`.
