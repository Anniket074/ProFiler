# Design System: Workbench

## 1. Visual Theme & Atmosphere
A focused, tactile desktop studio for daily work — balancing "Daily App Balanced" density (5/10) with crisp architectural precision. The atmosphere feels like a well-lit industrial design desk: calm neutral surfaces, hairline structural borders, zero visual noise, and purposeful micro-motion. Supports both a warm Charcoal Dark mode (default for desktop focus) and an Alabaster Light mode.

## 2. Color Palette & Roles

### Dark Mode (Default Desktop Studio)
- **Obsidian Canvas** (`#0F1115`) — Primary application background (never pure `#000000`)
- **Graphite Surface** (`#161920`) — Sidebar, elevated panels, and cards
- **Slate Elevated** (`#1E222B`) — Hover states, active list items, command palette surface
- **Porcelain Ink** (`#F4F4F5`) — Primary headings and body text
- **Ash Muted** (`#A1A1AA`) — Secondary labels, timestamps, and metadata
- **Hairline Border** (`rgba(255, 255, 255, 0.08)`) — Structural 1px dividers and panel edges
- **Studio Teal** (`#14B8A6`) — Single calibrated accent (saturation < 80%) for primary CTAs, active indicators, and focus rings

### Light Mode
- **Alabaster Canvas** (`#F8F9FA`) — Primary background surface
- **Pure Surface** (`#FFFFFF`) — Cards, panels, and editor canvas
- **Charcoal Ink** (`#18181B`) — Primary text (Zinc-900)
- **Muted Steel** (`#71717A`) — Secondary text and metadata
- **Whisper Border** (`rgba(24, 24, 27, 0.09)`) — Structural 1px lines
- **Studio Teal** (`#0D9488`) — Single calibrated accent for primary actions and focus rings

## 3. Typography Rules
- **Display & UI:** `Geist Sans` — Tight tracking (`-0.02em`) on headings, weight-driven hierarchy (`500`/`600`), never screaming sizes
- **Body & Notes:** `Geist Sans` — Relaxed leading (`1.6`), max `68ch` measure in the document editor
- **Mono & Numbers:** `Geist Mono` — Tabular numerals for timers, task counts, keyboard shortcuts (`Ctrl+K`), timestamps, and file paths
- **Banned:** `Inter`, generic serifs, `LABEL // YEAR` conventions

## 4. Component Stylings
- **Buttons:** Flat, tactile `-1px` press feedback on `:active`, zero neon outer glows. Primary uses Studio Teal fill; secondary uses subtle surface border.
- **Cards & Panels:** `12px` (`0.75rem`) radius with `1px` hairline border and subtle surface contrast rather than heavy drop shadows.
- **Inputs:** Clean `1px` border, crisp focus ring in Studio Teal, clear placeholder contrast.
- **Command Palette (`Ctrl+K`):** Centered floating modal with backdrop blur, instant keyboard navigation, grouped actions, and mono shortcut badges.
- **Empty States:** Composed, calm prompts with a single clear action to create the first item.

## 5. Layout Principles
- **App Shell:** Custom frameless-friendly titlebar/header (`44px`), collapsible left navigation rail (`228px`), and fluid main workspace canvas.
- **Asymmetric Dashboard:** 12-column CSS Grid (8-column primary focus + 4-column contextual rail) instead of generic 3-equal-card rows.
- **Clean Spatial Separation:** Every element occupies its own zone; zero overlapping text or floating clutter.

## 6. Motion & Interaction
- **Transitions:** Hardware-accelerated `transform` and `opacity` only (`150ms–220ms cubic-bezier(0.22, 1, 0.36, 1)`).
- **Micro-Interactions:** Subtle active indicator dot on running Focus Timer, tactile Kanban column hover highlights, smooth view transitions.

## 7. Anti-Patterns (Banned)
- No emojis anywhere in UI chrome or labels (use `lucide-react` icons only)
- No `Inter` font
- No pure black (`#000000`)
- No AI purple/blue neon glows or gradients
- No fabricated metrics or fake uptime/analytics numbers — all counts reflect real user data
- No AI copywriting clichés ("Elevate", "Seamless", "Unleash", "Next-Gen")
