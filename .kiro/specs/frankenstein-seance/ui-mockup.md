# UI Mockup - Frankenstein's Séance

## Visual Layout with Framework Indicators

```
┌─────────────────────────────────────────────────────────────────┐
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  🕯️ FRANKENSTEIN'S SÉANCE 🕯️              [⚡ Vue.js]   │   │
│  │  Channel the spirits of legendary programmers             │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌─────────────────────────┐  ┌──────────────────────────────┐  │
│  │  📁 Upload Your Code    │  │  👻 Legendary Programmers    │  │
│  │         [🔥 Svelte]     │  │         [🅰️ Angular]         │  │
│  │                         │  │                              │  │
│  │  ┌──────────────────┐  │  │  ┌────────────────────────┐ │  │
│  │  │ Drag & Drop      │  │  │  │  Grace Hopper (1960s)  │ │  │
│  │  │ or Click to      │  │  │  │  "Always close your    │ │  │
│  │  │ Browse           │  │  │  │   files! In COBOL..."  │ │  │
│  │  └──────────────────┘  │  │  └────────────────────────┘ │  │
│  │                         │  │                              │  │
│  │  Or try a sample:       │  │  ┌────────────────────────┐ │  │
│  │  ▼ Memory Leak (Python) │  │  │  Dennis Ritchie (1970s)│ │  │
│  │  ▼ SQL Injection (JS)   │  │  │  "In C, we'd use RAII  │ │  │
│  │  ▼ Performance Issue    │  │  │   pattern..."          │ │  │
│  │                         │  │  └────────────────────────┘ │  │
│  │  [Analyze Code]         │  │                              │  │
│  └─────────────────────────┘  │  ┌────────────────────────┐ │  │
│                                │  │  Graydon Hoare (2010s) │ │  │
│  ════════════════════════════  │  │  "Rust's ownership     │ │  │
│  ╱╲╱╲╱╲╱╲╱╲╱╲╱╲╱╲╱╲╱╲╱╲╱╲╱╲  │  │   prevents this..."    │ │  │
│  (Stitching visual effect)     │  └────────────────────────┘ │  │
│                                └──────────────────────────────┘  │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  ⚡ THE FINAL VERDICT                    [💠 Solid.js]   │   │
│  │                                                           │   │
│  │  After channeling the spirits, here's what you must do:  │   │
│  │                                                           │   │
│  │  1. Close file handle on line 15 (use context manager)   │   │
│  │  2. Reduce cyclomatic complexity in process_data()       │   │
│  │  3. Add type hints for better static analysis            │   │
│  │                                                           │   │
│  │  ┌─────────────────────────────────────────────────────┐ │   │
│  │  │ # Recommended fix:                                  │ │   │
│  │  │ with open('data.txt', 'r') as f:                    │ │   │
│  │  │     data = f.read()                                 │ │   │
│  │  │     # File automatically closed                     │ │   │
│  │  └─────────────────────────────────────────────────────┘ │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  🧟‍♂️ See the Frankenstein Architecture ▼                  │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

## Framework Badge Placement

### Header (Vue.js)
```
┌────────────────────────────────────────────────┐
│  🕯️ FRANKENSTEIN'S SÉANCE        [⚡ Vue.js]  │
│  Channel the spirits...                        │
└────────────────────────────────────────────────┘
     ↑
     Badge in top-right corner
```

### Code Uploader (Svelte)
```
┌─────────────────────────┐
│  📁 Upload Code         │
│         [🔥 Svelte]     │ ← Badge
│                         │
│  [Drag & Drop Area]     │
│                         │
│  Or try a sample:       │
│  ▼ Memory Leak          │
└─────────────────────────┘
```

### Persona Cards (Angular)
```
┌──────────────────────────────┐
│  👻 Legendary Programmers    │
│         [🅰️ Angular]         │ ← Badge
│                              │
│  ┌────────────────────────┐ │
│  │  Grace Hopper          │ │
│  │  [Avatar]              │ │
│  │  "Always close..."     │ │
│  └────────────────────────┘ │
└──────────────────────────────┘
```

### Results Panel (Solid.js)
```
┌──────────────────────────────────┐
│  ⚡ THE FINAL VERDICT             │
│                  [💠 Solid.js]   │ ← Badge
│                                  │
│  Recommendations:                │
│  1. Fix line 15                  │
│  2. Reduce complexity            │
└──────────────────────────────────┘
```

## Hover States

### Badge Hover Effect
```
Normal State:
[⚡ Vue.js]

Hover State:
┌─────────────────────────────────────┐
│ [⚡ Vue.js] ← Slightly enlarged     │
│                                     │
│ Tooltip:                            │
│ "This header is built with Vue.js 3 │
│  and compiled to a Web Component"   │
└─────────────────────────────────────┘
```

## Mobile View

```
┌──────────────────────┐
│ 🕯️ FRANKENSTEIN'S   │
│    SÉANCE           │
│        [⚡ Vue.js]   │
├──────────────────────┤
│                      │
│ 📁 Upload Code       │
│    [🔥 Svelte]       │
│                      │
│ [Drag & Drop]        │
│                      │
│ Or try sample ▼      │
├──────────────────────┤
│                      │
│ 👻 Programmers       │
│    [🅰️ Angular]      │
│                      │
│ Grace Hopper         │
│ "Always close..."    │
│                      │
│ Dennis Ritchie       │
│ "In C, we'd..."      │
├──────────────────────┤
│                      │
│ ⚡ VERDICT            │
│    [💠 Solid.js]     │
│                      │
│ 1. Fix line 15       │
│ 2. Reduce complexity │
└──────────────────────┘
```

## Color Scheme (Spooky Theme)

### Background
- Primary: `#0a0a0a` (near black)
- Secondary: `#1a1a1a` (dark gray)
- Accent: `#2a1a2a` (dark purple)

### Framework Badge Colors
- React: `#61dafb` (cyan)
- Vue: `#42b883` (green)
- Svelte: `#ff3e00` (orange)
- Angular: `#dd0031` (red)
- Solid: `#76a9fa` (blue)

### Spooky Elements
- Candle flame: `#ff6b00` (orange)
- Ghost glow: `#00ff88` (green)
- Fog: `rgba(200, 200, 255, 0.1)` (light blue)

## Animation Examples

### Component Load Sequence
```
1. Header fades in (Vue badge appears)
   ↓ 0.2s delay
2. Uploader slides in from left (Svelte badge appears)
   ↓ 0.2s delay
3. Persona cards fade in (Angular badge appears)
   ↓ 0.2s delay
4. Results panel slides in from bottom (Solid badge appears)
```

### Stitching Animation
```
Between each component:
════════════════════════════
╱╲╱╲╱╲╱╲╱╲╱╲╱╲╱╲╱╲╱╲╱╲╱╲╱╲

Animates from left to right (1s duration)
Gives "stitching together" visual effect
```

### Analysis in Progress
```
Candles flicker
Fog rolls across screen
Persona cards glow one by one as they "awaken"
Framework badges pulse gently
```

## Architecture Info Panel (Expanded)

```
┌────────────────────────────────────────────────┐
│  🧟‍♂️ See the Frankenstein Architecture ▲       │
├────────────────────────────────────────────────┤
│                                                │
│  This UI is stitched together from 5           │
│  different JavaScript frameworks:              │
│                                                │
│  ⚛️  React 18                                  │
│      Shell application & orchestration         │
│      Coordinates all microfrontends            │
│                                                │
│  ⚡  Vue 3                                      │
│      Header component                          │
│      Elegant reactivity & composition API      │
│                                                │
│  🔥  Svelte 4                                  │
│      Code uploader                             │
│      Compiler-based, minimal runtime           │
│                                                │
│  🅰️  Angular 17                                │
│      Persona cards                             │
│      Full framework with dependency injection  │
│                                                │
│  💠  Solid.js                                  │
│      Results panel                             │
│      Fine-grained reactivity, no VDOM          │
│                                                │
│  All integrated using Web Components!          │
│  Each framework compiled to Custom Elements    │
│  that work together seamlessly.                │
│                                                │
│  Just like Dr. Frankenstein stitched together  │
│  different body parts, we've stitched together │
│  incompatible frameworks into one living UI!   │
│                                                │
└────────────────────────────────────────────────┘
```

## Demo Talking Points

When showing the UI to judges:

1. **Point out the badges**: "Notice each component shows which framework built it"
2. **Hover over badges**: "Each badge has a tooltip explaining the microfrontend"
3. **Expand architecture panel**: "Here's how we stitched 5 frameworks together"
4. **Show stitching effect**: "See the visual 'stitches' between components"
5. **Emphasize the theme**: "The UI itself is Frankenstein - incompatible parts working as one"

## Accessibility

- Framework badges have `aria-label` for screen readers
- Tooltips are keyboard accessible
- Color contrast meets WCAG AA standards
- Animations respect `prefers-reduced-motion`
- All interactive elements are keyboard navigable
